// LQID VI Launcher – Hauptprozess
const { app, BrowserWindow, ipcMain, dialog, shell, nativeImage, screen } = require('electron');
const { spawn, execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const LOCAL = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
const CFG_DIR = path.join(LOCAL, 'LqidVictoryLauncher');
const CFG_FILE = path.join(CFG_DIR, 'launcher.json');
const VICTORY_LOGS = path.join(LOCAL, 'victory', 'logs');
// Paket-Projekte: fertige Pakete (series-x.cmd / series-s.cmd starten, configure.cmd richtet ein, F10 im Spiel), die der
// Launcher aus den Releases lädt (SHA-256 geprüft) nach <Ordner>\current; die Vorversion bleibt in <Ordner>\previous,
// data\, cache\ und die DLSS/Streamline/FSR-Dateien ziehen mit um.
//  · CNF  – git.gtahub.st/recklessfish/CNF-Larp (larp.zip)
//  · GIMZZY – GIMZZYs larp 2.0.0 (teilt es selbst nur als Zip auf seinem Fluxer-Server, ohne Git-Heimat). Geladen wird
//           die Kopie, die XSEmu (github.com/zortos293/XSEmu, runners/catalog.json: Version, Adresse, SHA-256) bereitstellt –
//           dieselben Dateien ohne zwei fremde Mods, die ohne Lizenz beilagen. Start direkt über larp.exe wie bei XSEmu.
//  · LarpCity – github.com/larpcity/larp (früher gamingwithhomie/larp, das Original-larp; jetzt „LarpCity“): die
//           NVIDIA-Windows-Releases, larp-vX-windows-FULL.zip; Fahren mit der Tastatur über controls.ini (keyboard_driving).
//           Projekt-Kennung bleibt „larp“ (Ordner C:\Dev\larp, Einstellungen, Spielstände).
const CNF_API = 'https://git.gtahub.st/api/v1/repos/recklessfish/CNF-Larp';
const LARP_API = 'https://api.github.com/repos/larpcity/larp';
const XSEMU_CATALOG = 'https://raw.githubusercontent.com/zortos293/XSEmu/main/runners/catalog.json';
const PKG = {
  cnf: { name: 'CNF', dirKey: 'cnfDir', def: 'C:\\Dev\\CNF', pre: 'CNF', host: 'GTA HUB' },
  larp: { name: 'LarpCity', dirKey: 'larpDir', def: 'C:\\Dev\\larp', pre: 'LARP', host: 'GitHub' },
  gimzzy: { name: 'GIMZZY', dirKey: 'gimzzyDir', def: 'C:\\Dev\\GIMZZY', pre: 'GIMZZY', host: 'XSEmu' },
};
function pkgOf(dir) {
  if (!dir) return '';
  for (const id of Object.keys(PKG)) if (fs.existsSync(path.join(dir, `.lqid-${id}`))) return id;
  if (!fs.existsSync(path.join(dir, 'current', 'series-x.cmd'))) return '';
  try { if (/larp-amd|LarpCity/i.test(fs.readFileSync(path.join(dir, 'current', 'BUILD.txt'), 'utf8'))) return 'larp'; } catch { /* kein BUILD.txt */ }
  return /\\larp$/i.test(dir) ? 'larp' : 'cnf';
}
const isPkg = (dir) => !!pkgOf(dir);
// Jedes Paket hat bin\larp.exe; CNF und larp zusätzlich series-x.cmd, GIMZZY startet der Launcher direkt.
const PKG_EXE = path.join('bin', 'larp.exe');
const cnfCur = (dir) => path.join(dir, 'current');
const cnfPrev = (dir) => path.join(dir, 'previous');
const projDir = (cfg) => (PKG[cfg.project] ? cfg[PKG[cfg.project].dirKey] || PKG[cfg.project].def : cfg.victoryDir);
function cnfVersion(d) {
  try { return JSON.parse(fs.readFileSync(path.join(d, 'lqid-version.json'), 'utf8')); } catch { /* von Hand entpackt */ }
  try { const b = fs.readFileSync(path.join(d, 'BUILD.txt'), 'utf8').split(/\r?\n/).find((l) => l.trim()); if (b) return { tag: '', name: b.trim().slice(0, 80), date: fs.statSync(path.join(d, 'BUILD.txt')).mtime.toISOString() }; } catch { /* keine */ }
  return null;
}
const WIN_FILE = path.join(CFG_DIR, 'window.json');

// Fenstergröße: zuletzt benutzte Größe/Position, sonst volle Bildschirmhöhe und knapp halbe Breite.
function windowBounds() {
  const wa = screen.getPrimaryDisplay().workArea;
  try {
    const b = JSON.parse(fs.readFileSync(WIN_FILE, 'utf8'));
    const d = screen.getDisplayMatching(b).workArea;
    const inside = b.x >= d.x - 20 && b.y >= d.y - 20 && b.x + b.width <= d.x + d.width + 20 && b.y + b.height <= d.y + d.height + 20;
    if (inside && b.width >= 900 && b.height >= 600) return { ...b, max: !!b.max };
  } catch { /* erster Start */ }
  const width = Math.max(1060, Math.min(wa.width, Math.round(wa.width * 0.48)));
  const height = wa.height;
  return { x: wa.x + Math.round((wa.width - width) / 2), y: wa.y, width, height, max: false };
}
function saveBounds() {
  if (!win || win.isDestroyed() || win.isMinimized()) return;
  try {
    fs.mkdirSync(CFG_DIR, { recursive: true });
    fs.writeFileSync(WIN_FILE, JSON.stringify({ ...(win.isMaximized() ? win.getNormalBounds() : win.getBounds()), max: win.isMaximized() }));
  } catch { /* egal */ }
}

// Wo der Launcher liegt (portable .exe: ihr echter Ordner, nicht der entpackte Temp-Ordner).
const EXE_FILE = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
const EXE_DIR = path.dirname(EXE_FILE);
// Victory-Ordner: der Ordner des Launchers, wenn er in Victory liegt – sonst der Standard des Installers.
const isVictory = (d) => fs.existsSync(path.join(d, '.victory-root')) || fs.existsSync(path.join(d, '.darner-root'));
// Darner (codeberg.org/TrustNo1-Coder/Darner) ist Victory unter neuem Namen: gleiches F1-Menü, gleiche Skripte,
// nur DARNER_ statt VICTORY_, darner.exe, crates/darner-*. Der Launcher nimmt intern weiter die VICTORY_-Namen und
// übersetzt beim Lesen/Schreiben der Einstellungen und beim Start.
const isDarner = (d) => !!d && fs.existsSync(path.join(d, '.darner-root'));
const DARNER_URL = 'https://git.gtahub.st/TrustNo1/Darner.git';   // seit 03.12.2026 (vorher Codeberg, dann Codefloe)
const DARNER_LOGS = path.join(LOCAL, 'darner', 'logs');
// Startskript: seit 05.12.2026 heißt Darners Starter mit -Exe/-Preload/-More scripts\build-darner.ps1
// (play-nvidia.ps1 ist dort nur noch ein Ein-Klick-Starter mit festen Modi). Vorher und bei Victory: play-nvidia.ps1.
function playScript(dir) {
  const b = path.join(dir, 'scripts', 'build-darner.ps1');
  return isDarner(dir) && fs.existsSync(b) ? b : path.join(dir, 'scripts', 'play-nvidia.ps1');
}
function fl(d) {
  return isDarner(d)
    ? { name: 'darner', P: 'DARNER', exe: 'darner.exe', crate: 'darner', settings: 'darner-settings.txt', home: path.join(LOCAL, 'darner'), logs: DARNER_LOGS }
    : { name: 'victory', P: 'VICTORY', exe: 'victory.exe', crate: 'victory', settings: 'victory-settings.txt', home: path.join(LOCAL, 'victory'), logs: VICTORY_LOGS };
}
const toV = (k) => k.replace(/^DARNER_/, 'VICTORY_');   // Darner → interne Namen
const toD = (dir, k) => (isDarner(dir) ? k.replace(/^VICTORY_/, 'DARNER_') : k);
const DEFAULTS = {
  victoryDir: isVictory(EXE_DIR) ? EXE_DIR : 'C:\\Dev\\VIctory-NVIDIA',
  gameExe: '',
  console: 'x', res: '1440', dlss: 'quality', frameGenX: 2, fgType: 'dlss', fps: 0,
  fullscreen: true, preload: false, ignoreF1: false,
};

let win = null;
let game = null;        // laufender Spielprozess (PowerShell + victory.exe)
let updating = false;
let LANG = 'de';
const MSG = {
  running:   ['Das Spiel läuft bereits.', 'The game is already running.'],
  updFirst:  ['Erst das Update abschließen.', 'Finish the update first.'],
  outside:   ['Das Spiel läuft schon (außerhalb des Launchers).', 'The game is already running (outside the launcher).'],
  noScript:  ['scripts\\play-nvidia.ps1 nicht im Victory-Ordner gefunden.', 'scripts\\play-nvidia.ps1 not found in the Victory folder.'],
  noGame:    ['Spiel-EXE nicht gefunden.', 'Game EXE not found.'],
  noGit:     ['Kein Git-Ordner', 'Not a Git folder'],
  offline:   ['Keine Verbindung zu GitHub', 'No connection to GitHub'],
  stillRun:  ['Das Spiel läuft noch – bitte zuerst schließen.', 'The game is still running – please close it first.'],
  dl:        ['Update herunterladen', 'Downloading update'],
  build:     ['Victory neu bauen', 'Rebuilding Victory'],
  done:      ['Victory ist aktuell.', 'Victory is up to date.'],
  fail:      ['Update nicht abgeschlossen – siehe Protokoll.', 'Update not completed – see the log.'],
  images:    ['Bilder', 'Images'],
  switch:    ['Auf die gewählte Quelle umstellen', 'Switching to the chosen source'],
  saveLocal: ['Eigene Änderungen gesichert (lqid-local.patch)', 'Own changes saved (lqid-local.patch)'],
  applyLocal:['Eigene Änderungen wieder einspielen', 'Re-applying own changes'],
  applyFail: ['Eigene Änderungen passen nicht zum Update – sie liegen in lqid-local.patch', 'Own changes do not fit the update – they are kept in lqid-local.patch'],
  built:     ['Victory ist neu gebaut.', 'Victory has been rebuilt.'],
  rbSave:    ['Aktuellen Stand sichern', 'Saving the current state'],
  rbGo:      ['Zurück zu Version {h}', 'Back to version {h}'],
  rbDone:    ['Victory ist wieder auf Version {h}.', 'Victory is back on version {h}.'],
  rbFail:    ['Zurück zur alten Version fehlgeschlagen.', 'Going back to the old version failed.'],
  selfDl:    ['Launcher-Update wird geladen …', 'Downloading launcher update …'],
  selfBad:   ['Launcher-Update unvollständig geladen – bitte später erneut.', 'Launcher update incomplete – please try again later.'],
  selfNone:  ['Kein Launcher-Update gefunden.', 'No launcher update found.'],
  restart:   ['Victory startet neu (aus dem F1-Menü) …', 'Victory restarts (from the F1 menu) …'],
  autoBuild: ['Victory-Code ist neuer als das Programm – wird vor dem Start neu gebaut (einmalig ein paar Minuten) …', 'Victory code is newer than the program – rebuilding before the start (a few minutes, once) …'],
  autoFail:  ['Neu bauen fehlgeschlagen – Start abgebrochen. Details stehen oben in der Konsole.', 'Rebuild failed – start cancelled. Details are in the console above.'],
  iGit:      ['Git installieren', 'Installing Git'],
  iVc:       ['Visual Studio Build Tools installieren (dauert länger, evtl. Windows-Abfrage bestätigen)', 'Installing Visual Studio Build Tools (takes a while, confirm the Windows prompt if asked)'],
  iRust:     ['Rust installieren', 'Installing Rust'],
  iClone:    ['Victory herunterladen', 'Downloading Victory'],
  iPatch:    ['LQID-Anpassungen einspielen', 'Applying LQID changes'],
  lqidThere: ['LQID-Anpassungen (Maus, Ducken, Fahrmodus) sind drin', 'LQID changes (mouse, crouch, driving) are in'],
  lqidAdd:   ['LQID-Anpassungen (Maus, Ducken, Fahrmodus) einspielen', 'Applying LQID changes (mouse, crouch, driving)'],
  lqidNone:  ['LQID-Anpassungen passen nicht zu diesem Victory-Stand', 'LQID changes do not fit this Victory state'],
  noCnf: ['{n} ist noch nicht installiert – unter „{n} installieren“ einrichten.', '{n} is not installed yet – set it up under “Install {n}”.'],
  cnfNone:   ['noch nicht installiert', 'not installed yet'],
  cnfBorderless:['Randloses Vollbild: das Spielfenster wird über den ganzen Bildschirm gelegt', 'Borderless fullscreen: the game window is laid over the whole screen'],
  larpGame:  ['Spielordner eingetragen: {d}', 'Game folder set: {d}'],
  larpNv:    ['NVIDIA: Shader-Heap im Treiber setzen (larp.exe nv-profile, einmal – Windows fragt nach Admin-Rechten) …', 'NVIDIA: setting the shader heap in the driver (larp.exe nv-profile, once – Windows asks for admin rights) …'],
  larpNvFail:['Treiber-Einstellung nicht gesetzt (abgelehnt?) – später erneut über „Prüfen & reparieren“.', 'Driver setting not set (declined?) – retry later via “Check & repair”.'],
  savesCopied:['Spielstände von {from} übernommen (vorherige gesichert in {bak}).', 'Saves taken over from {from} (previous ones backed up in {bak}).'],
  savesNone: ['{from} hat keine Spielstände.', '{from} has no saves.'],
  savesSame: ['Quelle und Ziel sind gleich.', 'Source and target are the same.'],
  pkgLocal:  ['{n} aus eigener Datei installieren: {f}', 'Installing {n} from your own file: {f}'],
  cnfOffline: ['Keine Verbindung zu {host} ({n}-Releases)', 'No connection to {host} ({n} releases)'],
  cnfDl: ['{n} {tag} herunterladen ({mb} MB) …', 'Downloading {n} {tag} ({mb} MB) …'],
  cnfSha:    ['Prüfsumme stimmt (SHA-256 wie in der Release-Notiz).', 'Checksum matches (SHA-256 as in the release notes).'],
  cnfShaBad: ['Prüfsumme stimmt NICHT mit der Release-Notiz überein – abgebrochen, nichts geändert.', 'Checksum does NOT match the release notes – stopped, nothing changed.'],
  cnfNoSha:  ['Die Release-Notiz nennt keine Prüfsumme – Datei ungeprüft.', 'The release notes give no checksum – file unchecked.'],
  cnfUnpack: ['Entpacken …', 'Unpacking …'],
  cnfMove:   ['Spielstände, Shader-Cache und DLSS/FSR-Dateien übernehmen …', 'Carrying over saves, shader cache and DLSS/FSR files …'],
  cnfDone: ['{n} {tag} ist installiert.', '{n} {tag} is installed.'],
  cnfFail: ['{n} konnte nicht installiert werden – siehe Protokoll.', '{n} could not be installed – see the log.'],
  cnfNoRel: ['Kein {n}-Release mit Paket gefunden.', 'No {n} release with a package found.'],
  cnfSetup: ['Einrichtung von {n} öffnet sich in einem eigenen Fenster – dort Spielordner, Größe und Downloads bestätigen.', '{n} setup opens in its own window – confirm the game folder, size and downloads there.'],
  cnfNoPrev: ['Keine vorherige {n}-Version vorhanden.', 'No previous {n} version there.'],
  cnfNoBuild: ['{n} kommt fertig gebaut – nichts zu bauen.', '{n} comes prebuilt – nothing to build.'],
  lqidSkip:  ['Update installiert – die LQID-Extras (Fahrmodus G, Mausrad, FAHREN/LAUFEN) passen noch nicht dazu. Die Maus geht trotzdem (offizielle Steuerung); die Extras kommen mit dem nächsten Launcher-Update.', 'Update installed – the LQID extras (driving mode G, mouse wheel, DRIVE/WALK) do not fit it yet. The mouse still works (official controls); the extras return with the next launcher update.'],
  lqidBack:  ['Update rückgängig gemacht: ohne passende Maus-Anpassungen würde die Maus nicht mehr gehen. Nimm das Original oder warte auf ein Launcher-Update.', 'Update undone: without matching mouse changes the mouse would stop working. Use the original or wait for a launcher update.'],
  iPatchThere:['LQID-Anpassungen sind schon drin', 'LQID changes are already in'],
  iPatchFail:['LQID-Anpassungen passen nicht zu dieser Victory-Version – Victory läuft trotzdem, nur ohne Maus-Extras', 'LQID changes do not fit this Victory version – Victory still runs, without the mouse extras'],
  iDlss:     ['NVIDIA-Dateien für DLSS und Frame Generation holen (ca. 70 MB)', 'Fetching NVIDIA files for DLSS and frame generation (about 70 MB)'],
  iDlssFail: ['NVIDIA-Dateien fehlen – Victory läuft ohne DLSS', 'NVIDIA files missing – Victory runs without DLSS'],
  iFailGit:  ['Git konnte nicht installiert werden.', 'Git could not be installed.'],
  iFailVc:   ['Build Tools konnten nicht installiert werden.', 'Build Tools could not be installed.'],
  iFailRust: ['Rust konnte nicht installiert werden.', 'Rust could not be installed.'],
  iDirBusy:  ['Der Zielordner ist nicht leer und ist kein Victory-Ordner.', 'The target folder is not empty and is not a Victory folder.'],
  iFailClone:['Victory konnte nicht heruntergeladen werden.', 'Victory could not be downloaded.'],
  iDone:     ['Victory ist installiert.', 'Victory is installed.'],
};
const M = (k, v = {}) => MSG[k][LANG === 'en' ? 1 : 0].replace(/\{(\w+)\}/g, (_, n) => (n in v ? v[n] : `{${n}}`));

function send(ch, data) { if (win && !win.isDestroyed()) win.webContents.send(ch, data); }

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

// ------------------------------------------------------------ Fenster
ipcMain.on('lang', (_e, l) => { LANG = l === 'en' ? 'en' : 'de'; });
ipcMain.on('win:min', () => win.minimize());
ipcMain.on('win:max', () => (win.isMaximized() ? win.unmaximize() : win.maximize()));
ipcMain.on('win:close', () => { saveBounds(); app.quit(); });
ipcMain.on('win:progress', (_e, v) => { if (win) win.setProgressBar(v < 0 ? -1 : v, { mode: v === 2 ? 'indeterminate' : 'normal' }); });

// ------------------------------------------------------------ Einstellungen
ipcMain.handle('cfg:load', () => {
  try { return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')) }; } catch { return { ...DEFAULTS }; }
});
ipcMain.handle('cfg:save', (_e, cfg) => {
  fs.mkdirSync(CFG_DIR, { recursive: true });
  fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2));
  return true;
});

// ------------------------------------------------------------ System
// Public repos only: git must never open the GitHub login window (deleted or private forks answer 401).
Object.assign(process.env, { GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', GIT_ASKPASS: '', SSH_ASKPASS: '' });
const GIT_NOAUTH = ['-c', 'credential.helper=', '-c', 'core.askPass='];
const gitArgs = (cmd, args) => (cmd === 'git' ? [...GIT_NOAUTH, ...args] : args);
function run(cmd, args, opts = {}) {
  args = gitArgs(cmd, args);
  return new Promise((resolve) => {
    execFile(cmd, args, { windowsHide: true, encoding: 'utf8', maxBuffer: 8 << 20, ...opts }, (err, stdout, stderr) =>
      resolve({ code: err ? (err.code ?? 1) : 0, out: (stdout || '').trim(), err: (stderr || '').trim() }));
  });
}
ipcMain.handle('sys:hags', async () => {
  const r = await run('reg', ['query', 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers', '/v', 'HwSchMode']);
  return /HwSchMode\s+REG_DWORD\s+0x2\b/i.test(r.out);
});
ipcMain.handle('sys:check', (_e, cfg) => {
  if (PKG[cfg.project]) {
    const cur = cnfCur(projDir(cfg));
    return { victory: fs.existsSync(path.join(cur, PKG_EXE)), game: fs.existsSync(cfg.gameExe),
      dlssFiles: fs.existsSync(path.join(cur, 'bin', 'dlss')) || fs.existsSync(path.join(cur, 'bin', 'fsr')), built: fs.existsSync(path.join(cur, 'bin', 'larp.exe')) };
  }
  return {
    victory: fs.existsSync(playScript(cfg.victoryDir)),
    game: fs.existsSync(cfg.gameExe),
    dlssFiles: fs.existsSync(path.join(cfg.victoryDir, 'nvidia-sdk', 'Streamline', 'bin', 'x64', 'sl.interposer.dll')),
    built: fs.existsSync(path.join(cfg.victoryDir, 'target', 'release', fl(cfg.victoryDir).exe)),
  };
});
// Banner-Bild in den eigenen Ordner kopieren, damit es bleibt, auch wenn das Original gelöscht wird.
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
ipcMain.handle('sys:fingerprint', async (_e, repo) => {
  // Nur was den Shader-Cache ungültig macht (crates/victory-gpu/build.rs → VICTORY_TRANSLATOR):
  // der Übersetzer, shader_cache.rs, Cargo.lock und die Rust-Version. Andere Updates behalten den Cache.
  const TRANSLATOR = isDarner(repo) ? ['crates/darner-shader', 'crates/darner-gpu/src/shader_cache.rs', 'Cargo.lock', 'rust-toolchain.toml']
    : ['crates/victory-shader', 'crates/victory-gpu/src/shader_cache.rs', 'Cargo.lock', 'rust-toolchain.toml'];
  const head = (await run('git', ['-C', repo, 'log', '-1', '--format=%h', '--', ...TRANSLATOR])).out || '';
  let driver = (await run('nvidia-smi', ['--query-gpu=driver_version', '--format=csv,noheader'])).out.split(/\r?\n/)[0].trim();
  if (!driver) {
    const r = await run('powershell.exe', ['-NoProfile', '-Command', "(Get-CimInstance Win32_VideoController | Where-Object Name -like '*NVIDIA*' | Select-Object -First 1).DriverVersion"]);
    driver = r.out.trim();
  }
  return { victory: head, driver };
});
// ------------------------------------------------------------ F1-Menü-Datei (gemeinsam mit Victory)
const menuFile = (dir) => {
  const id = pkgOf(dir) || (/\\larp$/i.test(dir || '') ? 'larp' : /\\CNF$/i.test(dir || '') ? 'cnf' : /\\GIMZZY$/i.test(dir || '') ? 'gimzzy' : '');
  return id ? path.join(dir, `lqid-${id}-settings.txt`) : path.join(dir, fl(dir).settings);
};
const hasMnk = (dir) => fs.existsSync(path.join(dir, 'crates', `${fl(dir).crate}-hle`, 'src', 'modules', 'mnk.rs'));
ipcMain.handle('sys:mnk', (_e, dir) => hasMnk(dir));
ipcMain.handle('menu:read', (_e, dir) => {
  const out = {};
  try {
    for (const line of fs.readFileSync(menuFile(dir), 'utf8').split(/\r?\n/)) {
      const mm = line.match(/^\s*((?:VICTORY|DARNER|CNF|LARP|GIMZZY)_[A-Z0-9_]+)\s*=(.*)$/);
      if (mm) out[toV(mm[1])] = mm[2].trim();
    }
  } catch { /* noch keine Datei */ }
  return out;
});
ipcMain.handle('menu:write', (_e, { dir, values }) => {
  const file = menuFile(dir);
  let lines = [];
  try { lines = fs.readFileSync(file, 'utf8').split(/\r?\n/); } catch { /* neu */ }
  const left = Object.fromEntries(Object.entries(values).map(([k, v]) => [toD(dir, k), v]));
  lines = lines.map((line) => {
    const mm = line.match(/^\s*((?:VICTORY|DARNER|CNF|LARP|GIMZZY)_[A-Z0-9_]+)\s*=/);
    if (mm && mm[1] in left) { const v = left[mm[1]]; delete left[mm[1]]; return `${mm[1]}=${v}`; }
    return line;
  });
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  for (const [k, v] of Object.entries(left)) lines.push(`${k}=${v}`);
  fs.writeFileSync(file, lines.join('\r\n') + '\r\n');
  return true;
});
ipcMain.handle('menu:reset', (_e, dir) => {
  const file = menuFile(dir);
  if (fs.existsSync(file)) fs.renameSync(file, file + '.bak');   // nie löschen, nur beiseitelegen
  return true;
});

ipcMain.on('sys:graphics', () => shell.openExternal('ms-settings:display-advancedgraphics'));
ipcMain.on('sys:logs', (_e, project, dir) => { const d = pkgOf(dir) === 'gimzzy' && fs.existsSync(path.join(cnfCur(dir), 'bin', 'launch.ps1')) ? path.join(GIMZZY_HOME, 'logs') : isPkg(dir) ? path.join(cnfCur(dir), 'logs') : fl(dir || '').logs; fs.mkdirSync(d, { recursive: true }); shell.openPath(d); });
ipcMain.on('sys:folder', (_e, p) => shell.openPath(p));
ipcMain.handle('dlg:pick', async (_e, { kind, current }) => {
  const r = kind === 'file'
    ? await dialog.showOpenDialog(win, { defaultPath: current, filters: [{ name: 'GTA VI', extensions: ['exe'] }], properties: ['openFile'] })
    : kind === 'image'
      ? await dialog.showOpenDialog(win, { defaultPath: current || undefined, filters: [{ name: M('images'), extensions: ['jpg', 'jpeg', 'png', 'webp'] }], properties: ['openFile'] })
      : await dialog.showOpenDialog(win, { defaultPath: current, properties: ['openDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});

async function victoryRunning() {
  const r = await run('tasklist', ['/NH', '/FO', 'CSV']);
  return /"(victory|darner|larp)\.exe"/i.test(r.out);
}

// ------------------------------------------------------------ Spielen
function ps(file, args, cwd, env) {
  return spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', file, ...args], { cwd, windowsHide: true, env: env || process.env });
}
// Offizielle Maus+Tastatur (F1 „MOUSE AND KEYBOARD“): Victory schaltet sie nur ein, wenn VICTORY_MNK_BINDINGS auf
// eine bindings.ini zeigt. play-foxhound.ps1 löscht alle VICTORY_*-Umgebungsvariablen und nimmt nur, was in
// victory-settings.txt steht – deshalb kommt der Pfad dort hinein (auch für Neustarts aus dem F1-Menü).
// Aus: Pfad wieder leeren, sonst bliebe die Steuerung trotzdem an.
function syncMnk(dir) {
  if (isDarner(dir)) return;   // Darners play-nvidia.ps1 richtet Maus+Tastatur selbst ein (bindings.ini in %LOCALAPPDATA%\darner)
  try {
    const file = menuFile(dir);
    const menu = fs.readFileSync(file, 'utf8');
    const on = /^\s*VICTORY_MNK\s*=\s*1\s*$/m.test(menu);
    const cur = (menu.match(/^\s*VICTORY_MNK_BINDINGS\s*=(.*)$/m) || [])[1]?.trim() || '';
    let want = '';
    if (on) {
      const home = path.join(process.env.LOCALAPPDATA || os.homedir(), 'victory');
      want = path.join(home, 'bindings.ini');
      const def = path.join(dir, 'bindings.ini');
      if (!fs.existsSync(want) && fs.existsSync(def)) { fs.mkdirSync(home, { recursive: true }); fs.copyFileSync(def, want); }
      if (!fs.existsSync(want)) want = '';
    }
    if (cur === want) return;
    const lines = menu.split(/\r?\n/).filter((l) => !/^\s*VICTORY_MNK_BINDINGS\s*=/.test(l));
    while (lines.length && lines[lines.length - 1] === '') lines.pop();
    lines.push(`VICTORY_MNK_BINDINGS=${want}`);
    fs.writeFileSync(file, lines.join('\r\n') + '\r\n');
  } catch { /* noch keine Einstellungen */ }
}
function pipeLines(stream, ch) {
  let buf = '';
  stream.setEncoding('utf8');
  stream.on('data', (d) => {
    buf += d; const lines = buf.split(/\r?\n/); buf = lines.pop();
    for (let l of lines) { l = l.replace(/\x1b\[[0-9;]*[A-Za-z]/g, ''); if (l.trim()) send(ch, l); }
  });
}


// Muss Victory neu gebaut werden? Ja, wenn irgendeine Quelldatei (oder Cargo.lock) neuer ist als victory.exe –
// z. B. nach eingespielten LQID-Anpassungen oder einem Update ohne Build.
function newestSource(dir) {
  let newest = 0;
  const walk = (d, depth) => {
    let list = [];
    try { list = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      if (e.name === 'target' || e.name.startsWith('.')) continue;
      const f = path.join(d, e.name);
      if (e.isDirectory()) { if (depth < 8) walk(f, depth + 1); }
      else if (/\.(rs|toml|ini|hlsl|wgsl)$/.test(e.name) || e.name === 'Cargo.lock') {
        try { newest = Math.max(newest, fs.statSync(f).mtimeMs); } catch { /* weg */ }
      }
    }
  };
  for (const sub of ['crates', 'apps', 'xtask']) walk(path.join(dir, sub), 0);
  for (const f of ['Cargo.toml', 'Cargo.lock', 'rust-toolchain.toml']) { try { newest = Math.max(newest, fs.statSync(path.join(dir, f)).mtimeMs); } catch { /* fehlt */ } }
  return newest;
}
function needsBuild(dir) {
  const exe = path.join(dir, 'target', 'release', fl(dir).exe);
  try { return newestSource(dir) > fs.statSync(exe).mtimeMs + 1000; } catch { return true; }
}
function cargoBuild(dir, ch) {
  return new Promise((resolve) => {
    const p = spawn('cargo', ['build', '--release', '--locked', '-p', fl(dir).crate], { cwd: dir, env: toolEnv(), windowsHide: true });
    pipeLines(p.stdout, ch); pipeLines(p.stderr, ch);
    p.on('error', (e) => { send(ch, String(e)); resolve(1); });
    p.on('exit', (c) => resolve(c ?? 1));
  });
}

// Startet das Spiel über Victorys Skript – ohne dessen eigene Fenster: kein Preload-Fenster (der Launcher zeigt
// den Fortschritt), und Neustarts aus dem F1-Menü (Preload, Shader löschen, Aufwärm-Neustart) laufen über eine
// Datei, die der Launcher nach dem Ende liest, statt über ein neues PowerShell-Fenster.
function startGame(cfg, what) {
  const dir = cfg.victoryDir;
  const play = playScript(dir);
  const script = (() => { try { return fs.readFileSync(isDarner(dir) ? play : path.join(dir, 'scripts', 'play-foxhound.ps1'), 'utf8'); } catch { return ''; } })();
  const restartFile = path.join(dir, 'lqid-restart.txt');
  try { fs.unlinkSync(restartFile); } catch { /* keine */ }
  const a = ['-Exe', cfg.gameExe];
  // build-darner.ps1 baut sonst mit „fast“ in target\fast – der Launcher baut und nutzt target\release.
  if (/'fullrelease'/.test(script)) a.push('-Build', 'release');
  if (what === 'preload') a.push('-Preload');
  if (script.includes('NoPreloadWindow')) a.push('-NoPreloadWindow');
  if (script.includes('$More')) a.push('-More', `${fl(dir).P}_LQID_RESTART=${restartFile}`);
  const env = { ...process.env };
  if (what === 'clear-shaders') env[`${fl(dir).P}_CLEAR_SHADERS`] = '1';
  game = ps(play, a, dir, env);
  pipeLines(game.stdout, 'game:log'); pipeLines(game.stderr, 'game:log');
  game.on('exit', (code) => {
    game = null;
    let next = '';
    try { next = fs.readFileSync(restartFile, 'utf8').trim(); fs.unlinkSync(restartFile); } catch { /* kein Neustart */ }
    if (['play', 'preload', 'clear-shaders'].includes(next)) {
      send('game:log', `▸ ${M('restart')}`);
      setTimeout(() => { if (!game) { syncMnk(dir); startGame(cfg, next); } }, 2500);
      return;
    }
    send('game:exit', code);
  });
}

// ------------------------------------------------------------ Launcher-Update (GitHub Releases)
// Neue Versionen kommen als GitHub Release mit der .exe als Anhang. Der Launcher vergleicht die Version,
// lädt die neue .exe, ersetzt sich nach dem Beenden selbst und startet neu.
const PKGJSON = require('../package.json');
const SELF_REPO = (PKGJSON.launcherRepo || '').trim();          // "besitzer/repo"
const ASSET = 'LQID-VI-Launcher.exe';
const verParts = (v) => String(v || '').replace(/^v/i, '').split(/[.-]/).map((x) => parseInt(x, 10) || 0);
function newer(a, b) {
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
    return { ok: true, current, version, available: !!asset && newer(version, current), notes: rel.body || '', page: rel.html_url, date: rel.published_at };
  } catch (e) { return { ok: false, current, msg: String(e.message || e) }; }
});
ipcMain.handle('self:install', async () => {
  if (!selfRelease || !newer(selfRelease.version, app.getVersion())) return { ok: false, msg: M('selfNone') };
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
  fs.writeFileSync(cmd, [
    '@echo off',
    'set n=0',
    ':wait',
    `move /y "${tmp}" "${EXE_FILE}" >nul 2>&1 && goto ok`,
    'set /a n+=1',
    'if %n% geq 60 exit /b 1',
    'timeout /t 1 /nobreak >nul',
    'goto wait',
    ':ok',
    `start "" "${EXE_FILE}"`,
  ].join('\r\n') + '\r\n');
  spawn('cmd.exe', ['/c', cmd], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  setTimeout(() => app.quit(), 300);
  return { ok: true };
});
ipcMain.handle('self:page', () => { if (SELF_REPO) shell.openExternal(`https://github.com/${SELF_REPO}/releases/latest`); });
function spawnGame(cmd, args, cwd, env, then) {
  // stdin leer: ein „pause“ am Ende eines .cmd hält sonst unsichtbar an.
  const p = spawn(cmd, args, { cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  game = p;
  let ended = false;
  const end = (code) => { if (ended) return; ended = true; if (game === p) game = null; then(code); };
  pipeLines(p.stdout, 'game:log'); pipeLines(p.stderr, 'game:log');
  p.on('error', (e) => { send('game:log', String(e)); end(1); });
  p.on('exit', (code) => end(code));
}
let stopAsked = false;
// ------------------------------------------------------------ CNF spielen
function readKv(file) {
  const out = {};
  try { for (const l of fs.readFileSync(file, 'utf8').split(/\r?\n/)) { const m = l.match(/^\s*((?:VICTORY|CNF|LARP|GIMZZY)_[A-Z0-9_]+)\s*=(.*)$/); if (m) out[m[1]] = m[2].trim(); } } catch { /* keine */ }
  return out;
}
const psq = (v) => `'${String(v).replace(/'/g, "''")}'`;
// options.ini: einen Wert setzen (Zeile ersetzen oder anhängen).
function setIni(file, key, val) {
  let t = ''; try { t = fs.readFileSync(file, 'utf8'); } catch { /* neu */ }
  const eol = t.includes('\r\n') ? '\r\n' : '\n';
  const re = new RegExp(`^(\\s*${key}\\s*=\\s*).*$`, 'm');
  t = re.test(t) ? t.replace(re, `$1${val}`) : `${t}${t && !t.endsWith('\n') ? eol : ''}${key} = ${val}${eol}`;
  fs.writeFileSync(file, t);
}
async function pkgPlay(cfg) {
  const id = cfg.project, P = PKG[id].pre;
  const dir = projDir(cfg);
  const cur = cnfCur(dir);
  const set = readKv(menuFile(dir));
  if (id === 'gimzzy') return gimzzyPlay(cfg, cur, set);
  const cmd = set[`${P}_CONSOLE`] === 'series-s' ? 'series-s.cmd' : 'series-x.cmd';
  if (!fs.existsSync(path.join(cur, cmd))) return { ok: false, msg: M('noCnf', { n: PKG[id].name }) };
  if (id === 'larp') {
    // LarpCitys launch.ps1 bricht bei unbekannten Schlüsseln in options.ini ab: dort nur die Bildrate. Das Fahren mit
    // der Tastatur (W = Gas, S = Bremse/Rückwärts am Steuer) steht in controls.ini (keyboard_driving); fehlt die Datei,
    // wird sie aus controls.example.ini angelegt (Classic-Belegung, wie ohne Datei).
    const ini = path.join(cur, 'options.ini');
    try {
      const opts = fs.existsSync(ini) ? fs.readFileSync(ini, 'utf8') : '';
      if (/darner_mouse/.test(opts) && !fs.existsSync(path.join(cur, 'bin', 'bindings.ini'))) fs.writeFileSync(ini, opts.replace(/^\s*darner_mouse\s*=.*\r?\n?/m, ''));
      if (['30', '40', '60'].includes(set.LARP_FPS)) setIni(ini, 'frame_rate', set.LARP_FPS);
      const ctl = path.join(cur, 'controls.ini'), ex = path.join(cur, 'controls.example.ini');
      if (!fs.existsSync(ctl) && fs.existsSync(ex)) fs.copyFileSync(ex, ctl);
      if (fs.existsSync(ctl)) setIni(ctl, 'keyboard_driving', set.LARP_KBDRIVE === '0' ? '0' : '1');
    } catch (e) { send('game:log', `! options.ini: ${e.message}`); }
  }
  const a = ['/d', '/c', cmd];
  if (set[`${P}_INTRO`] === '1') a.push('-Intro');
  spawnGame('cmd.exe', a, cur, toolEnv(), (code) => send('game:exit', code));
  if (set[`${P}_BORDERLESS`] !== '0') cnfBorderless(path.join(cur, 'bin', 'larp.exe'));
  return { ok: true };
}
// GIMZZY: so, wie sein bin\launch.ps1 (und XSEmu) larp.exe startet – alle LARP_*-Variablen weg, dann Cache und
// Spielstände im eigenen Ordner (current\cache, current\data, wie bei den anderen Paketen), Bildrate, Größe, DLSS/FSR;
// Maus & Tastatur über bin\bindings.ini, Raytracing- und Grafik-Stufe wie sein options.ini sie setzt.
const GIMZZY_HOME = path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'GimzzyLarp');
function gimzzyPlay(cfg, cur, set) {
  const exe = path.join(cur, PKG_EXE);
  if (!fs.existsSync(cfg.gameExe || '')) return { ok: false, msg: M('noGame') };
  const ps1 = path.join(cur, 'bin', 'launch.ps1');
  if (fs.existsSync(ps1)) {
    // Ab 3.0 startet der Launcher GIMZZYs eigenes bin\launch.ps1 – es setzt mehr als die dokumentierten Schalter
    // (bin\extra-env.txt, MFG Unlocker, Aufnahme-Threads). Seine Werte bekommt es über options.ini und game-dir.txt;
    // Spielstände und Logs liegen dann wie bei GIMZZY selbst in %APPDATA%\GimzzyLarp.
    try {
      const ini = path.join(cur, 'options.ini');
      setIni(ini, 'frame_rate', ['30', '40', '60'].includes(set.GIMZZY_FPS) ? set.GIMZZY_FPS : '60');
      setIni(ini, 'keyboard', set.GIMZZY_MNK === '0' ? 'off' : 'on');
      setIni(ini, 'shader_wait', set.GIMZZY_WAIT === '0' ? 'skip' : 'full');
      setIni(ini, 'ray_tracing', ['reduced', 'off'].includes(set.GIMZZY_RT) ? set.GIMZZY_RT : 'full');
      setIni(ini, 'graphics', set.GIMZZY_GFX === 'ultra' ? 'ultra' : 'default');
      setIni(ini, 'recording_threads', ['5', '6', '7', '8'].includes(set.GIMZZY_THREADS) ? set.GIMZZY_THREADS : 'default');
      fs.writeFileSync(path.join(cur, 'game-dir.txt'), `${path.dirname(cfg.gameExe)}\r\n`);
      // Ohne gespeicherten Cache-Ordner fragt launch.ps1 in der Konsole nach – die sieht hier keiner: im Paket lassen.
      const pick = path.join(GIMZZY_HOME, 'cache-dir.txt');
      if (!fs.existsSync(pick)) { fs.mkdirSync(GIMZZY_HOME, { recursive: true }); fs.writeFileSync(pick, 'default\r\n'); }
    } catch (e) { send('game:log', `! ${e.message}`); }
    const a = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1, '-Resolution', /^\d{3,4}x\d{3,4}$/.test(set.GIMZZY_RES || '') ? set.GIMZZY_RES : '1920x1080'];
    if (set.GIMZZY_CONSOLE === 'series-s') a.push('-SeriesS');
    if (set.GIMZZY_INTRO === '1') a.push('-Intro');
    const env = toolEnv();
    for (const k of Object.keys(env)) if (/^LARP_/i.test(k)) delete env[k];
    spawnGame('powershell.exe', a, cur, env, (code) => send('game:exit', code));
    if (set.GIMZZY_BORDERLESS !== '0') cnfBorderless(exe);
    return { ok: true };
  }
  const env = toolEnv();
  for (const k of Object.keys(env)) if (/^LARP_/i.test(k)) delete env[k];
  Object.assign(env, {
    LARP_CACHE_DIR: path.join(cur, 'cache'), LARP_DATA_DIR: path.join(cur, 'data'),
    LARP_FRAME_RATE: ['30', '40', '60'].includes(set.GIMZZY_FPS) ? set.GIMZZY_FPS : '60',
    LARP_RESOLUTION: /^\d{3,4}x\d{3,4}$/.test(set.GIMZZY_RES || '') ? set.GIMZZY_RES : '1920x1080',
    LARP_DLSS_PATH: path.join(cur, 'bin', 'dlss'), LARP_FSR_PATH: path.join(cur, 'bin', 'fsr'),
  });
  if (set.GIMZZY_MNK !== '0' && fs.existsSync(path.join(cur, 'bin', 'bindings.ini'))) env.LARP_MNK_BINDINGS = path.join(cur, 'bin', 'bindings.ini');
  if (['reduced', 'off'].includes(set.GIMZZY_RT)) env.LARP_RAY_TRACING = set.GIMZZY_RT;
  if (set.GIMZZY_GFX === 'ultra') env.LARP_GRAPHICS = 'ultra';
  if (set.GIMZZY_WAIT === '0') env.LARP_PIPELINE_WAIT = '0';
  const a = ['run', cfg.gameExe, '--execute', '--console', set.GIMZZY_CONSOLE === 'series-s' ? 'series-s' : 'series-x'];
  if (set.GIMZZY_INTRO !== '1') a.push('--', '-skipToIIS');
  // Über eine versteckte PowerShell wie sein launch.ps1: larp.exe direkt mit windowsHide gestartet bekäme sein Fenster
  // als „versteckt“ mit (das erste ShowWindow nimmt das), so erbt es nur die unsichtbare Konsole.
  const line = `& ${psq(exe)} ${a.map(psq).join(' ')}; exit $LASTEXITCODE`;
  spawnGame('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', line], cur, env, (code) => send('game:exit', code));
  if (set.GIMZZY_BORDERLESS !== '0') cnfBorderless(exe);
  return { ok: true };
}
// Randloses Vollbild: CNF öffnet nur ein normales Fenster. Ein kleiner Helfer wartet auf das Fenster von
// larp.exe aus diesem Ordner, nimmt ihm Rahmen und Titelleiste und legt es über den ganzen Bildschirm, auf
// dem es liegt (auch über die Taskleiste). Er prüft das, solange das Spiel läuft, falls das Spiel das
// Fenster selbst zurücksetzt, und endet mit dem Spiel.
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
function cnfBorderless(exe) {
  try {
    const enc = Buffer.from(BORDERLESS_PS, 'utf16le').toString('base64');
    const h = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-EncodedCommand', enc],
      { env: { ...process.env, LQID_LARP_EXE: exe }, windowsHide: true, stdio: 'ignore', detached: false });
    h.on('error', () => {});
    send('game:log', `▸ ${M('cnfBorderless')}`);
  } catch { /* ohne Helfer läuft das Spiel im Fenster */ }
}
ipcMain.handle('game:play', async (_e, cfg) => {
  if (game) return { ok: false, msg: M('running') };
  if (updating) return { ok: false, msg: M('updFirst') };
  if (await victoryRunning()) return { ok: false, msg: M('outside') };
  if (PKG[cfg.project]) return pkgPlay(cfg);
  const play = playScript(cfg.victoryDir);
  if (!fs.existsSync(play)) return { ok: false, msg: M('noScript') };
  if (!fs.existsSync(cfg.gameExe)) return { ok: false, msg: M('noGame') };

  syncMnk(cfg.victoryDir);
  // LQID-Anpassungen sicherstellen; ist der Code danach neuer als das Programm, vor dem Start neu bauen.
  await ensureLqid(cfg.victoryDir, 'game:log');
  if (needsBuild(cfg.victoryDir)) {
    updating = true;
    send('game:log', `▸ ${M('autoBuild')}`);
    const code = await cargoBuild(cfg.victoryDir, 'game:log');
    updating = false;
    if (code !== 0) { send('game:log', `✗ ${M('autoFail')}`); return { ok: false, msg: M('autoFail') }; }
    send('game:log', `✓ ${M('built')}`);
  }
  startGame(cfg, cfg.preload ? 'preload' : 'play');
  return { ok: true };
});
ipcMain.handle('game:fullscreen', (_e, dir) => {
  const fsScript = path.join(dir, 'scripts', 'fullscreen.ps1');
  if (!fs.existsSync(fsScript)) return false;
  ps(fsScript, [], dir); return true;
});
ipcMain.handle('game:stop', async () => {
  if (!game) return false;
  stopAsked = true; setTimeout(() => { stopAsked = false; }, 5000);
  await run('taskkill', ['/PID', String(game.pid), '/T', '/F']);
  return true;
});

// ------------------------------------------------------------ Update-Quellen (Original + Forks)
const ORIGINAL = { owner: 'trustno1-coder', repo: 'VIctory-NVIDIA' };
const GH = 'https://api.github.com';
async function gh(p) {
  const r = await fetch(GH + p, { headers: { 'User-Agent': 'LQID-VI-Launcher', Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error(`GitHub ${r.status}`);
  return r.json();
}
async function reachable(url) { return (await run('git', ['ls-remote', '--heads', url], { env: toolEnv(), timeout: 20000 })).code === 0; }
const days = (iso) => (Date.now() - new Date(iso)) / 864e5;
// Bewertung: das Original ist vertrauenswürdig und liegt immer vorn, solange es erreichbar ist. Forks punkten mit
// echten eigenen Änderungen, Aktualität und Sternen – und verlieren, wenn ihnen Stände des Originals fehlen.
function score(s) {
  if (!s.reachable) return -1e9;
  if (s.original) return 1000;   // das Original bleibt bei „Automatisch“ immer vorn
  if (s.pinned) return 990;      // letzter Original-Stand, von mehreren Kopien bestätigt
  if (s.successor) {             // enthält den eigenen Stand vollständig: sicherer Ersatz für das Original
    let w = 920 + Math.min(s.origNew || 0, 60) - Math.min(s.foreign || 0, 60) + Math.min(s.stars || 0, 10);
    if (s.mirror) w += 20;
    const d = s.pushed ? days(s.pushed) : 999;
    return w + (d < 2 ? 5 : 0);
  }
  let v = 0;
  v += Math.min(s.ahead || 0, 40);
  v -= (s.behind || 0) * 3;
  v += Math.min(s.stars || 0, 25);          // Sterne zählen, aber begrenzt
  if (s.ahead == null) v -= 10;             // Vergleich mit dem Original nicht möglich: eigene Geschichte
  if (LQID_PATCHES[s.id]) v += 15;          // Maus-Anpassungen gibt es für diese Variante
  const d = s.pushed ? days(s.pushed) : 999;
  v += d < 3 ? 12 : d < 14 ? 6 : d < 60 ? 2 : 0;
  return Math.min(v, 900);
}
// Wird das Original gelöscht, sucht der Launcher Nachfolger: Kopien auf GitHub, die den eigenen Stand
// Commit für Commit enthalten (gleiche Commit-IDs = gleicher Code bis dorthin). Köder-Repos fallen weg.
const BAIT = /download|reupload|re-upload|how-to|howto|crack|free|setup|installer|exe\b|release[s]?$/i;
const ORIG_AUTHOR = 'trustno1-coder';
async function ghSearch(q) {
  try { return (await gh(`/search/repositories?q=${encodeURIComponent(q)}&sort=updated&per_page=50`)).items || []; } catch { return []; }
}
async function pool(items, n, fn) {
  const q = [...items]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); }));
}
// Holt eine Quelle nur in den Git-Speicher (nichts wird ausgecheckt oder ausgeführt) und vergleicht mit dem eigenen Stand.
async function measure(repo, s, anchor) {
  const ref = `refs/lqid-cand/${s.id.replace(/[^\w.-]/g, '_')}`;
  const f = await run('git', ['-C', repo, 'fetch', '--quiet', '--no-tags', s.url, `+${s.branch}:${ref}`], { env: toolEnv(), timeout: 120000 });
  if (f.code !== 0) { s.reachable = false; return; }
  s.reachable = true;
  const n = async (range, extra = []) => parseInt((await git(repo, ['rev-list', '--count', ...extra, range])).out, 10) || 0;
  s.successor = (await git(repo, ['merge-base', '--is-ancestor', anchor, ref])).code === 0;
  if ((await git(repo, ['merge-base', anchor, ref])).code === 0) { s.ahead = await n(`${anchor}..${ref}`); s.behind = await n(`${ref}..${anchor}`); }
  else { s.ahead = null; s.behind = null; }
  if (s.successor) {
    s.origNew = await n(`${anchor}..${ref}`, [`--author=${ORIG_AUTHOR}`]);   // neue Commits vom Original-Entwickler
    s.foreign = s.ahead - s.origNew;                                          // eigene Änderungen des Kopierers
    s.tip = (await git(repo, ['rev-parse', ref])).out;
    // Letzter Commit, den der Original-Entwickler selbst eingetragen hat (über dem eigenen Stand).
    const o = (await git(repo, ['log', '-1', '--format=%H|%cI|%s', `--committer=${ORIG_AUTHOR}`, ref])).out.split('|');
    if (o[0]) { s.origTip = o[0]; s.origTipDate = o[1]; s.origTipSubject = o.slice(2).join('|'); }
    s.pushed = s.pushed || (await git(repo, ['log', '-1', '--format=%cI', ref])).out;
  }
  await git(repo, ['update-ref', '-d', ref]);
}
ipcMain.handle('src:scan', async (_e, known, repo) => {
  const out = [];
  let api = true, gone = false;
  try {
    const orig = await gh(`/repos/${ORIGINAL.owner}/${ORIGINAL.repo}`);
    out.push({ id: orig.full_name, url: orig.clone_url, web: orig.html_url, branch: orig.default_branch, original: true, stars: orig.stargazers_count, pushed: orig.pushed_at, ahead: 0, behind: 0 });
    // Nur Forks mit eigenen Änderungen (nach dem Abspalten gepusht); unveränderte Kopien zählen nicht.
    const lists = await Promise.all(['stargazers', 'newest'].map((s) => gh(`/repos/${ORIGINAL.owner}/${ORIGINAL.repo}/forks?sort=${s}&per_page=100`).catch(() => [])));
    const seen = new Set();
    const forks = lists.flat().filter((f) => !seen.has(f.full_name) && seen.add(f.full_name))
      .filter((f) => new Date(f.pushed_at) - new Date(f.created_at) > 60000)
      .sort((a, b) => (b.stargazers_count - a.stargazers_count) || (new Date(b.pushed_at) - new Date(a.pushed_at)))
      .slice(0, 8);
    for (const f of forks) {
      let ahead = null, behind = null;
      try {
        const c = await gh(`/repos/${ORIGINAL.owner}/${ORIGINAL.repo}/compare/${orig.default_branch}...${f.owner.login}:${f.default_branch}`);
        ahead = c.ahead_by; behind = c.behind_by;
      } catch { /* Vergleich nicht möglich */ }
      out.push({ id: f.full_name, url: f.clone_url, web: f.html_url, branch: f.default_branch, original: false, stars: f.stargazers_count, pushed: f.pushed_at, ahead, behind });
    }
  } catch (e) {
    gone = /404/.test(String(e?.message));
    if (!gone) api = false;
  }
  const hasGit = repo && fs.existsSync(path.join(repo, '.git'));
  if (!out.some((s) => s.original)) {
    out.push({ id: `${ORIGINAL.owner}/${ORIGINAL.repo}`, url: `https://github.com/${ORIGINAL.owner}/${ORIGINAL.repo}.git`, web: `https://github.com/${ORIGINAL.owner}/${ORIGINAL.repo}`, branch: 'main', original: true, gone });
    // Original weg (oder GitHub-API aus): Nachfolger suchen – bekannte Quellen plus GitHub-Suche.
    const cands = new Map();
    const add = (c) => { if (c && c.id && !cands.has(c.id) && c.id !== `${ORIGINAL.owner}/${ORIGINAL.repo}`) cands.set(c.id, c); };
    for (const k of known || []) if (!k.original && !k.pinned) add({ ...k, successor: undefined });
    if (api) {
      const found = [...await ghSearch('VIctory-NVIDIA in:name'), ...await ghSearch('victory nvidia gta in:name,description')];
      const ok = found.filter((r) => !BAIT.test(r.name) && r.size > 1000);
      // Die meistbeachteten und die frischesten (ein neuer Spiegel hat noch keine Sterne).
      const byStars = [...ok].sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, 12);
      const byFresh = [...ok].sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at)).slice(0, 18);
      [...byStars, ...byFresh]
        .forEach((r) => add({ id: r.full_name, url: r.clone_url, web: r.html_url, branch: r.default_branch, original: false, stars: r.stargazers_count, pushed: r.pushed_at }));
    }
    const anchor = hasGit ? (await git(repo, ['rev-parse', 'HEAD'])).out : '';
    const list = [...cands.values()];
    if (anchor) await pool(list, 4, (c) => measure(repo, c, anchor).catch(() => { c.reachable = false; }));
    out.push(...list);
    // Der beste Nachfolger: enthält die meisten neuen Original-Commits, mit den wenigsten fremden Änderungen.
    const succ = out.filter((s) => s.successor);
    const top = Math.max(0, ...succ.map((s) => s.origNew || 0));
    for (const s of succ) s.mirror = s.origNew === top && (s.foreign || 0) <= 5;
    // Letzter Original-Stand ohne fremde Änderungen: der neueste Original-Commit, den mindestens zwei
    // unabhängige Kopien haben (einen gefälschten Commit hätte nur eine). Geholt über die sauberste Kopie.
    const tips = new Map();
    for (const s of succ.filter((x) => x.origTip)) {
      const e = tips.get(s.origTip) || { hash: s.origTip, date: s.origTipDate, subject: s.origTipSubject, owners: new Set(), via: [] };
      e.owners.add(s.id.split('/')[0].toLowerCase()); e.via.push(s); tips.set(s.origTip, e);
    }
    const pin = [...tips.values()].filter((e) => e.owners.size >= 2).sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    if (pin) {
      const via = pin.via.sort((a, b) => (a.foreign || 0) - (b.foreign || 0))[0];
      const n = parseInt((await git(repo, ['rev-list', '--count', `${anchor}..${pin.hash}`])).out, 10) || 0;
      out.push({ id: `${ORIGINAL.owner}/${ORIGINAL.repo}@${pin.hash.slice(0, 8)}`, url: via.url, web: via.web, branch: via.branch, pin: pin.hash,
        original: false, successor: true, pinned: true, via: via.id, copies: pin.owners.size, origNew: n, foreign: 0, reachable: true,
        pushed: pin.date, ahead: n, behind: 0 });
    }
  }
  await Promise.all(out.filter((s) => s.reachable === undefined).map(async (s) => { s.reachable = await reachable(s.url); }));
  if (gone) out.find((s) => s.original).reachable = false;
  for (const s of out) { s.score = score(s); s.lqid = !!LQID_PATCHES[s.id] || !!s.successor; delete s.best; }
  out.sort((a, b) => b.score - a.score);
  // Ohne Original nur, was sich prüfen ließ: Nachfolger, Varianten mit LQID-Patch und wenige verwandte Forks.
  // Kopien ohne gemeinsame Historie sind fremder Code unter bekanntem Namen und fliegen raus.
  const related = out.filter((s) => !s.original && !s.successor && !LQID_PATCHES[s.id] && s.reachable && (!gone || s.ahead != null) && s.score > 0);
  const keep = gone || !api
    ? out.filter((s) => s.original || s.successor || (LQID_PATCHES[s.id] && s.reachable) || related.slice(0, 3).includes(s)).slice(0, 14)
    : out.filter((s) => s.original || s.reachable).slice(0, 16);
  if (keep[0]?.reachable) keep[0].best = true;
  return { api, gone, sources: keep, at: Date.now() };
});
ipcMain.on('sys:open', (_e, url) => { if (/^https:\/\/github\.com\//.test(url)) shell.openExternal(url); });

// LQID-Anpassungen: je Victory-Variante ein passender Patch (die Varianten haben verschiedenen Code).
const LQID_PATCHES = { 'TrustNo1/Darner': 'lqid-darner.patch', 'TrustNo1-Coder/Darner': 'lqid-darner.patch', 'trustno1-coder/VIctory-NVIDIA': 'lqid-victory.patch', 'Kemerd/VIctory-NVIDIA-RT': 'lqid-kemerd.patch' };
function patchTmp(name) {
  const tmp = path.join(os.tmpdir(), name);
  // Immer mit LF-Zeilenenden (Victorys Dateien haben LF; ein Patch mit CRLF passt sonst nie).
  fs.writeFileSync(tmp, fs.readFileSync(path.join(__dirname, 'patches', name), 'utf8').replace(/\r\n/g, '\n'));
  return tmp;
}
// Stand der Anpassungen im Code: aktuell (strict) oder irgendeine ältere LQID-Version.
const LQID_MARKS = ['LQID-PATCH 5', 'LQID-PATCH D1', 'LQID: Shift sprints (A), Space jumps (X)'];
function lqidIn(repo, any = false) {
  let src = '';
  const c = fl(repo).crate;
  for (const f of [['crates', `${c}-hle`, 'src', 'modules', 'gameinput.rs'], ['crates', `${c}-gpu`, 'src', 'host', 'menu.rs']]) {
    try { src += fs.readFileSync(path.join(repo, ...f), 'utf8'); } catch { /* fehlt */ }
  }
  return LQID_MARKS.some((m) => src.includes(m)) || (any && (src.includes('fn fallback_driving') || src.includes('LQID-PATCH')));
}
// Spielt den passenden Patch ein (nur wenn er sauber passt – nie mit Konfliktmarken). true = Anpassungen sind drin.
async function ensureLqid(repo, ch) {
  if (lqidIn(repo)) { send(ch, `✓ ${M('lqidThere')}`); return true; }
  // Eine ältere LQID-Version ist drin: zurück auf den sauberen Stand, dann die aktuelle einspielen.
  // (Nur die eigenen Änderungen gehen verloren – sie stehen vorher in lqid-local.patch.)
  if (lqidIn(repo, true)) {
    const d = await git(repo, ['diff', '--binary']);
    if (d.code === 0 && d.out.trim()) fs.writeFileSync(path.join(repo, 'lqid-local.patch'), d.out + '\n');
    await git(repo, ['checkout', '--', '.']);
  }
  send(ch, `▸ ${M('lqidAdd')}`);
  for (const name of isDarner(repo) ? ['lqid-darner.patch'] : [...new Set(Object.values(LQID_PATCHES))].filter((n) => n !== 'lqid-darner.patch')) {
    const f = patchTmp(name);
    if ((await run('git', ['-C', repo, 'apply', '--check', '--whitespace=nowarn', f])).code !== 0) continue;
    if ((await run('git', ['-C', repo, 'apply', '--whitespace=nowarn', f])).code === 0 && lqidIn(repo)) { send(ch, `✓ ${M('lqidThere')}`); return true; }
  }
  send(ch, `✗ ${M('lqidNone')}`);
  return false;
}

// ------------------------------------------------------------ Updates
async function git(repo, args) { return run('git', ['-C', repo, ...args]); }

// Prüft über die gewählte Quelle (Remote "lqid-src"); ist sie nicht erreichbar, nacheinander die nächsten.
async function useSource(repo, s) {
  if ((await git(repo, ['remote', 'set-url', 'lqid-src', s.url])).code !== 0) await git(repo, ['remote', 'add', 'lqid-src', s.url]);
  return (await run('git', ['-C', repo, 'fetch', '--quiet', 'lqid-src', s.branch], { env: toolEnv(), timeout: 120000 })).code === 0;
}
ipcMain.handle('upd:check', async (_e, { repo, sources }) => {
  if (sources?.[0]?.pkg) return pkgCheck(sources[0].pkg, repo, sources[0]);
  if (!fs.existsSync(path.join(repo, '.git'))) return { ok: false, msg: M('noGit') };
  const head = await git(repo, ['log', '-1', '--format=%h|%cI|%s']);
  const [hash, date, subject] = head.out.split('|');
  const list = sources && sources.length ? sources : [{ id: 'origin', url: (await git(repo, ['remote', 'get-url', 'origin'])).out, branch: 'main', original: true }];
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    if (!(await useSource(repo, s))) continue;
    const ref = s.pin || `lqid-src/${s.branch}`;   // pin: fester Commit (letzter Original-Stand)
    const ff = (await git(repo, ['merge-base', '--is-ancestor', 'HEAD', ref])).code === 0;
    const behind = parseInt((await git(repo, ['rev-list', '--count', `HEAD..${ref}`])).out, 10) || 0;
    const log = (await git(repo, ['log', '--format=%h|%cI|%s', '-n', '20', `HEAD..${ref}`])).out
      .split('\n').filter(Boolean).map((l) => { const [h, d, ...r] = l.split('|'); return { hash: h, date: d, subject: r.join('|') }; });
    // Nicht „aktuell“ melden, nur weil eine Kopie (Spiegel) nichts Neues hat: ist die eigentliche Quelle nicht
    // erreichbar, kann sie neuer sein – dann ehrlich „keine Verbindung“.
    if (i > 0 && behind === 0 && list.slice(0, i).some((x) => x.home || (x.original && !x.mirror))) return { ok: false, msg: M('offline'), hash, date, subject, source: s, stale: true };
    return { ok: true, source: s, fellBack: i > 0, branch: s.branch, ff, hash, date, subject, behind, log };
  }
  return { ok: false, msg: M('offline'), hash, date, subject };
});

// ------------------------------------------------------------ Victory installieren
const REPO_URL = DARNER_URL;   // Victory heißt jetzt Darner (Codefloe)
const HOME = os.homedir();
const PF = process.env.ProgramFiles || 'C:\\Program Files';
const PF86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
// Frisch installierte Werkzeuge stehen noch nicht im PATH dieses Prozesses.
function toolEnv() {
  const extra = [path.join(HOME, '.cargo', 'bin'), path.join(PF, 'Git', 'cmd'), path.join(LOCAL, 'Microsoft', 'WindowsApps')];
  return { ...process.env, PATH: [...extra, process.env.PATH || ''].join(';') };
}
async function has(cmd, args) { const r = await run(cmd, args, { env: toolEnv() }); return r.code === 0; }
async function hasVcTools() {
  const vswhere = path.join(PF86, 'Microsoft Visual Studio', 'Installer', 'vswhere.exe');
  if (!fs.existsSync(vswhere)) return false;
  const r = await run(vswhere, ['-latest', '-products', '*', '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64', '-property', 'installationPath']);
  return r.out.trim().length > 0;
}
async function instState(dir, project) {
  if (PKG[project]) {
    const cur = cnfCur(dir);
    const pkg = fs.existsSync(path.join(cur, PKG_EXE));
    let dlss = pkg && fs.existsSync(path.join(dir, `.lqid-${project}-configured`));
    // GIMZZY: die NVIDIA-Einstellung direkt beim Treiber nachsehen (sein nvidia-profile.ps1 -Status) – sie kann schon
    // gesetzt sein (z. B. von CNFs Einrichtung, dasselbe Profil für larp.exe), auch wenn das Paket aus einer Zip kam.
    const ps1 = path.join(cur, 'bin', 'nvidia-profile.ps1');
    if (project === 'gimzzy' && pkg && fs.existsSync(ps1)) {
      dlss = (await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1, '-Status'])).code === 0;
      if (dlss) try { fs.writeFileSync(path.join(dir, '.lqid-gimzzy-configured'), new Date().toISOString()); } catch { /* egal */ }
    }
    return { git: true, vc: true, rust: true, lqid: true, repo: pkg, built: pkg, dlss };
  }
  return {
    git: await has('git', ['--version']),
    vc: await hasVcTools(),
    rust: await has('cargo', ['--version']),
    repo: fs.existsSync(path.join(dir, '.git')),
    dlss: fs.existsSync(path.join(dir, 'nvidia-sdk', 'Streamline', 'bin', 'x64', 'sl.interposer.dll')),
    built: fs.existsSync(path.join(dir, 'target', 'release', fl(dir).exe)),
    lqid: lqidIn(dir),
  };
}
ipcMain.handle('inst:check', (_e, dir, project) => instState(dir, project));
ipcMain.handle('inst:run', async (_e, dir, srcUrl, pin, project, gameExe) => {
  if (PKG[project]) return pkgSetup(project, dir, gameExe);
  const own = false;
  if (game || updating) return { ok: false, msg: M('stillRun') };
  updating = true;
  const env = toolEnv();
  const stepRun = (id, label, cmd, args, cwd) => new Promise((resolve) => {
    send('inst:step', { id, state: 'run' });
    send('inst:log', `▸ ${label}`);
    const p = spawn(cmd, gitArgs(cmd, args), { cwd, env, windowsHide: true });
    pipeLines(p.stdout, 'inst:log'); pipeLines(p.stderr, 'inst:log');
    p.on('error', (e) => { send('inst:log', String(e)); resolve(1); });
    p.on('exit', (c) => resolve(c ?? 1));
  });
  const done = (id, ok) => send('inst:step', { id, state: ok ? 'ok' : 'err' });
  const winget = (pkg, extra = []) => ['install', '--id', pkg, '-e', '--silent', '--accept-source-agreements', '--accept-package-agreements', ...extra];
  const fail = (id, msg) => { done(id, false); updating = false; return { ok: false, msg }; };
  try {
    let st = await instState(dir, project);
    // 1) Git
    if (!st.git) { const c = await stepRun('git', M('iGit'), 'winget', winget('Git.Git')); if (c !== 0 && !(await has('git', ['--version']))) return fail('git', M('iFailGit')); }
    done('git', true);
    // 2) Visual Studio Build Tools (C++)
    if (!st.vc) {
      const c = await stepRun('vc', M('iVc'), 'winget', winget('Microsoft.VisualStudio.2022.BuildTools', ['--override', '--quiet --wait --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended']));
      if (c !== 0 && !(await hasVcTools())) return fail('vc', M('iFailVc'));
    }
    done('vc', true);
    // 3) Rust
    if (!st.rust) { const c = await stepRun('rust', M('iRust'), 'winget', winget('Rustlang.Rustup')); if (c !== 0 && !(await has('cargo', ['--version']))) return fail('rust', M('iFailRust')); }
    done('rust', true);
    // 4) Victory herunterladen
    if (!st.repo) {
      if (fs.existsSync(dir) && fs.readdirSync(dir).length > 0) return fail('clone', M('iDirBusy'));
      fs.mkdirSync(path.dirname(dir), { recursive: true });
      const c = await stepRun('clone', M('iClone'), 'git', ['clone', srcUrl || REPO_URL, dir]);
      if (c !== 0) return fail('clone', M('iFailClone'));
      // Fester Stand (letzter Original-Stand aus einem Spiegel): genau diesen Commit nehmen, nicht die Spitze der Kopie.
      if (!own && pin && (await stepRun('clone', M('iClone'), 'git', ['-C', dir, 'reset', '--hard', pin])) !== 0) return fail('clone', M('iFailClone'));
    }
    done('clone', true);
    // 5) LQID-Anpassungen (Maus, Mausrad, Ducken, Fahrmodus, Vollbild-Maus)
    if (!own) {
      send('inst:step', { id: 'patch', state: 'run' });
      if (!(await ensureLqid(dir, 'inst:log'))) send('inst:log', `✗ ${M('iPatchFail')}`);
    }
    done('patch', true);
    // 6) NVIDIA-Dateien (DLSS / Frame Generation)
    st = await instState(dir, project);
    if (!st.dlss) {
      const sdk = path.join(dir, 'scripts', 'get-nvidia-sdks.ps1');
      const c = await stepRun('dlss', M('iDlss'), 'powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', sdk], dir);
      if (c !== 0) send('inst:log', `✗ ${M('iDlssFail')}`);
      done('dlss', c === 0);
    } else done('dlss', true);
    // 7) Bauen
    const b = await stepRun('build', M('build'), 'cargo', ['build', '--release', '--locked', '-p', fl(dir).crate], dir);
    if (b !== 0) return fail('build', M('fail'));
    done('build', true);
    updating = false;
    return { ok: true, msg: M('iDone') };
  } catch (e) {
    updating = false;
    send('inst:log', String(e));
    return { ok: false, msg: String(e) };
  }
});

ipcMain.handle('victory:build', async (_e, repo) => {
  if (game || (await victoryRunning())) return { ok: false, msg: M('stillRun') };
  if (isPkg(repo)) return { ok: false, msg: M('cnfNoBuild', { n: PKG[pkgOf(repo)].name }) };
  updating = true;
  await ensureLqid(repo, 'upd:log');
  send('upd:log', `▸ ${M('build')}`);
  const code = await new Promise((resolve) => {
    const p = spawn('cargo', ['build', '--release', '--locked', '-p', fl(repo).crate], { cwd: repo, env: toolEnv(), windowsHide: true });
    pipeLines(p.stdout, 'upd:log'); pipeLines(p.stderr, 'upd:log');
    p.on('error', (e) => { send('upd:log', String(e)); resolve(1); });
    p.on('exit', (c) => resolve(c ?? 1));
  });
  updating = false;
  return { ok: code === 0, msg: code === 0 ? M('built') : M('fail') };
});

// ------------------------------------------------------------ Frühere Versionen (zurück zu einem alten Stand)
// Aus Gits eigenem Verlauf (reflog): jeder Stand, auf dem Victory hier schon war, mit dem Zeitpunkt, ab dem er lief.
ipcMain.handle('upd:history', async (_e, repo) => {
  if (isPkg(repo)) {
    const v = cnfVersion(cnfPrev(repo));
    return v && fs.existsSync(path.join(cnfPrev(repo), PKG_EXE)) ? [{ full: '0'.repeat(40), hash: v.tag || '?', date: v.date, subject: v.name || '' }] : [];
  }
  const cur = (await git(repo, ['rev-parse', 'HEAD'])).out.trim();
  const r = await git(repo, ['reflog', '-n', '80', '--date=iso-strict', '--format=%H%x1f%h%x1f%gd%x1f%cI%x1f%s']);
  if (r.code !== 0) return [];
  const seen = new Set([cur]);
  const out = [];
  for (const line of r.out.split(/\r?\n/)) {
    const [full, hash, gd, date, subject] = line.split('\x1f');
    if (!full || seen.has(full)) continue;
    seen.add(full);
    // Nur ältere Stände (Vorgänger des aktuellen) – nach einem Zurück nicht wieder „vorwärts“.
    if ((await git(repo, ['merge-base', '--is-ancestor', full, cur])).code !== 0) continue;
    const since = (gd || '').match(/\{(.+)\}/)?.[1] || '';
    out.push({ full, hash, since, date, subject });
    if (out.length >= 8) break;
  }
  return out;
});
ipcMain.handle('upd:rollback', async (_e, { repo, full }) => {
  if (game || (await victoryRunning())) return { ok: false, msg: M('stillRun') };
  if (isPkg(repo)) {
    // CNF: Vorversion zurück; Spielstände, Cache und DLSS/FSR-Dateien ziehen mit.
    const cur = cnfCur(repo), prev = cnfPrev(repo), swap = path.join(repo, 'swap.tmp');
    if (!fs.existsSync(path.join(prev, PKG_EXE))) return { ok: false, msg: M('cnfNoPrev', { n: PKG[pkgOf(repo)].name }) };
    try {
      moveKeep(cur, prev, 'upd:log');
      fs.rmSync(swap, { recursive: true, force: true });
      fs.renameSync(cur, swap); fs.renameSync(prev, cur); fs.renameSync(swap, prev);
      const v = cnfVersion(cur) || {};
      return { ok: true, msg: M('rbDone', { h: v.tag || v.name || '' }) };
    } catch (e) { send('upd:log', String(e)); return { ok: false, msg: M('rbFail') }; }
  }
  if (!/^[0-9a-f]{40}$/.test(full || '')) return { ok: false, msg: M('rbFail') };
  updating = true;
  try {
    const d = await git(repo, ['diff', '--binary']);
    if (d.code === 0 && d.out.trim()) { fs.writeFileSync(path.join(repo, 'lqid-local.patch'), d.out + '\n'); send('upd:log', `▸ ${M('rbSave')}`); }
    await git(repo, ['checkout', '--', '.']);
    const short = full.slice(0, 7);
    send('upd:log', `▸ ${M('rbGo', { h: short })}`);
    const r = await git(repo, ['reset', '--hard', full]);
    if (r.code !== 0) { send('upd:log', r.out); return { ok: false, msg: M('rbFail') }; }
    await ensureLqid(repo, 'upd:log');
    send('upd:log', `▸ ${M('build')}`);
    const code = await cargoBuild(repo, 'upd:log');
    return code === 0 ? { ok: true, msg: M('rbDone', { h: short }) } : { ok: false, msg: M('fail') };
  } finally { updating = false; }
});
ipcMain.handle('upd:run', async (_e, { repo, branch, source, ff }) => {
  if (game || (await victoryRunning())) return { ok: false, msg: M('stillRun') };
  if (source?.pkg) {
    updating = true;
    try {
      const ok = await pkgInstall(source.pkg, repo, 'upd:log').catch((e) => { send('upd:log', String(e)); return false; });
      return ok ? { ok: true, msg: M('done') } : { ok: false, msg: M('cnfFail', { n: PKG[source.pkg].name }) };
    } finally { updating = false; }
  }
  updating = true;
  const step = (label, cmd, args) => new Promise((resolve) => {
    send('upd:log', `▸ ${label}`);
    const p = spawn(cmd, gitArgs(cmd, args), { cwd: repo, windowsHide: true });
    pipeLines(p.stdout, 'upd:log'); pipeLines(p.stderr, 'upd:log');
    p.on('error', (e) => { send('upd:log', String(e)); resolve(1); });
    p.on('exit', (c) => resolve(c ?? 1));
  });
  // Eigene Änderungen sichern, Update holen, dann die passenden LQID-Anpassungen einspielen.
  // Passen sie nicht zum neuen Stand, wird das Update zurückgenommen (sonst ginge die Maus nicht mehr).
  const prev = (await git(repo, ['rev-parse', 'HEAD'])).out.trim();
  const patch = path.join(repo, 'lqid-local.patch');
  const diff = await git(repo, ['diff', '--binary']);
  const hasLocal = diff.code === 0 && diff.out.trim().length > 0;
  const hadLqid = lqidIn(repo, true);
  if (hasLocal) {
    fs.writeFileSync(patch, diff.out + '\n');
    send('upd:log', `▸ ${M('saveLocal')}`);
    await git(repo, ['checkout', '--', '.']);
  }
  let code;
  if (source) {
    code = (await useSource(repo, source)) ? 0 : 1;
    if (code === 0) code = ff
      ? await step(M('dl'), 'git', ['merge', '--ff-only', source.pin || `lqid-src/${source.branch}`])
      : await step(M('switch'), 'git', ['reset', '--hard', source.pin || `lqid-src/${source.branch}`]);
  } else code = await step(M('dl'), 'git', ['pull', '--ff-only', 'origin', branch]);
  let lqid = await ensureLqid(repo, 'upd:log');
  if (!lqid && hasLocal && (await git(repo, ['apply', '--check', '--whitespace=nowarn', patch])).code === 0) {
    await git(repo, ['apply', '--whitespace=nowarn', patch]);
    lqid = lqidIn(repo);
  }
  // Hat Victory die offizielle Maus+Tastatur, geht die Maus auch ohne LQID-Extras: Update dann behalten
  // (nur Fahrmodus, Mausrad und Anzeige fehlen, bis der Launcher passende Extras mitbringt).
  const officialMouse = hasMnk(repo);
  if (!lqid && officialMouse) send('upd:log', `! ${M('lqidSkip')}`);
  if (!lqid && hadLqid && prev && !officialMouse) {
    // zurück auf den alten Stand samt eigener Änderungen
    await git(repo, ['checkout', '--', '.']);
    await git(repo, ['reset', '--hard', prev]);
    if (hasLocal) await git(repo, ['apply', '--whitespace=nowarn', patch]);
    send('upd:log', `✗ ${M('lqidBack')}`);
    updating = false;
    return { ok: false, msg: M('lqidBack'), undone: true };
  }
  if (code === 0) code = await step(M('build'), 'cargo', ['build', '--release', '--locked', '-p', fl(repo).crate]);
  updating = false;
  return { ok: code === 0, msg: code === 0 ? M('done') : M('fail') };
});



// ------------------------------------------------------------ Paket-Projekte (CNF, larp): Paket laden, Update, vorherige Version
const CNF_KEEP = [['data'], ['cache'], ['bin', 'dlss'], ['bin', 'streamline'], ['bin', 'fsr'], ['game-dir.txt'], ['bindings.ini'], ['controls.ini']];
const UA = { 'User-Agent': 'LQID-VI-Launcher', Accept: 'application/json' };
// Die Releases eines Paket-Projekts, neueste zuerst: { tag, name, date, url, size, sha }.
// Vorabversionen (Release-Kandidaten, als „pre-release“ markiert) nur, wenn der Nutzer sie will (Einstellung).
function wantPre() { try { return JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')).pkgPre === 'on'; } catch { return false; } }
async function pkgReleases(id) {
  const pre = wantPre();
  if (id === 'cnf') {
    const r = await fetch(`${CNF_API}/releases?limit=10`, { headers: UA });
    if (!r.ok) throw new Error(`GTA HUB ${r.status}`);
    return (await r.json()).filter((x) => !x.draft && (pre || !x.prerelease)).map((x) => {
      const a = (x.assets || []).find((f) => f.name === 'larp.zip' && f.size > 0);
      return a && { tag: x.tag_name, name: x.name || x.tag_name, date: x.published_at, url: a.browser_download_url, size: a.size,
        sha: ((x.body || '').match(/SHA-?256:\s*([0-9a-f]{64})/i) || [])[1] };
    }).filter(Boolean).sort((p, q) => new Date(q.date) - new Date(p.date));
  }
  if (id === 'gimzzy') {
    const r = await fetch(XSEMU_CATALOG, { headers: UA });
    if (!r.ok) throw new Error(`GitHub ${r.status}`);
    const cat = await r.json();
    const e = (Array.isArray(cat) ? cat : cat.runners || []).find((x) => x.id === 'larp-gimzzy');
    if (!e?.assetUrl || !e.releaseTag) return [];
    return [{ tag: e.releaseTag, name: `GIMZZY larp ${e.releaseTag}`, date: '', url: e.assetUrl.replace('{tag}', e.releaseTag),
      size: e.assetSize || 0, sha: e.assetSha256 }];
  }
  // LarpCity: nur die NVIDIA-Windows-Releases – keine Vorab-/Test-Versionen, nicht die AMD- und Linux-Ausgaben (-amd,
  // -linux), keine zurückgezogenen; das Paket ist die FULL-Zip (die UPDATE-Zip enthält keine DLSS-Dateien).
  const r = await fetch(`${LARP_API}/releases?per_page=30`, { headers: { ...UA, Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error(`GitHub ${r.status}`);
  return (await r.json()).filter((x) => !x.draft && (pre || !x.prerelease) && !/withdrawn|zurückgezogen|\btest\b|-amd|-linux|\bamd\b|linux/i.test(`${x.name} ${x.tag_name}`)).map((x) => {
    const a = (x.assets || []).find((f) => /windows-FULL\.zip$/i.test(f.name) && !/amd|linux/i.test(f.name) && f.size > 0);
    return a && { tag: x.tag_name, name: x.name || x.tag_name, date: x.published_at, url: a.browser_download_url, size: a.size,
      sha: (a.digest || '').replace(/^sha256:/i, '') || ((x.body || '').match(/zip[^`\n]*`([0-9a-f]{64})`/i) || [])[1] };
  }).filter(Boolean).sort((p, q) => new Date(q.date) - new Date(p.date));
}
// options.ini: die neue Datei des Pakets, aber mit den Werten, die schon gesetzt waren (gleicher Schlüssel).
function mergeIni(oldFile, newFile) {
  let old; try { old = fs.readFileSync(oldFile, 'utf8'); } catch { return; }
  const vals = {};
  for (const l of old.split(/\r?\n/)) { const m = l.match(/^\s*([^#;\[\s][^=]*?)\s*=\s*(.*)$/); if (m) vals[m[1]] = m[2]; }
  let neu; try { neu = fs.readFileSync(newFile, 'utf8'); } catch { fs.copyFileSync(oldFile, newFile); return; }
  const eol = neu.includes('\r\n') ? '\r\n' : '\n';
  fs.writeFileSync(newFile, neu.split(/\r?\n/).map((l) => {
    const m = l.match(/^(\s*)([^#;\[\s][^=]*?)(\s*=\s*)(.*)$/);
    return m && m[2] in vals ? m[1] + m[2] + m[3] + vals[m[2]] : l;
  }).join(eol));
}
function moveKeep(from, to, ch) {
  for (const parts of CNF_KEEP) {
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
// `local`: ein Paket, das der Nutzer selbst geladen hat (z. B. GIMZZYs Zip von seinem Fluxer-Server) – ohne
// Prüfsumme der Quelle; die eigene SHA-256 steht danach im Protokoll und in lqid-version.json.
async function pkgInstall(id, dir, ch, local) {
  const n = PKG[id].name;
  let rel, buf;
  if (local) {
    const base = path.basename(local);
    rel = { tag: (base.match(/(\d+(?:\.\d+){1,3})/) || [])[1] || base.replace(/\.zip$/i, ''), name: base, date: fs.statSync(local).mtime.toISOString() };
    send(ch, `▸ ${M('pkgLocal', { n, f: base })}`);
    buf = fs.readFileSync(local);
  } else {
    rel = (await pkgReleases(id))[0];
    if (!rel) { send(ch, `✗ ${M('cnfNoRel', { n })}`); return false; }
    send(ch, `▸ ${M('cnfDl', { n, tag: rel.tag, mb: rel.size ? (rel.size / 1048576).toFixed(1) : '~170' })}`);
    const r = await fetch(rel.url, { headers: { 'User-Agent': 'LQID-VI-Launcher' } });
    if (!r.ok) throw new Error(`Download ${r.status}`);
    buf = Buffer.from(await r.arrayBuffer());
  }
  const want = rel.sha;
  const got = require('crypto').createHash('sha256').update(buf).digest('hex');
  if (want && want.toLowerCase() !== got) { send(ch, `✗ ${M('cnfShaBad')}`); return false; }
  send(ch, want ? `✓ ${M('cnfSha')}` : local ? `· SHA-256 ${require('crypto').createHash('sha256').update(buf).digest('hex')}` : `! ${M('cnfNoSha')}`);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(dir, 'new.tmp');
  fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  const zip = path.join(tmp, 'package.zip');
  fs.writeFileSync(zip, buf);
  send(ch, `▸ ${M('cnfUnpack')}`);
  const x = await run('powershell.exe', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath ${psq(zip)} -DestinationPath ${psq(path.join(tmp, 'x'))} -Force`]);
  if (x.code !== 0) { send(ch, x.out || x.err || 'Expand-Archive'); return false; }
  const pkg = findPkg(path.join(tmp, 'x'));
  if (!pkg) { send(ch, '✗ bin\\larp.exe fehlt im Paket'); return false; }
  const cur = cnfCur(dir), prev = cnfPrev(dir);
  if (fs.existsSync(cur)) {
    send(ch, `▸ ${M('cnfMove')}`);
    moveKeep(cur, pkg, ch);
    mergeIni(path.join(cur, 'options.ini'), path.join(pkg, 'options.ini'));
    fs.rmSync(prev, { recursive: true, force: true });
    fs.renameSync(cur, prev);
  }
  fs.renameSync(pkg, cur);
  fs.writeFileSync(path.join(cur, 'lqid-version.json'), JSON.stringify({ tag: rel.tag, name: rel.name, date: rel.date, sha256: got, installedAt: new Date().toISOString() }, null, 2));
  fs.writeFileSync(path.join(dir, `.lqid-${id}`), `LQID VI Launcher: ${n}\n`);
  fs.rmSync(tmp, { recursive: true, force: true });
  send(ch, `✓ ${M('cnfDone', { n, tag: rel.tag })}`);
  return true;
}
async function pkgCheck(id, dir, source) {
  const n = PKG[id].name;
  if (!fs.existsSync(path.join(cnfCur(dir), PKG_EXE))) return { ok: false, msg: M('noCnf', { n }) };
  const v = cnfVersion(cnfCur(dir)) || {};
  let list;
  try { list = await pkgReleases(id); } catch { return { ok: false, msg: M('cnfOffline', { n, host: PKG[id].host }), hash: v.tag || '–', date: v.date, subject: v.name || '' }; }
  // Ohne Datum (GIMZZY): nach Versionsnummer – eine selbst eingespielte 3.0.0 wird nicht von einer 2.0.0 „aktualisiert“.
  const num = (t) => String(t || '').match(/\d+/g)?.map(Number) || [];
  const gt = (p, q) => { const a = num(p), b = num(q); for (let i = 0; i < Math.max(a.length, b.length); i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); } return false; };
  // Dieselbe Version neu hochgeladen (andere SHA-256 unter demselben Namen, z. B. ein reparierter Build) zählt auch.
  const reup = (x) => x.tag === v.tag && x.sha && v.sha256 && x.sha.toLowerCase() !== v.sha256.toLowerCase();
  // Kennt die Quelle die installierte Version gar nicht, kam sie von woanders (z. B. larp-amd, bevor das Projekt auf
  // LarpCity umgestellt wurde) – dann ist die neueste der Quelle das Update, egal welches Datum älter ist. Eine selbst
  // eingespielte Zip (GIMZZY) zählt nicht als „fremd“: die vergleicht weiter nach Versionsnummer.
  const known = list.some((x) => x.tag === v.tag);
  const foreign = v.tag && !known && !(v.name || '').toLowerCase().endsWith('.zip') && !(id === 'gimzzy');
  const newer = foreign ? list.slice(0, 1)
    : v.tag ? list.filter((x) => reup(x) || (x.tag !== v.tag && (x.date ? new Date(x.date) > new Date(v.date || 0) : gt(x.tag, v.tag)))) : list.slice(0, 1);
  return { ok: true, source, fellBack: false, branch: 'release', ff: true, hash: v.tag || '?', date: v.date, subject: v.name || '',
    behind: newer.length, log: newer.map((x) => ({ hash: x.tag, date: x.date, subject: x.name })) };
}
async function pkgSetup(id, dir, gameExe) {
  if (game || updating) return { ok: false, msg: M('stillRun') };
  const n = PKG[id].name;
  updating = true;
  try {
    const fresh = !fs.existsSync(path.join(cnfCur(dir), PKG_EXE));
    if (fresh) {
      send('inst:step', { id: 'clone', state: 'run' });
      const ok = await pkgInstall(id, dir, 'inst:log').catch((e) => { send('inst:log', String(e)); return false; });
      send('inst:step', { id: 'clone', state: ok ? 'ok' : 'err' });
      if (!ok) return { ok: false, msg: M('cnfFail', { n }) };
    } else send('inst:step', { id: 'clone', state: 'ok' });
    fs.writeFileSync(path.join(dir, `.lqid-${id}`), `LQID VI Launcher: ${n}\n`);
    // Ein neu installiertes Paket ohne Spielstände bekommt die neuesten der anderen Projekte.
    if (fresh) {
      let all = {}; try { all = JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')); } catch { /* noch keine */ }
      const r = savesAuto({ ...DEFAULTS, ...all, project: id, [PKG[id].dirKey]: dir }, 'inst:log');
      if (r) send('inst:log', `✓ ${r}`);
    }
    send('inst:step', { id: 'dlss', state: 'run' });
    const gd = gameExe && fs.existsSync(gameExe) ? path.dirname(gameExe) : '';
    let c;
    if (id === 'gimzzy') {
      // GIMZZY braucht gegen Abstürze die NVIDIA-Einstellung 0x001abc0f für larp.exe: sein bin\nvidia-profile.ps1 prüft
      // (-Status) und setzt sie als Admin (Windows fragt einmal); ohne NVIDIA-Treiber meldet -Status „passt“.
      const ps1 = path.join(cnfCur(dir), 'bin', 'nvidia-profile.ps1');
      c = 0;
      if (fs.existsSync(ps1)) {
        const st = await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1, '-Status']);
        if (st.code !== 0) {
          send('inst:log', `▸ ${M('larpNv')}`);
          const r = await run('powershell.exe', ['-NoProfile', '-Command', `try { $p = Start-Process -FilePath powershell.exe -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File',${psq(`"${ps1}"`)} -Verb RunAs -Wait -PassThru; exit $p.ExitCode } catch { exit 1 }`]);
          c = r.code; send('inst:log', r.code === 0 ? '✓ nvidia-profile' : `! ${M('larpNvFail')}`);
        } else send('inst:log', '✓ nvidia-profile');
      }
      if (!gameExe || !fs.existsSync(gameExe)) send('inst:log', `! ${M('noGame')}`);
    } else if (id === 'larp') {
      // larps configure.ps1 trägt nur den Spielordner ein (DLSS/FSR liegen im Paket); ohne bekannten Ordner fragt es selbst.
      if (gd) {
        const r = await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(cnfCur(dir), 'bin', 'configure.ps1'), '-GameDir', gd]);
        c = r.code; send('inst:log', r.code === 0 ? `✓ ${M('larpGame', { d: gd })}` : (r.err || r.out));
      } else c = await visibleCmd(dir, n, ['configure.cmd']);
      if (c === 0 && /nvidia/i.test((await run('powershell.exe', ['-NoProfile', '-Command', '(Get-CimInstance Win32_VideoController).Name -join ";"'])).out)) {
        send('inst:log', `▸ ${M('larpNv')}`);
        const exe = path.join(cnfCur(dir), 'bin', 'larp.exe');
        const r = await run('powershell.exe', ['-NoProfile', '-Command', `try { $p = Start-Process -FilePath ${psq(exe)} -ArgumentList 'nv-profile','--mb','2048' -Verb RunAs -Wait -PassThru; exit $p.ExitCode } catch { exit 1 }`]);
        send('inst:log', r.code === 0 ? '✓ nv-profile' : `! ${M('larpNvFail')}`);
      }
    } else {
      // CNFs configure.cmd fragt selbst (Spielordner, Größe, Add-ons, DLSS/Streamline/FSR, Treiber-Einstellung) –
      // in einem eigenen Fenster, der Launcher wartet, bis es zu ist.
      send('inst:log', `▸ ${M('cnfSetup', { n })}`);
      const extra = gd && !fs.existsSync(path.join(dir, `.lqid-${id}-configured`)) ? ['-GameDir', `"${gd}"`] : [];
      c = await visibleCmd(dir, n, ['configure.cmd', ...extra]);
    }
    if (c === 0) fs.writeFileSync(path.join(dir, `.lqid-${id}-configured`), new Date().toISOString());
    send('inst:step', { id: 'dlss', state: c === 0 ? 'ok' : 'err' });
    return c === 0 ? { ok: true, msg: M('iDone') } : { ok: false, msg: M('fail') };
  } finally { updating = false; }
}
function visibleCmd(dir, n, cmd) {
  return new Promise((resolve) => {
    const args = ['/d', '/c', 'start', `"${n} – configure"`, '/wait', 'cmd.exe', '/d', '/c', ...cmd];
    const p = spawn('cmd.exe', args, { cwd: cnfCur(dir), windowsVerbatimArguments: true, windowsHide: false });
    p.on('error', () => resolve(1)); p.on('exit', (code) => resolve(code ?? 1));
  });
}

// ------------------------------------------------------------ Spielstände zwischen den Projekten übertragen
// Alle Projekte spielen dasselbe Spiel (Titel 7952987A) und speichern gleich: saves\ und storage\ in data\7952987A
// (Darner/Victory unter %LOCALAPPDATA%, die Pakete in ihrem Ordner). Übertragen = diese beiden kopieren, die bisherigen
// des Ziels vorher nach <Launcher-Daten>\save-backups\<Projekt>-<Zeit> sichern.
const SAVE_PARTS = ['saves', 'storage'];
function saveRoot(cfg, id) {
  if (id === 'gimzzy' && fs.existsSync(path.join(projDir({ ...cfg, project: id }), 'current', 'bin', 'launch.ps1'))) return path.join(GIMZZY_HOME, 'data', '7952987A');
  if (PKG[id]) return path.join(projDir({ ...cfg, project: id }), 'current', 'data', '7952987A');
  return cfg.victoryDir ? path.join(fl(cfg.victoryDir).home, 'data', '7952987A') : '';
}
function newest(dir) {
  let t = 0;
  try {
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, d.name);
      t = Math.max(t, d.isDirectory() ? newest(p) : fs.statSync(p).mtimeMs);
    }
  } catch { /* fehlt */ }
  return t;
}
const projName = (cfg, id) => (PKG[id] ? PKG[id].name : isDarner(cfg.victoryDir || '') ? 'Darner' : 'Victory');
function savesInfo(cfg) {
  return ['victory', ...Object.keys(PKG)].map((id) => {
    const root = saveRoot(cfg, id);
    const t = root ? newest(path.join(root, 'saves')) : 0;
    return { id, name: projName(cfg, id), root, time: t ? new Date(t).toISOString() : '' };
  });
}
function savesCopy(cfg, from, to) {
  if (from === to) return { ok: false, msg: M('savesSame') };
  const src = saveRoot(cfg, from), dst = saveRoot(cfg, to);
  if (!src || !newest(path.join(src, 'saves'))) return { ok: false, msg: M('savesNone', { from: projName(cfg, from) }) };
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const bak = path.join(CFG_DIR, 'save-backups', `${to}-${stamp}`);
  for (const part of SAVE_PARTS) {
    const d = path.join(dst, part);
    if (fs.existsSync(d)) { fs.mkdirSync(bak, { recursive: true }); fs.cpSync(d, path.join(bak, part), { recursive: true }); fs.rmSync(d, { recursive: true, force: true }); }
    const sp = path.join(src, part);
    if (fs.existsSync(sp)) { fs.mkdirSync(dst, { recursive: true }); fs.cpSync(sp, d, { recursive: true }); }
  }
  return { ok: true, msg: M('savesCopied', { from: projName(cfg, from), bak: fs.existsSync(bak) ? bak : '–' }) };
}
// Nach einer Neuinstallation: die neuesten Spielstände der anderen Projekte, falls das neue noch keine hat.
function savesAuto(cfg, ch) {
  try {
    const all = savesInfo(cfg);
    const me = all.find((x) => x.id === cfg.project);
    if (me?.time) return '';
    const best = all.filter((x) => x.id !== cfg.project && x.time).sort((a, b) => (a.time < b.time ? 1 : -1))[0];
    if (!best) return '';
    const r = savesCopy(cfg, best.id, cfg.project);
    return r.ok ? r.msg : '';
  } catch (e) { send(ch, `! ${e.message}`); return ''; }
}
// Neue Pakete, die der Nutzer selbst lädt (GIMZZY teilt seine nur auf seinem Fluxer-Server, dort braucht es seine
// Anmeldung – das lädt der Launcher nicht selbst): im Downloads-Ordner die neueste passende Zip, die nach der
// installierten Version heruntergeladen wurde, fertig ist (seit 20 s unverändert) und nicht schon installiert ist.
const ZIP_NAME = { gimzzy: /^gimzzy(?!.*(?:src|source)).*\.zip$/i };
async function pkgScanZip(id, dir) {
  if (!ZIP_NAME[id]) return null;
  const dl = path.join(os.homedir(), 'Downloads');
  let files = [];
  try { files = fs.readdirSync(dl).filter((f) => ZIP_NAME[id].test(f)).map((f) => ({ f: path.join(dl, f), st: fs.statSync(path.join(dl, f)) })); } catch { return null; }
  const z = files.filter((x) => x.st.isFile() && Date.now() - x.st.mtimeMs > 20000).sort((a, b) => b.st.mtimeMs - a.st.mtimeMs)[0];
  if (!z) return null;
  const v = cnfVersion(cnfCur(dir));
  if (v) {
    let since = Date.parse(v.installedAt || '') || 0;
    if (!since) try { since = fs.statSync(path.join(cnfCur(dir), 'lqid-version.json')).mtimeMs; } catch { /* kein Datum */ }
    if (z.st.mtimeMs <= since) return null;
    const sha = await new Promise((res) => { const h = require('crypto').createHash('sha256'); fs.createReadStream(z.f).on('data', (d) => h.update(d)).on('end', () => res(h.digest('hex'))).on('error', () => res('')); });
    if (!sha || sha === v.sha256) return null;
  }
  return { file: z.f, name: path.basename(z.f) };
}
ipcMain.handle('pkg:scanZip', (_e, id, dir) => pkgScanZip(id, dir).catch(() => null));
ipcMain.handle('pkg:installZip', async (_e, id, dir, file) => {
  if (!PKG[id] || !fs.existsSync(file || '')) return { ok: false, msg: '?' };
  if (game || updating || (await victoryRunning())) return { ok: false, msg: M('stillRun') };
  updating = true;
  try {
    const ok = await pkgInstall(id, dir, 'upd:log', file).catch((e) => { send('upd:log', String(e)); return false; });
    return ok ? { ok: true, msg: M('cnfDone', { n: PKG[id].name, tag: path.basename(file) }) } : { ok: false, msg: M('cnfFail', { n: PKG[id].name }) };
  } finally { updating = false; }
});
ipcMain.handle('pkg:fromZip', async (_e, id, dir) => {
  if (!PKG[id]) return { ok: false, msg: '?' };
  if (game || updating) return { ok: false, msg: M('stillRun') };
  const pick = await dialog.showOpenDialog(win, { filters: [{ name: 'Zip', extensions: ['zip'] }], properties: ['openFile'] });
  if (pick.canceled || !pick.filePaths[0]) return { ok: false, cancel: true };
  updating = true;
  try {
    const ok = await pkgInstall(id, dir, 'inst:log', pick.filePaths[0]).catch((e) => { send('inst:log', String(e)); return false; });
    return ok ? { ok: true, msg: M('cnfDone', { n: PKG[id].name, tag: path.basename(pick.filePaths[0]) }) } : { ok: false, msg: M('cnfFail', { n: PKG[id].name }) };
  } finally { updating = false; }
});
ipcMain.handle('saves:info', (_e, cfg) => savesInfo(cfg));
ipcMain.handle('saves:copy', async (_e, cfg, from, to) => {
  if (game || updating || (await victoryRunning())) return { ok: false, msg: M('stillRun') };
  try { return savesCopy(cfg, from, to); } catch (e) { return { ok: false, msg: String(e.message || e) }; }
});
