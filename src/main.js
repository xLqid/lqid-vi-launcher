// LQID VI Launcher – Hauptprozess. Ein Projekt: LarpCity (git.larpcity.xyz/larpcity/larp, früher github.com/larpcity/larp).
//
// LarpCity kommt als fertiges Paket (Ordner „Larp“: bin\larp.exe, series-x.cmd / series-s.cmd, configure.cmd,
// options.ini, controls.ini). Der Launcher lädt die NVIDIA-Windows-FULL-Zip aus den Releases (SHA-256 geprüft) nach
// <Ordner>\current; die Vorversion bleibt in <Ordner>\previous. Spielstände (data\), Shader-Cache (cache\), Spielordner
// (game-dir.txt), controls.ini und deine options.ini-Werte ziehen bei jedem Update mit um.
//
// Quellen: zuerst der eigene Server des Projekts (git.larpcity.xyz, Forgejo – seit Dez. 2026 das offizielle Zuhause);
// ist der nicht erreichbar das alte GitHub-Repo larpcity/larp, zuletzt die Read-only-Kopie auf GTA HUB. Die beiden
// Ausweich-Quellen hinken eventuell hinterher und bieten nie etwas Älteres an.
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

const NAME = 'LarpCity';
const SOURCES = [
  { id: 'larpcity/larp', host: 'git.larpcity.xyz', web: 'https://git.larpcity.xyz/larpcity/larp', api: 'https://git.larpcity.xyz/api/v1/repos/larpcity/larp', kind: 'gitea' },
  { id: 'larpcity/larp', host: 'GitHub', web: 'https://github.com/larpcity/larp', api: 'https://api.github.com/repos/larpcity/larp', kind: 'github', mirror: true },
  { id: 'github/gamingwithhomie--larp', host: 'GTA HUB', web: 'https://git.gtahub.st/github/gamingwithhomie--larp', api: 'https://git.gtahub.st/api/v1/repos/github/gamingwithhomie--larp', kind: 'gitea', mirror: true },
];
const PKG_EXE = path.join('bin', 'larp.exe');
const KEEP = [['data'], ['cache'], ['game-dir.txt'], ['controls.ini'], ['user.ps1'], ['user.env'], ['mods']];
const cur = (dir) => path.join(dir, 'current');
const prevDir = (dir) => path.join(dir, 'previous');
const settingsFile = (dir) => path.join(dir, 'lqid-larp-settings.txt');

const DEFAULTS = { larpDir: 'C:\\Dev\\larp', gameExe: '' };

let win = null;
let game = null;        // laufender Spielprozess
let updating = false;
let LANG = 'de';
const MSG = {
  running:   ['Das Spiel läuft bereits.', 'The game is already running.'],
  updFirst:  ['Erst das Update abschließen.', 'Finish the update first.'],
  outside:   ['Das Spiel läuft schon (außerhalb des Launchers).', 'The game is already running (outside the launcher).'],
  noGame:    ['Spiel-EXE nicht gefunden.', 'Game EXE not found.'],
  stillRun:  ['Das Spiel läuft noch – bitte zuerst schließen.', 'The game is still running – please close it first.'],
  done:      ['LarpCity ist aktuell.', 'LarpCity is up to date.'],
  fail:      ['Nicht abgeschlossen – siehe Protokoll.', 'Not completed – see the log.'],
  images:    ['Bilder', 'Images'],
  rbDone:    ['LarpCity ist wieder auf Version {h}.', 'LarpCity is back on version {h}.'],
  rbFail:    ['Zurück zur alten Version fehlgeschlagen.', 'Going back to the old version failed.'],
  selfBad:   ['Launcher-Update unvollständig geladen – bitte später erneut.', 'Launcher update incomplete – please try again later.'],
  selfNone:  ['Kein Launcher-Update gefunden.', 'No launcher update found.'],
  notInst:   ['LarpCity ist noch nicht installiert – unter „LarpCity installieren“ einrichten.', 'LarpCity is not installed yet – set it up under “Install LarpCity”.'],
  offline:   ['Keine Verbindung zu git.larpcity.xyz, GitHub und GTA HUB', 'No connection to git.larpcity.xyz, GitHub or GTA HUB'],
  viaMirror: ['git.larpcity.xyz nicht erreichbar – Liste von {h}', 'git.larpcity.xyz not reachable – list from {h}'],
  borderless:['Randloses Vollbild: das Spielfenster wird über den ganzen Bildschirm gelegt', 'Borderless fullscreen: the game window is laid over the whole screen'],
  gameDir:   ['Spielordner eingetragen: {d}', 'Game folder set: {d}'],
  nv:        ['NVIDIA: Shader-Heap im Treiber setzen (larp.exe nv-profile, einmal – Windows fragt nach Admin-Rechten) …', 'NVIDIA: setting the shader heap in the driver (larp.exe nv-profile, once – Windows asks for admin rights) …'],
  nvFail:    ['Treiber-Einstellung nicht gesetzt (abgelehnt?) – später erneut über „Prüfen & reparieren“.', 'Driver setting not set (declined?) – retry later via “Check & repair”.'],
  local:     ['LarpCity aus eigener Datei installieren: {f}', 'Installing LarpCity from your own file: {f}'],
  dl:        ['LarpCity {tag} herunterladen ({mb} MB, {host}) …', 'Downloading LarpCity {tag} ({mb} MB, {host}) …'],
  sha:       ['Prüfsumme stimmt (SHA-256 wie im Release).', 'Checksum matches (SHA-256 as in the release).'],
  shaBad:    ['Prüfsumme stimmt NICHT mit dem Release überein – abgebrochen, nichts geändert.', 'Checksum does NOT match the release – stopped, nothing changed.'],
  noSha:     ['Das Release nennt keine Prüfsumme – Datei ungeprüft.', 'The release gives no checksum – file unchecked.'],
  unpack:    ['Entpacken …', 'Unpacking …'],
  move:      ['Spielstände, Shader-Cache, Spielordner und Steuerung übernehmen …', 'Carrying over saves, shader cache, game folder and controls …'],
  instDone:  ['LarpCity {tag} ist installiert.', 'LarpCity {tag} is installed.'],
  instFail:  ['LarpCity konnte nicht installiert werden – siehe Protokoll.', 'LarpCity could not be installed – see the log.'],
  noRel:     ['Kein LarpCity-Release mit Paket gefunden.', 'No LarpCity release with a package found.'],
  noPrev:    ['Keine vorherige LarpCity-Version vorhanden.', 'No previous LarpCity version there.'],
  iDone:     ['LarpCity ist eingerichtet.', 'LarpCity is set up.'],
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
  const c = cur(cfg.larpDir || DEFAULTS.larpDir);
  return { installed: fs.existsSync(path.join(c, PKG_EXE)), game: fs.existsSync(cfg.gameExe || ''),
    dlssFiles: fs.existsSync(path.join(c, 'bin', 'dlss')) || fs.existsSync(path.join(c, 'bin', 'fsr')) };
});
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
ipcMain.on('sys:logs', (_e, dir) => { const d = path.join(cur(dir), 'logs'); fs.mkdirSync(d, { recursive: true }); shell.openPath(d); });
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
async function larpRunning() {
  const r = await run('tasklist', ['/NH', '/FO', 'CSV']);
  return /"larp\.exe"/i.test(r.out);
}

// ------------------------------------------------------------ Start-Einstellungen (lqid-larp-settings.txt)
function readKv(file) {
  const out = {};
  try { for (const l of fs.readFileSync(file, 'utf8').split(/\r?\n/)) { const m = l.match(/^\s*(LARP_[A-Z0-9_]+)\s*=(.*)$/); if (m) out[m[1]] = m[2].trim(); } } catch { /* keine */ }
  return out;
}
ipcMain.handle('menu:read', (_e, dir) => readKv(settingsFile(dir)));
ipcMain.handle('menu:write', (_e, { dir, values }) => {
  const file = settingsFile(dir);
  let lines = [];
  try { lines = fs.readFileSync(file, 'utf8').split(/\r?\n/); } catch { /* neu */ }
  const left = { ...values };
  lines = lines.map((line) => {
    const mm = line.match(/^\s*(LARP_[A-Z0-9_]+)\s*=/);
    if (mm && mm[1] in left) { const v = left[mm[1]]; delete left[mm[1]]; return `${mm[1]}=${v}`; }
    return line;
  });
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  for (const [k, v] of Object.entries(left)) lines.push(`${k}=${v}`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, lines.join('\r\n') + '\r\n');
  return true;
});
ipcMain.handle('menu:reset', (_e, dir) => {
  const file = settingsFile(dir);
  if (fs.existsSync(file)) fs.renameSync(file, file + '.bak');   // nie löschen, nur beiseitelegen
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
function spawnGame(cmd, args, cwd, then) {
  // stdin leer: ein „pause“ am Ende eines .cmd hält sonst unsichtbar an.
  const p = spawn(cmd, args, { cwd, env: process.env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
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
  const dir = cfg.larpDir || DEFAULTS.larpDir;
  const c = cur(dir);
  const set = readKv(settingsFile(dir));
  const cmd = set.LARP_CONSOLE === 'series-s' ? 'series-s.cmd' : 'series-x.cmd';
  if (!fs.existsSync(path.join(c, cmd))) return { ok: false, msg: M('notInst') };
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
  if (set.LARP_BORDERLESS !== '0') borderless(path.join(c, PKG_EXE));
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

// ------------------------------------------------------------ Releases (git.larpcity.xyz, sonst GitHub, sonst GTA HUB)
const UA = { 'User-Agent': 'LQID-VI-Launcher', Accept: 'application/json' };
const wantPre = () => readCfg().pkgPre === 'on';
// Nur die NVIDIA-Windows-Releases: keine AMD- und Linux-Ausgaben, keine zurückgezogenen; Vorab-/Testversionen nur auf
// Wunsch. Das Paket ist die FULL-Zip (die UPDATE-Zip enthält keine DLSS-Dateien).
function pickReleases(list, src) {
  const pre = wantPre();
  // Gefiltert wird nach Tag und Datei, nicht nach dem Namen: „v1.3.0 - NVIDIA, AMD and Linux“ ist ein gemeinsames
  // Release, dessen NVIDIA-Windows-Datei larp-v1.3.0-windows-FULL.zip heißt.
  return list.filter((x) => !x.draft && (pre || !x.prerelease) && !/withdrawn|zurückgezogen/i.test(x.name || '') && !/-(amd|linux|arc)\b/i.test(x.tag_name || '')).map((x) => {
    const a = (x.assets || []).find((f) => /-windows-FULL\.zip$/i.test(f.name) && !/amd|linux|arc/i.test(f.name) && f.size > 0);
    if (!a) return null;
    // SHA-256: GitHub nennt sie am Anhang; sonst die Release-Notiz (Tabelle „| `datei.zip` | … | `SHA` |“ oder Zeile
    // „datei.zip   SHA“), sonst SHA256SUMS.txt beim Download.
    const row = (x.body || '').split(/\r?\n/).find((l) => l.includes(a.name) && /[0-9a-f]{64}/i.test(l));
    const sha = (a.digest || '').replace(/^sha256:/i, '') || (row ? row.match(/[0-9a-f]{64}/i)[0] : '');
    const sums = (x.assets || []).find((f) => /^sha256(sums)?\.txt$/i.test(f.name));
    return { tag: x.tag_name, name: x.name || x.tag_name, date: x.published_at, url: a.browser_download_url, size: a.size, sha, sums: sums && sums.browser_download_url, file: a.name, host: src.host, notes: String(x.body || '').slice(0, 6000) };
  }).filter(Boolean).sort((p, q) => new Date(q.date) - new Date(p.date));
}
async function releasesFrom(src) {
  const url = src.kind === 'github' ? `${src.api}/releases?per_page=60` : `${src.api}/releases?limit=50`;
  const r = await fetch(url, { headers: src.kind === 'github' ? { ...UA, Accept: 'application/vnd.github+json' } : UA, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${src.host} ${r.status}`);
  return pickReleases(await r.json(), src);
}
// Die Releases, neueste zuerst, und woher sie kamen.
async function releases() {
  let err;
  for (const src of SOURCES) {
    try { return { list: await releasesFrom(src), src }; } catch (e) { err = e; }
  }
  throw err || new Error('offline');
}

// ------------------------------------------------------------ Installieren, Update, vorherige Version
function version(d) {
  try { return JSON.parse(fs.readFileSync(path.join(d, 'lqid-version.json'), 'utf8')); } catch { /* von Hand entpackt */ }
  try { const b = fs.readFileSync(path.join(d, 'BUILD.txt'), 'utf8').split(/\r?\n/).find((l) => l.trim()); if (b) return { tag: '', name: b.trim().slice(0, 80), date: fs.statSync(path.join(d, 'BUILD.txt')).mtime.toISOString() }; } catch { /* keine */ }
  return null;
}
// options.ini: die neue Datei des Pakets, mit den Werten, die schon gesetzt waren (nur Schlüssel, die sie kennt).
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
function moveKeep(from, to, ch) {
  for (const parts of KEEP) {
    const a = path.join(from, ...parts), b = path.join(to, ...parts);
    if (!fs.existsSync(a)) continue;
    try {
      fs.rmSync(b, { recursive: true, force: true });
      fs.mkdirSync(path.dirname(b), { recursive: true });
      fs.renameSync(a, b);
    } catch (e) { send(ch, `! ${parts.join('\\')}: ${e.message}`); }
  }
}
function findPkg(root, depth = 0) {
  if (fs.existsSync(path.join(root, PKG_EXE))) return root;
  if (depth > 2) return '';
  for (const d of fs.readdirSync(root, { withFileTypes: true })) if (d.isDirectory()) { const f = findPkg(path.join(root, d.name), depth + 1); if (f) return f; }
  return '';
}
// `local`: eine selbst geladene Zip – ohne Prüfsumme der Quelle; ihre eigene SHA-256 steht danach im Protokoll.
async function install(dir, ch, local) {
  let rel, buf;
  if (local) {
    const base = path.basename(local);
    rel = { tag: (base.match(/v?(\d+(?:\.\d+){1,3}(?:-[\w.]+)?)/) || [])[0] || base.replace(/\.zip$/i, ''), name: base, date: fs.statSync(local).mtime.toISOString() };
    send(ch, `▸ ${M('local', { f: base })}`);
    buf = fs.readFileSync(local);
  } else {
    const { list, src } = await releases();
    if (src.mirror) send(ch, `! ${M('viaMirror', { h: src.host })}`);
    rel = list[0];
    if (!rel) { send(ch, `✗ ${M('noRel')}`); return false; }
    send(ch, `▸ ${M('dl', { tag: rel.tag, mb: (rel.size / 1048576).toFixed(1), host: rel.host })}`);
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
  const pkg = findPkg(path.join(tmp, 'x'));
  if (!pkg) { send(ch, '✗ bin\\larp.exe fehlt im Paket'); return false; }
  const c = cur(dir), p = prevDir(dir);
  if (fs.existsSync(c)) {
    send(ch, `▸ ${M('move')}`);
    moveKeep(c, pkg, ch);
    mergeIni(path.join(c, 'options.ini'), path.join(pkg, 'options.ini'));
    fs.rmSync(p, { recursive: true, force: true });
    fs.renameSync(c, p);
  }
  fs.renameSync(pkg, c);
  fs.writeFileSync(path.join(c, 'lqid-version.json'), JSON.stringify({ tag: rel.tag, name: rel.name, date: rel.date, sha256: got, installedAt: new Date().toISOString() }, null, 2));
  fs.rmSync(tmp, { recursive: true, force: true });
  send(ch, `✓ ${M('instDone', { tag: rel.tag })}`);
  return true;
}
async function check(dir) {
  if (!fs.existsSync(path.join(cur(dir), PKG_EXE))) return { ok: false, msg: M('notInst') };
  const v = version(cur(dir)) || {};
  let list, src;
  try { ({ list, src } = await releases()); } catch { return { ok: false, msg: M('offline'), hash: v.tag || '–', date: v.date, subject: v.name || '' }; }
  // Derselbe Name neu hochgeladen (andere SHA-256, z. B. ein reparierter Build) zählt als Update.
  const reup = (x) => x.tag === v.tag && x.sha && v.sha256 && x.sha.toLowerCase() !== v.sha256.toLowerCase();
  // Kennt die Quelle die installierte Version gar nicht (sie kam von woanders, z. B. larp-amd, oder aus einer Zip mit
  // anderem Namen), ist ihre neueste das Update – egal welches Datum älter ist. Eine Spiegel-Quelle (GTA HUB), die
  // hinterherhinkt, bietet nichts Älteres an.
  const known = list.some((x) => x.tag === v.tag);
  const newer = !v.tag ? list.slice(0, 1)
    : !known && !src.mirror ? list.slice(0, 1)
      : list.filter((x) => reup(x) || (x.tag !== v.tag && new Date(x.date) > new Date(v.date || 0)));
  return { ok: true, source: { id: src.id, host: src.host, web: src.web, mirror: !!src.mirror }, hash: v.tag || v.name || '?', date: v.date, subject: v.name || '',
    behind: newer.length, log: newer.map((x) => ({ hash: x.tag, date: x.date, subject: x.name, notes: x.notes || '' })) };
}
ipcMain.handle('upd:check', (_e, dir) => check(dir));
ipcMain.handle('upd:run', async (_e, dir) => {
  if (game || (await larpRunning())) return { ok: false, msg: M('stillRun') };
  updating = true;
  try {
    const ok = await install(dir, 'upd:log').catch((e) => { send('upd:log', String(e)); return false; });
    return ok ? { ok: true, msg: M('done') } : { ok: false, msg: M('instFail') };
  } finally { updating = false; }
});
ipcMain.handle('upd:history', (_e, dir) => {
  const v = version(prevDir(dir));
  return v && fs.existsSync(path.join(prevDir(dir), PKG_EXE)) ? [{ hash: v.tag || '?', date: v.date, subject: v.name || '' }] : [];
});
ipcMain.handle('upd:rollback', async (_e, dir) => {
  if (game || (await larpRunning())) return { ok: false, msg: M('stillRun') };
  const c = cur(dir), p = prevDir(dir), swap = path.join(dir, 'swap.tmp');
  if (!fs.existsSync(path.join(p, PKG_EXE))) return { ok: false, msg: M('noPrev') };
  try {
    moveKeep(c, p, 'upd:log');
    fs.rmSync(swap, { recursive: true, force: true });
    fs.renameSync(c, swap); fs.renameSync(p, c); fs.renameSync(swap, p);
    const v = version(c) || {};
    return { ok: true, msg: M('rbDone', { h: v.tag || v.name || '' }) };
  } catch (e) { send('upd:log', String(e)); return { ok: false, msg: M('rbFail') }; }
});

// Einrichten: Paket laden (falls noch keins da), Spielordner eintragen, auf NVIDIA einmal den Shader-Heap im Treiber
// heben (larp.exe nv-profile --mb 2048, als Admin – laut LarpCity gegen einen häufigen Absturz).
ipcMain.handle('inst:check', (_e, dir) => {
  const has = fs.existsSync(path.join(cur(dir), PKG_EXE));
  return { pkg: has, setup: has && fs.existsSync(path.join(dir, '.lqid-larp-configured')) && fs.existsSync(path.join(cur(dir), 'game-dir.txt')) };
});
ipcMain.handle('inst:run', async (_e, dir, gameExe) => {
  if (game || updating) return { ok: false, msg: M('stillRun') };
  updating = true;
  try {
    if (!fs.existsSync(path.join(cur(dir), PKG_EXE))) {
      send('inst:step', { id: 'pkg', state: 'run' });
      const ok = await install(dir, 'inst:log').catch((e) => { send('inst:log', String(e)); return false; });
      send('inst:step', { id: 'pkg', state: ok ? 'ok' : 'err' });
      if (!ok) return { ok: false, msg: M('instFail') };
    } else send('inst:step', { id: 'pkg', state: 'ok' });
    send('inst:step', { id: 'setup', state: 'run' });
    const gd = gameExe && fs.existsSync(gameExe) ? path.dirname(gameExe) : '';
    let c = 0;
    if (gd) {
      const r = await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(cur(dir), 'bin', 'configure.ps1'), '-GameDir', gd]);
      c = r.code; send('inst:log', r.code === 0 ? `✓ ${M('gameDir', { d: gd })}` : (r.err || r.out));
    } else if (!fs.existsSync(path.join(cur(dir), 'game-dir.txt'))) {
      // Ohne bekannten Spielordner fragt LarpCitys configure.cmd selbst – in einem eigenen Fenster.
      c = await new Promise((resolve) => {
        const p = spawn('cmd.exe', ['/d', '/c', 'start', '"LarpCity – configure"', '/wait', 'cmd.exe', '/d', '/c', 'configure.cmd'], { cwd: cur(dir), windowsVerbatimArguments: true, windowsHide: false });
        p.on('error', () => resolve(1)); p.on('exit', (code) => resolve(code ?? 1));
      });
    }
    if (c === 0 && /nvidia/i.test((await run('powershell.exe', ['-NoProfile', '-Command', '(Get-CimInstance Win32_VideoController).Name -join ";"'])).out)) {
      send('inst:log', `▸ ${M('nv')}`);
      const exe = path.join(cur(dir), PKG_EXE);
      const r = await run('powershell.exe', ['-NoProfile', '-Command', `try { $p = Start-Process -FilePath ${psq(exe)} -ArgumentList 'nv-profile','--mb','2048' -Verb RunAs -Wait -PassThru; exit $p.ExitCode } catch { exit 1 }`]);
      send('inst:log', r.code === 0 ? '✓ nv-profile' : `! ${M('nvFail')}`);
    }
    if (c === 0) fs.writeFileSync(path.join(dir, '.lqid-larp-configured'), new Date().toISOString());
    send('inst:step', { id: 'setup', state: c === 0 ? 'ok' : 'err' });
    return c === 0 ? { ok: true, msg: M('iDone') } : { ok: false, msg: M('fail') };
  } finally { updating = false; }
});
ipcMain.handle('inst:zip', async (_e, dir) => {
  if (game || updating) return { ok: false, msg: M('stillRun') };
  const pick = await dialog.showOpenDialog(win, { filters: [{ name: 'Zip', extensions: ['zip'] }], properties: ['openFile'] });
  if (pick.canceled || !pick.filePaths[0]) return { ok: false, cancel: true };
  updating = true;
  try {
    const ok = await install(dir, 'inst:log', pick.filePaths[0]).catch((e) => { send('inst:log', String(e)); return false; });
    return ok ? { ok: true, msg: M('instDone', { tag: path.basename(pick.filePaths[0]) }) } : { ok: false, msg: M('instFail') };
  } finally { updating = false; }
});

module.exports = { pickReleases, check, install, SOURCES, NAME };
