// LQID VI Launcher – Übersetzungen (Deutsch / English)
const I18N = {
  de: {
    'nav.play': 'Spielen', 'nav.gfx': 'Einstellungen', 'nav.upd': 'Updates', 'nav.paths': 'Pfade', 'nav.inst': '{p} installieren', 'nav.lang': 'Sprache',
    'win.min': 'Minimieren', 'win.max': 'Maximieren', 'win.close': 'Beenden',
    'sys.title': 'SYSTEM', 'sys.hags': 'GPU-Planung', 'sys.dlss': 'DLSS-Dateien', 'sys.built': '{p} installiert', 'sys.game': 'Spiel gefunden', 'sys.ver': 'Version …',
    'play.play': 'SPIELEN', 'play.stop': 'BEENDEN',
    'tile.profile': 'PROFIL', 'tile.upscaling': 'Upscaling', 'tile.fg': 'FRAME GEN', 'tile.fps': 'BILDRATE', 'tile.fpsSub': 'Ziel des Spiels',
    'tile.inGame': 'im Spiel (F10)', 'tile.hint': 'DLSS & Frame Gen im Spiel mit F10', 'tile.kbd': 'Fahren: W/S', 'tile.noKbd': 'Fahren: Maus',
    'console.title': 'Konsole', 'console.logs': 'Log-Ordner', 'console.ready': 'Bereit. Im Spiel: F10 öffnet das Menü, F9 die Leistung.',
    'banner.view': 'Ansehen',
    'opt.on': 'An', 'opt.off': 'Aus',
    'set.title': 'Einstellungen', 'set.sub': 'So startet der Launcher {p}. Alles Weitere stellst du im Spiel mit F10 ein.', 'set.reset': 'Alles auf Standard', 'set.launcher': 'Launcher',
    'set.resetQ': 'Alle Start-Einstellungen auf Standard zurücksetzen?', 'set.resetDone': 'Auf Standard zurückgesetzt.', 'set.saved': 'Gespeichert – gilt ab dem nächsten Start.',
    'set.pkgAuto': 'Updates automatisch', 'set.pkgAutoH': 'Neue {p}-Versionen ohne Nachfrage installieren, wenn das Spiel nicht läuft (Spielstände, Shader-Cache und Einstellungen bleiben).',
    'set.pkgPre': 'Auch Vorabversionen', 'set.pkgPreH': 'Release-Kandidaten und Test-Builds (als „pre-release“ markiert) mitnehmen – neuer, aber noch nicht freigegeben.',
    'upd.title': 'Updates', 'upd.sub': 'LarpCity wird beim Start und alle 30 Minuten auf neue Versionen geprüft – auf git.larpcity.xyz, dem Server des Projekts (sonst GitHub oder die GTA-HUB-Kopie).',
    'upd.installed': 'INSTALLIERT', 'upd.check': 'Jetzt prüfen', 'upd.install': 'Update installieren', 'upd.rollback': 'Vorherige Version', 'upd.changes': 'Neue Versionen', 'upd.log': 'Protokoll',
    'upd.noLog': 'Noch kein Update ausgeführt.', 'upd.none': 'Keine neue Version – du hast die neueste.',
    'upd.checking': 'wird geprüft …', 'upd.current': 'Aktuell', 'upd.n': '{n} neue Version', 'upd.nn': '{n} neue Versionen',
    'upd.avail': 'Update verfügbar · {x}', 'upd.failed': 'Update-Prüfung nicht möglich · {m}', 'upd.isCurrent': '✓  {p} ist aktuell  ·  Version {h} vom {d}',
    'upd.verNew': 'Version {h} · Update da', 'upd.verOk': '✓ Version {h} · aktuell', 'upd.ver': 'Version {h}', 'upd.verUnknown': 'Version unbekannt',
    'upd.running': 'läuft …', 'upd.finished': 'fertig', 'upd.aborted': 'abgebrochen', 'upd.latest': '{p} ist auf dem neuesten Stand.',
    'upd.autoNow': 'Neue {p}-Version {v} – wird automatisch installiert', 'upd.skippedNote': 'Dieses Update hast du übersprungen. Erst ein neueres meldet sich wieder von selbst.',
    'proj.src': 'Quelle', 'proj.copy': '(Kopie)', 'proj.conn': '✓ verbunden', 'proj.noConn': '✗ keine Verbindung',
    'src.mirrorUsed': 'git.larpcity.xyz nicht erreichbar – Updates kommen gerade von einer Ausweich-Quelle.', 'src.no': 'Abbrechen',
    'hist.tip': 'Zurück zu {h} vom {d} – {s}', 'hist.none': 'Noch keine frühere Version.', 'hist.askKicker': 'ALTE VERSION', 'hist.askTitle': 'Zurück zur vorherigen Version {h}?',
    'hist.askText': '{p} tauscht die installierte Version gegen die vorherige (sie liegt noch im Ordner „previous“). Spielstände und Shader-Cache ziehen mit. Das neuere Update wird übersprungen – du kannst es später jederzeit wieder installieren.', 'hist.yes': 'Zurück zu {h}',
    'tb.running': 'Spiel läuft', 'tb.installing': 'Update wird installiert …', 'tb.searching': 'Suche nach Updates …', 'tb.checkFail': 'Update-Prüfung nicht möglich', 'tb.avail': 'Update verfügbar · {n}', 'tb.current': '{p} ist aktuell', 'tb.skipped': 'Update übersprungen',
    'paths.title': 'Pfade', 'paths.sub': 'Wo {p} und dein Spiel liegen.', 'paths.larp': '{p}-Ordner', 'paths.game': 'Spiel · game_scarlett_master.exe (nur nötig, wenn LarpCity den Spielordner noch nicht kennt)',
    'paths.change': 'Ändern', 'paths.open': 'Ordner öffnen', 'paths.banner': 'Banner-Bild oben (JPG, PNG, WEBP – leer = Vice-City-Sonnenuntergang)', 'paths.pickImg': 'Bild wählen', 'paths.default': 'Standard',
    'paths.hagsT': 'GPU-Planung', 'paths.hagsP': 'DLSS Frame Generation braucht die hardwarebeschleunigte GPU-Planung von Windows. Nach dem Einschalten den PC neu starten.', 'paths.hagsBtn': 'Windows-Grafikeinstellungen öffnen',
    'inst.title': '{p} installieren', 'inst.sub': 'Lädt das fertige LarpCity-Paket (NVIDIA, Windows) und richtet es ein – auch auf einem neuen PC. Was schon da ist, wird übersprungen.', 'inst.folder': 'Zielordner', 'inst.steps': 'Schritte',
    'inst.pkg': 'LarpCity-Paket herunterladen (git.larpcity.xyz · Prüfsumme)', 'inst.setup': 'Einrichten: Spielordner, NVIDIA-Treiber (Shader-Heap)', 'inst.zip': 'Aus Zip-Datei …',
    'inst.recheck': 'Erneut prüfen', 'inst.btn': 'Installieren', 'inst.btnRe': 'Prüfen & reparieren', 'inst.noLog': 'Noch nichts ausgeführt.',
    'inst.sOk': 'vorhanden', 'inst.sMissing': 'fehlt', 'inst.sRun': 'läuft …', 'inst.sErr': 'Fehler', 'inst.sAuto': 'wird geprüft', 'inst.all': 'Alles bereit', 'inst.todo': '{n} Schritte offen', 'inst.todo1': '1 Schritt offen', 'inst.uac': 'Windows fragt eventuell nach Administratorrechten – bitte bestätigen.',
    'dlg.kicker': 'UPDATE VERFÜGBAR', 'dlg.titleN': '{x} für {p}', 'dlg.note': 'Spielstände, Shader-Cache und Einstellungen bleiben; die alte Version wird als „vorherige“ aufgehoben.', 'dlg.noteRun': 'Das Spiel läuft gerade – bitte erst schließen, dann installieren.',
    'dlg.skip': 'Überspringen', 'dlg.later': 'Später', 'dlg.install': 'Jetzt installieren',
    'self.ver': 'Launcher v{v}', 'self.new': 'Launcher v{v} → v{n} verfügbar', 'self.kicker': 'LAUNCHER-UPDATE', 'self.title': 'LQID VI Launcher v{n} ist da', 'self.text': 'Du hast v{v}. Der Launcher lädt die neue Version, schließt sich kurz und startet neu – deine Einstellungen bleiben.', 'self.yes': 'Jetzt aktualisieren', 'self.no': 'Später', 'self.dl': 'Launcher-Update {p} %',
    'msg.bannerMissing': 'Banner-Bild nicht gefunden – Standard wird gezeigt.', 'msg.closeGame': 'Bitte zuerst das Spiel schließen.', 'msg.starting': '▸ Spiel wird gestartet …',
    'msg.ended': '▸ Spiel beendet.', 'msg.endedCode': '▸ Spiel beendet (Code {c}).',
    'ago.m': 'vor {n} Min.', 'ago.h': 'vor {n} Std.', 'ago.d': 'vor {n} Tagen',
    'nav.proj': 'Projekt', 'tile.hintV': 'Bild-Werte hier oder im Spiel mit F10',
    'paths.game@vodka': 'Spiel · game_scarlett_master.exe (leer = der Spielordner, den LarpCity kennt)',
    'upd.sub@vodka': 'VODKA wird beim Start und alle 30 Minuten auf neue Versionen geprüft – auf GitHub (skuza-oss/vodka), sonst auf der GTA-HUB-Kopie.',
    'src.mirrorUsed@vodka': 'GitHub nicht erreichbar – Updates kommen gerade von der GTA-HUB-Kopie.',
    'set.sub@vodka': 'So startet der Launcher VODKA. Die Bild-Werte sind dieselben wie im Spiel unter F10.',
    'inst.sub@vodka': 'Lädt VODKA (nur NVIDIA RTX, Windows) mit Prüfsumme, dazu die Laufzeitdateien, und richtet es ein. Spielstände von LarpCity werden übernommen, falls VODKA noch keine hat. Was schon da ist, wird übersprungen.',
    'inst.pkg@vodka': 'VODKA-Paket herunterladen (GitHub · Prüfsumme)', 'inst.rt': 'Laufzeitdateien: D3D12 Agility SDK, DLSS, Streamline, FSR, SDL3 (geprüft)',
    'inst.setup@vodka': 'Einrichten: Spielordner, NVIDIA-Treiberprofil, Spielstände von LarpCity',
    'console.ready@vodka': 'Bereit. Im Spiel: F10 Menü und Steuerung, F9 Leistung, F7 Ich-Perspektive.',
    'tile.inGame@vodka': 'Standard',
  },

  en: {
    'nav.play': 'Play', 'nav.gfx': 'Settings', 'nav.upd': 'Updates', 'nav.paths': 'Paths', 'nav.inst': 'Install {p}', 'nav.lang': 'Language',
    'win.min': 'Minimize', 'win.max': 'Maximize', 'win.close': 'Quit',
    'sys.title': 'SYSTEM', 'sys.hags': 'GPU scheduling', 'sys.dlss': 'DLSS files', 'sys.built': '{p} installed', 'sys.game': 'Game found', 'sys.ver': 'Version …',
    'play.play': 'PLAY', 'play.stop': 'STOP',
    'tile.profile': 'PROFILE', 'tile.upscaling': 'Upscaling', 'tile.fg': 'FRAME GEN', 'tile.fps': 'FRAME RATE', 'tile.fpsSub': 'Game target',
    'tile.inGame': 'in game (F10)', 'tile.hint': 'DLSS & frame gen in game with F10', 'tile.kbd': 'Driving: W/S', 'tile.noKbd': 'Driving: mouse',
    'console.title': 'Console', 'console.logs': 'Log folder', 'console.ready': 'Ready. In game: F10 opens the menu, F9 the performance panel.',
    'banner.view': 'View',
    'opt.on': 'On', 'opt.off': 'Off',
    'set.title': 'Settings', 'set.sub': 'How the launcher starts {p}. Everything else is set in the game with F10.', 'set.reset': 'Reset to defaults', 'set.launcher': 'Launcher',
    'set.resetQ': 'Reset all start settings to defaults?', 'set.resetDone': 'Reset to defaults.', 'set.saved': 'Saved – applies from the next start.',
    'set.pkgAuto': 'Automatic updates', 'set.pkgAutoH': 'Install new {p} versions without asking while the game is not running (saves, shader cache and settings stay).',
    'set.pkgPre': 'Pre-releases too', 'set.pkgPreH': 'Take release candidates and test builds (marked pre-release) – newer, but not released yet.',
    'upd.title': 'Updates', 'upd.sub': 'LarpCity is checked for new versions at start and every 30 minutes – on git.larpcity.xyz, the project’s own server (else GitHub or the GTA HUB copy).',
    'upd.installed': 'INSTALLED', 'upd.check': 'Check now', 'upd.install': 'Install update', 'upd.rollback': 'Previous version', 'upd.changes': 'New versions', 'upd.log': 'Log',
    'upd.noLog': 'No update run yet.', 'upd.none': 'No new version – you have the latest.',
    'upd.checking': 'checking …', 'upd.current': 'Up to date', 'upd.n': '{n} new version', 'upd.nn': '{n} new versions',
    'upd.avail': 'Update available · {x}', 'upd.failed': 'Update check not possible · {m}', 'upd.isCurrent': '✓  {p} is up to date  ·  version {h} from {d}',
    'upd.verNew': 'Version {h} · update ready', 'upd.verOk': '✓ Version {h} · up to date', 'upd.ver': 'Version {h}', 'upd.verUnknown': 'Version unknown',
    'upd.running': 'running …', 'upd.finished': 'done', 'upd.aborted': 'aborted', 'upd.latest': '{p} is up to date.',
    'upd.autoNow': 'New {p} version {v} – installing automatically', 'upd.skippedNote': 'You skipped this update. Only a newer one shows up by itself again.',
    'proj.src': 'Source', 'proj.copy': '(copy)', 'proj.conn': '✓ connected', 'proj.noConn': '✗ no connection',
    'src.mirrorUsed': 'git.larpcity.xyz unreachable – updates currently come from a fallback source.', 'src.no': 'Cancel',
    'hist.tip': 'Back to {h} from {d} – {s}', 'hist.none': 'No earlier version yet.', 'hist.askKicker': 'OLD VERSION', 'hist.askTitle': 'Back to the previous version {h}?',
    'hist.askText': '{p} swaps the installed version for the previous one (still kept in the “previous” folder). Saves and shader cache move along. The newer update is skipped – you can install it again any time.', 'hist.yes': 'Back to {h}',
    'tb.running': 'Game running', 'tb.installing': 'Installing update …', 'tb.searching': 'Checking for updates …', 'tb.checkFail': 'Update check not possible', 'tb.avail': 'Update available · {n}', 'tb.current': '{p} is up to date', 'tb.skipped': 'Update skipped',
    'paths.title': 'Paths', 'paths.sub': 'Where {p} and your game are.', 'paths.larp': '{p} folder', 'paths.game': 'Game · game_scarlett_master.exe (only needed if LarpCity does not know the game folder yet)',
    'paths.change': 'Change', 'paths.open': 'Open folder', 'paths.banner': 'Banner image (JPG, PNG, WEBP – empty = Vice City sunset)', 'paths.pickImg': 'Choose image', 'paths.default': 'Default',
    'paths.hagsT': 'GPU scheduling', 'paths.hagsP': 'DLSS frame generation needs Windows hardware-accelerated GPU scheduling. Restart the PC after turning it on.', 'paths.hagsBtn': 'Open Windows graphics settings',
    'inst.title': 'Install {p}', 'inst.sub': 'Downloads the ready-made LarpCity package (NVIDIA, Windows) and sets it up – also on a new PC. Anything already there is skipped.', 'inst.folder': 'Target folder', 'inst.steps': 'Steps',
    'inst.pkg': 'Download the LarpCity package (git.larpcity.xyz · checksum)', 'inst.setup': 'Setup: game folder, NVIDIA driver (shader heap)', 'inst.zip': 'From zip file …',
    'inst.recheck': 'Check again', 'inst.btn': 'Install', 'inst.btnRe': 'Check & repair', 'inst.noLog': 'Nothing run yet.',
    'inst.sOk': 'present', 'inst.sMissing': 'missing', 'inst.sRun': 'running …', 'inst.sErr': 'error', 'inst.sAuto': 'checked on install', 'inst.all': 'All set', 'inst.todo': '{n} steps open', 'inst.todo1': '1 step open', 'inst.uac': 'Windows may ask for administrator rights – please confirm.',
    'dlg.kicker': 'UPDATE AVAILABLE', 'dlg.titleN': '{x} for {p}', 'dlg.note': 'Saves, shader cache and settings stay; the old version is kept as “previous”.', 'dlg.noteRun': 'The game is running – close it first, then install.',
    'dlg.skip': 'Skip', 'dlg.later': 'Later', 'dlg.install': 'Install now',
    'self.ver': 'Launcher v{v}', 'self.new': 'Launcher v{v} → v{n} available', 'self.kicker': 'LAUNCHER UPDATE', 'self.title': 'LQID VI Launcher v{n} is out', 'self.text': 'You have v{v}. The launcher downloads the new version, closes for a moment and restarts – your settings stay.', 'self.yes': 'Update now', 'self.no': 'Later', 'self.dl': 'Launcher update {p} %',
    'msg.bannerMissing': 'Banner image not found – showing the default.', 'msg.closeGame': 'Please close the game first.', 'msg.starting': '▸ Starting the game …',
    'msg.ended': '▸ Game closed.', 'msg.endedCode': '▸ Game closed (code {c}).',
    'ago.m': '{n} min ago', 'ago.h': '{n} h ago', 'ago.d': '{n} days ago',
    'nav.proj': 'Project', 'tile.hintV': 'Picture values here or in game with F10',
    'paths.game@vodka': 'Game · game_scarlett_master.exe (empty = the game folder LarpCity knows)',
    'upd.sub@vodka': 'VODKA is checked for new versions at start and every 30 minutes – on GitHub (skuza-oss/vodka), else on the GTA HUB copy.',
    'src.mirrorUsed@vodka': 'GitHub unreachable – updates currently come from the GTA HUB copy.',
    'set.sub@vodka': 'How the launcher starts VODKA. The picture values are the same as in game under F10.',
    'inst.sub@vodka': 'Downloads VODKA (NVIDIA RTX only, Windows) with checksum plus its runtimes and sets it up. Saves from LarpCity are taken over if VODKA has none yet. Anything already there is skipped.',
    'inst.pkg@vodka': 'Download the VODKA package (GitHub · checksum)', 'inst.rt': 'Runtimes: D3D12 Agility SDK, DLSS, Streamline, FSR, SDL3 (verified)',
    'inst.setup@vodka': 'Setup: game folder, NVIDIA driver profile, saves from LarpCity',
    'console.ready@vodka': 'Ready. In game: F10 menu and controls, F9 performance, F7 first person.',
    'tile.inGame@vodka': 'Default',
  },

};
let LANG = 'de';
// Gewähltes Projekt: 'larp' (LarpCity) oder 'vodka'. {p} in den Texten ist sein Name; „schlüssel@vodka“ ersetzt einen
// Text nur für VODKA.
let PROJECT = 'larp';
const PNAMES = { larp: 'LarpCity', vodka: 'VODKA' };
function t(key, vars = {}) {
  const d = I18N[LANG] || I18N.de, pk = `${key}@${PROJECT}`;
  const s = d[pk] ?? I18N.de[pk] ?? d[key] ?? I18N.de[key] ?? key;
  const v = { p: PNAMES[PROJECT] || 'LarpCity', ...vars };
  return s.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));
}
function applyI18n() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
}
