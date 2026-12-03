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
const MANDY_LOGS = path.join(LOCAL, 'Leonida', 'logs');
// Mandy (ProjectLeonida/mandy): ihre Laufzeit liegt in d3d12\ (ein Victory-Abkömmling mit LEONIDA_*-Schaltern).
const isMandy = (dir) => !!dir && fs.existsSync(path.join(dir, 'd3d12', 'Cargo.toml'));
const leonidaExe = (dir) => path.join(dir, 'd3d12', 'target', 'diag', 'leonida.exe');
// foxhound (readmet3xt-lab/foxhound): eigenständiger Victory-Fork ohne F1-Menü-Datei – Einstellungen gibt der
// Launcher als Startparameter von scripts\play-foxhound.ps1 mit (gespeichert in lqid-foxhound-settings.txt).
const isFox = (dir) => !!dir && fs.existsSync(path.join(dir, 'scripts', 'play-foxhound.ps1')) && !fs.existsSync(path.join(dir, 'scripts', 'play-nvidia.ps1'));
const projDir = (cfg) => (cfg.project === 'victory' ? cfg.victoryDir : cfg.project === 'foxhound' ? cfg.foxDir || 'C:\\Dev\\foxhound' : cfg.mandyDir || 'C:\\Dev\\Mandy');
const FOX_URL = 'https://github.com/readmet3xt-lab/foxhound.git';
// Streamline (DLSS + Frame Generation) für foxhound: eigene Einstellung, foxhounds Standardpfad oder der des Launchers.
const FOX_SL = path.join(LOCAL, 'LqidVictoryLauncher', 'streamline', 'bin', 'x64');
function foxStreamline() {
  for (const d of [process.env.VICTORY_STREAMLINE_DIR, 'C:\\dev\\sdk\\streamline-sdk-v2.14.16\\bin\\x64', FOX_SL]) {
    if (d && fs.existsSync(path.join(d, 'sl.interposer.dll')) && fs.existsSync(path.join(d, 'sl.dlss.dll'))) return d;
  }
  return '';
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
const isVictory = (d) => fs.existsSync(path.join(d, '.victory-root')) || fs.existsSync(path.join(d, '.darner-root')) || fs.existsSync(path.join(d, 'scripts', 'play-foxhound.ps1'));
// Darner (codeberg.org/TrustNo1-Coder/Darner) ist Victory unter neuem Namen: gleiches F1-Menü, gleiche Skripte,
// nur DARNER_ statt VICTORY_, darner.exe, crates/darner-*. Der Launcher nimmt intern weiter die VICTORY_-Namen und
// übersetzt beim Lesen/Schreiben der Einstellungen und beim Start.
const isDarner = (d) => !!d && fs.existsSync(path.join(d, '.darner-root'));
const DARNER_URL = 'https://git.gtahub.st/TrustNo1/Darner.git';   // seit 03.12.2026 (vorher Codeberg, dann Codefloe)
const DARNER_LOGS = path.join(LOCAL, 'darner', 'logs');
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
  noFox:     ['foxhound ist noch nicht installiert (scripts\\play-foxhound.ps1 fehlt) – unter „Installieren“ einrichten.', 'foxhound is not installed yet (scripts\\play-foxhound.ps1 missing) – set it up under “Install”.'],
  iDlssFox:  ['NVIDIA Streamline (DLSS + Frame Generation) herunterladen – ca. 260 MB', 'Downloading NVIDIA Streamline (DLSS + frame generation) – about 260 MB'],
  noMandy:   ['Mandy ist noch nicht installiert (scripts\\play-d3d12.ps1 fehlt) – unter „Installieren“ einrichten.', 'Mandy is not installed yet (scripts\\play-d3d12.ps1 missing) – set it up under “Install”.'],
  allLater:  ['„Alles vorladen“ geht ab dem nächsten Start (Mandy baut erst ihre Laufzeit).', '“Preload everything” works from the next start (Mandy builds its runtime first).'],
  subs:      ['Submodule aktualisieren', 'Updating submodules'],
  mUpdate:   ['Mandy wird aktualisiert …', 'Updating Mandy …'],
  mClone:    ['Mandy wird heruntergeladen …', 'Downloading Mandy …'],
  mNotEmpty: ['{dir} ist nicht leer – bitte einen leeren Ordner wählen.', '{dir} is not empty – choose an empty folder.'],
  mGot:      ['Mandy ist auf dem neuesten Stand.', 'Mandy is up to date.'],
  mGetFail:  ['Mandy konnte nicht geladen werden.', 'Mandy could not be downloaded.'],
  mMissing:  ['Mandy ist noch nicht heruntergeladen.', 'Mandy is not downloaded yet.'],
  mPython:   ['Python 3.12 wird installiert …', 'Installing Python 3.12 …'],
  mNoPython: ['Python 3.12 fehlt – bitte von python.org installieren.', 'Python 3.12 is missing – please install it from python.org.'],
  mBuild:    ['Mandy baut aus deinem Spiel nach {out} (dauert beim ersten Mal lange) …', 'Mandy builds from your game into {out} (takes long the first time) …'],
  mBuilt:    ['Mandy ist gebaut.', 'Mandy is built.'],
  mBuildFail:['Der Mandy-Bau ist abgebrochen – siehe Protokoll.', 'The Mandy build stopped – see the log.'],
  mOpened:   ['Mandys Launcher wird geöffnet.', 'Opening Mandy\'s launcher.'],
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
  if (cfg.project === 'foxhound') {
    const dir = projDir(cfg);
    return { victory: fs.existsSync(path.join(dir, 'scripts', 'play-foxhound.ps1')), game: fs.existsSync(cfg.gameExe),
      dlssFiles: !!foxStreamline(), built: fs.existsSync(path.join(dir, 'target', 'release', 'victory.exe')) };
  }
  if (cfg.project !== 'victory') {
    const dir = projDir(cfg);
    return {
      victory: fs.existsSync(path.join(dir, 'scripts', 'play-d3d12.ps1')),
      game: fs.existsSync(cfg.gameExe),
      dlssFiles: fs.existsSync(path.join(dir, 'd3d12', 'nvidia-sdk', 'Streamline', 'bin', 'x64', 'sl.interposer.dll')),
      built: fs.existsSync(leonidaExe(dir)),
    };
  }
  return {
    victory: fs.existsSync(path.join(cfg.victoryDir, 'scripts', 'play-nvidia.ps1')),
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
  const TRANSLATOR = isMandy(repo)
    ? ['d3d12/crates', 'd3d12/Cargo.lock', 'd3d12/rust-toolchain.toml']
    : isDarner(repo) ? ['crates/darner-shader', 'crates/darner-gpu/src/shader_cache.rs', 'Cargo.lock', 'rust-toolchain.toml']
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
const menuFile = (dir) => (isMandy(dir) ? path.join(dir, 'd3d12', 'leonida-settings.txt') : isFox(dir) ? path.join(dir, 'lqid-foxhound-settings.txt') : path.join(dir, fl(dir).settings));
const hasMnk = (dir) => fs.existsSync(path.join(dir, 'crates', `${fl(dir).crate}-hle`, 'src', 'modules', 'mnk.rs'));
ipcMain.handle('sys:mnk', (_e, dir) => hasMnk(dir));
ipcMain.handle('menu:read', (_e, dir) => {
  const out = {};
  try {
    for (const line of fs.readFileSync(menuFile(dir), 'utf8').split(/\r?\n/)) {
      const mm = line.match(/^\s*((?:VICTORY|LEONIDA|DARNER|FOX)_[A-Z0-9_]+)\s*=(.*)$/);
      if (mm) out[isFox(dir) ? mm[1] : toV(mm[1])] = mm[2].trim();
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
    const mm = line.match(/^\s*((?:VICTORY|LEONIDA|DARNER|FOX)_[A-Z0-9_]+)\s*=/);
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
ipcMain.on('sys:logs', (_e, project, dir) => { const d = project === 'victory' ? fl(dir || '').logs : MANDY_LOGS; fs.mkdirSync(d, { recursive: true }); shell.openPath(d); });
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
  return /"(victory|darner|leonida|leonida_sm)\.exe"/i.test(r.out);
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
  const play = path.join(dir, 'scripts', 'play-nvidia.ps1');
  const script = (() => { try { return fs.readFileSync(path.join(dir, 'scripts', isDarner(dir) ? 'play-nvidia.ps1' : 'play-foxhound.ps1'), 'utf8'); } catch { return ''; } })();
  const restartFile = path.join(dir, 'lqid-restart.txt');
  try { fs.unlinkSync(restartFile); } catch { /* keine */ }
  const a = ['-Exe', cfg.gameExe];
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
const PKG = require('../package.json');
const SELF_REPO = (PKG.launcherRepo || '').trim();          // "besitzer/repo"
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
// ------------------------------------------------------------ Mandy spielen
// Über Mandys scripts\play-d3d12.ps1 (baut leonida.exe bei Bedarf, übersetzt vor dem Start alle Shader und macht
// die Pipelines früherer Läufe). „Alles vorladen“: vorher zusätzlich `leonida warm` über ALLE Pipelines, die das
// Spiel je angelegt hat (nicht nur die zuletzt genutzten) – das Gründlichste, was Mandy kann.
function mandyEnv(cfg) {
  const data = path.join(LOCAL, 'Leonida', 'd3d12');
  return { ...toolEnv(), LEONIDA_GAME_DIR: path.dirname(cfg.gameExe), LEONIDA_CACHE_DIR: path.join(data, 'cache-2'), LEONIDA_DATA_DIR: path.join(data, 'data') };
}
function mandyNeedsBuild(dir) {
  try { return newestSource(path.join(dir, 'd3d12')) > fs.statSync(leonidaExe(dir)).mtimeMs + 1000; } catch { return true; }
}
function spawnGame(cmd, args, cwd, env, then) {
  const p = spawn(cmd, args, { cwd, env, windowsHide: true });
  game = p;
  let ended = false;
  const end = (code) => { if (ended) return; ended = true; if (game === p) game = null; then(code); };
  pipeLines(p.stdout, 'game:log'); pipeLines(p.stderr, 'game:log');
  p.on('error', (e) => { send('game:log', String(e)); end(1); });
  p.on('exit', (code) => end(code));
}
async function mandyPlay(cfg) {
  const dir = projDir(cfg);
  const play = path.join(dir, 'scripts', 'play-d3d12.ps1');
  if (!fs.existsSync(play)) return { ok: false, msg: M('noMandy') };
  if (!fs.existsSync(cfg.gameExe)) return { ok: false, msg: M('noGame') };
  const a = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', play, '-Game', path.dirname(cfg.gameExe)];
  const exe = leonidaExe(dir);
  const rebuild = fs.existsSync(exe) && mandyNeedsBuild(dir);
  if (rebuild) { a.push('-Rebuild'); send('game:log', `▸ ${M('autoBuild')}`); }
  const mode = cfg.mandyPreload || 'auto';
  if (mode === 'off') a.push('-NoPrecompile');
  if (cfg.mandyLog) a.push('-Log');
  const env = mandyEnv(cfg);
  for (const k of Object.keys(env)) if (/^LEONIDA_/.test(k) && !['LEONIDA_GAME_DIR', 'LEONIDA_CACHE_DIR', 'LEONIDA_DATA_DIR'].includes(k)) delete env[k];
  const start = () => spawnGame('powershell.exe', a, dir, env, (code) => send('game:exit', code));
  if (mode === 'all' && fs.existsSync(exe) && !rebuild) {
    // Erst alle Shader übersetzen, dann alle bekannten Pipelines bauen – danach startet das Spiel (sein eigenes
    // Vorkompilieren findet dann alles fertig vor und braucht nur Sekunden).
    send('game:log', 'Preloading all known pipelines (LQID: everything the game ever created) ...');
    const d3 = path.join(dir, 'd3d12');
    const rpf = path.join(path.dirname(cfg.gameExe), 'shaders.rpf');
    const wenv = { ...env, LEONIDA_LOG: 'error' };
    spawnGame(exe, ['shaders', fs.existsSync(rpf) ? rpf : path.dirname(cfg.gameExe)], d3, wenv, (c1) => {
      if (stopAsked) { stopAsked = false; send('game:exit', c1); return; }
      spawnGame(exe, ['warm'], d3, wenv, (c2) => {
        if (stopAsked) { stopAsked = false; send('game:exit', c2); return; }
        send('game:log', `Preload of all known pipelines done (${c2 === 0 ? 'ok' : 'code ' + c2}). Starting the game.`);
        start();
      });
    });
  } else {
    if (mode === 'all') send('game:log', `▸ ${M('allLater')}`);
    start();
  }
  return { ok: true };
}
let stopAsked = false;
// ------------------------------------------------------------ foxhound spielen
function readKv(file) {
  const out = {};
  try { for (const l of fs.readFileSync(file, 'utf8').split(/\r?\n/)) { const m = l.match(/^\s*((?:VICTORY|FOX)_[A-Z0-9_]+)\s*=(.*)$/); if (m) out[m[1]] = m[2].trim(); } } catch { /* keine */ }
  return out;
}
const psq = (v) => `'${String(v).replace(/'/g, "''")}'`;
async function foxPlay(cfg) {
  const dir = projDir(cfg);
  const play = path.join(dir, 'scripts', 'play-foxhound.ps1');
  if (!fs.existsSync(play)) return { ok: false, msg: M('noFox') };
  if (!fs.existsSync(cfg.gameExe)) return { ok: false, msg: M('noGame') };
  if (needsBuild(dir)) {
    updating = true;
    send('game:log', `▸ ${M('autoBuild')}`);
    const code = await cargoBuild(dir, 'game:log');
    updating = false;
    if (code !== 0) { send('game:log', `✗ ${M('autoFail')}`); return { ok: false, msg: M('autoFail') }; }
    send('game:log', `✓ ${M('built')}`);
  }
  const set = readKv(menuFile(dir));
  const a = [`& ${psq(play)}`, '-Exe', psq(cfg.gameExe)];
  if (set.FOX_CONSOLE === 'series-s') a.push('-SeriesS');
  if (set.FOX_RES) a.push('-Res', psq(set.FOX_RES));
  a.push('-Dlss', psq(set.FOX_DLSS || 'balanced'));
  if (set.FOX_FRAMEGEN === '1') a.push('-FrameGen');
  if (/^\d+$/.test(set.FOX_FPS || '')) a.push('-Fps', set.FOX_FPS);
  if ((cfg.foxPreload || 'auto') === 'off') a.push('-NoPrepare');
  const more = Object.entries(set).filter(([k]) => k.startsWith('VICTORY_')).map(([k, v]) => `${k}=${psq(v)}`);
  if (more.length) a.push('-More', `@{${more.join(';')}}`);
  const env = { ...toolEnv() };
  const sl = foxStreamline();
  if (sl) env.VICTORY_STREAMLINE_DIR = sl;
  spawnGame('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', a.join(' ')], dir, env, (code) => send('game:exit', code));
  return { ok: true };
}
ipcMain.handle('game:play', async (_e, cfg) => {
  if (game) return { ok: false, msg: M('running') };
  if (updating) return { ok: false, msg: M('updFirst') };
  if (await victoryRunning()) return { ok: false, msg: M('outside') };
  if (cfg.project === 'foxhound') return foxPlay(cfg);
  if (cfg.project !== 'victory') return mandyPlay(cfg);
  const play = path.join(cfg.victoryDir, 'scripts', 'play-nvidia.ps1');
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
  if (project === 'foxhound') {
    return {
      git: await has('git', ['--version']), vc: await hasVcTools(), rust: await has('cargo', ['--version']),
      repo: fs.existsSync(path.join(dir, '.git')), dlss: !!foxStreamline(),
      built: fs.existsSync(path.join(dir, 'target', 'release', 'victory.exe')), lqid: true,
    };
  }
  if (project !== 'victory') {
    return {
      git: await has('git', ['--version']), vc: await hasVcTools(), rust: await has('cargo', ['--version']),
      repo: fs.existsSync(path.join(dir, '.git')),
      dlss: fs.existsSync(path.join(dir, 'd3d12', 'nvidia-sdk', 'Streamline', 'bin', 'x64', 'sl.interposer.dll')),
      built: fs.existsSync(leonidaExe(dir)), lqid: true,
    };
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
ipcMain.handle('inst:run', async (_e, dir, srcUrl, pin, project) => {
  const fox = project === 'foxhound';
  const mandy = project !== 'victory' && !fox;
  const own = mandy || fox;   // kein LQID-Patch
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
      const c = await stepRun('clone', M('iClone'), 'git', mandy ? ['clone', '--recursive', MANDY_URL, dir] : fox ? ['clone', FOX_URL, dir] : ['clone', srcUrl || REPO_URL, dir]);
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
    if (!st.dlss && fox) {
      // NVIDIAs Streamline-SDK (DLSS + Frame Generation) aus NVIDIAs GitHub, nur bin\x64 wird behalten.
      const url = 'https://github.com/NVIDIA-RTX/Streamline/releases/download/v2.14.16/streamline-sdk-v2.14.16.zip';
      const tmp = path.join(os.tmpdir(), 'lqid-streamline');
      const ps1 = `$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; $t=${psq(tmp)}; Remove-Item $t -Recurse -Force -ErrorAction SilentlyContinue; New-Item -ItemType Directory -Force $t | Out-Null; ` +
        `Invoke-WebRequest -UseBasicParsing -Uri ${psq(url)} -OutFile (Join-Path $t 'sl.zip'); Expand-Archive (Join-Path $t 'sl.zip') (Join-Path $t 'x') -Force; ` +
        `$f = Get-ChildItem (Join-Path $t 'x') -Recurse -Filter 'sl.interposer.dll' | Where-Object { $_.FullName -match '\\bin\\x64\\sl\.interposer\.dll$' -and $_.FullName -notmatch '\\development\\' } | Select-Object -First 1; ` +
        `if (-not $f) { throw 'no bin\x64 in the Streamline archive' }; New-Item -ItemType Directory -Force ${psq(FOX_SL)} | Out-Null; Copy-Item (Join-Path $f.DirectoryName '*') ${psq(FOX_SL)} -Recurse -Force; Remove-Item $t -Recurse -Force; 'Streamline: ' + ${psq(FOX_SL)}`;
      const c = await stepRun('dlss', M('iDlssFox'), 'powershell.exe', ['-NoProfile', '-Command', ps1], dir);
      if (c !== 0) send('inst:log', `✗ ${M('iDlssFail')}`);
      done('dlss', c === 0 && !!foxStreamline());
    } else if (!st.dlss) {
      const sdk = mandy ? path.join(dir, 'd3d12', 'scripts', 'get-nvidia-sdks.ps1') : path.join(dir, 'scripts', 'get-nvidia-sdks.ps1');
      const c = await stepRun('dlss', M('iDlss'), 'powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', sdk], mandy ? path.join(dir, 'd3d12') : dir);
      if (c !== 0) send('inst:log', `✗ ${M('iDlssFail')}`);
      done('dlss', c === 0);
    } else done('dlss', true);
    // 7) Bauen
    const b = fox ? await stepRun('build', M('build'), 'cargo', ['build', '--release', '--locked', '-p', 'victory'], dir) : mandy
      ? await stepRun('build', M('build'), 'powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(dir, 'd3d12', 'scripts', 'build-nvidia.ps1')], path.join(dir, 'd3d12'))
      : await stepRun('build', M('build'), 'cargo', ['build', '--release', '--locked', '-p', fl(dir).crate], dir);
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

function mandyBuild(repo, ch) {
  return new Promise((resolve) => {
    const p = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(repo, 'd3d12', 'scripts', 'build-nvidia.ps1')], { cwd: path.join(repo, 'd3d12'), env: toolEnv(), windowsHide: true });
    pipeLines(p.stdout, ch); pipeLines(p.stderr, ch);
    p.on('error', (e) => { send(ch, String(e)); resolve(1); });
    p.on('exit', (c) => resolve(c ?? 1));
  });
}
ipcMain.handle('victory:build', async (_e, repo) => {
  if (game || (await victoryRunning())) return { ok: false, msg: M('stillRun') };
  if (isMandy(repo) || isFox(repo)) {
    updating = true;
    send('upd:log', `▸ ${M('build')}`);
    const c = isFox(repo) ? await cargoBuild(repo, 'upd:log') : await mandyBuild(repo, 'upd:log');
    updating = false;
    return { ok: c === 0, msg: c === 0 ? M('built') : M('fail') };
  }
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
    if (isMandy(repo)) await git(repo, ['submodule', 'update', '--init', '--recursive']);
    else if (!isFox(repo)) await ensureLqid(repo, 'upd:log');
    send('upd:log', `▸ ${M('build')}`);
    const code = isMandy(repo) ? await mandyBuild(repo, 'upd:log') : await cargoBuild(repo, 'upd:log');
    return code === 0 ? { ok: true, msg: M('rbDone', { h: short }) } : { ok: false, msg: M('fail') };
  } finally { updating = false; }
});
ipcMain.handle('upd:run', async (_e, { repo, branch, source, ff }) => {
  if (game || (await victoryRunning())) return { ok: false, msg: M('stillRun') };
  updating = true;
  const step = (label, cmd, args) => new Promise((resolve) => {
    send('upd:log', `▸ ${label}`);
    const p = spawn(cmd, gitArgs(cmd, args), { cwd: repo, windowsHide: true });
    pipeLines(p.stdout, 'upd:log'); pipeLines(p.stderr, 'upd:log');
    p.on('error', (e) => { send('upd:log', String(e)); resolve(1); });
    p.on('exit', (c) => resolve(c ?? 1));
  });
  if (isMandy(repo) || isFox(repo)) {
    // Mandy/foxhound: Update holen (eigene Änderungen vorher in lqid-local.patch), Submodule nachziehen, Laufzeit bauen.
    const d = await git(repo, ['diff', '--binary']);
    if (d.code === 0 && d.out.trim()) { fs.writeFileSync(path.join(repo, 'lqid-local.patch'), d.out + '\n'); send('upd:log', `▸ ${M('saveLocal')}`); await git(repo, ['checkout', '--', '.']); }
    let c = (await useSource(repo, source)) ? 0 : 1;
    if (c === 0) c = await step(M('dl'), 'git', ff ? ['merge', '--ff-only', `lqid-src/${source.branch}`] : ['reset', '--hard', `lqid-src/${source.branch}`]);
    if (c === 0) c = await step(M('subs'), 'git', ['submodule', 'update', '--init', '--recursive']);
    if (c === 0) { send('upd:log', `▸ ${M('build')}`); c = isFox(repo) ? await cargoBuild(repo, 'upd:log') : await mandyBuild(repo, 'upd:log'); }
    updating = false;
    return { ok: c === 0, msg: c === 0 ? M('done') : M('fail') };
  }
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

// ------------------------------------------------------------ Projekt Mandy (eigenes Projekt, eigener Ordner)
// Mandy (früher Project Leonida) hat einen eigenen Launcher, der beim Start die Laufzeit baut und die Shader vorab
// übersetzt. Dieser Launcher holt und aktualisiert Mandy und öffnet dessen Launcher – Victory bleibt unberührt.
const MANDY_URL = 'https://github.com/ProjectLeonida/mandy.git';
const MANDY_OUT = path.join(app.getPath('documents'), 'Leonida');
let mandyBusy = false;
async function mandyPython() {
  for (const v of ['3.14', '3.13', '3.12']) if (await has('py', [`-${v}`, '--version'])) return true;
  const r = await run('python', ['-c', 'import sys; sys.exit(0 if sys.version_info >= (3, 12) else 1)'], { env: toolEnv() });
  return r.code === 0;
}
function mandyRun(cmd, args, cwd, env) {
  return new Promise((resolve) => {
    const p = spawn(cmd, gitArgs(cmd, args), { cwd, env: env || toolEnv(), windowsHide: true });
    pipeLines(p.stdout, 'mandy:log'); pipeLines(p.stderr, 'mandy:log');
    p.on('error', (e) => { send('mandy:log', String(e)); resolve(1); });
    p.on('exit', (c) => resolve(c ?? 1));
  });
}
ipcMain.handle('mandy:state', async (_e, dir) => {
  const st = { git: fs.existsSync(path.join(dir, '.git')), built: fs.existsSync(MANDY_OUT), out: MANDY_OUT, python: await mandyPython() };
  if (st.git) {
    const h = (await git(dir, ['log', '-1', '--format=%h|%cI|%s'])).out.split('|');
    st.hash = h[0]; st.date = h[1]; st.subject = h.slice(2).join('|');
  }
  return st;
});
ipcMain.handle('mandy:get', async (_e, dir) => {
  if (mandyBusy) return { ok: false, msg: M('stillRun') };
  mandyBusy = true;
  try {
    let c;
    if (fs.existsSync(path.join(dir, '.git'))) {
      send('mandy:log', `▸ ${M('mUpdate')}`);
      c = await mandyRun('git', ['pull', '--ff-only'], dir);
      if (c === 0) c = await mandyRun('git', ['submodule', 'update', '--init', '--recursive'], dir);
    } else {
      if (fs.existsSync(dir) && fs.readdirSync(dir).length) return { ok: false, msg: M('mNotEmpty', { dir }) };
      send('mandy:log', `▸ ${M('mClone')}`);
      fs.mkdirSync(path.dirname(dir), { recursive: true });
      c = await mandyRun('git', ['clone', '--recursive', MANDY_URL, dir], path.dirname(dir));
    }
    return c === 0 ? { ok: true, msg: M('mGot') } : { ok: false, msg: M('mGetFail') };
  } finally { mandyBusy = false; }
});
ipcMain.handle('mandy:play', async (_e, dir) => {
  if (!fs.existsSync(path.join(dir, 'Launcher.bat'))) return { ok: false, msg: M('mMissing') };
  // Mandys eigener Launcher (Tkinter-Fenster): spielen, Einstellungen, Mods. Mit pyw ohne Konsolenfenster.
  const script = path.join(dir, 'tools', 'leonida_launcher.py');
  let v = null;
  for (const x of ['3.14', '3.13', '3.12']) if (await has('py', [`-${x}`, '--version'])) { v = x; break; }
  if (v && fs.existsSync(script)) spawn('pyw', [`-${v}`, '-I', script], { cwd: dir, detached: true, stdio: 'ignore', env: toolEnv() }).unref();
  else spawn('cmd.exe', ['/d', '/c', 'start', '""', 'Launcher.bat'], { cwd: dir, detached: true, stdio: 'ignore', env: toolEnv() }).unref();
  return { ok: true, msg: M('mOpened') };
});
