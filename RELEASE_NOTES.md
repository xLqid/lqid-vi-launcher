## LQID VI Launcher 1.25.1

- **Same controls in Tequila's own launcher.** Tequila's launcher (`app.tequila.launcher`) now points its controls (`paths.bindings`) at this launcher's `bindings.ini` next to `tequila.exe`, so both launchers use one key layout. Checked at start, before every game start and whenever Tequila's launcher saves its settings.

### Deutsch

**Dieselbe Steuerung in Tequilas eigenem Launcher.** Tequilas Launcher (`app.tequila.launcher`) zeigt mit seiner Steuerung (`paths.bindings`) jetzt auf die `bindings.ini` dieses Launchers neben `tequila.exe` – beide Launcher nutzen eine Tastenbelegung. Geprüft beim Start, vor jedem Spielstart und sobald Tequilas Launcher seine Einstellungen speichert.

## LQID VI Launcher 1.25.0

- **Tequila instead of VODKA.** The launcher now runs [Tequila](https://github.com/recompdev/tequila), a fork of VODKA for NVIDIA RTX with the same start command, the same `LARP_*` settings and the same `settings.ini`. An existing VODKA install is offered Tequila as an update (`tequila-win64.zip`, SHA-256 checked) into the same folder: saves, settings (F10), runtime files, DLSS 5, mods and mod settings stay.
- **VODKA removed completely.** After the switch the launcher offers to delete everything of VODKA: the previous VODKA version, VODKA's shader caches and all files of VODKA's own launcher (in `%APPDATA%` and `%LOCALAPPDATA%`). It lists every entry first. Never touched: saves with `settings.ini`, mod settings, disabled mods and Tequila itself. Saves keep their place even without VODKA's launcher. If you decline, the Updates page keeps a "VODKA leftovers" card.
- Own sources now apply to Tequila; old VODKA entries are no longer used.

### Deutsch

**Tequila statt VODKA.** Der Launcher startet jetzt [Tequila](https://github.com/recompdev/tequila), einen Fork von VODKA für NVIDIA RTX mit demselben Startaufruf, denselben `LARP_*`-Einstellungen und derselben `settings.ini`. Eine vorhandene VODKA-Installation bekommt Tequila als Update angeboten (`tequila-win64.zip`, SHA-256 geprüft) – im selben Ordner: Spielstände, Einstellungen (F10), Laufzeitdateien, DLSS 5, Mods und Mod-Einstellungen bleiben.

**VODKA restlos entfernt.** Nach dem Wechsel bietet der Launcher an, alles von VODKA zu löschen: den vorigen VODKA-Stand, VODKAs Shader-Caches und alle Dateien von VODKAs eigenem Launcher (in `%APPDATA%` und `%LOCALAPPDATA%`). Er zeigt vorher jeden Eintrag. Nie angefasst: Spielstände samt `settings.ini`, Mod-Einstellungen, ausgeschaltete Mods und Tequila selbst. Die Spielstände bleiben auch ohne VODKAs Launcher an ihrem Ort. Lehnst du ab, bleibt auf der Updates-Seite die Karte „VODKA-Reste“.

Eigene Quellen gelten jetzt für Tequila; alte VODKA-Einträge werden nicht mehr benutzt.

## LQID VI Launcher 1.24.0

- **Own update sources.** The Updates page has a new "Own sources" card: add a GitHub repo ("owner/repo" or a github.com address) or a repo on a Gitea/Forgejo server such as Codeberg (https address). Your sources are asked in your order, before the built-in ones; each can be tested, moved up, turned off or removed. A source counts only if it offers a Windows x64 zip with `vodka.exe` (forks may name the zip differently); otherwise the next one is asked. SHA-256 checks stay as before. The Source line shows "(own source)" when an update came from one of yours.

### Deutsch

**Eigene Update-Quellen.** Auf der Updates-Seite gibt es die neue Karte „Eigene Quellen“: Dort trägst du ein GitHub-Repo („besitzer/repo“ oder github.com-Adresse) oder ein Repo auf einem Gitea-/Forgejo-Server wie Codeberg (https-Adresse) ein. Deine Quellen werden in deiner Reihenfolge vor den eingebauten gefragt; jede lässt sich prüfen, nach oben schieben, ausschalten oder entfernen. Eine Quelle zählt nur, wenn sie ein Windows-x64-Zip mit `vodka.exe` anbietet (bei Forks darf das Zip anders heißen) – sonst kommt die nächste dran. Die SHA-256-Prüfung bleibt wie bisher. In der Quellen-Zeile steht „(eigene Quelle)“, wenn das Update von einer deiner Quellen kam.

## LQID VI Launcher 1.23.1

- **Modmee: copied faces, own clothes and eye colours are kept too.** The settings copy (`mod-settings\modmee`) now also holds the people Modmee has read on this PC (`modmee_people`), the clothes made in its Garment Studio (`modmee_garments`) and the eye colours (`modmee_iris`). Without its person record Modmee treats a copied face as unchecked and leaves it off (log: "copy face: … not worn"), so a lost `modmee_people` folder meant the old face after an update. The language lists Modmee ships (`modmee_language.*.tsv`) are no longer mistaken for your own files.

### Deutsch

**Modmee: kopierte Gesichter, eigene Kleidung und Augenfarben bleiben jetzt auch erhalten.** Die Einstellungs-Kopie (`mod-settings\modmee`) enthält jetzt auch die Personen, die Modmee auf diesem PC gelesen hat (`modmee_people`), die im Garment Studio gemachte Kleidung (`modmee_garments`) und die Augenfarben (`modmee_iris`). Ohne den Personen-Eintrag gilt ein kopiertes Gesicht für Modmee als ungeprüft und wird nicht angezogen (Log: „copy face: … not worn“) – ein verlorener `modmee_people`-Ordner hieß nach einem Update also das alte Gesicht. Die mitgelieferten Sprachlisten (`modmee_language.*.tsv`) gelten nicht mehr als eigene Dateien.

## LQID VI Launcher 1.23.0

- **Protagonist Swap Mod removed from the launcher.** The Modmee Character Editor covers other characters' looks, and the two clashed anyway (both on F5 and the game's dressing routine). Like Kerosene, an installed Protagonist Swap now only shows a **Remove** button, which deletes it everywhere (switched on, switched off – also when VODKA's own launcher renamed it to `.disabled` –, the previous VODKA version, its `.ini`/`.log` and its settings copy). Installing or switching on Modmee removes it automatically.

### Deutsch

**Protagonist Swap Mod aus dem Launcher genommen.** Der Modmee Character Editor übernimmt Looks anderer Figuren, und die beiden haben sich ohnehin gestört (beide auf F5 und an der Anzieh-Routine des Spiels). Wie bei Kerosene zeigt ein installierter Protagonist Swap nur noch **Entfernen** – das löscht ihn überall (eingeschaltet, ausgeschaltet, auch als `.disabled` aus VODKAs eigenem Launcher, im vorigen VODKA-Stand, seine `.ini`/`.log` und die Einstellungs-Kopie). Modmee installieren oder einschalten entfernt ihn automatisch.

## LQID VI Launcher 1.22.0

- **All of VODKA's settings in the launcher**, with exactly the keys and values VODKA itself uses (checked against VODKA's `settings.rs`), written to the same `settings.ini` as F10 and VODKA's own launcher: window mode, HDR10, frame rate (now also 20), upscaler (now also XeSS), all six upscaler modes (incl. Ultra Quality / Ultra Performance), sharpening and sharpener, texture detail, frame generator (DLSS/FSR/XeSS), Reflex, Reflex 2 Frame Warp, motion blur, depth of field, the vignettes, dark edges, heat haze, first person, F9 panel size, draw distance, crowd and traffic density, and the quality levels VODKA lists as untested (lighting, shadows, volumetrics, water, trees …). New keys go into the section VODKA uses (`[picture]` / `[untested]`).
- **DLSS 5 (Neural Rendering)**: switch, model resolution (100/75/50 %) and – what makes it actually work – the runtime file. VODKA doesn't ship `nvngx_dlssnr.dll`; the launcher downloads it from the same pinned archive as VODKA's own launcher (dlss-unlocked NR-v0.10.11, 711 MB, SHA-256 checked), takes out only the two files and checks those too: the NVIDIA-signed one to `dlss\` (RTX 50) and openNR to `dlss-nr-compat\` (RTX 20/30/40). The row shows your card and driver and warns when something is missing: no RTX card, a driver older than 610.88, no upscaler selected, or the file missing. A game start with DLSS 5 on but the file missing says so in the log. `dlss-nr-compat` stays through VODKA updates.
- **Ray tracing**: hardware ray tracing on/off at start (`LARP_RT`), plus Ray Reconstruction, RT sun/local/moving/distant-light shadows, ray-tracing structure quality, reflections and global illumination.

### Deutsch

**Alle VODKA-Einstellungen im Launcher** – mit genau den Schlüsseln und Werten, die VODKA selbst nutzt (gegen VODKAs `settings.rs` geprüft), in derselben `settings.ini` wie F10 und VODKAs eigener Launcher: Fenster, HDR10, Bildrate (jetzt auch 20), Upscaler (jetzt auch XeSS), alle sechs Upscaler-Modi (auch Ultra Quality / Ultra Performance), Nachschärfen und Schärfefilter, Textur-Detail, Frame Generator (DLSS/FSR/XeSS), Reflex, Reflex 2 Frame Warp, Bewegungs- und Tiefenunschärfe, Vignetten, dunkle Ränder, Hitzeflimmern, Ich-Perspektive, F9-Größe, Sichtweite, Fußgänger- und Verkehrsdichte und die Qualitätsstufen, die VODKA als ungetestet führt (Beleuchtung, Schatten, Nebel, Wasser, Bäume …). **DLSS 5 (Neural Rendering):** Schalter, Modell-Auflösung (100/75/50 %) und – damit es wirklich läuft – die Laufzeitdatei: VODKA liefert `nvngx_dlssnr.dll` nicht mit; der Launcher lädt sie aus demselben festgepinnten Archiv wie VODKAs eigener Launcher (711 MB, SHA-256 geprüft), holt nur die zwei Dateien heraus und prüft auch die: NVIDIA-signiert nach `dlss\` (RTX 50), openNR nach `dlss-nr-compat\` (RTX 20/30/40). Die Zeile zeigt Grafikkarte und Treiber und warnt, wenn etwas fehlt (keine RTX, Treiber älter als 610.88, kein Upscaler, Datei fehlt); ein Spielstart mit DLSS 5 ohne Datei sagt das im Protokoll. **Raytracing:** Hardware-Raytracing an/aus beim Start (`LARP_RT`), dazu Ray Reconstruction, RT-Schatten (Sonne, Lichter, Bewegtes, ferne Lichter), Raytracing-Strukturen, Spiegelungen und globale Beleuchtung.

## LQID VI Launcher 1.21.0

- **Modmee Character Editor** (by Modmee) on the Mods page: an in-game character editor for Lucia and Jason – face, body, size, skin tone, hair, make-up, tattoos, clothes, or another character's whole look (F5 in game). It runs on **VISE** (by letilav0), which the launcher installs with it. Only VISE's core goes in: no VISE menu (its F10 would clash with VODKA's controls menu) and no VISE mouse/keyboard layer, so VODKA's controls stay exactly as they are. Both downloads are checked against the release's SHA-256. VISE's files (`vise_core.dll`, `ViceHook.dll`, `vise.ini`, `profiles`, `plugins`) stay through VODKA updates; your own `vise.ini` is never overwritten.
- **Mods that don't go together are kept apart:** Modmee and the Protagonist Swap Mod both use F5 and the game's dressing routine – switching one on switches the other off. Switching VISE off switches Modmee off too; switching Modmee on switches VISE on. VISE can't be removed while Modmee is installed.
- **Kerosene is no longer included.** It hooks the same part of the game as Modmee (its own notes say not to run them together). Installing Modmee removes Kerosene completely first; an installed Kerosene otherwise only shows a **Remove** button.
- **Automatic save backups:** before every game start and every mod install/removal the launcher copies all saves to `save-backups` (only when they changed; the last 20 are kept). **Paths → Save backups** lists them and brings any of them back after a confirmation – the current state is backed up first. A mod that wrote a broken look into a save (e.g. Lucia without head and body) can no longer cost you a good save.
- Modmee's own data (`modmee.ini`, saved characters and looks, its verified appearance backups) is backed up in `mod-settings` like the other mods' settings. Removing Modmee asks you to put Lucia and Jason back first (F5 → Back to the original, then save), as Modmee recommends.

### Deutsch

**Modmee Character Editor** (von Modmee) auf der Mods-Seite: Charakter-Editor im Spiel für Lucia und Jason – Gesicht, Körper, Größe, Hautton, Haare, Make-up, Tattoos, Kleidung oder der ganze Look einer anderen Figur (F5 im Spiel). Er läuft auf **VISE** (von letilav0), das der Launcher mit installiert – nur der Kern, ohne VISE-Menü (dessen F10 käme VODKAs Steuerungs-Menü in die Quere) und ohne VISEs Maus-/Tastatur-Schicht, damit VODKAs Steuerung genau so bleibt. Beide Downloads werden gegen die SHA-256 des Releases geprüft; VISEs Dateien bleiben bei VODKA-Updates erhalten, eine eigene `vise.ini` wird nie überschrieben. **Was sich nicht verträgt, bleibt getrennt:** Modmee und der Protagonist Swap Mod nutzen beide F5 und die Anzieh-Routine des Spiels – wird einer eingeschaltet, geht der andere aus. VISE aus schaltet Modmee mit aus, Modmee an schaltet VISE mit an. **Kerosene ist nicht mehr dabei:** Es greift an derselben Stelle wie Modmee ein (laut eigenen Hinweisen nicht zusammen nutzen). Modmee installieren entfernt Kerosene vorher komplett; sonst zeigt ein installiertes Kerosene nur noch **Entfernen**. **Automatische Spielstand-Sicherungen:** Vor jedem Spielstart und jedem Mod-Installieren/-Entfernen kopiert der Launcher alle Spielstände nach `save-backups` (nur bei Änderung, die letzten 20 bleiben). **Pfade → Spielstand-Sicherungen** zeigt sie und holt nach einer Rückfrage jede davon zurück – der jetzige Stand wird vorher selbst gesichert. Ein Mod, der einen kaputten Look in den Spielstand schreibt (z. B. Lucia ohne Kopf und Körper), kostet so keinen guten Spielstand mehr.

## LQID VI Launcher 1.20.0

- **Mod settings are kept:** Kerosene saves its menu settings, outfits, body shape, look and restore point in `mods\Kerosene` (`settings.ini`, `outfits.ini`, `bodyshape.ini`, `wear_look.ini`, `state.ini`, `restore_point.ini`, your own themes), the Protagonist Swap Mod in `protagonist-swap.ini`. These live in VODKA's `current` folder, which VODKA updates, “Back to previous version” and VODKA's own launcher replace. The launcher now also keeps a copy in `<VODKA folder>\mod-settings` and syncs both ways (the newer file wins, a missing one comes back): at launcher start, before and after every game, every few minutes, around VODKA updates and when a mod is installed, updated or switched. Mod updates never touch these files.
- **Mods switched off in VODKA's own launcher** (renamed to `.disabled`) now show as OFF here instead of “not installed”. Switching on renames them back; an update keeps them off.
- **Remove** also deletes the mod's settings copy and `.disabled` files.

### Deutsch

**Mod-Einstellungen bleiben erhalten:** Kerosene speichert Menü-Einstellungen, Outfits, Körperform, Look und Wiederherstellungspunkt in `mods\Kerosene` (`settings.ini`, `outfits.ini`, `bodyshape.ini`, `wear_look.ini`, `state.ini`, `restore_point.ini`, eigene Themes), der Protagonist Swap Mod in `protagonist-swap.ini`. Die liegen in VODKAs `current`-Ordner, den VODKA-Updates, „Zurück zur vorigen Version“ und VODKAs eigener Launcher austauschen. Der Launcher hält jetzt zusätzlich eine Kopie in `<VODKA-Ordner>\mod-settings` und gleicht in beide Richtungen ab (die neuere Datei gewinnt, eine fehlende kommt zurück): beim Start, vor und nach jedem Spiel, alle paar Minuten, rund um VODKA-Updates und beim Installieren, Aktualisieren oder Schalten eines Mods. Mod-Updates fassen diese Dateien nie an. In VODKAs Launcher ausgeschaltete Mods (`.disabled`) zeigt der Launcher jetzt als AUS statt „nicht installiert“; Einschalten benennt sie zurück, ein Update lässt sie aus. **Entfernen** löscht auch die Einstellungs-Kopie und `.disabled`-Dateien.

## LQID VI Launcher 1.19.2

- **Jump back on Space:** since VODKA 0.7.2, older key-binding files without an `AutoPadLayout` line are read literally (VODKA's own launcher even writes `AutoPadLayout = 0` into them), which put jump on Shift instead of Space. The launcher now switches the shared `bindings.ini` back to the previous behaviour (`AutoPadLayout = 1`: Shift sprints, Space jumps) once. If you change that setting yourself later in F10 or in VODKA's launcher, your choice stays.

### Deutsch

**Springen wieder auf Leertaste:** Seit VODKA 0.7.2 werden ältere Belegungen ohne `AutoPadLayout`-Zeile wörtlich gelesen (VODKAs eigener Launcher schreibt sogar `AutoPadLayout = 0` hinein) – dadurch lag Springen auf Shift statt auf der Leertaste. Der Launcher stellt die gemeinsame `bindings.ini` einmalig auf das bisherige Verhalten zurück (`AutoPadLayout = 1`: Shift rennt, Leertaste springt). Änderst du die Einstellung später selbst in F10 oder in VODKAs Launcher, bleibt deine Wahl.

## LQID VI Launcher 1.19.1

- **Same controls in both launchers:** VODKA's own launcher could switch to a different key-binding file (for example a fresh default `bindings.ini` in the game folder), so the game controlled differently depending on which launcher started it. This launcher now keeps VODKA's launcher pointed at the same `bindings.ini` it uses (beside `vodka.exe`; it moves along with VODKA updates). It checks this when it starts, before every game start and whenever VODKA's launcher saves its settings. Key changes made in either launcher or in the game's F10 menu now apply to both.

### Deutsch

**Gleiche Steuerung in beiden Launchern:** VODKAs eigener Launcher konnte auf eine andere Belegungsdatei umschalten (z. B. eine frische Standard-`bindings.ini` im Spielordner), dann war die Steuerung je nach Launcher anders. Dieser Launcher hält VODKAs Launcher jetzt auf derselben `bindings.ini` wie er selbst (neben `vodka.exe`, zieht bei VODKA-Updates mit). Geprüft beim Start, vor jedem Spielstart und sobald VODKAs Launcher seine Einstellungen speichert. Tastenänderungen in einem der beiden Launcher oder im F10-Menü des Spiels gelten damit für beide.

## LQID VI Launcher 1.19.0

- **Remove mods completely:** every installed mod now has a **Remove** button on the Mods page. After you confirm, it deletes all of the mod's files everywhere: switched on (`mods` beside `vodka.exe`), switched off (`mods-off`), in the previous VODKA version (so “Back to previous version” can't bring it back), in the extra mods folder of VODKA's own launcher, plus the settings and logs the mod created itself. VODKA's own launcher no longer lists it afterwards either.
- Shared files stay when something else still needs them: `ViceHook.dll` and the loader `xinput1_4.dll` are kept if another `.asi` mod is still in the folder. A file that the mod had replaced when it was installed is put back.
- You can install a removed mod again at any time with **Install**.

### Deutsch

**Mods ganz entfernen:** Jeder installierte Mod hat auf der Mods-Seite jetzt den Knopf **Entfernen**. Nach einer Rückfrage löscht er alle Dateien des Mods überall: eingeschaltet (`mods` neben `vodka.exe`), ausgeschaltet (`mods-off`), im vorigen VODKA-Stand (damit „Zurück zur vorigen Version“ ihn nicht zurückbringt), im Zusatz-Mod-Ordner von VODKAs eigenem Launcher und dazu die Einstellungen und Logs, die der Mod selbst angelegt hat. Auch VODKAs Launcher zeigt ihn danach nicht mehr. Geteilte Dateien (`ViceHook.dll`, `xinput1_4.dll`) bleiben, solange noch ein anderer `.asi`-Mod sie braucht; eine Datei, die der Mod beim Installieren ersetzt hatte, kommt zurück. Neu installieren geht jederzeit über **Installieren**.

## LQID VI Launcher 1.18.1

- **Fixed: mods couldn't be installed after a VODKA update.** The Mods page locked its buttons while VODKA was updating and only unlocked them at the next mod check, up to 30 minutes later. They now unlock as soon as the update is done, and opening the Mods page always shows the current state.
- **Clear message when the virus scanner steps in:** if Windows Defender blocks or removes a mod file while unpacking (Kerosene's author reports “Wacatac.B!ml” on `Kerosene.asi` as a false positive), the log now says so and how to allow it. Nothing is left half installed.

### Deutsch

**Behoben: Mods ließen sich nach einem VODKA-Update nicht installieren.** Die Mods-Seite sperrte ihre Knöpfe während des VODKA-Updates und gab sie erst bei der nächsten Mod-Prüfung wieder frei (bis zu 30 Minuten). Jetzt sofort nach dem Update, und beim Öffnen der Seite immer der aktuelle Stand. Blockiert Windows Defender beim Entpacken eine Mod-Datei, sagt das Protokoll das jetzt klar und erklärt, wie man sie zulässt; es bleibt nichts halb installiert.

## LQID VI Launcher 1.18.0

- **New mod: Kerosene** (by ACDevkit), optional like every mod: a story-mode mod menu and trainer – spawn vehicles, peds and objects, teleport, wardrobe, mod shop, weather, Spooner, Sandbox and more. Under VODKA its menu opens with **F4**.
- The launcher installs Kerosene's VODKA layout by itself: the loader `xinput1_4.dll` next to `vodka.exe`, and `ViceHook.dll`, `Kerosene.asi` and the `Kerosene` folder in `mods`. Updates keep Kerosene's own settings, outfits and saved vehicles; switching it off moves all its parts to `mods-off\kerosene`.
- A mod can now consist of several files and folders. A file that would be overwritten and isn't from this launcher (for example another mod's `xinput1_4.dll`) is set aside in `mods-off\_ersetzt` first.
- VODKA updates now also keep `xinput1_4.dll` next to `vodka.exe`.

### Deutsch

**Neuer Mod: Kerosene** (von ACDevkit), wie jeder Mod optional: Mod-Menü und Trainer für den Story-Modus – Fahrzeuge, Figuren und Objekte erzeugen, Teleport, Garderobe, Mod-Shop, Wetter, Spooner, Sandbox und mehr. Unter VODKA öffnet **F4** das Menü. Der Launcher legt den Lader `xinput1_4.dll` neben `vodka.exe` und den Rest in `mods`; beim Aktualisieren bleiben Kerosenes eigene Einstellungen, Outfits und gespeicherte Fahrzeuge erhalten. Ausschalten verschiebt alle Teile nach `mods-off\kerosene`, Einschalten holt sie zurück. VODKA-Updates behalten jetzt auch den Lader.

## LQID VI Launcher 1.17.0

- **Same saves as VODKA's own launcher.** If `vodka-launcher.exe` has run on this PC, the launcher now uses its save and shader-cache folders, so both launchers play the same save and share one shader cache.
- **VODKA's saves win on the switch**: if VODKA's own launcher already has saves, they are kept exactly as they are. This launcher's previous saves are copied to `save-backups` first and also stay in the VODKA folder. If VODKA's launcher has none yet, this launcher's saves move over. It happens once.
- The **Paths** page shows where the saves are; the settings page now edits VODKA's shared `settings.ini`.

### Deutsch

**Dieselben Spielstände wie VODKAs eigener Launcher.** Lief `vodka-launcher.exe` schon auf dem PC, nutzt der Launcher jetzt dessen Spielstand- und Shader-Cache-Ordner – beide Launcher spielen denselben Spielstand. Beim Umstieg gelten VODKAs Spielstände unverändert; die bisherigen dieses Launchers werden vorher nach „save-backups“ kopiert und bleiben außerdem im VODKA-Ordner liegen. Unter **Pfade** steht, wo die Spielstände liegen.

## LQID VI Launcher 1.16.0

- **New: Mods.** A page of its own in the sidebar for optional mods. Each mod is installed, updated and switched on or off on its own; nothing is installed unless you click it. A dot shows when a mod has an update, with what's new.
- **Protagonist Swap Mod** (by Sweet-Victory) is the first: play any story character in place of Lucia or Jason, with its own menu on F5 in game.
- Mods live in the `mods` folder next to `vodka.exe` and stay through VODKA updates. Switching a mod off moves it to `mods-off`; switching it on again needs no download. Its settings stay. Downloads are checked against the release's SHA-256, and a warning shows if a mod that doesn't go with it is in the folder too.

### Deutsch

**Neu: Mods.** Eine eigene Seite links für optionale Mods. Jeder Mod lässt sich einzeln installieren, aktualisieren und an- oder ausschalten; ohne deinen Klick wird nichts installiert. Ein Punkt zeigt, wenn ein Mod ein Update hat, mit den Neuerungen. Als Erstes dabei: der **Protagonist Swap Mod** von Sweet-Victory – jede Story-Figur statt Lucia oder Jason spielen, Menü im Spiel mit F5. Die Mods liegen im Ordner „mods“ neben vodka.exe und bleiben bei VODKA-Updates erhalten; Ausschalten verschiebt sie nach „mods-off“, Einschalten holt sie ohne neuen Download zurück.

## LQID VI Launcher 1.15.0

- **VODKA only.** LarpCity is no longer part of the launcher; the project switch is gone. Everything (play, settings, updates, previous version, install) is for VODKA.
- Controls stay VODKA's own (F10 → Controls in game, or bindings.ini).
- Your settings, VODKA folder, game path and banner carry over. A config that still had LarpCity selected opens on VODKA.
- Coming from LarpCity: an old LarpCity folder still supplies the game folder, and its saves are taken over when VODKA has none yet. The folder itself is not touched or deleted.

### Deutsch

**Nur noch VODKA.** LarpCity ist aus dem Launcher raus, der Projekt-Umschalter auch. Spielen, Einstellungen, Updates, vorherige Version und Installation gelten für VODKA. Die Steuerung bleibt VODKAs eigene (F10 → Steuerung). Deine Einstellungen, der VODKA-Ordner, der Spielpfad und das Banner bleiben. Ein alter LarpCity-Ordner wird nicht angefasst und nicht gelöscht.

## LQID VI Launcher 1.14.0

- **New: VODKA as a second project.** Switch between **LarpCity** and **VODKA** in the sidebar. Each has its own folder, settings, updates, previous version and installer. A dot on a project shows an update waiting there.
- **VODKA updates come through the launcher**, like LarpCity: from GitHub (skuza-oss/vodka, GTA HUB mirror as fallback), asked first with the changes shown, SHA-256 checked, the old version kept for one-click going back.
- **Install VODKA**: downloads the package and its runtimes (D3D12 Agility SDK, DLSS, Ray Reconstruction, Streamline, FSR, SDL3, all pinned and verified by VODKA's own script), sets the NVIDIA driver profile and takes over your LarpCity saves if VODKA has none yet. LarpCity's saves stay untouched.
- **VODKA settings**: console profile, resolution, ultrawide, performance panel, intro; frame rate, DLSS/FSR mode, frame generation up to 4×, Reflex and Ray Reconstruction go straight into VODKA's settings.ini (the same as F10 in game).
- VODKA can use the game folder LarpCity already knows, so nothing new to pick.
- LarpCity works as before; your settings, paths, banner and a skipped update carry over.

### Deutsch

**Neu: VODKA als zweites Projekt.** Links zwischen **LarpCity** und **VODKA** umschalten, jedes mit eigenem Ordner, eigenen Einstellungen, Updates, vorheriger Version und Installation. Die Updates für VODKA holt der Launcher selbst wie bei LarpCity: er fragt vorher, zeigt die Änderungen, prüft SHA-256 und behält die alte Version. „VODKA installieren“ lädt auch die Laufzeitdateien (D3D12, DLSS, Streamline, FSR, SDL3), setzt das NVIDIA-Treiberprofil und übernimmt deine LarpCity-Spielstände, falls VODKA noch keine hat. LarpCity läuft wie bisher, deine Einstellungen, Pfade und dein Banner bleiben.

## LQID VI Launcher 1.13.2

- **Fixed:** in 1.13.1 the window stayed half empty – no settings, no banner, no texts. A typo in the English texts stopped the whole page script. Everything shows again; your settings and banner were never lost.

### Deutsch

**Behoben:** In 1.13.1 blieb das Fenster halb leer – keine Einstellungen, kein Banner, keine Texte. Ein Tippfehler in den englischen Texten hat das ganze Seiten-Skript angehalten. Jetzt ist alles wieder da; deine Einstellungen und dein Banner waren nie weg.
