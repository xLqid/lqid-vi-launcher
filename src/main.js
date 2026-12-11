// LQID VI Launcher – Hauptprozess. Zwei Projekte, umschaltbar:
//
// LarpCity (git.larpcity.xyz/larpcity/larp) kommt als fertiges Paket (Ordner „Larp“: bin\larp.exe, series-x.cmd /
// series-s.cmd, configure.cmd, options.ini, controls.ini): NVIDIA-Windows-FULL-Zip aus den Releases. Quellen: zuerst der
// eigene Server des Projekts, sonst das alte GitHub-Repo larpcity/larp, zuletzt die Read-only-Kopie auf GTA HUB.
//
// VODKA (github.com/skuza-oss/vodka, Spiegel git.gtahub.st/skuza/vodka) kommt als vodka-win64.zip (vodka.exe,
// shader-replace\, scripts\get-runtimes.ps1). Der Launcher startet vodka.exe selbst (run <Spiel> --execute) mit den
// LARP_*-Variablen wie VODKAs eigener Launcher; Spielstände und Shader-Cache liegen in <Ordner>\data und \cache. Die
// Laufzeitdateien (D3D12 Agility SDK, DLSS, Streamline, FSR, SDL3) lädt VODKAs eigenes Skript mit festen SHA-256.
//
// Beide: Paket SHA-256-geprüft nach <Ordner>\current, die Vorversion bleibt in <Ordner>\previous (Zurück-Knopf); was
// dem Nutzer gehört (Spielstände, Cache, Laufzeitdateien, Tastenbelegung, Mods) zieht bei jedem Update mit um.
const { app, BrowserWindow, ipcMain, dialog, shell, nativeImage, screen } = require('electron');
const { spawn, execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');

const LOCAL = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
const CFG_DIR = path.join(LOCAL, 'LqidVictoryLauncher');
const CFG_FILE = path.join(CFG_DIR, 'launcher.json');
const WIN_FILE = path.join(CFG_DIR, 'window.json');

const PROJ = {
  larp: {
    id: 'larp', name: 'LarpCity', dirKey: 'larpDir', def: 'C:\\Dev\\larp', exe: path.join('bin', 'larp.exe'), proc: 'larp.exe',
    settings: 'lqid-larp-settings.txt',
    sources: [
      { id: 'larpcity/larp', host: 'git.larpcity.xyz', web: 'https://git.larpcity.xyz/larpcity/larp', api: 'https://git.larpcity.xyz/api/v1/repos/larpcity/larp', kind: 'gitea' },
      { id: 'larpcity/larp', host: 'GitHub', web: 'https://github.com/larpcity/larp', api: 'https://api.github.com/repos/larpcity/larp', kind: 'github', mirror: true },
      { id: 'github/gamingwithhomie--larp', host: 'GTA HUB', web: 'https://git.gtahub.st/github/gamingwithhomie--larp', api: 'https://git.gtahub.st/api/v1/repos/github/gamingwithhomie--larp', kind: 'gitea', mirror: true },
    ],
    keep: [['data'], ['cache'], ['game-dir.txt'], ['controls.ini'], ['user.ps1'], ['user.env'], ['mods']],
    // Nur die NVIDIA-Windows-Releases: gefiltert nach Tag und Datei, nicht nach dem Namen („v1.3.0 - NVIDIA, AMD and
    // Linux“ ist ein gemeinsames Release, dessen NVIDIA-Windows-Datei larp-v1.3.0-windows-FULL.zip heißt). Die
    // UPDATE-Zip enthält keine DLSS-Dateien, darum die FULL-Zip.
    tagOk: (tag) => !/-(amd|linux|arc)\b/i.test(tag || ''),
    asset: (a) => /-windows-FULL\.zip$/i.test(a.name) && !/amd|linux|arc/i.test(a.name),
  },
  vodka: {
    id: 'vodka', name: 'VODKA', dirKey: 'vodkaDir', def: 'C:\\Dev\\vodka', exe: 'vodka.exe', proc: 'vodka.exe',
    settings: 'lqid-vodka-settings.txt',
    sources: [
      { id: 'skuza-oss/vodka', host: 'GitHub', web: 'https://github.com/skuza-oss/vodka', api: 'https://api.github.com/repos/skuza-oss/vodka', kind: 'github' },
      { id: 'skuza/vodka', host: 'GTA HUB', web: 'https://git.gtahub.st/skuza/vodka', api: 'https://git.gtahub.st/api/v1/repos/skuza/vodka', kind: 'gitea', mirror: true },
    ],
    // Alles neben vodka.exe, was nicht aus der Zip kommt: Laufzeitdateien von get-runtimes.ps1, VI-Ultrawides
    // uw-options.ini, die automatisch angelegte bindings.ini, Mods, die Einstellungen des MFG-Unlockers.
    keep: [['D3D12'], ['dlss'], ['dlss-int8'], ['streamline'], ['mfg'], ['fsr'], ['xess'], ['SDL3.dll'], ['sdl3-license.txt'],
      ['ultrawide'], ['mods'], ['bindings.ini'], ['RTX40MFG-UI.ini']],
    tagOk: () => true,
    asset: (a) => a.name === 'vodka-win64.zip',
  },
};
const pr = (id) => PROJ[id] || PROJ.larp;
const cur = (dir) => path.join(dir, 'current');
const prevDir = (dir) => path.join(dir, 'previous');
const settingsFile = (p, dir) => path.join(dir, pr(p).settings);
const GAME_EXE = 'game_scarlett_master.exe';

const DEFAULTS = { project: 'larp', larpDir: 'C:\\Dev\\larp', vodkaDir: 'C:\\Dev\\vodka', gameExe: '' };
const projDir = (cfg, p) => cfg[pr(p).dirKey] || pr(p).def;

let win = null;
let game = null;        // laufender Spielprozess
let updating = false;
let LANG = 'de';
const MSG = {
  running:   ['Das Spiel läuft bereits.', 'The game is already running.'],
  updFirst:  ['Erst das Update abschließen.', 'Finish the update first.'],
  outside:   ['Das Spiel läuft schon (außerhalb des Launchers).', 'The game is already running (outside the launcher).'],
  noGame:    ['Spiel-EXE nicht gefunden – unter „Pfade“ game_scarlett_master.exe wählen.', 'Game EXE not found – choose game_scarlett_master.exe under “Paths”.'],
  stillRun:  ['Das Spiel läuft noch – bitte zuerst schließen.', 'The game is still running – please close it first.'],
  done:      ['{p} ist aktuell.', '{p} is up to date.'],
  fail:      ['Nicht abgeschlossen – siehe Protokoll.', 'Not completed – see the log.'],
  images:    ['Bilder', 'Images'],
  rbDone:    ['{p} ist wieder auf Version {h}.', '{p} is back on version {h}.'],
  rbFail:    ['Zurück zur alten Version fehlgeschlagen.', 'Going back to the old version failed.'],
  selfBad:   ['Launcher-Update unvollständig geladen – bitte später erneut.', 'Launcher update incomplete – please try again later.'],
  selfNone:  ['Kein Launcher-Update gefunden.', 'No launcher update found.'],
  notInst:   ['{p} ist noch nicht installiert – unter „{p} installieren“ einrichten.', '{p} is not installed yet – set it up under “Install {p}”.'],
  offline:   ['Keine Verbindung zu {h}', 'No connection to {h}'],
  viaMirror: ['{a} nicht erreichbar – Liste von {h}', '{a} not reachable – list from {h}'],
  borderless:['Randloses Vollbild: das Spielfenster wird über den ganzen Bildschirm gelegt', 'Borderless fullscreen: the game window is laid over the whole screen'],
  gameDir:   ['Spielordner eingetragen: {d}', 'Game folder set: {d}'],
  nv:        ['NVIDIA: Shader-Heap im Treiber setzen (larp.exe nv-profile, einmal – Windows fragt nach Admin-Rechten) …', 'NVIDIA: setting the shader heap in the driver (larp.exe nv-profile, once – Windows asks for admin rights) …'],
  nvV:       ['NVIDIA: Shader-Profil im Treiber für vodka.exe (vodka.exe nvprofile – Windows fragt eventuell nach Admin-Rechten) …', 'NVIDIA: driver shader profile for vodka.exe (vodka.exe nvprofile – Windows may ask for admin rights) …'],
  nvFail:    ['Treiber-Einstellung nicht gesetzt (abgelehnt?) – später erneut über „Prüfen & reparieren“.', 'Driver setting not set (declined?) – retry later via “Check & repair”.'],
  local:     ['{p} aus eigener Datei installieren: {f}', 'Installing {p} from your own file: {f}'],
  dl:        ['{p} {tag} herunterladen ({mb} MB, {host}) …', 'Downloading {p} {tag} ({mb} MB, {host}) …'],
  sha:       ['Prüfsumme stimmt (SHA-256 wie im Release).', 'Checksum matches (SHA-256 as in the release).'],
  shaBad:    ['Prüfsumme stimmt NICHT mit dem Release überein – abgebrochen, nichts geändert.', 'Checksum does NOT match the release – stopped, nothing changed.'],
  noSha:     ['Das Release nennt keine Prüfsumme – Datei ungeprüft.', 'The release gives no checksum – file unchecked.'],
  unpack:    ['Entpacken …', 'Unpacking …'],
  move:      ['Eigene Dateien übernehmen (Spielstände, Cache, Laufzeitdateien, Steuerung, Mods) …', 'Carrying over your files (saves, cache, runtimes, controls, mods) …'],
  instDone:  ['{p} {tag} ist installiert.', '{p} {tag} is installed.'],
  instFail:  ['{p} konnte nicht installiert werden – siehe Protokoll.', '{p} could not be installed – see the log.'],
  noRel:     ['Kein {p}-Release mit Paket gefunden.', 'No {p} release with a package found.'],
  noPrev:    ['Keine vorherige {p}-Version vorhanden.', 'No previous {p} version there.'],
  iDone:     ['{p} ist eingerichtet.', '{p} is set up.'],
  noExe:     ['{f} fehlt im Paket.', '{f} is missing from the package.'],
  rt:        ['Laufzeitdateien laden und prüfen (D3D12 Agility SDK, DLSS, DLSS-RR, Streamline, FSR, SDL3) …', 'Downloading and checking runtimes (D3D12 Agility SDK, DLSS, DLSS-RR, Streamline, FSR, SDL3) …'],
  rtOk:      ['Laufzeitdateien vorhanden und geprüft.', 'Runtimes present and verified.'],
  rtFail:    ['Laufzeitdateien nicht vollständig – siehe Protokoll (später erneut über „Prüfen & reparieren“).', 'Runtimes incomplete – see the log (retry later via “Check & repair”).'],
  noRt:      ['VODKAs Laufzeitdateien fehlen (D3D12 Agility SDK) – unter „VODKA installieren“ auf „Prüfen & reparieren“.', 'VODKA’s runtimes are missing (D3D12 Agility SDK) – use “Check & repair” under “Install VODKA”.'],
  gameUse:   ['Spielordner: {d}', 'Game folder: {d}'],
  saves:     ['Spielstände von {from} übernommen (vorherige gesichert: {bak}).', 'Saves taken over from {from} (previous ones backed up: {bak}).'],
};
const M = (k, v = {}) => MSG[k][LANG === 'en' ? 1 : 0].replace(/\{(\w+)\}/g, (_, n) => (n in v ? v[n] : `{${n}}`));
function send(ch, data) { if (win && !win.isDestroyed()) win.webContents.send(ch, data); }

// ------------------------------------------------------------ Fenster
function windowBounds() {
  const wa = screen.getPrimaryDisplay().workArea;
  try {
    const b = JSON.parse(fs.readFileSync(WIN_FILE, 'utf8'));
    const d = screen.getDisplayMatching(b).workArea;
    const inside = b.x >= d.x - 20 && b.y >= d.y - 20 && b.x + b.width <= d.x + d.width + 20 && b.y + b.height <= d.y + d.height + 20;
    if (inside && b.width >= 900 && b.height >= 600) return { ...b, max: !!b.max };
  } catch { /* erster Start */ }
  const width = Math.max(1060, Math.min(wa.width, Math.round(wa.width * 0.48)));
  return { x: wa.x + Math.round((wa.width - width) / 2), y: wa.y, width, height: wa.height, max: false };
}
function saveBounds() {
  if (!win || win.isDestroyed() || win.isMinimized()) return;
  try {
    fs.mkdirSync(CFG_DIR, { recursive: true });
    fs.writeFileSync(WIN_FILE, JSON.stringify({ ...(win.isMaximized() ? win.getNormalBounds() : win.getBounds()), max: win.isMaximized() }));
  } catch { /* egal */ }
}
function createWindow() {
  const b = windowBounds();
  win = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height, minWidth: 1000, minHeight: 680,
    frame: false, backgroundColor: '#0b0814', show: false,
    icon: nativeImage.createFromPath(path.join(__dirname, 'icon.png')),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.once('ready-to-show', () => { if (b.max) win.maximize(); win.show(); });
  let t = null;
  const later = () => { clearTimeout(t); t = setTimeout(saveBounds, 400); };
  win.on('resize', later); win.on('move', later); win.on('close', saveBounds);
  win.on('maximize', () => send('win:state', { max: true }));
  win.on('unmaximize', () => send('win:state', { max: false }));
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());

ipcMain.on('lang', (_e, l) => { LANG = l === 'en' ? 'en' : 'de'; });
ipcMain.on('win:min', () => win.minimize());
ipcMain.on('win:max', () => (win.isMaximized() ? win.unmaximize() : win.maximize()));
ipcMain.on('win:close', () => { saveBounds(); app.quit(); });
ipcMain.on('win:progress', (_e, v) => { if (win) win.setProgressBar(v < 0 ? -1 : v, { mode: v === 2 ? 'indeterminate' : 'normal' }); });

// ------------------------------------------------------------ Einstellungen des Launchers
ipcMain.handle('cfg:load', () => {
  try { return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')) }; } catch { return { ...DEFAULTS }; }
});
ipcMain.handle('cfg:save', (_e, cfg) => {
  fs.mkdirSync(CFG_DIR, { recursive: true });
  fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2));
  return true;
});
const readCfg = () => { try { return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')) }; } catch { return { ...DEFAULTS }; } };

// ------------------------------------------------------------ System
function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    execFile(cmd, args, { windowsHide: true, encoding: 'utf8', maxBuffer: 8 << 20, ...opts }, (err, stdout, stderr) =>
      resolve({ code: err ? (err.code ?? 1) : 0, out: (stdout || '').trim(), err: (stderr || '').trim() }));
  });
}
const psq = (v) => `'${String(v).replace(/'/g, "''")}'`;
ipcMain.handle('sys:hags', async () => {
  const r = await run('reg', ['query', 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers', '/v', 'HwSchMode']);
  return /HwSchMode\s+REG_DWORD\s+0x2\b/i.test(r.out);
});
ipcMain.handle('sys:check', (_e, cfg) => {
  const p = pr(cfg.project), c = cur(projDir(cfg, p.id));
  const dlssFiles = p.id === 'vodka' ? fs.existsSync(path.join(c, 'dlss', 'nvngx_dlss.dll'))
    : fs.existsSync(path.join(c, 'bin', 'dlss')) || fs.existsSync(path.join(c, 'bin', 'fsr'));
  return { installed: fs.existsSync(path.join(c, p.exe)), game: !!gameDir(cfg), dlssFiles };
});
// Der Spielordner (mit game_scarlett_master.exe): aus „Pfade“, sonst der, den LarpCity kennt (game-dir.txt).
function gameDir(cfg) {
  if (cfg.gameExe && fs.existsSync(cfg.gameExe)) return path.dirname(cfg.gameExe);
  try {
    const d = fs.readFileSync(path.join(cur(projDir(cfg, 'larp')), 'game-dir.txt'), 'utf8').split(/\r?\n/)[0].trim();
    if (d && fs.existsSync(path.join(d, GAME_EXE))) return d;
  } catch { /* keiner */ }
  return '';
}
ipcMain.handle('img:import', (_e, src) => {
  try {
    if (!src || !fs.existsSync(src)) return null;
    if (path.dirname(path.resolve(src)).toLowerCase() === CFG_DIR.toLowerCase()) return src;
    fs.mkdirSync(CFG_DIR, { recursive: true });
    const dest = path.join(CFG_DIR, `banner-${Date.now()}${path.extname(src).toLowerCase()}`);
    fs.copyFileSync(src, dest);
    for (const f of fs.readdirSync(CFG_DIR)) if (/^banner-\d+\./.test(f) && path.join(CFG_DIR, f) !== dest) fs.rmSync(path.join(CFG_DIR, f), { force: true });
    return dest;
  } catch { return null; }
});
ipcMain.handle('img:load', (_e, p) => {
  try {
    if (!p || !fs.existsSync(p)) return null;
    const ext = path.extname(p).slice(1).toLowerCase().replace('jpg', 'jpeg');
    return `data:image/${ext};base64,${fs.readFileSync(p).toString('base64')}`;
  } catch { return null; }
});
ipcMain.on('sys:graphics', () => shell.openExternal('ms-settings:display-advancedgraphics'));
ipcMain.on('sys:logs', (_e, p, dir) => { const d = pr(p).id === 'vodka' ? path.join(dir, 'data') : path.join(cur(dir), 'logs'); fs.mkdirSync(d, { recursive: true }); shell.openPath(d); });
ipcMain.on('sys:folder', (_e, p) => shell.openPath(p));
ipcMain.on('sys:open', (_e, url) => { if (/^https:\/\/(git\.larpcity\.xyz|github\.com|git\.gtahub\.st)\//.test(url)) shell.openExternal(url); });
ipcMain.handle('dlg:pick', async (_e, { kind, current }) => {
  const r = kind === 'file'
    ? await dialog.showOpenDialog(win, { defaultPath: current, filters: [{ name: 'GTA VI', extensions: ['exe'] }], properties: ['openFile'] })
    : kind === 'image'
      ? await dialog.showOpenDialog(win, { defaultPath: current || undefined, filters: [{ name: M('images'), extensions: ['jpg', 'jpeg', 'png', 'webp'] }], properties: ['openFile'] })
      : await dialog.showOpenDialog(win, { defaultPath: current, properties: ['openDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});
// Läuft eins der Projekte (auch außerhalb des Launchers)? Beide spielen dasselbe Spiel – nie zwei auf einmal.
async function larpRunning() {
  const r = await run('tasklist', ['/NH', '/FO', 'CSV']);
  return /"(larp|vodka)\.exe"/i.test(r.out);
}

// ------------------------------------------------------------ Start-Einstellungen
// Je Projekt eine Datei im Projektordner (lqid-larp-settings.txt / lqid-vodka-settings.txt) mit LARP_*/VODKA_*-Zeilen.
// Bei VODKA stehen die Bild-Einstellungen (Bildrate, DLSS, Frame Generation, Reflex …) dagegen direkt in VODKAs eigener
// settings.ini (data\7952987A) – dieselbe Datei, die das Spiel mit F10 schreibt. Kleingeschriebene Schlüssel = settings.ini.
const KV = /^\s*((?:LARP|VODKA)_[A-Z0-9_]+)\s*=(.*)$/;
function readKv(file) {
  const out = {};
  try { for (const l of fs.readFileSync(file, 'utf8').split(/\r?\n/)) { const m = l.match(KV); if (m) out[m[1]] = m[2].trim(); } } catch { /* keine */ }
  return out;
}
function writeKv(file, values) {
  let lines = [];
  try { lines = fs.readFileSync(file, 'utf8').split(/\r?\n/); } catch { /* neu */ }
  const left = { ...values };
  lines = lines.map((line) => {
    const mm = line.match(KV);
    if (mm && mm[1] in left) { const v = left[mm[1]]; delete left[mm[1]]; return `${mm[1]}=${v}`; }
    return line;
  });
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  for (const [k, v] of Object.entries(left)) lines.push(`${k}=${v}`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, lines.join('\r\n') + '\r\n');
}
const vodkaIni = (dir) => path.join(dir, 'data', '7952987A', 'settings.ini');
const INI_LINE = /^\s*([a-z_]+)\s*=\s*([^;#]*)/;
function readVodkaIni(dir) {
  const out = {};
  try { for (const l of fs.readFileSync(vodkaIni(dir), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) { const m = l.match(INI_LINE); if (m) out[m[1]] = m[2].trim().toLowerCase(); } } catch { /* keine */ }
  return out;
}
// Ein Wert „default“ nimmt den Schlüssel heraus (dann gilt VODKAs Voreinstellung); andere Zeilen bleiben unberührt.
function writeVodkaIni(dir, values) {
  const file = vodkaIni(dir);
  let t = ''; try { t = fs.readFileSync(file, 'utf8'); } catch { /* neu */ }
  const bom = t.startsWith('\uFEFF') ? '\uFEFF' : ''; t = t.replace(/^\uFEFF/, '');
  const eol = t.includes('\n') && !t.includes('\r\n') ? '\n' : '\r\n';
  const left = { ...values };
  let lines = t ? t.split(/\r?\n/) : [];
  lines = lines.filter((line) => {
    const m = line.match(INI_LINE);
    return !(m && m[1] in values && values[m[1]] === 'default');
  }).map((line) => {
    const m = line.match(INI_LINE);
    if (m && m[1] in left) { const v = left[m[1]]; delete left[m[1]]; return `${m[1]} = ${v}`; }
    return line;
  });
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  for (const [k, v] of Object.entries(left)) if (v !== 'default') lines.push(`${k} = ${v}`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bom + lines.join(eol) + eol);
}
ipcMain.handle('menu:read', (_e, p, dir) => (pr(p).id === 'vodka' ? { ...readVodkaIni(dir), ...readKv(settingsFile(p, dir)) } : readKv(settingsFile(p, dir))));
ipcMain.handle('menu:write', (_e, { p, dir, values }) => {
  const kv = {}, ini = {};
  for (const [k, v] of Object.entries(values)) (/^[a-z_]+$/.test(k) ? ini : kv)[k] = String(v);
  if (Object.keys(kv).length) writeKv(settingsFile(p, dir), kv);
  if (Object.keys(ini).length && pr(p).id === 'vodka') writeVodkaIni(dir, ini);
  return true;
});
ipcMain.handle('menu:reset', (_e, p, dir) => {
  for (const file of [settingsFile(p, dir), ...(pr(p).id === 'vodka' ? [vodkaIni(dir)] : [])]) {
    if (fs.existsSync(file)) fs.renameSync(file, file + '.bak');   // nie löschen, nur beiseitelegen
  }
  return true;
});

// ------------------------------------------------------------ Spielen
function pipeLines(stream, ch) {
  let buf = '';
  stream.setEncoding('utf8');
  stream.on('data', (d) => {
    buf += d; const lines = buf.split(/\r?\n/); buf = lines.pop();
    for (let l of lines) { l = l.replace(/\x1b\[[0-9;]*[A-Za-z]/g, ''); if (l.trim()) send(ch, l); }
  });
}
function spawnGame(cmd, args, cwd, then, env = process.env) {
  // stdin leer: ein „pause“ am Ende eines .cmd hält sonst unsichtbar an.
  const p = spawn(cmd, args, { cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  game = p;
  let ended = false;
  const end = (code) => { if (ended) return; ended = true; if (game === p) game = null; then(code); };
  pipeLines(p.stdout, 'game:log'); pipeLines(p.stderr, 'game:log');
  p.on('error', (e) => { send('game:log', String(e)); end(1); });
  p.on('exit', (code) => end(code));
}
// Einen Wert in einer .ini setzen (Zeile ersetzen oder anhängen).
function setIni(file, key, val) {
  let t = ''; try { t = fs.readFileSync(file, 'utf8'); } catch { /* neu */ }
  const eol = t.includes('\r\n') ? '\r\n' : '\n';
  const re = new RegExp(`^(\\s*${key}\\s*=\\s*).*$`, 'm');
  t = re.test(t) ? t.replace(re, `$1${val}`) : `${t}${t && !t.endsWith('\n') ? eol : ''}${key} = ${val}${eol}`;
  fs.writeFileSync(file, t);
}
async function play(cfg) {
  if (pr(cfg.project).id === 'vodka') return playVodka(cfg);
  const dir = projDir(cfg, 'larp');
  const c = cur(dir);
  const set = readKv(settingsFile('larp', dir));
  const cmd = set.LARP_CONSOLE === 'series-s' ? 'series-s.cmd' : 'series-x.cmd';
  if (!fs.existsSync(path.join(c, cmd))) return { ok: false, msg: M('notInst', { p: 'LarpCity' }) };
  if (!fs.existsSync(path.join(c, 'game-dir.txt')) && !fs.existsSync(cfg.gameExe || '')) return { ok: false, msg: M('noGame') };
  // LarpCitys launch.ps1 bricht bei unbekannten Schlüsseln in options.ini ab: dort nur die Bildrate. Das Fahren mit der
  // Tastatur (W = Gas, S = Bremse/Rückwärts am Steuer) steht in controls.ini (keyboard_driving); fehlt die Datei, wird
  // sie aus controls.example.ini angelegt (Classic-Belegung, wie ohne Datei). Kein game-dir.txt: aus dem Launcher.
  try {
    const ini = path.join(c, 'options.ini');
    if (['30', '40', '60'].includes(set.LARP_FPS)) setIni(ini, 'frame_rate', set.LARP_FPS);
    if (/^(default|\d{3,6})$/.test(set.LARP_BUDGET || '')) setIni(ini, 'stream_budget', set.LARP_BUDGET);
    const ctl = path.join(c, 'controls.ini'), ex = path.join(c, 'controls.example.ini');
    if (!fs.existsSync(ctl) && fs.existsSync(ex)) fs.copyFileSync(ex, ctl);
    if (fs.existsSync(ctl)) setIni(ctl, 'keyboard_driving', set.LARP_KBDRIVE === '0' ? '0' : '1');
    if (!fs.existsSync(path.join(c, 'game-dir.txt')) && fs.existsSync(cfg.gameExe || '')) fs.writeFileSync(path.join(c, 'game-dir.txt'), `${path.dirname(cfg.gameExe)}\r\n`);
  } catch (e) { send('game:log', `! ${e.message}`); }
  const a = ['/d', '/c', cmd];
  if (set.LARP_INTRO === '1') a.push('-Intro');
  spawnGame('cmd.exe', a, c, (code) => send('game:exit', code));
  if (set.LARP_BORDERLESS !== '0') borderless(path.join(c, PROJ.larp.exe));
  return { ok: true };
}
// VODKA: vodka.exe run <Spiel> --execute --console <Profil> -- [-skipToIIS], mit den Variablen, die VODKAs eigener
// Launcher setzt (process.rs, prepare_command): Spielordner, Daten/Cache außerhalb der Programmdateien, Shader-Ersatz
// und Laufzeitdateien neben vodka.exe, Hardware-Raytracing. Randlos ist VODKA selbst (display_mode, Alt+Enter).
const VODKA_ENV = ['LARP_LOG', 'LARP_GAME_DIR', 'LARP_CACHE_DIR', 'LARP_SHADER_REPLACE', 'LARP_DATA_DIR', 'LARP_DLSS_PATH', 'LARP_FSR_PATH',
  'LARP_XESS_PATH', 'LARP_STREAMLINE_DIR', 'LARP_MNK_BINDINGS', 'LARP_MFG_UNLOCKER', 'LARP_RT', 'LARP_SUBRENDER_WORKERS', 'LARP_LAZY_PIPELINES',
  'LARP_PERF_OVERLAY', 'LARP_ULTRAWIDE', 'LARP_RESOLUTION', 'LARP_HIDE_PIPELINE_BANNER'];
function vodkaCommand(cfg) {
  const dir = projDir(cfg, 'vodka'), c = cur(dir), exe = path.join(c, 'vodka.exe');
  if (!fs.existsSync(exe)) return { ok: false, msg: M('notInst', { p: 'VODKA' }) };
  const gd = gameDir(cfg);
  if (!gd) return { ok: false, msg: M('noGame') };
  if (!fs.existsSync(path.join(c, 'D3D12', 'D3D12Core.dll'))) return { ok: false, msg: M('noRt') };
  const set = readKv(settingsFile('vodka', dir));
  const data = path.join(dir, 'data'), cache = path.join(dir, 'cache');
  fs.mkdirSync(path.join(data, '7952987A'), { recursive: true }); fs.mkdirSync(cache, { recursive: true });
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (VODKA_ENV.includes(k.toUpperCase())) delete env[k];
  Object.assign(env, {
    LARP_LOG: 'info', NO_COLOR: '1', LARP_GAME_DIR: gd, LARP_CACHE_DIR: cache, LARP_DATA_DIR: data,
    LARP_SHADER_REPLACE: path.join(c, 'shader-replace'), LARP_DLSS_PATH: path.join(c, 'dlss'), LARP_FSR_PATH: path.join(c, 'fsr'),
    LARP_XESS_PATH: path.join(c, 'xess'), LARP_RT: 'hardware', LARP_SUBRENDER_WORKERS: '8', LARP_LAZY_PIPELINES: '0',
    LARP_PERF_OVERLAY: set.VODKA_HUD === '1' ? '1' : '0', LARP_ULTRAWIDE: set.VODKA_UW === '1' ? '1' : '0',
  });
  if (fs.existsSync(path.join(c, 'streamline', 'sl.interposer.dll'))) env.LARP_STREAMLINE_DIR = path.join(c, 'streamline');
  if (/^\d{3,5}x\d{3,5}$/.test(set.VODKA_RES || '')) env.LARP_RESOLUTION = set.VODKA_RES;
  if (set.VODKA_BANNER === '1') env.LARP_HIDE_PIPELINE_BANNER = '1';
  const args = ['run', path.join(gd, GAME_EXE), '--execute', '--console', set.VODKA_CONSOLE === 'series-x' ? 'series-x' : 'series-s', '--'];
  if (set.VODKA_INTRO !== '1') args.push('-skipToIIS');
  return { ok: true, exe, args, cwd: c, env, gd };
}
async function playVodka(cfg) {
  const v = vodkaCommand(cfg);
  if (!v.ok) return v;
  send('game:log', `▸ ${M('gameUse', { d: v.gd })}`);
  spawnGame(v.exe, v.args, v.cwd, (code) => send('game:exit', code), v.env);
  return { ok: true };
}
// Randloses Vollbild: ein kleiner Helfer wartet auf das Fenster von larp.exe aus diesem Ordner, nimmt ihm Rahmen und
// Titelleiste und legt es über den ganzen Bildschirm, auf dem es liegt (auch über die Taskleiste). Er prüft das,
// solange das Spiel läuft (falls das Spiel das Fenster selbst zurücksetzt), und endet mit dem Spiel.
const BORDERLESS_PS = String.raw`
$ErrorActionPreference = 'SilentlyContinue'
Add-Type -Namespace L -Name W -MemberDefinition @'
[DllImport("user32.dll")] public static extern IntPtr GetWindowLongPtr(IntPtr h, int i);
[DllImport("user32.dll")] public static extern IntPtr SetWindowLongPtr(IntPtr h, int i, IntPtr v);
[DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int cx, int cy, uint f);
[DllImport("user32.dll")] public static extern IntPtr MonitorFromWindow(IntPtr h, uint f);
[DllImport("user32.dll")] public static extern bool GetMonitorInfo(IntPtr m, int[] i);
[DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, int[] r);
[DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
'@
$exe = $env:LQID_LARP_EXE
$start = Get-Date; $seen = $false
while ($true) {
  $p = Get-Process larp | Where-Object { $_.Path -eq $exe } | Select-Object -First 1
  if (-not $p) { if ($seen -or ((Get-Date) - $start).TotalSeconds -gt 180) { break }; Start-Sleep -Milliseconds 500; continue }
  $seen = $true
  $h = $p.MainWindowHandle
  if ($h -ne [IntPtr]::Zero -and [L.W]::IsWindowVisible($h)) {
    $mi = New-Object int[] 10; $mi[0] = 40
    [void][L.W]::GetMonitorInfo([L.W]::MonitorFromWindow($h, 2), $mi)
    $r = New-Object int[] 4; [void][L.W]::GetWindowRect($h, $r)
    $st = [L.W]::GetWindowLongPtr($h, -16).ToInt64()
    if (($st -band 0x00C40000) -ne 0 -or $r[0] -ne $mi[1] -or $r[1] -ne $mi[2] -or $r[2] -ne $mi[3] -or $r[3] -ne $mi[4]) {
      $st = ($st -band (-bnot [long]0x01CF0000)) -bor [long]2147483648
      [void][L.W]::SetWindowLongPtr($h, -16, [IntPtr]$st)
      [void][L.W]::SetWindowPos($h, [IntPtr]::Zero, $mi[1], $mi[2], $mi[3] - $mi[1], $mi[4] - $mi[2], 0x0260)
    }
  }
  Start-Sleep -Milliseconds $(if (((Get-Date) - $start).TotalSeconds -lt 90) { 700 } else { 2500 })
}
`;
function borderless(exe) {
  try {
    const enc = Buffer.from(BORDERLESS_PS, 'utf16le').toString('base64');
    const h = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-EncodedCommand', enc],
      { env: { ...process.env, LQID_LARP_EXE: exe }, windowsHide: true, stdio: 'ignore', detached: false });
    h.on('error', () => {});
    send('game:log', `▸ ${M('borderless')}`);
  } catch { /* ohne Helfer läuft das Spiel im Fenster */ }
}
ipcMain.handle('game:play', async (_e, cfg) => {
  if (game) return { ok: false, msg: M('running') };
  if (updating) return { ok: false, msg: M('updFirst') };
  if (await larpRunning()) return { ok: false, msg: M('outside') };
  return play(cfg);
});
ipcMain.handle('game:stop', async () => {
  if (!game) return false;
  await run('taskkill', ['/PID', String(game.pid), '/T', '/F']);
  return true;
});

// ------------------------------------------------------------ Launcher-Update (GitHub Releases)
const PKGJSON = require('../package.json');
const SELF_REPO = (PKGJSON.launcherRepo || '').trim();
const ASSET = 'LQID-VI-Launcher.exe';
const EXE_FILE = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
const verParts = (v) => String(v || '').replace(/^v/i, '').split(/[.-]/).map((x) => parseInt(x, 10) || 0);
function newerVer(a, b) {
  const x = verParts(a), y = verParts(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
  return false;
}
let selfRelease = null;
ipcMain.handle('self:check', async () => {
  const current = app.getVersion();
  if (!SELF_REPO) return { ok: false, current };
  try {
    const r = await fetch(`https://api.github.com/repos/${SELF_REPO}/releases/latest`, { headers: { 'User-Agent': 'LQID-VI-Launcher', Accept: 'application/vnd.github+json' } });
    if (!r.ok) return { ok: false, current, msg: `GitHub ${r.status}` };
    const rel = await r.json();
    const asset = (rel.assets || []).find((a) => a.name === ASSET);
    const version = String(rel.tag_name || '').replace(/^v/i, '');
    selfRelease = asset ? { version, url: asset.browser_download_url, size: asset.size } : null;
    return { ok: true, current, version, available: !!asset && newerVer(version, current), notes: rel.body || '', page: rel.html_url, date: rel.published_at };
  } catch (e) { return { ok: false, current, msg: String(e.message || e) }; }
});
ipcMain.handle('self:install', async () => {
  if (!selfRelease || !newerVer(selfRelease.version, app.getVersion())) return { ok: false, msg: M('selfNone') };
  if (game || updating) return { ok: false, msg: M('stillRun') };
  send('self:progress', 0);
  const tmp = path.join(os.tmpdir(), 'LQID-VI-Launcher.new.exe');
  try {
    const r = await fetch(selfRelease.url, { headers: { 'User-Agent': 'LQID-VI-Launcher' } });
    if (!r.ok || !r.body) return { ok: false, msg: `${M('selfBad')} (${r.status})` };
    const total = Number(r.headers.get('content-length')) || selfRelease.size || 0;
    const out = fs.createWriteStream(tmp);
    let got = 0;
    for await (const chunk of r.body) {
      got += chunk.length;
      if (!out.write(chunk)) await new Promise((res) => out.once('drain', res));
      if (total) send('self:progress', got / total);
    }
    await new Promise((res, rej) => out.end((e) => (e ? rej(e) : res())));
    if ((selfRelease.size && got !== selfRelease.size) || got < 10 * 1024 * 1024) return { ok: false, msg: M('selfBad') };
  } catch (e) { return { ok: false, msg: `${M('selfBad')} (${e.message || e})` }; }
  // Kleines Hilfsskript: warten, bis dieser Launcher zu ist, dann ersetzen und neu starten.
  const cmd = path.join(os.tmpdir(), 'lqid-vi-launcher-update.cmd');
  fs.writeFileSync(cmd, ['@echo off', 'set n=0', ':wait', `move /y "${tmp}" "${EXE_FILE}" >nul 2>&1 && goto ok`, 'set /a n+=1',
    'if %n% geq 60 exit /b 1', 'timeout /t 1 /nobreak >nul', 'goto wait', ':ok', `start "" "${EXE_FILE}"`].join('\r\n') + '\r\n');
  spawn('cmd.exe', ['/c', cmd], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  setTimeout(() => app.quit(), 300);
  return { ok: true };
});
ipcMain.handle('self:page', () => { if (SELF_REPO) shell.openExternal(`https://github.com/${SELF_REPO}/releases/latest`); });

// ------------------------------------------------------------ Releases (je Projekt: erste Quelle, sonst die Ausweich-Quellen)
const UA = { 'User-Agent': 'LQID-VI-Launcher', Accept: 'application/json' };
const wantPre = () => readCfg().pkgPre === 'on';
// Keine Entwürfe und keine zurückgezogenen; Vorab-/Testversionen nur auf Wunsch; das Paket per Projekt (asset).
function pickReleases(list, src, p = 'larp') {
  const P = pr(p), pre = wantPre();
  return list.filter((x) => !x.draft && (pre || !x.prerelease) && !/withdrawn|zurückgezogen/i.test(x.name || '') && P.tagOk(x.tag_name)).map((x) => {
    const a = (x.assets || []).find((f) => P.asset(f) && f.size > 0);
    if (!a) return null;
    // SHA-256: GitHub nennt sie am Anhang; sonst die Release-Notiz (Tabelle „| `datei.zip` | … | `SHA` |“ oder Zeile
    // „datei.zip   SHA“), sonst SHA256SUMS.txt beim Download.
    const row = (x.body || '').split(/\r?\n/).find((l) => l.includes(a.name) && /[0-9a-f]{64}/i.test(l));
    const sha = (a.digest || '').replace(/^sha256:/i, '') || (row ? row.match(/[0-9a-f]{64}/i)[0] : '');
    const sums = (x.assets || []).find((f) => /^sha256(sums)?\.txt$/i.test(f.name));
    return { tag: x.tag_name, name: x.name || x.tag_name, date: x.published_at, url: a.browser_download_url, size: a.size, sha, sums: sums && sums.browser_download_url, file: a.name, host: src.host, notes: String(x.body || '').slice(0, 6000) };
  }).filter(Boolean).sort((q, r) => new Date(r.date) - new Date(q.date));
}
async function releasesFrom(src, p) {
  const url = src.kind === 'github' ? `${src.api}/releases?per_page=60` : `${src.api}/releases?limit=50`;
  const r = await fetch(url, { headers: src.kind === 'github' ? { ...UA, Accept: 'application/vnd.github+json' } : UA, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${src.host} ${r.status}`);
  return pickReleases(await r.json(), src, p);
}
// Die Releases, neueste zuerst, und woher sie kamen.
async function releases(p) {
  let err;
  for (const src of pr(p).sources) {
    try { return { list: await releasesFrom(src, p), src }; } catch (e) { err = e; }
  }
  throw err || new Error('offline');
}

// ------------------------------------------------------------ Installieren, Update, vorherige Version
function version(d) {
  try { return JSON.parse(fs.readFileSync(path.join(d, 'lqid-version.json'), 'utf8')); } catch { /* von Hand entpackt */ }
  try { const b = fs.readFileSync(path.join(d, 'BUILD.txt'), 'utf8').split(/\r?\n/).find((l) => l.trim()); if (b) return { tag: '', name: b.trim().slice(0, 80), date: fs.statSync(path.join(d, 'BUILD.txt')).mtime.toISOString() }; } catch { /* keine */ }
  return null;
}
// options.ini (LarpCity): die neue Datei des Pakets, mit den Werten, die schon gesetzt waren (nur Schlüssel, die sie kennt).
function mergeIni(oldFile, newFile) {
  let old; try { old = fs.readFileSync(oldFile, 'utf8'); } catch { return; }
  const vals = {};
  for (const l of old.split(/\r?\n/)) { const m = l.match(/^\s*([^#;\[\s][^=]*?)\s*=\s*(.*)$/); if (m) vals[m[1]] = m[2]; }
  let neu; try { neu = fs.readFileSync(newFile, 'utf8'); } catch { return; }
  const eol = neu.includes('\r\n') ? '\r\n' : '\n';
  fs.writeFileSync(newFile, neu.split(/\r?\n/).map((l) => {
    const m = l.match(/^(\s*)([^#;\[\s][^=]*?)(\s*=\s*)(.*)$/);
    return m && m[2] in vals ? m[1] + m[2] + m[3] + vals[m[2]] : l;
  }).join(eol));
}
function moveKeep(p, from, to, ch) {
  for (const parts of pr(p).keep) {
    const a = path.join(from, ...parts), b = path.join(to, ...parts);
    if (!fs.existsSync(a)) continue;
    try {
      fs.rmSync(b, { recursive: true, force: true });
      fs.mkdirSync(path.dirname(b), { recursive: true });
      fs.renameSync(a, b);
    } catch (e) { send(ch, `! ${parts.join('\\')}: ${e.message}`); }
  }
}
function findPkg(root, exe, depth = 0) {
  if (fs.existsSync(path.join(root, exe))) return root;
  if (depth > 2) return '';
  for (const d of fs.readdirSync(root, { withFileTypes: true })) if (d.isDirectory()) { const f = findPkg(path.join(root, d.name), exe, depth + 1); if (f) return f; }
  return '';
}
// `local`: eine selbst geladene Zip – ohne Prüfsumme der Quelle; ihre eigene SHA-256 steht danach im Protokoll.
async function install(p, dir, ch, local) {
  const P = pr(p);
  let rel, buf;
  if (local) {
    const base = path.basename(local);
    rel = { tag: (base.match(/v?(\d+(?:\.\d+){1,3}(?:-[\w.]+)?)/) || [])[0] || base.replace(/\.zip$/i, ''), name: base, date: fs.statSync(local).mtime.toISOString() };
    send(ch, `▸ ${M('local', { p: P.name, f: base })}`);
    buf = fs.readFileSync(local);
  } else {
    const { list, src } = await releases(P.id);
    if (src.mirror) send(ch, `! ${M('viaMirror', { a: P.sources[0].host, h: src.host })}`);
    rel = list[0];
    if (!rel) { send(ch, `✗ ${M('noRel', { p: P.name })}`); return false; }
    send(ch, `▸ ${M('dl', { p: P.name, tag: rel.tag, mb: (rel.size / 1048576).toFixed(1), host: rel.host })}`);
    if (!rel.sha && rel.sums) {
      try {
        const t = await (await fetch(rel.sums, { headers: { 'User-Agent': 'LQID-VI-Launcher' }, signal: AbortSignal.timeout(20000) })).text();
        const l = t.split(/\r?\n/).find((x) => x.includes(rel.file) && /[0-9a-f]{64}/i.test(x));
        if (l) rel.sha = l.match(/[0-9a-f]{64}/i)[0];
      } catch { /* dann ungeprüft */ }
    }
    const r = await fetch(rel.url, { headers: { 'User-Agent': 'LQID-VI-Launcher' } });
    if (!r.ok) throw new Error(`Download ${r.status}`);
    buf = Buffer.from(await r.arrayBuffer());
  }
  const got = crypto.createHash('sha256').update(buf).digest('hex');
  if (rel.sha && rel.sha.toLowerCase() !== got) { send(ch, `✗ ${M('shaBad')}`); return false; }
  send(ch, rel.sha ? `✓ ${M('sha')}` : local ? `· SHA-256 ${got}` : `! ${M('noSha')}`);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(dir, 'new.tmp');
  fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  const zip = path.join(tmp, 'package.zip');
  fs.writeFileSync(zip, buf);
  send(ch, `▸ ${M('unpack')}`);
  const x = await run('powershell.exe', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath ${psq(zip)} -DestinationPath ${psq(path.join(tmp, 'x'))} -Force`]);
  if (x.code !== 0) { send(ch, x.out || x.err || 'Expand-Archive'); return false; }
  const pkg = findPkg(path.join(tmp, 'x'), P.exe);
  if (!pkg) { send(ch, `✗ ${M('noExe', { f: P.exe })}`); return false; }
  const c = cur(dir), pv = prevDir(dir);
  if (fs.existsSync(c)) {
    send(ch, `▸ ${M('move')}`);
    moveKeep(P.id, c, pkg, ch);
    if (P.id === 'larp') mergeIni(path.join(c, 'options.ini'), path.join(pkg, 'options.ini'));
    fs.rmSync(pv, { recursive: true, force: true });
    fs.renameSync(c, pv);
  }
  fs.renameSync(pkg, c);
  fs.writeFileSync(path.join(c, 'lqid-version.json'), JSON.stringify({ tag: rel.tag, name: rel.name, date: rel.date, sha256: got, installedAt: new Date().toISOString() }, null, 2));
  fs.rmSync(tmp, { recursive: true, force: true });
  send(ch, `✓ ${M('instDone', { p: P.name, tag: rel.tag })}`);
  return true;
}
async function check(p, dir) {
  const P = pr(p);
  if (!fs.existsSync(path.join(cur(dir), P.exe))) return { ok: false, msg: M('notInst', { p: P.name }) };
  const v = version(cur(dir)) || {};
  let list, src;
  try { ({ list, src } = await releases(P.id)); } catch { return { ok: false, msg: M('offline', { h: P.sources.map((x) => x.host).join(', ') }), hash: v.tag || '–', date: v.date, subject: v.name || '' }; }
  // Derselbe Name neu hochgeladen (andere SHA-256, z. B. ein reparierter Build) zählt als Update.
  const reup = (x) => x.tag === v.tag && x.sha && v.sha256 && x.sha.toLowerCase() !== v.sha256.toLowerCase();
  // Kennt die Quelle die installierte Version gar nicht (sie kam von woanders oder aus einer Zip mit anderem Namen),
  // ist ihre neueste das Update – egal welches Datum älter ist. Eine Spiegel-Quelle, die hinterherhinkt, bietet nichts
  // Älteres an.
  const known = list.some((x) => x.tag === v.tag);
  const newer = !v.tag ? list.slice(0, 1)
    : !known && !src.mirror ? list.slice(0, 1)
      : list.filter((x) => reup(x) || (x.tag !== v.tag && new Date(x.date) > new Date(v.date || 0)));
  return { ok: true, source: { id: src.id, host: src.host, web: src.web, mirror: !!src.mirror }, hash: v.tag || v.name || '?', date: v.date, subject: v.name || '',
    behind: newer.length, log: newer.map((x) => ({ hash: x.tag, date: x.date, subject: x.name, notes: x.notes || '' })) };
}

// VODKAs Laufzeitdateien: sein eigenes scripts\get-runtimes.ps1 (aus derselben geprüften Zip) lädt sie von Microsoft,
// NVIDIA, AMD und libsdl und prüft feste SHA-256 und Signaturen. Schon Vorhandenes und Geprüftes überspringt es; nach
// einem Update holt es nur, was die neue Version anders festlegt.
const RT_COMPONENTS = 'D3D12,DLSS,DLSSRR,Streamline,FSR,SDL3';
const rtReady = (c) => fs.existsSync(path.join(c, 'D3D12', 'D3D12Core.dll')) && fs.existsSync(path.join(c, 'dlss', 'nvngx_dlss.dll'));
function runPs(command, cwd, ch) {
  return new Promise((resolve) => {
    const h = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', command], { cwd, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    pipeLines(h.stdout, ch); pipeLines(h.stderr, ch);
    h.on('error', (e) => { send(ch, String(e)); resolve(1); });
    h.on('exit', (code) => resolve(code ?? 1));
  });
}
async function vodkaRuntimes(dir, ch) {
  const c = cur(dir), ps1 = path.join(c, 'scripts', 'get-runtimes.ps1');
  if (!fs.existsSync(ps1)) { send(ch, `✗ ${M('noExe', { f: 'scripts\\get-runtimes.ps1' })}`); return false; }
  send(ch, `▸ ${M('rt')}`);
  const code = await runPs(`& ${psq(ps1)} -Destination ${psq(c)} -Components ${RT_COMPONENTS}`, c, ch);
  const ok = code === 0 && rtReady(c);
  send(ch, ok ? `✓ ${M('rtOk')}` : `! ${M('rtFail')}`);
  return ok;
}

ipcMain.handle('upd:check', (_e, p, dir) => check(p, dir));
ipcMain.handle('upd:run', async (_e, p, dir) => {
  if (game || (await larpRunning())) return { ok: false, msg: M('stillRun') };
  const P = pr(p);
  updating = true;
  try {
    const ok = await install(P.id, dir, 'upd:log').catch((e) => { send('upd:log', String(e)); return false; });
    if (ok && P.id === 'vodka') await vodkaRuntimes(dir, 'upd:log');
    return ok ? { ok: true, msg: M('done', { p: P.name }) } : { ok: false, msg: M('instFail', { p: P.name }) };
  } finally { updating = false; }
});
ipcMain.handle('upd:history', (_e, p, dir) => {
  const v = version(prevDir(dir));
  return v && fs.existsSync(path.join(prevDir(dir), pr(p).exe)) ? [{ hash: v.tag || '?', date: v.date, subject: v.name || '' }] : [];
});
ipcMain.handle('upd:rollback', async (_e, p, dir) => {
  if (game || (await larpRunning())) return { ok: false, msg: M('stillRun') };
  const P = pr(p);
  const c = cur(dir), pv = prevDir(dir), swap = path.join(dir, 'swap.tmp');
  if (!fs.existsSync(path.join(pv, P.exe))) return { ok: false, msg: M('noPrev', { p: P.name }) };
  try {
    moveKeep(P.id, c, pv, 'upd:log');
    fs.rmSync(swap, { recursive: true, force: true });
    fs.renameSync(c, swap); fs.renameSync(pv, c); fs.renameSync(swap, pv);
    const v = version(c) || {};
    return { ok: true, msg: M('rbDone', { p: P.name, h: v.tag || v.name || '' }) };
  } catch (e) { send('upd:log', String(e)); return { ok: false, msg: M('rbFail') }; }
});

// ------------------------------------------------------------ Spielstände (beim ersten Einrichten von VODKA)
// Beide Projekte spielen dasselbe Spiel (Titel 7952987A) und speichern gleich: saves\ und storage\ in data\7952987A
// (LarpCity in current\data, VODKA in <Ordner>\data). Hat VODKA noch keine Spielstände, kommen die von LarpCity
// herüber; was VODKA schon hatte, wird vorher nach <Launcher-Daten>\save-backups gesichert. LarpCity bleibt unberührt.
const SAVE_PARTS = ['saves', 'storage'];
const saveRoot = (cfg, p) => (pr(p).id === 'vodka' ? path.join(projDir(cfg, 'vodka'), 'data', '7952987A') : path.join(cur(projDir(cfg, 'larp')), 'data', '7952987A'));
function newest(dir) {
  let t = 0;
  try {
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      const q = path.join(dir, d.name);
      t = Math.max(t, d.isDirectory() ? newest(q) : fs.statSync(q).mtimeMs);
    }
  } catch { /* fehlt */ }
  return t;
}
function savesAuto(cfg, ch) {
  try {
    const dst = saveRoot(cfg, 'vodka'), src = saveRoot(cfg, 'larp');
    if (newest(path.join(dst, 'saves')) || !newest(path.join(src, 'saves'))) return;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const bak = path.join(CFG_DIR, 'save-backups', `vodka-${stamp}`);
    for (const part of SAVE_PARTS) {
      const d = path.join(dst, part), sp = path.join(src, part);
      if (!fs.existsSync(sp)) continue;
      if (fs.existsSync(d)) { fs.mkdirSync(bak, { recursive: true }); fs.cpSync(d, path.join(bak, part), { recursive: true }); fs.rmSync(d, { recursive: true, force: true }); }
      fs.mkdirSync(dst, { recursive: true }); fs.cpSync(sp, d, { recursive: true });
    }
    send(ch, `✓ ${M('saves', { from: 'LarpCity', bak: fs.existsSync(bak) ? bak : '–' })}`);
  } catch (e) { send(ch, `! ${e.message}`); }
}

// ------------------------------------------------------------ Einrichten
const configured = (p, dir) => path.join(dir, `.lqid-${pr(p).id}-configured`);
ipcMain.handle('inst:check', (_e, p, dir, cfg = {}) => {
  const P = pr(p), has = fs.existsSync(path.join(cur(dir), P.exe));
  if (P.id === 'vodka') return { pkg: has, rt: has && rtReady(cur(dir)), setup: has && fs.existsSync(configured(p, dir)) && !!gameDir(cfg) };
  return { pkg: has, setup: has && fs.existsSync(configured(p, dir)) && fs.existsSync(path.join(cur(dir), 'game-dir.txt')) };
});
const isNvidia = async () => /nvidia/i.test((await run('powershell.exe', ['-NoProfile', '-Command', '(Get-CimInstance Win32_VideoController).Name -join ";"'])).out);
// LarpCity: Spielordner eintragen (configure.ps1), auf NVIDIA einmal den Shader-Heap im Treiber heben (larp.exe
// nv-profile --mb 2048, als Admin – laut LarpCity gegen einen häufigen Absturz).
async function setupLarp(dir, cfg) {
  const gameExe = cfg.gameExe;
  const gd = gameExe && fs.existsSync(gameExe) ? path.dirname(gameExe) : '';
  let c = 0;
  if (gd) {
    const r = await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(cur(dir), 'bin', 'configure.ps1'), '-GameDir', gd]);
    c = r.code; send('inst:log', r.code === 0 ? `✓ ${M('gameDir', { d: gd })}` : (r.err || r.out));
  } else if (!fs.existsSync(path.join(cur(dir), 'game-dir.txt'))) {
    // Ohne bekannten Spielordner fragt LarpCitys configure.cmd selbst – in einem eigenen Fenster.
    c = await new Promise((resolve) => {
      const h = spawn('cmd.exe', ['/d', '/c', 'start', '"LarpCity – configure"', '/wait', 'cmd.exe', '/d', '/c', 'configure.cmd'], { cwd: cur(dir), windowsVerbatimArguments: true, windowsHide: false });
      h.on('error', () => resolve(1)); h.on('exit', (code) => resolve(code ?? 1));
    });
  }
  if (c === 0 && await isNvidia()) {
    send('inst:log', `▸ ${M('nv')}`);
    const exe = path.join(cur(dir), PROJ.larp.exe);
    const r = await run('powershell.exe', ['-NoProfile', '-Command', `try { $p = Start-Process -FilePath ${psq(exe)} -ArgumentList 'nv-profile','--mb','2048' -Verb RunAs -Wait -PassThru; exit $p.ExitCode } catch { exit 1 }`]);
    send('inst:log', r.code === 0 ? '✓ nv-profile' : `! ${M('nvFail')}`);
  }
  return c;
}
// VODKA: Spielordner muss bekannt sein (Pfade oder LarpCitys game-dir.txt); auf NVIDIA das Shader-Profil im Treiber
// (vodka.exe nvprofile – Ende-Code 2 heißt: braucht einmal Admin-Rechte, wie in VODKAs eigenem Launcher); Spielstände
// von LarpCity übernehmen, falls VODKA noch keine hat.
async function setupVodka(dir, cfg) {
  const gd = gameDir(cfg);
  if (!gd) { send('inst:log', `✗ ${M('noGame')}`); return 1; }
  send('inst:log', `✓ ${M('gameUse', { d: gd })}`);
  if (await isNvidia()) {
    send('inst:log', `▸ ${M('nvV')}`);
    const c = cur(dir), exe = path.join(c, 'vodka.exe');
    let r = await run(exe, ['nvprofile'], { cwd: c });
    if (r.code === 2) r = await run('powershell.exe', ['-NoProfile', '-Command', `try { $p = Start-Process -FilePath ${psq(exe)} -WorkingDirectory ${psq(c)} -ArgumentList 'nvprofile' -Verb RunAs -Wait -PassThru; exit $p.ExitCode } catch { exit 1 }`]);
    send('inst:log', r.code === 0 ? '✓ nvprofile' : `! ${M('nvFail')}`);
  }
  savesAuto(cfg, 'inst:log');
  return 0;
}
ipcMain.handle('inst:run', async (_e, p, dir, cfg = {}) => {
  if (game || updating) return { ok: false, msg: M('stillRun') };
  const P = pr(p);
  cfg = { ...readCfg(), ...cfg, [P.dirKey]: dir };
  updating = true;
  try {
    if (!fs.existsSync(path.join(cur(dir), P.exe))) {
      send('inst:step', { id: 'pkg', state: 'run' });
      const ok = await install(P.id, dir, 'inst:log').catch((e) => { send('inst:log', String(e)); return false; });
      send('inst:step', { id: 'pkg', state: ok ? 'ok' : 'err' });
      if (!ok) return { ok: false, msg: M('instFail', { p: P.name }) };
    } else send('inst:step', { id: 'pkg', state: 'ok' });
    if (P.id === 'vodka') {
      send('inst:step', { id: 'rt', state: 'run' });
      const ok = await vodkaRuntimes(dir, 'inst:log');
      send('inst:step', { id: 'rt', state: ok ? 'ok' : 'err' });
      if (!ok) return { ok: false, msg: M('rtFail') };
    }
    send('inst:step', { id: 'setup', state: 'run' });
    const c = P.id === 'vodka' ? await setupVodka(dir, cfg) : await setupLarp(dir, cfg);
    if (c === 0) fs.writeFileSync(configured(P.id, dir), new Date().toISOString());
    send('inst:step', { id: 'setup', state: c === 0 ? 'ok' : 'err' });
    return c === 0 ? { ok: true, msg: M('iDone', { p: P.name }) } : { ok: false, msg: M('fail') };
  } finally { updating = false; }
});
ipcMain.handle('inst:zip', async (_e, p, dir) => {
  if (game || updating) return { ok: false, msg: M('stillRun') };
  const P = pr(p);
  const pick = await dialog.showOpenDialog(win, { filters: [{ name: 'Zip', extensions: ['zip'] }], properties: ['openFile'] });
  if (pick.canceled || !pick.filePaths[0]) return { ok: false, cancel: true };
  updating = true;
  try {
    const ok = await install(P.id, dir, 'inst:log', pick.filePaths[0]).catch((e) => { send('inst:log', String(e)); return false; });
    if (ok && P.id === 'vodka') await vodkaRuntimes(dir, 'inst:log');
    return ok ? { ok: true, msg: M('instDone', { p: P.name, tag: path.basename(pick.filePaths[0]) }) } : { ok: false, msg: M('instFail', { p: P.name }) };
  } finally { updating = false; }
});

module.exports = { pickReleases, check, install, PROJ, vodkaCommand, readVodkaIni, writeVodkaIni, gameDir };
