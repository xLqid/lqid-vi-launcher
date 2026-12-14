// LQID VI Launcher – Übersetzungen (Deutsch / English)
const I18N = {
  de: {
    'nav.mods': 'Mods', 'mods.title': 'Mods', 'mods.noLog': 'Noch nichts ausgeführt.',
    'mods.sub': 'Optionale Erweiterungen für VODKA. Nichts wird ohne deinen Klick installiert; jeder Mod lässt sich einzeln an- und ausschalten. Die Mods liegen im Ordner „mods“ neben vodka.exe und bleiben bei VODKA-Updates erhalten.',
    'mods.folder': 'mods-Ordner', 'mods.by': 'von {a} · GitHub', 'mods.on': 'AN', 'mods.off': 'AUS', 'mods.notInst': 'NICHT INSTALLIERT', 'mods.updBadge': 'UPDATE',
    'mods.installed': 'Installiert: {v}', 'mods.latest': 'Neueste Version: {v}', 'mods.newer': 'neu: {v}',
    'mods.install': 'Installieren', 'mods.update': 'Aktualisieren', 'mods.turnOn': 'Einschalten', 'mods.turnOff': 'Ausschalten', 'mods.page': 'Seite',
    'mods.whatsNew': 'Was ist neu in {v}?', 'mods.conflict': '{f} liegt auch im mods-Ordner – die beiden Mods vertragen sich nicht, einen davon entfernen.',
    'mods.offline': 'GitHub gerade nicht erreichbar – Version nicht geprüft.', 'mods.none': 'Keine Mods verfügbar.', 'mods.offQ': '{m} ausschalten?',
    'nav.play': 'Spielen', 'nav.gfx': 'Einstellungen', 'nav.upd': 'Updates', 'nav.paths': 'Pfade', 'nav.inst': '{p} installieren', 'nav.lang': 'Sprache',
    'win.min': 'Minimieren', 'win.max': 'Maximieren', 'win.close': 'Beenden',
    'sys.title': 'SYSTEM', 'sys.hags': 'GPU-Planung', 'sys.dlss': 'DLSS-Dateien', 'sys.built': '{p} installiert', 'sys.game': 'Spiel gefunden', 'sys.ver': 'Version …',
    'play.play': 'SPIELEN', 'play.stop': 'BEENDEN',
    'tile.profile': 'PROFIL', 'tile.upscaling': 'Upscaling', 'tile.fg': 'FRAME GEN', 'tile.fps': 'BILDRATE', 'tile.fpsSub': 'Ziel des Spiels',
    'tile.inGame': 'Standard', 'tile.hint': 'DLSS & Frame Gen im Spiel mit F10', 'tile.kbd': 'Fahren: W/S', 'tile.noKbd': 'Fahren: Maus',
    'console.title': 'Konsole', 'console.logs': 'Log-Ordner', 'console.ready': 'Bereit. Im Spiel: F10 Menü und Steuerung, F9 Leistung, F7 Ich-Perspektive.',
    'banner.view': 'Ansehen',
    'opt.on': 'An', 'opt.off': 'Aus',
    'set.title': 'Einstellungen', 'set.sub': 'So startet der Launcher VODKA. Die Bild-Werte sind dieselben wie im Spiel unter F10.', 'set.reset': 'Alles auf Standard', 'set.launcher': 'Launcher',
    'set.resetQ': 'Alle Start-Einstellungen auf Standard zurücksetzen?', 'set.resetDone': 'Auf Standard zurückgesetzt.', 'set.saved': 'Gespeichert – gilt ab dem nächsten Start.',
    'set.pkgAuto': 'Updates automatisch', 'set.pkgAutoH': 'Neue {p}-Versionen ohne Nachfrage installieren, wenn das Spiel nicht läuft (Spielstände, Shader-Cache und Einstellungen bleiben).',
    'set.pkgPre': 'Auch Vorabversionen', 'set.pkgPreH': 'Release-Kandidaten und Test-Builds (als „pre-release“ markiert) mitnehmen – neuer, aber noch nicht freigegeben.',
    'upd.title': 'Updates', 'upd.sub': 'VODKA wird beim Start und alle 30 Minuten auf neue Versionen geprüft – auf GitHub (skuza-oss/vodka), sonst auf der GTA-HUB-Kopie.',
    'upd.installed': 'INSTALLIERT', 'upd.check': 'Jetzt prüfen', 'upd.install': 'Update installieren', 'upd.rollback': 'Vorherige Version', 'upd.changes': 'Neue Versionen', 'upd.log': 'Protokoll',
    'upd.noLog': 'Noch kein Update ausgeführt.', 'upd.none': 'Keine neue Version – du hast die neueste.',
    'upd.checking': 'wird geprüft …', 'upd.current': 'Aktuell', 'upd.n': '{n} neue Version', 'upd.nn': '{n} neue Versionen',
    'upd.avail': 'Update verfügbar · {x}', 'upd.failed': 'Update-Prüfung nicht möglich · {m}', 'upd.isCurrent': '✓  {p} ist aktuell  ·  Version {h} vom {d}',
    'upd.verNew': 'Version {h} · Update da', 'upd.verOk': '✓ Version {h} · aktuell', 'upd.ver': 'Version {h}', 'upd.verUnknown': 'Version unbekannt',
    'upd.running': 'läuft …', 'upd.finished': 'fertig', 'upd.aborted': 'abgebrochen', 'upd.latest': '{p} ist auf dem neuesten Stand.',
    'upd.autoNow': 'Neue {p}-Version {v} – wird automatisch installiert', 'upd.skippedNote': 'Dieses Update hast du übersprungen. Erst ein neueres meldet sich wieder von selbst.',
    'proj.src': 'Quelle', 'proj.copy': '(Kopie)', 'proj.conn': '✓ verbunden', 'proj.noConn': '✗ keine Verbindung',
    'src.mirrorUsed': 'GitHub nicht erreichbar – Updates kommen gerade von der GTA-HUB-Kopie.', 'src.no': 'Abbrechen',
    'hist.tip': 'Zurück zu {h} vom {d} – {s}', 'hist.none': 'Noch keine frühere Version.', 'hist.askKicker': 'ALTE VERSION', 'hist.askTitle': 'Zurück zur vorherigen Version {h}?',
    'hist.askText': '{p} tauscht die installierte Version gegen die vorherige (sie liegt noch im Ordner „previous“). Spielstände und Shader-Cache ziehen mit. Das neuere Update wird übersprungen – du kannst es später jederzeit wieder installieren.', 'hist.yes': 'Zurück zu {h}',
    'tb.running': 'Spiel läuft', 'tb.installing': 'Update wird installiert …', 'tb.searching': 'Suche nach Updates …', 'tb.checkFail': 'Update-Prüfung nicht möglich', 'tb.avail': 'Update verfügbar · {n}', 'tb.current': '{p} ist aktuell', 'tb.skipped': 'Update übersprungen',
    'paths.title': 'Pfade', 'paths.sub': 'Wo {p} und dein Spiel liegen.', 'paths.larp': '{p}-Ordner', 'paths.game': 'Spiel · game_scarlett_master.exe (leer = der aus einem alten LarpCity-Ordner)',
    'paths.change': 'Ändern', 'paths.open': 'Ordner öffnen', 'paths.banner': 'Banner-Bild oben (JPG, PNG, WEBP – leer = Vice-City-Sonnenuntergang)', 'paths.pickImg': 'Bild wählen', 'paths.default': 'Standard',
    'paths.hagsT': 'GPU-Planung', 'paths.hagsP': 'DLSS Frame Generation braucht die hardwarebeschleunigte GPU-Planung von Windows. Nach dem Einschalten den PC neu starten.', 'paths.hagsBtn': 'Windows-Grafikeinstellungen öffnen',
    'inst.title': '{p} installieren', 'inst.sub': 'Lädt VODKA (nur NVIDIA RTX, Windows) mit Prüfsumme, dazu die Laufzeitdateien, und richtet es ein. Spielstände aus einem alten LarpCity-Ordner werden übernommen, falls VODKA noch keine hat. Was schon da ist, wird übersprungen.', 'inst.folder': 'Zielordner', 'inst.steps': 'Schritte',
    'inst.pkg': 'VODKA-Paket herunterladen (GitHub · Prüfsumme)', 'inst.setup': 'Einrichten: Spielordner, NVIDIA-Treiberprofil, alte LarpCity-Spielstände (falls da)', 'inst.zip': 'Aus Zip-Datei …',
    'inst.recheck': 'Erneut prüfen', 'inst.btn': 'Installieren', 'inst.btnRe': 'Prüfen & reparieren', 'inst.noLog': 'Noch nichts ausgeführt.',
    'inst.sOk': 'vorhanden', 'inst.sMissing': 'fehlt', 'inst.sRun': 'läuft …', 'inst.sErr': 'Fehler', 'inst.sAuto': 'wird geprüft', 'inst.all': 'Alles bereit', 'inst.todo': '{n} Schritte offen', 'inst.todo1': '1 Schritt offen', 'inst.uac': 'Windows fragt eventuell nach Administratorrechten – bitte bestätigen.',
    'dlg.kicker': 'UPDATE VERFÜGBAR', 'dlg.titleN': '{x} für {p}', 'dlg.note': 'Spielstände, Shader-Cache und Einstellungen bleiben; die alte Version wird als „vorherige“ aufgehoben.', 'dlg.noteRun': 'Das Spiel läuft gerade – bitte erst schließen, dann installieren.',
    'dlg.skip': 'Überspringen', 'dlg.later': 'Später', 'dlg.install': 'Jetzt installieren',
    'self.ver': 'Launcher v{v}', 'self.new': 'Launcher v{v} → v{n} verfügbar', 'self.kicker': 'LAUNCHER-UPDATE', 'self.title': 'LQID VI Launcher v{n} ist da', 'self.text': 'Du hast v{v}. Der Launcher lädt die neue Version, schließt sich kurz und startet neu – deine Einstellungen bleiben.', 'self.yes': 'Jetzt aktualisieren', 'self.no': 'Später', 'self.dl': 'Launcher-Update {p} %',
    'msg.bannerMissing': 'Banner-Bild nicht gefunden – Standard wird gezeigt.', 'msg.closeGame': 'Bitte zuerst das Spiel schließen.', 'msg.starting': '▸ Spiel wird gestartet …',
    'msg.ended': '▸ Spiel beendet.', 'msg.endedCode': '▸ Spiel beendet (Code {c}).',
    'ago.m': 'vor {n} Min.', 'ago.h': 'vor {n} Std.', 'ago.d': 'vor {n} Tagen',
    'nav.proj': 'Projekt', 'tile.hintV': 'Bild-Werte hier oder im Spiel mit F10', 'inst.rt': 'Laufzeitdateien: D3D12 Agility SDK, DLSS, Streamline, FSR, SDL3 (geprüft)',
  },

  en: {
    'nav.mods': 'Mods', 'mods.title': 'Mods', 'mods.noLog': 'Nothing run yet.',
    'mods.sub': 'Optional add-ons for VODKA. Nothing is installed without your click; each mod can be switched on and off on its own. Mods live in the “mods” folder next to vodka.exe and stay through VODKA updates.',
    'mods.folder': 'mods folder', 'mods.by': 'by {a} · GitHub', 'mods.on': 'ON', 'mods.off': 'OFF', 'mods.notInst': 'NOT INSTALLED', 'mods.updBadge': 'UPDATE',
    'mods.installed': 'Installed: {v}', 'mods.latest': 'Latest version: {v}', 'mods.newer': 'new: {v}',
    'mods.install': 'Install', 'mods.update': 'Update', 'mods.turnOn': 'Switch on', 'mods.turnOff': 'Switch off', 'mods.page': 'Page',
    'mods.whatsNew': 'What’s new in {v}?', 'mods.conflict': '{f} is in the mods folder too – the two mods don’t go together, remove one of them.',
    'mods.offline': 'GitHub not reachable right now – version not checked.', 'mods.none': 'No mods available.', 'mods.offQ': 'Switch off {m}?',
    'nav.play': 'Play', 'nav.gfx': 'Settings', 'nav.upd': 'Updates', 'nav.paths': 'Paths', 'nav.inst': 'Install {p}', 'nav.lang': 'Language',
    'win.min': 'Minimize', 'win.max': 'Maximize', 'win.close': 'Quit',
    'sys.title': 'SYSTEM', 'sys.hags': 'GPU scheduling', 'sys.dlss': 'DLSS files', 'sys.built': '{p} installed', 'sys.game': 'Game found', 'sys.ver': 'Version …',
    'play.play': 'PLAY', 'play.stop': 'STOP',
    'tile.profile': 'PROFILE', 'tile.upscaling': 'Upscaling', 'tile.fg': 'FRAME GEN', 'tile.fps': 'FRAME RATE', 'tile.fpsSub': 'Game target',
    'tile.inGame': 'Default', 'tile.hint': 'DLSS & frame gen in game with F10', 'tile.kbd': 'Driving: W/S', 'tile.noKbd': 'Driving: mouse',
    'console.title': 'Console', 'console.logs': 'Log folder', 'console.ready': 'Ready. In game: F10 menu and controls, F9 performance, F7 first person.',
    'banner.view': 'View',
    'opt.on': 'On', 'opt.off': 'Off',
    'set.title': 'Settings', 'set.sub': 'How the launcher starts VODKA. The picture values are the same as in game under F10.', 'set.reset': 'Reset to defaults', 'set.launcher': 'Launcher',
    'set.resetQ': 'Reset all start settings to defaults?', 'set.resetDone': 'Reset to defaults.', 'set.saved': 'Saved – applies from the next start.',
    'set.pkgAuto': 'Automatic updates', 'set.pkgAutoH': 'Install new {p} versions without asking while the game is not running (saves, shader cache and settings stay).',
    'set.pkgPre': 'Pre-releases too', 'set.pkgPreH': 'Take release candidates and test builds (marked pre-release) – newer, but not released yet.',
    'upd.title': 'Updates', 'upd.sub': 'VODKA is checked for new versions at start and every 30 minutes – on GitHub (skuza-oss/vodka), else on the GTA HUB copy.',
    'upd.installed': 'INSTALLED', 'upd.check': 'Check now', 'upd.install': 'Install update', 'upd.rollback': 'Previous version', 'upd.changes': 'New versions', 'upd.log': 'Log',
    'upd.noLog': 'No update run yet.', 'upd.none': 'No new version – you have the latest.',
    'upd.checking': 'checking …', 'upd.current': 'Up to date', 'upd.n': '{n} new version', 'upd.nn': '{n} new versions',
    'upd.avail': 'Update available · {x}', 'upd.failed': 'Update check not possible · {m}', 'upd.isCurrent': '✓  {p} is up to date  ·  version {h} from {d}',
    'upd.verNew': 'Version {h} · update ready', 'upd.verOk': '✓ Version {h} · up to date', 'upd.ver': 'Version {h}', 'upd.verUnknown': 'Version unknown',
    'upd.running': 'running …', 'upd.finished': 'done', 'upd.aborted': 'aborted', 'upd.latest': '{p} is up to date.',
    'upd.autoNow': 'New {p} version {v} – installing automatically', 'upd.skippedNote': 'You skipped this update. Only a newer one shows up by itself again.',
    'proj.src': 'Source', 'proj.copy': '(copy)', 'proj.conn': '✓ connected', 'proj.noConn': '✗ no connection',
    'src.mirrorUsed': 'GitHub unreachable – updates currently come from the GTA HUB copy.', 'src.no': 'Cancel',
    'hist.tip': 'Back to {h} from {d} – {s}', 'hist.none': 'No earlier version yet.', 'hist.askKicker': 'OLD VERSION', 'hist.askTitle': 'Back to the previous version {h}?',
    'hist.askText': '{p} swaps the installed version for the previous one (still kept in the “previous” folder). Saves and shader cache move along. The newer update is skipped – you can install it again any time.', 'hist.yes': 'Back to {h}',
    'tb.running': 'Game running', 'tb.installing': 'Installing update …', 'tb.searching': 'Checking for updates …', 'tb.checkFail': 'Update check not possible', 'tb.avail': 'Update available · {n}', 'tb.current': '{p} is up to date', 'tb.skipped': 'Update skipped',
    'paths.title': 'Paths', 'paths.sub': 'Where {p} and your game are.', 'paths.larp': '{p} folder', 'paths.game': 'Game · game_scarlett_master.exe (empty = the one from an old LarpCity folder)',
    'paths.change': 'Change', 'paths.open': 'Open folder', 'paths.banner': 'Banner image (JPG, PNG, WEBP – empty = Vice City sunset)', 'paths.pickImg': 'Choose image', 'paths.default': 'Default',
    'paths.hagsT': 'GPU scheduling', 'paths.hagsP': 'DLSS frame generation needs Windows hardware-accelerated GPU scheduling. Restart the PC after turning it on.', 'paths.hagsBtn': 'Open Windows graphics settings',
    'inst.title': 'Install {p}', 'inst.sub': 'Downloads VODKA (NVIDIA RTX only, Windows) with checksum plus its runtimes and sets it up. Saves from an old LarpCity folder are taken over if VODKA has none yet. Anything already there is skipped.', 'inst.folder': 'Target folder', 'inst.steps': 'Steps',
    'inst.pkg': 'Download the VODKA package (GitHub · checksum)', 'inst.setup': 'Setup: game folder, NVIDIA driver profile, old LarpCity saves (if any)', 'inst.zip': 'From zip file …',
    'inst.recheck': 'Check again', 'inst.btn': 'Install', 'inst.btnRe': 'Check & repair', 'inst.noLog': 'Nothing run yet.',
    'inst.sOk': 'present', 'inst.sMissing': 'missing', 'inst.sRun': 'running …', 'inst.sErr': 'error', 'inst.sAuto': 'checked on install', 'inst.all': 'All set', 'inst.todo': '{n} steps open', 'inst.todo1': '1 step open', 'inst.uac': 'Windows may ask for administrator rights – please confirm.',
    'dlg.kicker': 'UPDATE AVAILABLE', 'dlg.titleN': '{x} for {p}', 'dlg.note': 'Saves, shader cache and settings stay; the old version is kept as “previous”.', 'dlg.noteRun': 'The game is running – close it first, then install.',
    'dlg.skip': 'Skip', 'dlg.later': 'Later', 'dlg.install': 'Install now',
    'self.ver': 'Launcher v{v}', 'self.new': 'Launcher v{v} → v{n} available', 'self.kicker': 'LAUNCHER UPDATE', 'self.title': 'LQID VI Launcher v{n} is out', 'self.text': 'You have v{v}. The launcher downloads the new version, closes for a moment and restarts – your settings stay.', 'self.yes': 'Update now', 'self.no': 'Later', 'self.dl': 'Launcher update {p} %',
    'msg.bannerMissing': 'Banner image not found – showing the default.', 'msg.closeGame': 'Please close the game first.', 'msg.starting': '▸ Starting the game …',
    'msg.ended': '▸ Game closed.', 'msg.endedCode': '▸ Game closed (code {c}).',
    'ago.m': '{n} min ago', 'ago.h': '{n} h ago', 'ago.d': '{n} days ago',
    'nav.proj': 'Project', 'tile.hintV': 'Picture values here or in game with F10', 'inst.rt': 'Runtimes: D3D12 Agility SDK, DLSS, Streamline, FSR, SDL3 (verified)',
  },

};
let LANG = 'de';
// Das Projekt: VODKA (bis 1.14 auch LarpCity). {p} in den Texten ist sein Name.
let PROJECT = 'vodka';
const PNAMES = { vodka: 'VODKA' };
function t(key, vars = {}) {
  const d = I18N[LANG] || I18N.de, pk = `${key}@${PROJECT}`;
  const s = d[pk] ?? I18N.de[pk] ?? d[key] ?? I18N.de[key] ?? key;
  const v = { p: PNAMES[PROJECT] || 'VODKA', ...vars };
  return s.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));
}
function applyI18n() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
}
