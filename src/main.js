// LQID VI Launcher – Hauptprozess für VODKA (github.com/skuza-oss/vodka, Spiegel git.gtahub.st/skuza/vodka).
//
// VODKA kommt als vodka-win64.zip (vodka.exe, shader-replace\, scripts\get-runtimes.ps1). Der Launcher startet
// vodka.exe selbst (run <Spiel> --execute) mit den LARP_*-Variablen wie VODKAs eigener Launcher; Spielstände und
// Shader-Cache liegen in <Ordner>\data und \cache. Die Laufzeitdateien (D3D12 Agility SDK, DLSS, Streamline, FSR,
// SDL3) lädt VODKAs eigenes Skript mit festen SHA-256.
//
// Paket SHA-256-geprüft nach <Ordner>\current, die Vorversion bleibt in <Ordner>\previous (Zurück-Knopf); was dem
// Nutzer gehört (Laufzeitdateien, Tastenbelegung, Mods) zieht bei jedem Update mit um.
//
// Bis 1.14 konnte der Launcher auch LarpCity. Ein alter LarpCity-Ordner (larpDir) dient nur noch zum Umstieg: sein
// Spielordner (game-dir.txt) und seine Spielstände, falls VODKA noch keine hat.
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
  vodka: {
    id: 'vodka', name: 'Tequila', dirKey: 'vodkaDir', def: 'C:\\Dev\\vodka', exe: 'tequila.exe', proc: 'tequila.exe',
    settings: 'lqid-vodka-settings.txt',
    sources: [{ id: 'recompdev/tequila', host: 'GitHub', web: 'https://github.com/recompdev/tequila', api: 'https://api.github.com/repos/recompdev/tequila', kind: 'github' }],
    // Alles neben vodka.exe, was nicht aus der Zip kommt: Laufzeitdateien von get-runtimes.ps1, VI-Ultrawides
    // uw-options.ini, die automatisch angelegte bindings.ini, Mods, die Einstellungen des MFG-Unlockers.
    keep: [['D3D12'], ['dlss'], ['dlss-int8'], ['streamline'], ['mfg'], ['fsr'], ['xess'], ['SDL3.dll'], ['sdl3-license.txt'],
      ['ultrawide'], ['mods'], ['bindings.ini'], ['RTX40MFG-UI.ini'], ['xinput1_4.dll'],
      // VISE (für Modmee) samt plugins\ – seine scripts\ nicht: so heißt auch VODKAs eigener Skript-Ordner.
      ['vise_core.dll'], ['ViceHook.dll'], ['vise.ini'], ['vise-bundle.json'], ['profiles'], ['plugins'],
      // DLSS 5 (Neural Rendering): RTX 50 nimmt dlss\nvngx_dlssnr.dll (liegt in dlss, oben), RTX 20/30/40 diesen Ordner.
      ['dlss-nr-compat']],
    tagOk: () => true,
    asset: (a) => a.name === 'tequila-win64.zip',
  },
};
// Im Ordner <Ordner>\current läuft Tequila (recompdev/tequila, Fork von VODKA mit demselben Aufruf – run <Spiel>
// --execute, dieselben LARP_*-Variablen, dieselbe settings.ini). vodka.exe wird nur noch erkannt, um von einer alten
// VODKA-Installation auf Tequila zu wechseln; danach entfernt removeVodka() alles von VODKA (außer Spielständen).
const BUILDS = {
  tequila: { build: 'tequila', name: 'Tequila', exe: 'tequila.exe', sources: PROJ.vodka.sources, asset: PROJ.vodka.asset },
  vodka: { build: 'vodka', name: 'VODKA', exe: 'vodka.exe', sources: [], asset: () => false },
};
const EXES = Object.values(BUILDS).map((b) => b.exe);
const buildId = () => 'tequila';
const pr = () => ({ ...PROJ.vodka, ...BUILDS[buildId()] });
// Das Programm, das in einem Ordner liegt: zuerst das des gewählten Builds, sonst das andere (noch nicht gewechselt).
function exeIn(d) {
  for (const e of [pr().exe, ...EXES]) if (fs.existsSync(path.join(d, e))) return path.join(d, e);
  return '';
}
const buildOf = (d) => { const e = path.basename(exeIn(d)).toLowerCase(); return Object.values(BUILDS).find((b) => b.exe === e) || null; };
const cur = (dir) => path.join(dir, 'current');
const prevDir = (dir) => path.join(dir, 'previous');
const settingsFile = (p, dir) => path.join(dir, pr(p).settings);
const GAME_EXE = 'game_scarlett_master.exe';

const DEFAULTS = { project: 'vodka', vodkaDir: 'C:\\Dev\\vodka', gameExe: '' };
// Alter LarpCity-Ordner (bis 1.14), nur zum Umstieg.
const oldLarp = (cfg) => cur(cfg.larpDir || 'C:\\Dev\\larp');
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
  viaCustom: ['Eigene Quelle: {h} · {r}', 'Own source: {h} · {r}'],
  vodkaGone: ['entfernt: {f}', 'removed: {f}'],
  vodkaAll: ['VODKA ist restlos entfernt ({n} Einträge). Spielstände und Mod-Einstellungen sind unberührt.', 'VODKA is removed completely ({n} entries). Saves and mod settings are untouched.'],
  vodkaSome: ['{n} VODKA-Einträge entfernt, {b} ließen sich nicht löschen (siehe Protokoll).', '{n} VODKA entries removed, {b} could not be deleted (see log).'],
  nvV:       ['NVIDIA: Shader-Profil im Treiber für tequila.exe (tequila.exe nvprofile – Windows fragt eventuell nach Admin-Rechten) …', 'NVIDIA: driver shader profile for tequila.exe (tequila.exe nvprofile – Windows may ask for admin rights) …'],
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
  noRt:      ['Tequilas Laufzeitdateien fehlen (D3D12 Agility SDK) – unter „Tequila installieren“ auf „Prüfen & reparieren“.', 'Tequila’s runtimes are missing (D3D12 Agility SDK) – use “Check & repair” under “Install Tequila”.'],
  gameUse:   ['Spielordner: {d}', 'Game folder: {d}'],
  modNoRel:  ['Kein Release von {m} mit Paket gefunden.', 'No {m} release with a package found.'],
  modDl:     ['{m} {tag} herunterladen ({mb} MB, GitHub) …', 'Downloading {m} {tag} ({mb} MB, GitHub) …'],
  modDone:   ['{m} {tag} ist installiert: {d}', '{m} {tag} is installed: {d}'],
  modConflict:['{f} liegt auch im mods-Ordner – die beiden Mods vertragen sich nicht, einen davon entfernen.', '{f} is in the mods folder too – the two mods don’t go together, remove one of them.'],
  modReplaced:['{f} gab es schon (nicht von diesem Launcher) – beiseitegelegt: {d}', '{f} was already there (not from this launcher) – set aside: {d}'],
  modAv:     ['{f} wurde beim Entpacken gesperrt oder entfernt – sehr wahrscheinlich vom Virenscanner (Windows Defender). Laut dem Mod-Autor ein Fehlalarm. Zum Installieren: Windows-Sicherheit → Viren- & Bedrohungsschutz → Schutzverlauf, dort die Datei zulassen, und unter Ausschlüsse den Ordner {d} hinzufügen. Dann erneut „Installieren“.', '{f} was blocked or removed while unpacking – most likely by the virus scanner (Windows Defender). The mod’s author calls that a false positive. To install: Windows Security → Virus & threat protection → Protection history, allow the file there, and add the folder {d} under Exclusions. Then “Install” again.'],
  modAvShort:['{f} vom Virenscanner blockiert – siehe Protokoll.', '{f} blocked by the virus scanner – see the log.'],
  modOn:     ['{m} ist an – wirkt beim nächsten Spielstart.', '{m} is on – takes effect at the next game start.'],
  modOff:    ['{m} ist aus – wirkt beim nächsten Spielstart.', '{m} is off – takes effect at the next game start.'],
  modRemoving: ['{m} wird entfernt …', 'Removing {m} …'],
  padFixed:  ['Steuerung: Springen wieder auf Leertaste, Rennen auf Shift (AutoPadLayout = 1, wie vor Tequila 0.7.2).', 'Controls: jump back on Space, sprint on Shift (AutoPadLayout = 1, as before Tequila 0.7.2).'],
  modAuto:   ['{m} braucht {d} – wird zuerst installiert.', '{m} needs {d} – installing it first.'],
  modExclOff: ['{o} ausgeschaltet – {m} und {o} vertragen sich nicht (beide auf F5 und an der Anzieh-Routine des Spiels).', '{o} switched off – {m} and {o} don’t work together (both use F5 and the game’s dressing routine).'],
  modReplacedBy: ['{o} entfernt – verträgt sich nicht mit {m}.', '{o} removed – it doesn’t work together with {m}.'],
  modRetired: ['{m} wird nicht mehr unterstützt – nur noch Entfernen.', '{m} is no longer supported – it can only be removed.'],
  modNeeded: ['{m} wird noch von {o} gebraucht – erst {o} entfernen.', '{m} is still needed by {o} – remove {o} first.'],
  modNeedsDep: ['{m} braucht {d} – bitte {m} neu installieren.', '{m} needs {d} – please install {m} again.'],
  modDepOff: ['{o} mit ausgeschaltet – läuft nur mit {m}.', '{o} switched off too – it only runs with {m}.'],
  saveBak:   ['Spielstände gesichert: {d}', 'Saves backed up: {d}'],
  saveRestored: ['Spielstand-Sicherung vom {t} zurückgeholt. Der Stand davor liegt als eigene Sicherung bereit.', 'Save backup from {t} restored. The state before it is kept as a backup of its own.'],
  saveNone:  ['Keine Spielstände gefunden.', 'No saves found.'],
  modDataBack: ['{m}: {n} eigene Einstellungs-Dateien aus der Sicherung zurückgeholt.', '{m}: {n} of your settings files restored from the backup.'],
  nrDl:      ['DLSS 5: Archiv laden ({mb} MB, GitHub, dieselbe Quelle wie Tequilas eigener Launcher) …', 'DLSS 5: downloading the archive ({mb} MB, GitHub, the same source as Tequila’s own launcher) …'],
  nrDone:    ['DLSS 5 (Neural Rendering) ist bereit – beim nächsten Spielstart aktiv, wenn es eingeschaltet ist.', 'DLSS 5 (Neural Rendering) is ready – active from the next game start when it is switched on.'],
  nrMissing: ['DLSS 5 ist eingeschaltet, aber die Datei nvngx_dlssnr.dll fehlt – Einstellungen → DLSS 5 → „Dateien laden“. Ohne sie bleibt es aus.', 'DLSS 5 is switched on but nvngx_dlssnr.dll is missing – Settings → DLSS 5 → “Download files”. Without it, it stays off.'],
  bindPinned: ['Steuerung: Tequilas eigener Launcher nutzt jetzt dieselbe Tastenbelegung wie dieser ({f}).', 'Controls: Tequila’s own launcher now uses the same key bindings as this one ({f}).'],
  modDel:    ['gelöscht: {f}', 'deleted: {f}'],
  modKept:   ['{f} bleibt – {a} braucht die Datei noch.', '{f} stays – {a} still needs it.'],
  modRestored: ['vorherige Datei zurückgeholt: {f}', 'previous file restored: {f}'],
  modRemoved: ['{m} ist komplett entfernt ({n} Einträge gelöscht).', '{m} is completely removed ({n} items deleted).'],
  modRemoveLeft: ['{m} ließ sich nicht ganz entfernen – Datei wohl noch in Benutzung. Spiel und Tequila-Launcher schließen und nochmal versuchen.', '{m} could not be removed completely – a file is probably still in use. Close the game and Tequila’s launcher and try again.'],
  modRemoveErr: ['{m} ließ sich nicht entfernen ({e}). Spiel und Tequila-Launcher schließen und nochmal versuchen.', '{m} could not be removed ({e}). Close the game and Tequila’s launcher and try again.'],
  sharedKeep:['Spielstände: gemeinsam mit VODKAs eigenem Launcher ({d}) – seine Spielstände gelten; die bisherigen dieses Launchers sind gesichert in {bak}.', 'Saves: shared with VODKA’s own launcher ({d}) – its saves are used; this launcher’s previous ones are backed up in {bak}.'],
  sharedCopy:['Spielstände: gemeinsam mit VODKAs eigenem Launcher ({d}) – die bisherigen dieses Launchers sind jetzt dort (Sicherung: {bak}).', 'Saves: shared with VODKA’s own launcher ({d}) – this launcher’s previous ones are there now (backup: {bak}).'],
  savesAt:   ['Spielstände: {d}', 'Saves: {d}'],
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
app.whenReady().then(() => { createWindow(); setTimeout(() => { try { watchBindings(); } catch { /* egal */ } }, 1500); });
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
  const p = pr(), c = cur(projDir(cfg, p.id));
  const dlssFiles = fs.existsSync(path.join(c, 'dlss', 'nvngx_dlss.dll'));
  return { installed: fs.existsSync(path.join(c, p.exe)), game: !!gameDir(cfg), dlssFiles };
});
// Der Spielordner (mit game_scarlett_master.exe): aus „Pfade“, sonst der aus einem alten LarpCity-Ordner (game-dir.txt).
function gameDir(cfg) {
  if (cfg.gameExe && fs.existsSync(cfg.gameExe)) return path.dirname(cfg.gameExe);
  try {
    const d = fs.readFileSync(path.join(oldLarp(cfg), 'game-dir.txt'), 'utf8').split(/\r?\n/)[0].trim();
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
ipcMain.on('sys:logs', (_e, p, dir) => { const d = dataDirsFor(dir).data; fs.mkdirSync(d, { recursive: true }); shell.openPath(d); });
ipcMain.on('sys:folder', (_e, p) => shell.openPath(p));
ipcMain.on('sys:open', (_e, url) => { if (/^https:\/\/(github\.com|git\.gtahub\.st)\//.test(url)) shell.openExternal(url); });
ipcMain.handle('dlg:pick', async (_e, { kind, current }) => {
  const r = kind === 'file'
    ? await dialog.showOpenDialog(win, { defaultPath: current, filters: [{ name: 'GTA VI', extensions: ['exe'] }], properties: ['openFile'] })
    : kind === 'image'
      ? await dialog.showOpenDialog(win, { defaultPath: current || undefined, filters: [{ name: M('images'), extensions: ['jpg', 'jpeg', 'png', 'webp'] }], properties: ['openFile'] })
      : await dialog.showOpenDialog(win, { defaultPath: current, properties: ['openDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});
// Läuft das Spiel schon (auch außerhalb des Launchers, auch ein altes LarpCity)? Nie zweimal auf einmal.
async function gameRunning() {
  const r = await run('tasklist', ['/NH', '/FO', 'CSV']);
  return /"(larp|vodka|tequila)\.exe"/i.test(r.out);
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
// ------------------------------------------------------------ Spielstände: derselbe Ort wie VODKAs eigener Launcher
// vodka-launcher.exe merkt sich seinen Spielstand- und Cache-Ordner in %APPDATA%\app.skuza.vodka\launcher-config.json
// (paths.dataDir / cacheDir; leer = data und cache daneben). Gibt es diese Datei, nimmt dieser Launcher genau dieselben
// Ordner – beide Launcher spielen dann denselben Spielstand und nutzen denselben Shader-Cache. Ohne VODKAs Launcher
// bleiben sie in <VODKA-Ordner>\data und \cache.
const vlBase = () => path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'app.skuza.vodka');
function vodkaLauncherPaths() {
  let c;
  try { c = JSON.parse(fs.readFileSync(path.join(vlBase(), 'launcher-config.json'), 'utf8').replace(/^﻿/, '')); } catch { return null; }
  const p = (c && c.paths) || {};
  return { data: p.dataDir || path.join(vlBase(), 'data'), cache: p.cacheDir || path.join(vlBase(), 'cache'), mods: p.modsDir || '' };
}
// Steuerung: beide Launcher nutzen dieselbe Tastenbelegung, die bindings.ini neben vodka.exe (in current; sie zieht
// bei VODKA-Updates mit, siehe KEEP). VODKAs eigener Launcher kann unter Einstellungen → Steuerung einen anderen Ort
// wählen (paths.bindings) und legt dort eine frische Standard-Belegung an – dann wäre die Steuerung je nach Launcher
// anders. Darum zeigt sein Eintrag immer auf diese Datei: geprüft beim Start dieses Launchers, vor jedem Spielstart und
// sobald Tequilas oder VODKAs Launcher seine Einstellungen speichert. Gibt es die eigene Datei noch nicht, wird seine übernommen.
const bindingsFile = (dir) => path.join(cur(dir), 'bindings.ini');
const samePath = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
// Die Einstellungen der Launcher, die das Projekt selbst mitbringt: Tequilas (app.tequila.launcher) und – solange noch
// vorhanden – VODKAs. Beide haben paths.bindings; leer heißt bei Tequila „bindings.ini im Spielordner“.
const ownLaunchers = () => [path.join(path.dirname(vlBase()), 'app.tequila.launcher', 'launcher-config.json'), path.join(vlBase(), 'launcher-config.json')];
function pinOne(f, dir, ch) {
  let raw, c; try { raw = fs.readFileSync(f, 'utf8'); c = JSON.parse(raw.replace(/^\uFEFF/, '')); } catch { return false; }
  const want = bindingsFile(dir), had = (c.paths && c.paths.bindings) || '';
  if (had && samePath(had, want)) return false;
  if (!fs.existsSync(want) && had && fs.existsSync(had)) { try { fs.copyFileSync(had, want); } catch { /* der Launcher legt sonst eine an */ } }
  c.paths = { ...(c.paths || {}), bindings: want };
  try { fs.writeFileSync(f, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(c, null, 2)); } catch { return false; }
  send(ch, `▸ ${M('bindPinned', { f: want })}`);
  return true;
}
function pinBindings(dir, ch = 'game:log') {
  if (!dir || !exeIn(cur(dir))) return false;
  let any = false;
  for (const f of ownLaunchers()) if (pinOne(f, dir, ch)) any = true;
  return any;
}
// VODKA 0.7.2 liest ältere Belegungen ohne „AutoPadLayout“ wörtlich (AutoPadLayout = 0, sein Launcher schreibt das
// beim Speichern sogar hinein). Dann landet Springen auf Shift statt Leertaste. Einmalig das alte Verhalten
// (AutoPadLayout = 1) herstellen; <VODKA-Ordner>\.lqid-padlayout merkt es sich, eine spätere eigene Wahl bleibt.
function padLayoutOnce(dir, ch = 'game:log') {
  const mark = path.join(dir, '.lqid-padlayout'), f = bindingsFile(dir);
  if (fs.existsSync(mark) || !fs.existsSync(f)) return false;
  let s = fs.readFileSync(f, 'utf8');
  const nl = s.includes('\r\n') ? '\r\n' : '\n';
  let changed = false;
  if (/^\s*AutoPadLayout\s*=\s*0\s*$/im.test(s)) { s = s.replace(/^(\s*AutoPadLayout\s*=\s*)0(\s*)$/im, '$11$2'); changed = true; }
  else if (!/^\s*AutoPadLayout\s*=/im.test(s)) { s = s.replace(/\s*$/, '') + nl + 'AutoPadLayout = 1' + nl; changed = true; }
  if (changed) { fs.writeFileSync(f, s); send(ch, `▸ ${M('padFixed')}`); }
  fs.writeFileSync(mark, new Date().toISOString());
  return changed;
}
let bindWatch = '';
function watchBindings() {
  const dir = projDir(readCfg(), 'vodka');
  try { pinBindings(dir); } catch { /* egal */ }
  try { padLayoutOnce(dir); } catch { /* egal */ }
  syncAllModData(dir);
  setInterval(() => { if (!updating) syncAllModData(projDir(readCfg(), 'vodka')); }, 5 * 60 * 1000);
  const files = ownLaunchers(), key = files.join('|');
  if (bindWatch === key) return;
  if (bindWatch) bindWatch.split('|').forEach((f) => fs.unwatchFile(f));
  bindWatch = key;
  // Speichert Tequilas (oder VODKAs) Launcher seine Einstellungen, zeigt seine Steuerung gleich wieder auf diese Datei.
  for (const f of files) fs.watchFile(f, { interval: 3000 }, () => { try { pinBindings(projDir(readCfg(), 'vodka')); } catch { /* egal */ } });
}
function dataDirsFor(dir) {
  const vl = vodkaLauncherPaths();
  if (vl) return { ...vl, shared: true };
  // VODKAs Launcher ist weg (removeVodka): die Spielstände bleiben, wo sie zuletzt waren – .lqid-shared-data merkt sich
  // den Ort. Der Shader-Cache kommt neu nach <Ordner>\cache.
  let pinned = ''; try { pinned = fs.readFileSync(path.join(dir, '.lqid-shared-data'), 'utf8').trim(); } catch { /* nie geteilt */ }
  if (pinned && fs.existsSync(pinned)) return { data: pinned, cache: path.join(dir, 'cache'), shared: false, pinned: true };
  return { data: path.join(dir, 'data'), cache: path.join(dir, 'cache'), shared: false };
}
// Einmal beim Umstieg auf den gemeinsamen Ort: Hat VODKAs Launcher schon Spielstände, gelten SEINE (dort wurde
// weitergespielt); die eigenen dieses Launchers werden vorher vollständig nach <Launcher-Daten>\save-backups kopiert
// und bleiben außerdem in <VODKA-Ordner>\data liegen. Hat er keine, kommen die eigenen dorthin. Danach merkt sich
// <VODKA-Ordner>\.lqid-shared-data den Ort, damit es nicht noch einmal passiert.
function sharedSaves(dir, ch) {
  const d = dataDirsFor(dir);
  if (!d.shared) return d;
  const marker = path.join(dir, '.lqid-shared-data');
  let done = ''; try { done = fs.readFileSync(marker, 'utf8').trim(); } catch { /* erster Lauf */ }
  if (done && path.resolve(done).toLowerCase() === path.resolve(d.data).toLowerCase()) return d;
  const own = path.join(dir, 'data', '7952987A'), sh = path.join(d.data, '7952987A');
  if (path.resolve(own).toLowerCase() !== path.resolve(sh).toLowerCase() && newest(path.join(own, 'saves'))) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const bak = path.join(CFG_DIR, 'save-backups', `lqid-launcher-${stamp}`);
    fs.mkdirSync(path.dirname(bak), { recursive: true });
    fs.cpSync(own, bak, { recursive: true });
    if (newest(path.join(sh, 'saves'))) send(ch, `✓ ${M('sharedKeep', { d: d.data, bak })}`);
    else {
      fs.mkdirSync(sh, { recursive: true });
      for (const part of [...SAVE_PARTS, 'settings.ini']) if (fs.existsSync(path.join(own, part))) fs.cpSync(path.join(own, part), path.join(sh, part), { recursive: true });
      send(ch, `✓ ${M('sharedCopy', { d: d.data, bak })}`);
    }
  }
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(marker, d.data);
  return d;
}
ipcMain.handle('saves:sync', async (_e, dir) => {
  const d = dataDirsFor(dir);
  if (d.shared && !game && !updating && !(await gameRunning())) { try { sharedSaves(dir, 'game:log'); } catch (e) { send('game:log', `! ${e.message}`); } }
  return d;
});
// ------------------------------------------------------------ Spielstand-Sicherungen
// Character-Mods können einen kaputten Look (Lucia ohne Kopf und Körper) in den Spielstand schreiben, und dann hilft
// auch Ausschalten nichts mehr. Darum vor jedem Spielstart (und vor jedem Mod-Installieren/-Entfernen) eine Kopie
// aller Spielstände nach <Launcher-Daten>\save-backups\auto-<Zeit>: nur, wenn sich seit der letzten etwas geändert
// hat, die letzten 20 bleiben. Wiederherstellen sichert vorher den jetzigen Stand und legt dann die Kopie zurück.
const SAVE_BAK = () => path.join(CFG_DIR, 'save-backups');
const KEEP_SAVE_BAKS = 20;
function saveDirs(data) {
  try { return fs.readdirSync(data, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(data, d.name, 'saves'))).map((d) => path.join(d.name, 'saves')); } catch { return []; }
}
function filesSig(root) {
  const out = [];
  const walk = (d, rel) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name), r = rel ? `${rel}/${e.name}` : e.name; if (e.isDirectory()) walk(p, r); else { const st = fs.statSync(p); out.push(`${r}:${st.size}:${Math.floor(st.mtimeMs)}`); } } };
  try { walk(root, ''); } catch { /* fehlt */ }
  return out.sort();
}
function saveBackups() {
  let list = [];
  try { list = fs.readdirSync(SAVE_BAK(), { withFileTypes: true }).filter((d) => d.isDirectory() && /^auto-/.test(d.name)); } catch { return []; }
  return list.map((d) => { let info = {}; try { info = JSON.parse(fs.readFileSync(path.join(SAVE_BAK(), d.name, 'lqid-backup.json'), 'utf8')); } catch { /* alt */ } return { name: d.name, ...info }; })
    .filter((b) => b.at && Array.isArray(b.dirs)).sort((a, b) => String(b.at).localeCompare(String(a.at)));
}
function backupSaves(dir, why, ch = '', force = false) {
  const data = dataDirsFor(dir).data, dirs = saveDirs(data);
  if (!dirs.length) return null;
  const sig = crypto.createHash('sha1').update(dirs.map((r) => `${r}|${filesSig(path.join(data, r)).join(',')}`).join(';')).digest('hex');
  const last = saveBackups()[0];
  if (!force && last && last.sig === sig) return null;
  const at = new Date();
  let name = `auto-${at.toISOString().replace(/[:.]/g, '-').slice(0, 23)}`;
  for (let i = 2; fs.existsSync(path.join(SAVE_BAK(), name)); i++) name = `${name.replace(/_\d+$/, '')}_${i}`;
  const dest = path.join(SAVE_BAK(), name);
  for (const r of dirs) fs.cpSync(path.join(data, r), path.join(dest, r), { recursive: true, preserveTimestamps: true });
  const newest = Math.max(0, ...dirs.flatMap((r) => filesSig(path.join(data, r)).map((l) => Number(l.split(':').pop()))));
  fs.writeFileSync(path.join(dest, 'lqid-backup.json'), JSON.stringify({ at: at.toISOString(), why, sig, dirs, data, newest: newest ? new Date(newest).toISOString() : '' }, null, 2));
  for (const old of saveBackups().slice(KEEP_SAVE_BAKS)) fs.rmSync(path.join(SAVE_BAK(), old.name), { recursive: true, force: true });
  if (ch) send(ch, `✓ ${M('saveBak', { d: dest })}`);
  return dest;
}
ipcMain.handle('saves:backups', () => saveBackups().map(({ name, at, why, newest }) => ({ name, at, why, newest })));
ipcMain.handle('saves:restore', async (_e, dir, name) => {
  if (game || updating || (await gameRunning())) return { ok: false, msg: M('stillRun') };
  const b = saveBackups().find((x) => x.name === name);
  if (!b) return { ok: false, msg: M('fail') };
  updating = true;
  try {
    const data = dataDirsFor(dir).data;
    backupSaves(dir, 'restore', 'game:log', false);
    for (const r of b.dirs) {
      const src = path.join(SAVE_BAK(), b.name, r), dst = path.join(data, r);
      if (!fs.existsSync(src)) continue;
      fs.rmSync(dst, { recursive: true, force: true });
      fs.cpSync(src, dst, { recursive: true, preserveTimestamps: true });
    }
    const t = new Date(b.newest || b.at).toLocaleString(LANG === 'en' ? 'en-GB' : 'de-DE');
    send('game:log', `✓ ${M('saveRestored', { t })}`);
    return { ok: true, msg: M('saveRestored', { t }) };
  } catch (e) { return { ok: false, msg: String(e.message || e) }; } finally { updating = false; }
});
ipcMain.on('saves:openBak', () => { fs.mkdirSync(SAVE_BAK(), { recursive: true }); shell.openPath(SAVE_BAK()); });
const vodkaIni = (dir) => path.join(dataDirsFor(dir).data, '7952987A', 'settings.ini');
const INI_LINE = /^\s*([a-z_]+)\s*=\s*([^;#]*)/;
function readVodkaIni(dir) {
  const out = {};
  try { for (const l of fs.readFileSync(vodkaIni(dir), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) { const m = l.match(INI_LINE); if (m) out[m[1]] = m[2].trim().toLowerCase(); } } catch { /* keine */ }
  return out;
}
// Felder, die VODKA im Abschnitt [untested] führt (crates/larp-game/src/settings.rs, untested(...)).
const UNTESTED_KEYS = /^(rt_\w+|bvh_quality|reflection_quality|global_illumination_quality|lighting_quality|directional_shadow_quality|local_shadow_quality|shadow_\w+|volumetrics_\w+|water_\w+|texture_streaming_quality|tree_\w+|mirror_quality|particle_quality|subsurface_scatter_quality|tessellation|texture_quality|async_compute_enabled|alpha_transmission|damage_models_enabled|decal_quality|deepsurface_quality|fur_display_quality|hair_\w+|lod_scale|grass_lod|tex_lod_\w+|pom_quality|imposter_quality|vehicle_\w+|weapon_max_texture_quality|ped_\w+)$/;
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
  // Neue Schlüssel in ihren Abschnitt, wie VODKA selbst schreibt: [untested] für die Felder, die VODKA so führt, sonst
  // [picture]. (VODKA liest die Werte nach Namen, egal in welchem Abschnitt – so bleibt die Datei aber ordentlich.)
  for (const [k, v] of Object.entries(left)) {
    if (v === 'default') continue;
    const sec = UNTESTED_KEYS.test(k) ? 'untested' : 'picture';
    let h = lines.findIndex((l) => l.trim().toLowerCase() === `[${sec}]`);
    if (h < 0) { while (lines.length && lines[lines.length - 1] === '') lines.pop(); if (lines.length) lines.push(''); lines.push(`[${sec}]`); h = lines.length - 1; }
    let end = h + 1;
    while (end < lines.length && !/^\s*\[/.test(lines[end])) end++;
    let at = end; while (at > h + 1 && lines[at - 1].trim() === '') at--;
    lines.splice(at, 0, `${k} = ${v}`);
  }
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bom + lines.join(eol) + eol);
}
ipcMain.handle('menu:read', (_e, p, dir) => ({ ...readVodkaIni(dir), ...readKv(settingsFile(p, dir)) }));
ipcMain.handle('menu:write', (_e, { p, dir, values }) => {
  const kv = {}, ini = {};
  for (const [k, v] of Object.entries(values)) (/^[a-z_]+$/.test(k) ? ini : kv)[k] = String(v);
  if (Object.keys(kv).length) writeKv(settingsFile(p, dir), kv);
  if (Object.keys(ini).length) writeVodkaIni(dir, ini);
  return true;
});
ipcMain.handle('menu:reset', (_e, p, dir) => {
  for (const file of [settingsFile(p, dir), vodkaIni(dir)]) {
    if (fs.existsSync(file)) fs.renameSync(file, file + '.bak');   // nie löschen, nur beiseitelegen
  }
  return true;
});

// ------------------------------------------------------------ DLSS 5 (Neural Rendering)
// VODKA 0.7.2+ kann DLSS 5, bringt die Datei aber nicht mit. Genau wie VODKAs eigener Launcher (launcher/src-tauri/
// src/runtimes.rs, Pakete „dlss-nr“ und „dlss-nr-compat“): das fest angepinnte Archiv dlss-unlocked NR-v0.10.11 laden,
// gegen seine SHA-256 prüfen, daraus nur die zwei Dateien holen und auch die prüfen. RTX 50: die von NVIDIA signierte
// nach dlss\nvngx_dlssnr.dll; RTX 20/30/40: die openNR-Fassung nach dlss-nr-compat\nvngx_dlssnr.dll (VODKA lädt die
// nur dort). VODKA verlangt dazu Windows (kein Wine), einen Upscaler und NVIDIA-Treiber 610.88 oder neuer.
const NR = {
  url: 'https://github.com/ShyVortex/dlss-unlocked/releases/download/NR-v0.10.11/dlss-unlocked-standalone-NR-v0.10.11.zip',
  size: 745405590, sha: 'ccdaeed76f8a1cf4247909b11635b79aa23a727012a7baf867c8b4796f7488e4',
  files: [
    { id: 'signed', from: 'OptiScaler/streamline/nvngx_dlssnr.dll', to: ['dlss', 'nvngx_dlssnr.dll'], sha: '2bc19bc09a7b89dd44f73e2ac0108fcc586e2154bdd0830f242f4f040e28789f' },
    { id: 'compat', from: 'nvngx_dlssnr.dll', to: ['dlss-nr-compat', 'nvngx_dlssnr.dll'], sha: 'cdfa6c1ec784867182164c7836f324f087b5c9f374d0c9fe46f54999feabf3ed' },
  ],
  minDriver: 61088,
};
function fileSha(p) {
  return new Promise((res) => {
    const h = crypto.createHash('sha256'), s = fs.createReadStream(p);
    s.on('data', (d) => h.update(d)); s.on('end', () => res(h.digest('hex'))); s.on('error', () => res(''));
  });
}
const nrShaCache = new Map();
async function nrFileOk(dir, f) {
  const p = path.join(cur(dir), ...f.to);
  let st; try { st = fs.statSync(p); } catch { return false; }
  const key = `${p}|${st.size}|${st.mtimeMs}`;
  if (!nrShaCache.has(key)) nrShaCache.set(key, (await fileSha(p)) === f.sha);
  return nrShaCache.get(key);
}
let gpuCache = null;
async function gpuInfo() {
  if (gpuCache) return gpuCache;
  const r = await run('nvidia-smi', ['--query-gpu=name,driver_version', '--format=csv,noheader']);
  const line = (r.out || '').split(/\r?\n/).find((l) => /rtx/i.test(l)) || (r.out || '').split(/\r?\n/)[0] || '';
  const [name = '', drv = ''] = line.split(',').map((x) => x.trim());
  const m = drv.match(/^(\d+)\.(\d+)/);
  const driver = m ? Number(m[1]) * 100 + Number(m[2].padEnd(2, '0').slice(0, 2)) : 0;
  const series = (name.match(/RTX\s*(\d)0\d0/i) || [])[1];
  gpuCache = { name, driverText: drv, driver, series: series ? Number(series) : 0, nvidia: r.code === 0 && !!name };
  return gpuCache;
}
gpuInfo.reset = () => { gpuCache = null; };
ipcMain.handle('nr:status', async (_e, dir) => {
  const g = await gpuInfo();
  const need = g.series >= 5 ? 'signed' : 'compat';
  const files = {}; for (const f of NR.files) files[f.id] = await nrFileOk(dir, f);
  return { gpu: g.name, driver: g.driverText, driverOk: !g.driver || g.driver >= NR.minDriver, rtx: g.series >= 2, need, ready: !!files[need], files, sizeMb: Math.round(NR.size / 1048576) };
});
let nrBusy = false;
ipcMain.handle('nr:install', async (_e, dir) => {
  if (nrBusy || updating) return { ok: false, msg: M('stillRun') };
  if (game || (await gameRunning())) return { ok: false, msg: M('stillRun') };
  if (!exeIn(cur(dir))) return { ok: false, msg: M('notInst', { p: pr().name }) };
  nrBusy = true;
  const ch = 'nr:log', tmp = path.join(dir, 'nr.tmp'), zip = path.join(tmp, 'nr.zip');
  try {
    fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
    send(ch, `▸ ${M('nrDl', { mb: Math.round(NR.size / 1048576) })}`);
    const r = await fetch(NR.url, { headers: { 'User-Agent': 'LQID-VI-Launcher' } });
    if (!r.ok || !r.body) throw new Error(`Download ${r.status}`);
    const out = fs.createWriteStream(zip), h = crypto.createHash('sha256');
    let got = 0, last = 0;
    for await (const chunk of r.body) {
      got += chunk.length; h.update(chunk);
      if (got > NR.size + 1048576) throw new Error('zu groß');
      if (!out.write(chunk)) await new Promise((res) => out.once('drain', res));
      const f = got / NR.size; if (f - last >= 0.01 || got === NR.size) { last = f; send('nr:progress', f); }
    }
    await new Promise((res, rej) => out.end((e) => (e ? rej(e) : res())));
    if (got !== NR.size || h.digest('hex') !== NR.sha) { send(ch, `✗ ${M('shaBad')}`); return { ok: false, msg: M('shaBad') }; }
    send(ch, `✓ ${M('sha')}`);
    // Nur die zwei Dateien aus dem 745-MB-Archiv holen (statt alles zu entpacken).
    const pairs = NR.files.map((f) => `@(${psq(f.from)}, ${psq(path.join(tmp, f.id + '.dll'))})`).join(', ');
    const ps = `$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[IO.Compression.ZipFile]::OpenRead(${psq(zip)}); try { foreach ($p in @(${pairs})) { $e=$z.Entries | Where-Object { $_.FullName.Replace('\\','/') -ceq $p[0] } | Select-Object -First 1; if (-not $e) { throw ('fehlt im Archiv: ' + $p[0]) }; [IO.Compression.ZipFileExtensions]::ExtractToFile($e, $p[1], $true) } } finally { $z.Dispose() }`;
    const x = await run('powershell.exe', ['-NoProfile', '-Command', ps]);
    if (x.code !== 0) { send(ch, x.err || x.out); return { ok: false, msg: M('fail') }; }
    for (const f of NR.files) {
      const src = path.join(tmp, f.id + '.dll');
      if ((await fileSha(src)) !== f.sha) { send(ch, `✗ ${M('shaBad')} (${f.to.join('\\')})`); return { ok: false, msg: M('shaBad') }; }
      const dest = path.join(cur(dir), ...f.to);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
      send(ch, `✓ ${dest}`);
    }
    send(ch, `✓ ${M('nrDone')}`);
    return { ok: true, msg: M('nrDone') };
  } catch (e) { send(ch, String(e.message || e)); return { ok: false, msg: M('fail') }; } finally {
    fs.rmSync(tmp, { recursive: true, force: true }); nrBusy = false; send('nr:progress', -1);
  }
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
// VODKA: vodka.exe run <Spiel> --execute --console <Profil> -- [-skipToIIS], mit den Variablen, die VODKAs eigener
// Launcher setzt (process.rs, prepare_command): Spielordner, Daten/Cache außerhalb der Programmdateien, Shader-Ersatz
// und Laufzeitdateien neben vodka.exe, Hardware-Raytracing. Randlos ist VODKA selbst (display_mode, Alt+Enter).
const VODKA_ENV = ['LARP_LOG', 'LARP_GAME_DIR', 'LARP_CACHE_DIR', 'LARP_SHADER_REPLACE', 'LARP_DATA_DIR', 'LARP_DLSS_PATH', 'LARP_FSR_PATH',
  'LARP_XESS_PATH', 'LARP_STREAMLINE_DIR', 'LARP_MNK_BINDINGS', 'LARP_MFG_UNLOCKER', 'LARP_RT', 'LARP_SUBRENDER_WORKERS', 'LARP_LAZY_PIPELINES',
  'LARP_PERF_OVERLAY', 'LARP_ULTRAWIDE', 'LARP_RESOLUTION', 'LARP_HIDE_PIPELINE_BANNER'];
function vodkaCommand(cfg) {
  const dir = projDir(cfg, 'vodka'), c = cur(dir), exe = exeIn(c);
  if (!exe) return { ok: false, msg: M('notInst', { p: pr().name }) };
  const gd = gameDir(cfg);
  if (!gd) return { ok: false, msg: M('noGame') };
  if (!fs.existsSync(path.join(c, 'D3D12', 'D3D12Core.dll'))) return { ok: false, msg: M('noRt') };
  const set = readKv(settingsFile('vodka', dir));
  const { data, cache } = sharedSaves(dir, 'game:log');
  try { pinBindings(dir); } catch { /* egal */ }
  try { padLayoutOnce(dir); } catch { /* egal */ }
  syncAllModData(dir, 'game:log');
  try { backupSaves(dir, 'start', 'game:log'); } catch (e) { send('game:log', `! ${e.message}`); }
  if (readVodkaIni(dir).neural_rendering === 'on' && !NR.files.some((f) => fs.existsSync(path.join(cur(dir), ...f.to)))) send('game:log', `! ${M('nrMissing')}`);
  fs.mkdirSync(path.join(data, '7952987A'), { recursive: true }); fs.mkdirSync(cache, { recursive: true });
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (VODKA_ENV.includes(k.toUpperCase())) delete env[k];
  Object.assign(env, {
    LARP_LOG: 'info', NO_COLOR: '1', LARP_GAME_DIR: gd, LARP_CACHE_DIR: cache, LARP_DATA_DIR: data,
    LARP_SHADER_REPLACE: path.join(c, 'shader-replace'), LARP_DLSS_PATH: path.join(c, 'dlss'), LARP_FSR_PATH: path.join(c, 'fsr'),
    LARP_XESS_PATH: path.join(c, 'xess'), LARP_RT: set.VODKA_RT === 'off' ? 'off' : 'hardware', LARP_SUBRENDER_WORKERS: '8', LARP_LAZY_PIPELINES: '0',
    LARP_PERF_OVERLAY: set.VODKA_HUD === '1' ? '1' : '0', LARP_ULTRAWIDE: set.VODKA_UW === '1' ? '1' : '0',
  });
  if (fs.existsSync(path.join(c, 'streamline', 'sl.interposer.dll'))) env.LARP_STREAMLINE_DIR = path.join(c, 'streamline');
  if (/^\d{3,5}x\d{3,5}$/.test(set.VODKA_RES || '')) env.LARP_RESOLUTION = set.VODKA_RES;
  if (set.VODKA_BANNER === '1') env.LARP_HIDE_PIPELINE_BANNER = '1';
  const args = ['run', path.join(gd, GAME_EXE), '--execute', '--console', set.VODKA_CONSOLE === 'series-x' ? 'series-x' : 'series-s', '--'];
  if (set.VODKA_INTRO !== '1') args.push('-skipToIIS');
  return { ok: true, exe, args, cwd: c, env, gd, data };
}
async function play(cfg) {
  const v = vodkaCommand(cfg);
  if (!v.ok) return v;
  send('game:log', `▸ ${M('gameUse', { d: v.gd })}`);
  send('game:log', `▸ ${M('savesAt', { d: v.data })}`);
  spawnGame(v.exe, v.args, v.cwd, (code) => { syncAllModData(projDir(cfg, 'vodka')); send('game:exit', code); }, v.env);
  return { ok: true };
}
ipcMain.handle('game:play', async (_e, cfg) => {
  if (game) return { ok: false, msg: M('running') };
  if (updating) return { ok: false, msg: M('updFirst') };
  if (await gameRunning()) return { ok: false, msg: M('outside') };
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
function pickReleases(list, src, p = 'vodka') {
  const P = pr(p), pre = wantPre();
  return list.filter((x) => !x.draft && (pre || !x.prerelease) && !/withdrawn|zurückgezogen/i.test(x.name || '') && P.tagOk(x.tag_name)).map((x) => {
    // Eigene Quellen (Forks): auch ein anders benanntes Windows-x64-Zip; das Programm des Builds muss trotzdem drin sein (findPkg).
    const fits = (f) => P.asset(f) || (src.custom && /win(dows)?[-_ .]?(x86[-_]?|x|amd)?64.*\.zip$/i.test(f.name));
    const a = (x.assets || []).find((f) => fits(f) && f.size > 0);
    if (!a) return null;
    // SHA-256: GitHub nennt sie am Anhang; sonst die Release-Notiz (Tabelle „| `datei.zip` | … | `SHA` |“ oder Zeile
    // „datei.zip   SHA“), sonst SHA256SUMS.txt beim Download.
    const row = (x.body || '').split(/\r?\n/).find((l) => l.includes(a.name) && /[0-9a-f]{64}/i.test(l));
    const sha = (a.digest || '').replace(/^sha256:/i, '') || (row ? row.match(/[0-9a-f]{64}/i)[0] : '');
    const sums = (x.assets || []).find((f) => /^sha256(sums)?\.txt$/i.test(f.name));
    return { tag: x.tag_name, name: x.name || x.tag_name, date: x.published_at, url: a.browser_download_url, size: a.size, sha, sums: sums && sums.browser_download_url, file: a.name, host: src.host, notes: String(x.body || '').slice(0, 6000) };
  }).filter(Boolean).sort((q, r) => new Date(r.date) - new Date(q.date));
}
// Eigene Quellen (Einstellung customSources: [{ url, on }]): GitHub ("owner/repo" oder github.com-Adresse) oder ein
// Gitea-/Forgejo-Server (z. B. Codeberg) – https-Adresse eines Repos. Sie kommen vor den eingebauten Quellen dran.
function parseSource(raw) {
  let u = String(raw || '').trim().replace(/\.git$/i, '').replace(/\/+$/, '');
  if (!u) return { error: 'empty' };
  if (/^[\w.-]+\/[\w.-]+$/.test(u)) u = `https://github.com/${u}`;
  let url;
  try { url = new URL(u); } catch { return { error: 'url' }; }
  if (url.protocol !== 'https:') return { error: 'https' };
  const [owner, repo] = url.pathname.split('/').filter(Boolean);
  if (!owner || !repo) return { error: 'repo' };
  const id = `${owner}/${repo}`;
  if (/^(www\.)?github\.com$/i.test(url.hostname))
    return { id, host: 'GitHub', web: `https://github.com/${id}`, api: `https://api.github.com/repos/${id}`, kind: 'github', custom: true };
  return { id, host: url.hostname, web: `${url.origin}/${id}`, api: `${url.origin}/api/v1/repos/${id}`, kind: 'gitea', custom: true };
}
const customSources = () => (Array.isArray(readCfg().customSources) ? readCfg().customSources : [])
  .filter((x) => x && x.on !== false && x.build === buildId()).map((x) => parseSource(x.url)).filter((x) => !x.error);
const sourcesFor = (p) => [...customSources(), ...pr(p).sources];
async function releasesFrom(src, p) {
  const url = src.kind === 'github' ? `${src.api}/releases?per_page=60` : `${src.api}/releases?limit=50`;
  const r = await fetch(url, { headers: src.kind === 'github' ? { ...UA, Accept: 'application/vnd.github+json' } : UA, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${src.host} ${r.status}`);
  const list = await r.json();
  if (!Array.isArray(list)) throw new Error(`${src.host}: keine Release-Liste`);
  return pickReleases(list, src, p);
}
// Die Releases, neueste zuerst, und woher sie kamen. Eine Quelle ohne passendes Paket gilt als leer: weiter zur nächsten.
async function releases(p) {
  let err;
  for (const src of sourcesFor(p)) {
    try {
      const list = await releasesFrom(src, p);
      if (list.length || !src.custom) return { list, src };
      err = new Error(`${src.host}: kein passendes Paket`);
    } catch (e) { err = e; }
  }
  throw err || new Error('offline');
}
// „Prüfen“ bei einer eigenen Quelle: erreichbar? Wie viele passende Pakete, welches ist das neueste?
ipcMain.handle('src:test', async (_e, raw) => {
  const src = parseSource(raw);
  if (src.error) return { ok: false, error: src.error };
  try {
    const list = await releasesFrom(src, buildId());
    return { ok: true, host: src.host, id: src.id, count: list.length, newest: list[0] ? list[0].tag : '' };
  } catch (e) { return { ok: false, host: src.host, id: src.id, error: 'net', msg: String(e.message || e) }; }
});

// ------------------------------------------------------------ Installieren, Update, vorherige Version
function version(d) {
  try { return JSON.parse(fs.readFileSync(path.join(d, 'lqid-version.json'), 'utf8')); } catch { /* von Hand entpackt */ }
  try { const b = fs.readFileSync(path.join(d, 'BUILD.txt'), 'utf8').split(/\r?\n/).find((l) => l.trim()); if (b) return { tag: '', name: b.trim().slice(0, 80), date: fs.statSync(path.join(d, 'BUILD.txt')).mtime.toISOString() }; } catch { /* keine */ }
  return null;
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
    else if (src.custom) send(ch, `· ${M('viaCustom', { h: src.host, r: src.id })}`);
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
    fs.rmSync(pv, { recursive: true, force: true });
    fs.renameSync(c, pv);
  }
  fs.renameSync(pkg, c);
  fs.writeFileSync(path.join(c, 'lqid-version.json'), JSON.stringify({ build: P.build, tag: rel.tag, name: rel.name, date: rel.date, sha256: got, installedAt: new Date().toISOString() }, null, 2));
  fs.rmSync(tmp, { recursive: true, force: true });
  send(ch, `✓ ${M('instDone', { p: P.name, tag: rel.tag })}`);
  return true;
}
async function check(p, dir) {
  const P = pr(p), have = buildOf(cur(dir));
  if (!have) return { ok: false, msg: M('notInst', { p: P.name }) };
  // Anderer Build gewählt als installiert: dessen neueste Version ist das „Update“ (der Wechsel).
  const swap = have.build !== P.build, iv = version(cur(dir)) || {};
  const v = swap ? {} : iv;
  let list, src;
  try { ({ list, src } = await releases(P.id)); } catch { return { ok: false, msg: M('offline', { h: sourcesFor(P.id).map((x) => x.host).join(', ') }), hash: iv.tag || '–', date: iv.date, subject: iv.name || '', build: P.build, installed: have.build, swap }; }
  // Derselbe Name neu hochgeladen (andere SHA-256, z. B. ein reparierter Build) zählt als Update.
  const reup = (x) => x.tag === v.tag && x.sha && v.sha256 && x.sha.toLowerCase() !== v.sha256.toLowerCase();
  // Kennt die Quelle die installierte Version gar nicht (sie kam von woanders oder aus einer Zip mit anderem Namen),
  // ist ihre neueste das Update – egal welches Datum älter ist. Eine Spiegel-Quelle, die hinterherhinkt, bietet nichts
  // Älteres an.
  const known = list.some((x) => x.tag === v.tag);
  const newer = !v.tag ? list.slice(0, 1)
    : !known && !src.mirror ? list.slice(0, 1)
      : list.filter((x) => reup(x) || (x.tag !== v.tag && new Date(x.date) > new Date(v.date || 0)));
  return { ok: true, build: P.build, installed: have.build, swap, source: { id: src.id, host: src.host, web: src.web, mirror: !!src.mirror, custom: !!src.custom },
    hash: swap ? `${have.name} ${iv.tag || ''}`.trim() : v.tag || v.name || '?', date: iv.date, subject: iv.name || '',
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

// ------------------------------------------------------------ VODKA restlos entfernen (nach dem Wechsel auf Tequila)
// Nur was VODKA gehört: der vorige VODKA-Stand (previous mit vodka.exe), VODKAs Shader-Caches und alles von VODKAs
// eigenem Launcher (Einstellungen, Fenster, Protokolle, WebView, sein Ordner in %LOCALAPPDATA%). NIE angefasst:
// Spielstände und settings.ini (%APPDATA%\app.skuza.vodka\data – Tequila spielt dort weiter), <Ordner>\data,
// Mod-Einstellungen (mod-settings), ausgeschaltete Mods (mods-off) und alles in current.
function vodkaLeftovers(dir) {
  if (!dir || buildOf(cur(dir))?.build !== 'tequila') return [];
  const roam = vlBase(), local = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'app.skuza.vodka');
  const data = dataDirsFor(dir).data;
  const out = [];
  if (buildOf(prevDir(dir))?.build === 'vodka') out.push(prevDir(dir));
  for (const f of ['cache', 'logs', 'webview', 'launcher-config.json', 'launcher-config.json.lqid-bak', 'launcher-window.json']) out.push(path.join(roam, f));
  out.push(local);
  // Der alte Shader-Cache in <Ordner>\cache stammt von VODKA, solange Tequila noch nicht dort gespielt hat.
  if (!fs.existsSync(path.join(dir, '.lqid-tequila-cache'))) out.push(path.join(dir, 'cache'));
  // Sicherheitsnetz: nichts, was Spielstände enthält oder enthalten könnte.
  const inside = (a, b) => { const r = path.relative(path.resolve(b), path.resolve(a)); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };
  return out.filter((x) => fs.existsSync(x) && !inside(data, x) && !inside(x, data) && !inside(path.join(dir, 'data'), x)
    && !inside(path.join(dir, 'mod-settings'), x) && !inside(cur(dir), x) && !samePath(x, roam));
}
ipcMain.handle('vodka:leftovers', (_e, dir) => vodkaLeftovers(dir));
ipcMain.handle('vodka:remove', async (_e, dir) => {
  if (game || updating || (await gameRunning())) return { ok: false, msg: M('stillRun') };
  const list = vodkaLeftovers(dir);
  // Bevor VODKAs Launcher-Einstellungen gehen: den Spielstand-Ort festhalten, damit Tequila genau dort weiterspielt.
  try { const d = dataDirsFor(dir); fs.writeFileSync(path.join(dir, '.lqid-shared-data'), d.data); } catch { /* bleibt */ }
  let n = 0, bad = 0;
  for (const x of list) {
    try { fs.rmSync(x, { recursive: true, force: true, maxRetries: 3 }); n++; send('upd:log', `✓ ${M('vodkaGone', { f: x })}`); }
    catch (e) { bad++; send('upd:log', `! ${x}: ${e.message}`); }
  }
  try { fs.mkdirSync(path.join(dir, 'cache'), { recursive: true }); fs.writeFileSync(path.join(dir, '.lqid-tequila-cache'), new Date().toISOString()); } catch { /* egal */ }
  return { ok: bad === 0, msg: bad ? M('vodkaSome', { n, b: bad }) : M('vodkaAll', { n }) };
});

ipcMain.handle('upd:check', (_e, p, dir) => check(p, dir));
ipcMain.handle('upd:run', async (_e, p, dir) => {
  if (game || (await gameRunning())) return { ok: false, msg: M('stillRun') };
  const P = pr(p);
  updating = true;
  try {
    syncAllModData(dir);
    const ok = await install(P.id, dir, 'upd:log').catch((e) => { send('upd:log', String(e)); return false; });
    syncAllModData(dir, 'upd:log');
    if (ok) await vodkaRuntimes(dir, 'upd:log');
    return ok ? { ok: true, msg: M('done', { p: P.name }) } : { ok: false, msg: M('instFail', { p: P.name }) };
  } finally { updating = false; }
});
ipcMain.handle('upd:history', (_e, p, dir) => {
  const v = version(prevDir(dir));
  const b = buildOf(prevDir(dir));
  return v && b ? [{ hash: b.build === pr(p).build ? v.tag || '?' : `${b.name} ${v.tag || ''}`.trim(), date: v.date, subject: v.name || '' }] : [];
});
ipcMain.handle('upd:rollback', async (_e, p, dir) => {
  if (game || (await gameRunning())) return { ok: false, msg: M('stillRun') };
  const P = pr(p);
  const c = cur(dir), pv = prevDir(dir), swap = path.join(dir, 'swap.tmp');
  if (!exeIn(pv)) return { ok: false, msg: M('noPrev', { p: P.name }) };
  try {
    syncAllModData(dir);
    moveKeep(P.id, c, pv, 'upd:log');
    fs.rmSync(swap, { recursive: true, force: true });
    fs.renameSync(c, swap); fs.renameSync(pv, c); fs.renameSync(swap, pv);
    syncAllModData(dir, 'upd:log');
    const v = version(c) || {};
    return { ok: true, msg: M('rbDone', { p: P.name, h: v.tag || v.name || '' }) };
  } catch (e) { send('upd:log', String(e)); return { ok: false, msg: M('rbFail') }; }
});

// ------------------------------------------------------------ Spielstände (beim ersten Einrichten von VODKA)
// LarpCity speicherte genauso (saves\ und storage\ in current\data\7952987A). Liegt ein alter LarpCity-Ordner da und
// hat VODKA noch keine Spielstände, kommen sie herüber; was VODKA schon hatte, wird vorher nach
// <Launcher-Daten>\save-backups gesichert. Der alte Ordner bleibt unberührt.
const SAVE_PARTS = ['saves', 'storage'];
const saveRoot = (cfg, p) => (p === 'vodka' ? path.join(dataDirsFor(projDir(cfg, 'vodka')).data, '7952987A') : path.join(oldLarp(cfg), 'data', '7952987A'));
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
  const P = pr(p), has = !!exeIn(cur(dir));
  return { pkg: has, rt: has && rtReady(cur(dir)), setup: has && fs.existsSync(configured(p, dir)) && !!gameDir(cfg) };
});
const isNvidia = async () => /nvidia/i.test((await run('powershell.exe', ['-NoProfile', '-Command', '(Get-CimInstance Win32_VideoController).Name -join ";"'])).out);
// VODKA: Spielordner muss bekannt sein (Pfade oder ein alter LarpCity-Ordner); auf NVIDIA das Shader-Profil im Treiber
// (vodka.exe nvprofile – Ende-Code 2 heißt: braucht einmal Admin-Rechte, wie in VODKAs eigenem Launcher); Spielstände
// aus einem alten LarpCity-Ordner übernehmen, falls VODKA noch keine hat.
async function setupVodka(dir, cfg) {
  const gd = gameDir(cfg);
  if (!gd) { send('inst:log', `✗ ${M('noGame')}`); return 1; }
  send('inst:log', `✓ ${M('gameUse', { d: gd })}`);
  if (await isNvidia()) {
    send('inst:log', `▸ ${M('nvV')}`);
    const c = cur(dir), exe = exeIn(c) || path.join(c, pr().exe);
    let r = await run(exe, ['nvprofile'], { cwd: c });
    if (r.code === 2) r = await run('powershell.exe', ['-NoProfile', '-Command', `try { $p = Start-Process -FilePath ${psq(exe)} -WorkingDirectory ${psq(c)} -ArgumentList 'nvprofile' -Verb RunAs -Wait -PassThru; exit $p.ExitCode } catch { exit 1 }`]);
    send('inst:log', r.code === 0 ? '✓ nvprofile' : `! ${M('nvFail')}`);
  }
  try { sharedSaves(dir, 'inst:log'); } catch (e) { send('inst:log', `! ${e.message}`); }
  savesAuto(cfg, 'inst:log');
  return 0;
}
ipcMain.handle('inst:run', async (_e, p, dir, cfg = {}) => {
  if (game || updating) return { ok: false, msg: M('stillRun') };
  const P = pr(p);
  cfg = { ...readCfg(), ...cfg, [P.dirKey]: dir };
  updating = true;
  try {
    if (!exeIn(cur(dir))) {
      send('inst:step', { id: 'pkg', state: 'run' });
      const ok = await install(P.id, dir, 'inst:log').catch((e) => { send('inst:log', String(e)); return false; });
      send('inst:step', { id: 'pkg', state: ok ? 'ok' : 'err' });
      if (!ok) return { ok: false, msg: M('instFail', { p: P.name }) };
    } else send('inst:step', { id: 'pkg', state: 'ok' });
    send('inst:step', { id: 'rt', state: 'run' });
    const rt = await vodkaRuntimes(dir, 'inst:log');
    send('inst:step', { id: 'rt', state: rt ? 'ok' : 'err' });
    if (!rt) return { ok: false, msg: M('rtFail') };
    send('inst:step', { id: 'setup', state: 'run' });
    const c = await setupVodka(dir, cfg);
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
    if (ok) await vodkaRuntimes(dir, 'inst:log');
    return ok ? { ok: true, msg: M('instDone', { p: P.name, tag: path.basename(pick.filePaths[0]) }) } : { ok: false, msg: M('instFail', { p: P.name }) };
  } finally { updating = false; }
});

// ------------------------------------------------------------ Mods (optional, je Mod einzeln)
// Nichts wird ohne den Nutzer installiert. Ein Mod besteht aus Teilen (Dateien oder Ordner), jeweils relativ zu
// current (neben vodka.exe; mods\ und xinput1_4.dll ziehen bei VODKA-Updates mit um). Paket aus den GitHub-Releases des
// Mods, SHA-256 aus dem Digest des Anhangs geprüft. Ausschalten verschiebt alle Teile nach <VODKA-Ordner>\mods-off\<id>
// (dort lädt nichts), Einschalten holt sie ohne neuen Download zurück. Versionen stehen in mods\lqid-mods.json.
// root: eine Datei, an der das Paket-Verzeichnis in der Zip erkannt wird; parts.from ist relativ dazu.
const MODS = [
  // Protagonist Swap: nicht mehr dabei (seit 1.23; der Modmee Character Editor kann Looks anderer Figuren übernehmen).
  // Steht nur noch da, solange er installiert ist – dann mit „Entfernen“.
  {
    id: 'protagonist-swap', name: 'Protagonist Swap Mod', by: 'Sweet-Victory', retired: true,
    web: 'https://github.com/Sweet-Victory/protagonist-swap-mod',
    api: 'https://api.github.com/repos/Sweet-Victory/protagonist-swap-mod',
    asset: (a) => /^ProtagonistSwapMod.*\.zip$/i.test(a.name),
    root: ['for-VODKA', 'protagonist-swap.dll'],
    parts: [{ from: ['for-VODKA', 'protagonist-swap.dll'], to: ['mods', 'protagonist-swap.dll'] }],
    conflicts: ['vicki-mod.dll', 'vicky-swap.dll'],
    extras: /^protagonist-swap\.(ini|log|txt|json)$/i,
    userData: { dir: ['mods'], test: (rel) => /^protagonist-swap\.ini$/i.test(rel) },
  },
  // Modmee Character Editor (F5): Gesicht, Körper, Haare, Make-up, Kleidung, Looks anderer Figuren. Läuft auf VISE
  // (siehe unten), das wird mit installiert. Verträgt sich nicht mit dem Protagonist Swap Mod (beide auf F5 und an der
  // Anzieh-Routine des Spiels) und nicht mit Kerosene (beide am Skelett-Posen des Spiels; Kerosene warnt selbst davor):
  // eingeschaltet wird immer nur einer, Kerosene wird beim Installieren entfernt.
  {
    id: 'modmee', name: 'Modmee Character Editor', by: 'Modmee',
    web: 'https://github.com/Modmee/modmee-character-editor',
    api: 'https://api.github.com/repos/Modmee/modmee-character-editor',
    asset: (a) => /^ModmeeCharacterEditor-.*\.zip$/i.test(a.name),
    root: ['plugins', 'modmee.asi'],
    parts: [
      { from: ['plugins', 'modmee.asi'], to: ['plugins', 'modmee.asi'] },
      { from: ['plugins', 'modmee_core'], to: ['plugins', 'modmee_core'], dir: true },
      { from: ['plugins', 'modmee_controls_default.txt'], to: ['plugins', 'modmee_controls_default.txt'], opt: true },
      { from: ['plugins', 'modmee_controls_default_072b3ff4.txt'], to: ['plugins', 'modmee_controls_default_072b3ff4.txt'], opt: true },
      { from: ['plugins', 'modmee_people.txt'], to: ['plugins', 'modmee_people.txt'], opt: true },
      { from: ['plugins', 'modmee_src_shape.txt'], to: ['plugins', 'modmee_src_shape.txt'], opt: true },
      { from: ['plugins', 'modmee_language.example.tsv'], to: ['plugins', 'modmee_language.example.tsv'], opt: true },
    ],
    conflicts: [],
    requires: 'vise', exclusive: ['protagonist-swap'], replaces: ['kerosene', 'protagonist-swap'],
    extrasDir: ['plugins'], extras: /^modmee([._].*)?$/i,
    // modmee.ini, gespeicherte Figuren und Looks (modmee_characters, modmee_saved, modmee_thumbs), die auf diesem PC
    // gelesenen Personen (modmee_people – ohne sie gilt ein kopiertes Gesicht als ungeprüft), eigene Kleidung
    // (modmee_garments) und Augenfarben (modmee_iris), eigene Listen und
    // die geprüften Aussehens-Sicherungen (modmee_appearance_*.txt) – nicht die mitgelieferten Listen.
    userData: {
      dir: ['plugins'],
      test: (rel) => {
        const r = rel.replace(/\\/g, '/');
        if (/^modmee_(characters|saved|thumbs|looks|people|garments|iris)\//i.test(r)) return true;
        if (r.includes('/')) return false;
        if (/^modmee\.ini$/i.test(r)) return true;
        if (/^modmee_(controls_default[\w]*\.txt|people\.txt|src_shape\.txt|language\.[\w-]+\.tsv)$/i.test(r)) return false;
        return /^modmee_[\w.-]+\.(txt|tsv|ini|json)$/i.test(r);
      },
    },
  },
  // VISE: der Lader, auf dem Modmee läuft. Nur der Kern (xinput1_4.dll neben vodka.exe, vise_core.dll, ViceHook.dll,
  // profiles\) – ohne VISEs eigenes Trainer-Menü (F4/F10: F10 ist VODKAs Steuerungs-Menü), ohne seine Maus-/
  // Tastatur-Steuerung (VODKAs eigene Belegung bleibt), ohne Luau- und Datei-Plugins. vise.ini nur, wenn noch keine da ist.
  {
    id: 'vise', name: 'VISE', by: 'letilav0',
    web: 'https://github.com/letilav0/VISE',
    api: 'https://api.github.com/repos/letilav0/VISE',
    asset: (a) => /^VISE-Runner-Bundle-.*-windows-x64\.zip$/i.test(a.name),
    root: ['vise_core.dll'],
    parts: [
      { from: ['vise_core.dll'], to: ['vise_core.dll'] },
      { from: ['xinput1_4.dll'], to: ['xinput1_4.dll'], loader: true },
      { from: ['ViceHook.dll'], to: ['ViceHook.dll'] },
      { from: ['vise-bundle.json'], to: ['vise-bundle.json'], opt: true },
      { from: ['profiles'], to: ['profiles'], dir: true },
    ],
    seed: [{ from: ['vise.ini'], to: ['vise.ini'] }],
    conflicts: [], replaces: ['kerosene'],
    extrasDir: [], extras: /^(vise\.log|vise\.ini|vise-bundle\.json|\.vise-.*)$/i,
    userData: { dir: [], files: ['vise.ini'] },
  },
  // Kerosene: nicht mehr dabei (verträgt sich nicht mit Modmee). Steht nur noch da, solange es installiert ist –
  // dann mit „Entfernen“, damit es sauber überall herauskommt. Für VODKA lag es so: bin\xinput1_4.dll neben vodka.exe,
  // mods\ViceHook.dll, mods\Kerosene.asi, mods\Kerosene\.
  {
    id: 'kerosene', name: 'Kerosene', by: 'ACDevkit', retired: true,
    web: 'https://github.com/ACDevkit/Kerosene',
    api: 'https://api.github.com/repos/ACDevkit/Kerosene',
    asset: (a) => /^Kerosene-.*-larp\.zip$/i.test(a.name),
    root: ['mods', 'Kerosene.asi'],
    parts: [
      { from: ['mods', 'Kerosene.asi'], to: ['mods', 'Kerosene.asi'] },
      { from: ['mods', 'ViceHook.dll'], to: ['mods', 'ViceHook.dll'], shared: true },
      { from: ['mods', 'Kerosene'], to: ['mods', 'Kerosene'], dir: true },
      { from: ['bin', 'xinput1_4.dll'], to: ['xinput1_4.dll'], loader: true, shared: true },
    ],
    conflicts: [],
    extras: /^(Kerosene|ViceHook)[\w.-]*\.(ini|log|txt|json)$/i,
    // settings.ini, outfits.ini, bodyshape.ini, wear_look.ini, state.ini, restore_point.ini, eigene Themes … – alles,
    // was Kerosene selbst schreibt; die mitgelieferten Daten (Sprachen, Schrift, Deko) nicht.
    userData: { dir: ['mods', 'Kerosene'], test: (rel) => /\.(ini|json|cfg)$/i.test(rel) && !/^(locales|pricedown|xmas|updater)[\\/]/i.test(rel) },
  },
];
const modsDir = (dir) => path.join(cur(dir), 'mods');
const modsOff = (dir) => path.join(dir, 'mods-off');
const modsDb = (dir) => path.join(modsDir(dir), 'lqid-mods.json');
const partOn = (dir, pt) => path.join(cur(dir), ...pt.to);
const partOff = (dir, m, pt) => path.join(modsOff(dir), m.id, ...pt.to);
function readModsDb(dir) { try { return JSON.parse(fs.readFileSync(modsDb(dir), 'utf8')); } catch { return {}; } }
function writeModsDb(dir, db) { fs.mkdirSync(modsDir(dir), { recursive: true }); fs.writeFileSync(modsDb(dir), JSON.stringify(db, null, 2)); }
// 1.16 legte einen ausgeschalteten Protagonist Swap flach nach mods-off\protagonist-swap.dll – einmal umräumen.
function legacyOff(dir) {
  const old = path.join(modsOff(dir), 'protagonist-swap.dll');
  if (!fs.existsSync(old)) return;
  const m = MODS.find((x) => x.id === 'protagonist-swap'), to = partOff(dir, m, m.parts[0]);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (!fs.existsSync(to)) fs.renameSync(old, to); else fs.rmSync(old, { force: true });
}
function modState(dir, m) {
  try { legacyOff(dir); } catch { /* egal */ }
  const main = m.parts[0];
  // VODKAs eigener Launcher schaltet Mods aus, indem er sie in <Datei>.disabled umbenennt – das gilt hier auch als AUS.
  const on = fs.existsSync(partOn(dir, main)), off = fs.existsSync(partOff(dir, m, main)) || fs.existsSync(partOn(dir, main) + '.disabled');
  const v = readModsDb(dir)[m.id] || {};
  const conflicts = m.conflicts.filter((f) => fs.existsSync(path.join(modsDir(dir), f)));
  return { id: m.id, name: m.name, by: m.by, web: m.web, state: on ? 'on' : off ? 'off' : 'none', tag: v.tag || (on || off ? '?' : ''), date: v.date || '', conflicts,
    retired: !!m.retired, requires: m.requires || '', neededBy: MODS.filter((x) => x.requires === m.id).map((x) => x.id) };
}
async function modReleases(m) {
  const r = await fetch(`${m.api}/releases?per_page=20`, { headers: { ...UA, Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`GitHub ${r.status}`);
  const pre = wantPre();
  return (await r.json()).filter((x) => !x.draft && (pre || !x.prerelease)).map((x) => {
    const a = (x.assets || []).find((f) => m.asset(f) && f.size > 0);
    return a && { tag: x.tag_name, name: x.name || x.tag_name, date: x.published_at, url: a.browser_download_url, size: a.size, sha: (a.digest || '').replace(/^sha256:/i, ''), notes: String(x.body || '').slice(0, 6000) };
  }).filter(Boolean).sort((q, w) => new Date(w.date) - new Date(q.date));
}
// Was die Mods-Seite zeigt: alle aktuellen Mods, ein ausgemusterter (Kerosene) nur, solange er noch installiert ist.
const shownMods = (dir) => MODS.filter((m) => !m.retired || modState(dir, m).state !== 'none');
ipcMain.handle('mods:list', (_e, dir) => shownMods(dir).map((m) => modState(dir, m)));
ipcMain.handle('mods:check', async (_e, dir) => Promise.all(shownMods(dir).map(async (m) => {
  const st = modState(dir, m);
  if (m.retired) return { ...st, ok: true, latest: null, update: false };
  try {
    const list = await modReleases(m), latest = list[0];
    const update = !!(latest && st.state !== 'none' && st.tag !== latest.tag);
    return { ...st, ok: true, latest: latest ? { tag: latest.tag, name: latest.name, date: latest.date, size: latest.size, notes: latest.notes } : null, update };
  } catch (e) { return { ...st, ok: false, err: String(e.message || e) }; }
})));
function findRoot(root, rel, depth = 0) {
  if (fs.existsSync(path.join(root, ...rel))) return root;
  if (depth > 3) return '';
  for (const d of fs.readdirSync(root, { withFileTypes: true })) if (d.isDirectory()) { const q = findRoot(path.join(root, d.name), rel, depth + 1); if (q) return q; }
  return '';
}
// Installieren oder auf die neueste Version bringen. Ein ausgeschalteter Mod bleibt dabei ausgeschaltet. Eine fremde
// Datei, die überschrieben würde (z. B. ein xinput1_4.dll eines anderen Mods), kommt vorher nach mods-off\_ersetzt.
// Ein Mod herunterladen, prüfen und an seinen Platz legen (ohne die Prüfungen drumherum, siehe mods:install).
async function installOne(dir, m, ch) {
  const tmp = path.join(dir, 'mod.tmp');
  try {
    const rel = (await modReleases(m))[0];
    if (!rel) { send(ch, `✗ ${M('modNoRel', { m: m.name })}`); return { ok: false, msg: M('modNoRel', { m: m.name }) }; }
    send(ch, `▸ ${M('modDl', { m: m.name, tag: rel.tag, mb: (rel.size / 1048576).toFixed(1) })}`);
    const r = await fetch(rel.url, { headers: { 'User-Agent': 'LQID-VI-Launcher' } });
    if (!r.ok) throw new Error(`Download ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    const got = crypto.createHash('sha256').update(buf).digest('hex');
    if (rel.sha && rel.sha.toLowerCase() !== got) { send(ch, `✗ ${M('shaBad')}`); return { ok: false, msg: M('shaBad') }; }
    send(ch, rel.sha ? `✓ ${M('sha')}` : `! ${M('noSha')}`);
    fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
    const zip = path.join(tmp, 'mod.zip'); fs.writeFileSync(zip, buf);
    const x = await run('powershell.exe', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath ${psq(zip)} -DestinationPath ${psq(path.join(tmp, 'x'))} -Force`]);
    // Ein Virenscanner, der beim Entpacken eine Datei sperrt oder gleich wegnimmt (Windows Defender bei Kerosene.asi:
    // „Wacatac.B!ml“), zeigt sich als Fehler von Expand-Archive oder als fehlende Datei. Dann klar sagen, was los ist.
    const avHit = (t) => /virus|unwanted software|potentially unwanted|0x800700E1|threat|Bedrohung|unerwünscht/i.test(t || '');
    const avFail = (what) => { send(ch, `✗ ${M('modAv', { f: what, d: dir })}`); return { ok: false, msg: M('modAvShort', { f: what }) }; };
    if (x.code !== 0) {
      send(ch, x.err || x.out || 'Expand-Archive');
      if (avHit(x.err + x.out)) return avFail(m.parts[0].from.join('\\'));
      return { ok: false, msg: M('fail') };
    }
    const root = findRoot(path.join(tmp, 'x'), m.root);
    const missing = root ? m.parts.filter((pt) => !pt.opt && !fs.existsSync(path.join(root, ...pt.from))) : m.parts;
    if (missing.length) {
      const what = missing.map((pt) => pt.from.join('\\')).join(', ');
      // Steht die Datei im Zip-Inhaltsverzeichnis, fehlt aber nach dem Entpacken: dann hat sie jemand weggenommen.
      const listed = buf.includes(Buffer.from(missing[0].from.join('/')));
      if (listed) return avFail(what);
      send(ch, `✗ ${M('noExe', { f: what })}`); return { ok: false, msg: M('fail') };
    }
    const db = readModsDb(dir);
    try { syncModData(dir, m); } catch { /* egal */ }
    // In VODKAs Launcher ausgeschaltet (.disabled): kurz zurückbenennen, aktualisieren, wieder ausschalten.
    const disabled = m.parts.filter((pt) => !pt.dir && fs.existsSync(partOn(dir, pt) + '.disabled'));
    for (const pt of disabled) { fs.rmSync(partOn(dir, pt), { force: true }); fs.renameSync(partOn(dir, pt) + '.disabled', partOn(dir, pt)); }
    const off = modState(dir, m).state === 'off';
    for (const pt of m.parts) {
      if (pt.opt && !fs.existsSync(path.join(root, ...pt.from))) continue;
      const dest = off ? partOff(dir, m, pt) : partOn(dir, pt);
      if (!off && !pt.dir && !db[m.id] && fs.existsSync(dest)) {
        const keep = path.join(modsOff(dir), '_ersetzt', `${pt.to.join('_')}.${Date.now()}`);
        fs.mkdirSync(path.dirname(keep), { recursive: true }); fs.renameSync(dest, keep);
        send(ch, `! ${M('modReplaced', { f: pt.to.join('\\'), d: keep })}`);
      }
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.cpSync(path.join(root, ...pt.from), dest, { recursive: true, force: true });
    }
    // Vorlagen (vise.ini): nur, wenn es noch keine gibt – eigene Einstellungen bleiben.
    for (const sd of m.seed || []) {
      const src = path.join(root, ...sd.from), dest = path.join(cur(dir), ...sd.to);
      if (fs.existsSync(src) && !fs.existsSync(dest)) { fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.copyFileSync(src, dest); }
    }
    for (const pt of disabled) fs.renameSync(partOn(dir, pt), partOn(dir, pt) + '.disabled');
    db[m.id] = { tag: rel.tag, name: rel.name, date: rel.date, sha256: got, installedAt: new Date().toISOString() }; writeModsDb(dir, db);
    try { syncModData(dir, m, ch); } catch { /* egal */ }
    const where = off ? path.join(modsOff(dir), m.id) : partOn(dir, m.parts[0]);
    send(ch, `✓ ${M('modDone', { m: m.name, tag: rel.tag, d: where })}`);
    for (const f of modState(dir, m).conflicts) send(ch, `! ${M('modConflict', { f })}`);
    return { ok: true, msg: M('modDone', { m: m.name, tag: rel.tag, d: where }) };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
// Mods, die sich nicht vertragen: beim Einschalten von m werden die anderen ausgeschaltet (in beide Richtungen
// eingetragen über `exclusive`), ausgemusterte, die m ersetzt (`replaces`), werden entfernt, und was m braucht
// (`requires`), wird eingeschaltet.
const exclusiveWith = (m) => MODS.filter((x) => x.id !== m.id && ((m.exclusive || []).includes(x.id) || (x.exclusive || []).includes(m.id)));
function makeRoom(dir, m, ch) {
  for (const id of m.replaces || []) {
    const o = MODS.find((x) => x.id === id);
    if (o && modState(dir, o).state !== 'none') { removeMod(dir, o, ch); send(ch, `– ${M('modReplacedBy', { o: o.name, m: m.name })}`); }
  }
  for (const o of exclusiveWith(m)) {
    if (modState(dir, o).state === 'on') { setMod(dir, o, false); send(ch, `! ${M('modExclOff', { o: o.name, m: m.name })}`); }
  }
}
ipcMain.handle('mods:install', async (_e, dir, id) => {
  const m = MODS.find((x) => x.id === id);
  if (!m) return { ok: false };
  if (m.retired) return { ok: false, msg: M('modRetired', { m: m.name }) };
  if (game || updating || (await gameRunning())) return { ok: false, msg: M('stillRun') };
  if (!exeIn(cur(dir))) return { ok: false, msg: M('notInst', { p: pr().name }) };
  updating = true;
  const ch = 'mods:log';
  try {
    try { backupSaves(dir, 'mod', ch); } catch (e) { send(ch, `! ${e.message}`); }
    const fresh = modState(dir, m).state === 'none';
    if (fresh) makeRoom(dir, m, ch);
    const dep = m.requires && MODS.find((x) => x.id === m.requires);
    if (dep) {
      const ds = modState(dir, dep).state;
      if (ds === 'none') {
        send(ch, `▸ ${M('modAuto', { d: dep.name, m: m.name })}`);
        makeRoom(dir, dep, ch);
        const r = await installOne(dir, dep, ch);
        if (!r.ok) return r;
      } else if (ds === 'off' && modState(dir, m).state !== 'off') setMod(dir, dep, true);
    }
    const r = await installOne(dir, m, ch);
    if (r.ok && modState(dir, m).state === 'on') makeRoom(dir, m, ch);
    return r;
  } catch (e) { send(ch, String(e)); return { ok: false, msg: M('fail') }; } finally { updating = false; }
});
// An/aus: alle Teile zwischen current und mods-off\<id> verschieben. Einstellungen, die der Mod selbst anlegt
// (protagonist-swap.ini, Kerosene\settings.ini …), bleiben dort, wo der Mod sie hat – bei Kerosene ziehen sie mit dem
// Ordner mit.
function setMod(dir, m, on) {
  if (on) for (const pt of m.parts) { const p = partOn(dir, pt); if (!fs.existsSync(p) && fs.existsSync(p + '.disabled')) fs.renameSync(p + '.disabled', p); }
  for (const pt of m.parts) {
    const a = on ? partOff(dir, m, pt) : partOn(dir, pt), b = on ? partOn(dir, pt) : partOff(dir, m, pt);
    if (!fs.existsSync(a)) continue;
    fs.mkdirSync(path.dirname(b), { recursive: true });
    if (pt.dir && fs.existsSync(b)) { fs.cpSync(a, b, { recursive: true, force: true }); fs.rmSync(a, { recursive: true, force: true }); } else { fs.rmSync(b, { recursive: true, force: true }); fs.renameSync(a, b); }
  }
}
ipcMain.handle('mods:toggle', async (_e, dir, id, on) => {
  const m = MODS.find((x) => x.id === id);
  if (!m) return { ok: false };
  if (m.retired && on) return { ok: false, msg: M('modRetired', { m: m.name }) };
  if (game || updating || (await gameRunning())) return { ok: false, msg: M('stillRun') };
  const st = modState(dir, m).state;
  if (st === 'none' || (st === 'on') === !!on) return { ok: false, msg: M('fail') };
  const ch = 'mods:log';
  try { syncModData(dir, m); } catch { /* egal */ }
  if (on) {
    makeRoom(dir, m, ch);
    const dep = m.requires && MODS.find((x) => x.id === m.requires);
    if (dep && modState(dir, dep).state === 'none') return { ok: false, msg: M('modNeedsDep', { m: m.name, d: dep.name }) };
    if (dep && modState(dir, dep).state === 'off') setMod(dir, dep, true);
  } else {
    // Was diesen Mod braucht (Modmee braucht VISE), geht mit aus.
    for (const x of MODS.filter((q) => q.requires === m.id)) if (modState(dir, x).state === 'on') { setMod(dir, x, false); send(ch, `! ${M('modDepOff', { o: x.name, m: m.name })}`); }
  }
  setMod(dir, m, on);
  return { ok: true, msg: M(on ? 'modOn' : 'modOff', { m: m.name }) };
});
// Entfernen: alle Spuren des Mods löschen – eingeschaltet (current), ausgeschaltet (mods-off\<id>), im vorigen
// VODKA-Stand (previous, sonst käme er mit „Zurück zur vorigen Version“ wieder), im Zusatz-Mod-Ordner aus VODKAs
// eigenem Launcher, dazu was der Mod selbst angelegt hat (Einstellungen, Logs) und sein Eintrag in lqid-mods.json.
// Geteilte Teile (ViceHook.dll, xinput1_4.dll) bleiben, solange noch eine fremde .asi sie braucht. Hatte die
// Installation eine fremde Datei nach mods-off\_ersetzt gelegt, kommt die zurück.
// Eigene Daten der Mods (Kerosene-Einstellungen, Outfits, Körperform …, Protagonist-Swap-Einstellungen) liegen in
// current und damit in dem Ordner, den VODKA-Updates, „Zurück zur vorigen Version“ und VODKAs eigener Launcher
// austauschen. Darum zusätzlich eine Kopie in <VODKA-Ordner>\mod-settings\<id>, abgeglichen in beide Richtungen: die
// jeweils neuere Datei gewinnt, eine fehlende kommt zurück. Abgeglichen beim Start dieses Launchers, vor und nach jedem
// Spiel, alle paar Minuten, rund um VODKA-Updates und beim Installieren oder Schalten eines Mods.
const modDataBak = (dir, m) => path.join(dir, 'mod-settings', m.id);
function modDataHome(dir, m) {
  const ud = m.userData, own = ud.dir.length && m.parts.find((pt) => pt.dir && pt.to.join('/') === ud.dir.join('/'));
  if (own && modState(dir, m).state === 'off' && fs.existsSync(partOff(dir, m, own))) return partOff(dir, m, own);
  return path.join(cur(dir), ...ud.dir);
}
function listRel(root, test, sub = '') {
  let out = [];
  try {
    for (const d of fs.readdirSync(path.join(root, sub), { withFileTypes: true })) {
      const rel = sub ? path.join(sub, d.name) : d.name;
      if (d.isDirectory()) { if (sub.split(/[\\/]/).length < 4) out = out.concat(listRel(root, test, rel)); } else if (test(rel)) out.push(rel);
    }
  } catch { /* fehlt */ }
  return out;
}
function copyKeepTime(a, b) {
  fs.mkdirSync(path.dirname(b), { recursive: true });
  fs.copyFileSync(a, b);
  const st = fs.statSync(a); fs.utimesSync(b, st.atime, st.mtime);
}
function syncModData(dir, m, ch = '') {
  if (!m.userData || !dir || modState(dir, m).state === 'none') return { saved: 0, back: 0 };
  const home = modDataHome(dir, m), bak = modDataBak(dir, m);
  const rels = m.userData.files ? new Set(m.userData.files) : new Set([...listRel(home, m.userData.test), ...listRel(bak, m.userData.test)]);
  let saved = 0, back = 0;
  for (const rel of rels) {
    const a = path.join(home, rel), b = path.join(bak, rel);
    const ta = fs.existsSync(a) ? Math.floor(fs.statSync(a).mtimeMs / 1000) : -1, tb = fs.existsSync(b) ? Math.floor(fs.statSync(b).mtimeMs / 1000) : -1;
    if (ta > tb) { copyKeepTime(a, b); saved++; } else if (tb > ta) { copyKeepTime(b, a); back++; }
  }
  if (back && ch) send(ch, `↺ ${M('modDataBack', { m: m.name, n: back })}`);
  return { saved, back };
}
function syncAllModData(dir, ch = '') { for (const m of MODS) { try { syncModData(dir, m, ch); } catch { /* egal */ } } }
function rmLog(p, ch, out) {
  if (!fs.existsSync(p)) return;
  fs.rmSync(p, { recursive: true, force: true });
  out.push(p); send(ch, `– ${M('modDel', { f: p })}`);
}
function removeMod(dir, m, ch = 'mods:log') {
  const out = [], own = new Set(MODS.flatMap((x) => x.parts.map((pt) => pt.to[pt.to.length - 1].toLowerCase())));
  const roots = [cur(dir), path.join(dir, 'previous')].filter((r) => fs.existsSync(r));
  const foreignAsi = (r) => { try { return fs.readdirSync(path.join(r, 'mods')).filter((f) => /\.asi$/i.test(f) && !own.has(f.toLowerCase())); } catch { return []; } };
  // Ein Teil, der am selben Platz auch zu einem anderen installierten Mod gehört (xinput1_4.dll: Kerosenes Lader
  // und VISEs), bleibt – sonst risse das Entfernen des einen den anderen mit.
  const other = (pt) => MODS.find((x) => x.id !== m.id && x.parts.some((q) => q.to.join('/') === pt.to.join('/')) && modState(dir, x).state !== 'none');
  for (const r of roots) {
    const asi = foreignAsi(r);
    for (const pt of m.parts) {
      const p = path.join(r, ...pt.to);
      if (pt.shared && asi.length && fs.existsSync(p)) { send(ch, `! ${M('modKept', { f: p, a: asi.join(', ') })}`); continue; }
      const o = (pt.shared || pt.loader) && other(pt);
      if (o && fs.existsSync(p)) { send(ch, `! ${M('modKept', { f: p, a: o.name })}`); continue; }
      rmLog(p, ch, out); rmLog(p + '.disabled', ch, out);
    }
    const ed = path.join(r, ...(m.extrasDir || ['mods']));
    if (m.extras) { try { for (const f of fs.readdirSync(ed)) if (m.extras.test(f)) rmLog(path.join(ed, f), ch, out); } catch { /* kein Ordner */ } }
  }
  rmLog(path.join(modsOff(dir), m.id), ch, out);
  rmLog(modDataBak(dir, m), ch, out);
  const extra = (vodkaLauncherPaths() || {}).mods;
  if (extra && fs.existsSync(extra) && path.resolve(extra).toLowerCase() !== path.resolve(modsDir(dir)).toLowerCase()) {
    for (const pt of m.parts) if (pt.to[0] === 'mods') rmLog(path.join(extra, ...pt.to.slice(1)), ch, out);
  }
  // Vorher ersetzte fremde Dateien zurückholen (die jüngste Sicherung je Teil).
  const rep = path.join(modsOff(dir), '_ersetzt');
  for (const pt of m.parts) {
    const dest = path.join(cur(dir), ...pt.to), pre = `${pt.to.join('_')}.`;
    // Einen fremden Lader (xinput1_4.dll eines anderen Mods) nie zurückholen: der gehört zu etwas, das es nicht mehr gibt.
    if (pt.loader || fs.existsSync(dest)) continue;
    let files = []; try { files = fs.readdirSync(rep).filter((f) => f.startsWith(pre) && /^\d+$/.test(f.slice(pre.length))).sort(); } catch { /* keine */ }
    if (!files.length) continue;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.renameSync(path.join(rep, files[files.length - 1]), dest);
    send(ch, `↺ ${M('modRestored', { f: dest })}`);
  }
  const db = readModsDb(dir);
  if (db[m.id]) { delete db[m.id]; writeModsDb(dir, db); }
  return out;
}
ipcMain.handle('mods:remove', async (_e, dir, id) => {
  const m = MODS.find((x) => x.id === id);
  if (!m) return { ok: false };
  if (game || updating || (await gameRunning())) return { ok: false, msg: M('stillRun') };
  const need = MODS.find((x) => x.requires === m.id && modState(dir, x).state !== 'none');
  if (need) return { ok: false, msg: M('modNeeded', { m: m.name, o: need.name }) };
  updating = true;
  try {
    try { backupSaves(dir, 'mod', 'mods:log'); } catch (e) { send('mods:log', `! ${e.message}`); }
    send('mods:log', `▸ ${M('modRemoving', { m: m.name })}`);
    const out = removeMod(dir, m);
    const left = modState(dir, m).state !== 'none';
    const msg = M(left ? 'modRemoveLeft' : 'modRemoved', { m: m.name, n: out.length });
    send('mods:log', `${left ? '✗' : '✓'} ${msg}`);
    return { ok: !left, msg };
  } catch (e) { send('mods:log', String(e)); return { ok: false, msg: M('modRemoveErr', { m: m.name, e: String(e.code || e.message || e) }) }; } finally { updating = false; }
});
ipcMain.on('mods:open', (_e, dir) => { fs.mkdirSync(modsDir(dir), { recursive: true }); shell.openPath(modsDir(dir)); });

module.exports = { ownLaunchers, vodkaLeftovers, BUILDS, exeIn, buildOf, check, parseSource, sourcesFor, releases, NR, gpuInfo, backupSaves, saveBackups, syncModData, padLayoutOnce, pinBindings, removeMod, dataDirsFor, sharedSaves, MODS, pickReleases, check, install, PROJ, vodkaCommand, readVodkaIni, writeVodkaIni, gameDir };
