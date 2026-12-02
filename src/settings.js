// LQID VI Launcher – alle Einstellungen des Victory-F1-Menüs (scripts/play-foxhound.ps1 liest
// victory-settings.txt bei jedem Start). Der erste Wert ist jeweils Victorys Standard.
// type 'seg': Umschaltleiste, 'sw': Schalter (on = Wert für AN, off = Wert für AUS).
const LEAVE_OUT = '02384a60fda6f2d0,731a39171b568298';
const VICTORY_SCHEMA = [
  { id: 'perf', title: { de: 'Grafik & Leistung', en: 'Graphics & Performance' }, items: [
    { v: 'VICTORY_MENU_CONSOLE', type: 'seg', l: { de: 'Konsolen-Profil', en: 'Console profile' }, h: { de: 'Series S ist schneller, Series X schärfer', en: 'Series S is faster, Series X sharper' },
      o: [['series-x', 'Series X'], ['series-s', 'Series S']] },
    { v: 'VICTORY_MENU_RES', type: 'seg', l: { de: 'Bildgröße (Series X)', en: 'Picture size (Series X)' }, h: { de: 'Wie groß das Spiel rendert und ausgibt', en: 'How large the game renders and outputs' },
      o: [['1440', '1440p'], ['1080to1440', '1080 → 1440'], ['4k', '4K']] },
    { v: 'VICTORY_MENU_DLSS', type: 'seg', l: { de: 'DLSS', en: 'DLSS' }, h: { de: 'NVIDIA-Upscaling', en: 'NVIDIA upscaling' },
      o: [['quality', 'Quality'], ['off', { de: 'Aus', en: 'Off' }], ['dlaa', 'DLAA'], ['balanced', 'Balanced'], ['performance', 'Perf.']], order: [1, 2, 0, 3, 4] },
    { v: 'VICTORY_MENU_FRAMEGEN', type: 'seg', l: { de: 'Frame Generation', en: 'Frame generation' }, h: { de: 'Zusätzliche Bilder pro gerendertem Bild (über 2× nur RTX 50)', en: 'Extra frames per rendered frame (above 2× RTX 50 only)' },
      o: [['0', { de: 'Aus', en: 'Off' }], ['2', '2×'], ['3', '3×'], ['4', '4×'], ['5', '5×'], ['6', '6×']] },
    { v: 'VICTORY_MENU_FG_TYPE', type: 'seg', l: { de: 'Generator', en: 'Generator' }, h: { de: 'DLSS braucht die GPU-Planung, FSR 3 nur 2×', en: 'DLSS needs GPU scheduling, FSR 3 2× only' },
      o: [['auto', 'Auto'], ['dlss', 'NVIDIA DLSS'], ['fsr', 'AMD FSR 3']], dependsOn: ['VICTORY_MENU_FRAMEGEN', (x) => x !== '0'] },
    { v: 'VICTORY_MENU_FPS', type: 'seg', l: { de: 'FPS-Limit', en: 'FPS limit' }, h: { de: '30 ist die Bildrate des Spiels selbst', en: '30 is the game’s own frame rate' },
      o: [['1000', { de: 'Kein', en: 'None' }], ['120', '120'], ['60', '60'], ['30', '30']] },
  ] },
  { id: 'disp', title: { de: 'Anzeige & Steuerung', en: 'Display & Controls' }, items: [
    { v: 'VICTORY_FULLSCREEN', type: 'sw', on: '1', off: '', def: '', l: { de: 'Randloses Vollbild', en: 'Borderless fullscreen' }, h: { de: 'Spielfenster füllt den ganzen Bildschirm', en: 'Game window fills the whole screen' } },
    { v: 'VICTORY_MNK', type: 'sw', on: '1', off: '', def: '', l: { de: 'Maus & Tastatur', en: 'Mouse & keyboard' }, h: { de: 'Victorys PC-Steuerung: Maus wie am PC, im Auto W = Gas, Mausrad fürs Waffenrad – Tasten im Spiel unter F1 → KEY BINDINGS', en: 'Victory’s PC controls: mouse like on PC, W = gas in cars, wheel for the weapon wheel – keys in game under F1 → KEY BINDINGS' } },
    { v: 'VICTORY_MOUSE_CAPTURE', type: 'sw', on: '1', off: '', def: '', l: { de: 'Maus einfangen (alt)', en: 'Capture mouse (old)' }, h: { de: 'Nur ohne „Maus & Tastatur“ nötig', en: 'Only needed without “Mouse & keyboard”' } },
    { v: 'VICTORY_IME_ENGLISH', type: 'sw', on: '1', off: '', def: '', l: { de: 'Englische Tastaturbelegung', en: 'English keyboard layout' }, h: { de: 'Spiel sieht ein US-Layout', en: 'The game sees a US layout' } },
    { v: 'VICTORY_FPS_LINE', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'FPS oben anzeigen', en: 'Show FPS at the top' }, h: { de: 'Bildrate oben links im Spiel', en: 'Frame rate top left in game' } },
    { v: 'VICTORY_PANEL', type: 'sw', on: '1', off: '0', def: '0', l: { de: 'Statistik-Panel (F3)', en: 'Stats panel (F3)' }, h: { de: 'Beim Start direkt eingeblendet', en: 'Shown right from the start' } },
  ] },
  { id: 'look', title: { de: 'Bildqualität', en: 'Image quality' }, items: [
    { v: 'VICTORY_DLSS_PRESET', type: 'seg', l: { de: 'DLSS-Modell', en: 'DLSS model' }, h: { de: 'Voreinstellung des DLSS-Netzes', en: 'DLSS network preset' },
      o: [['', { de: 'Standard', en: 'Default' }], ['k', 'K'], ['j', 'J'], ['m', 'M'], ['l', 'L']] },
    { v: 'VICTORY_AMBIENT', type: 'seg', l: { de: 'Licht-Schätzung', en: 'Light estimate' }, h: { de: 'Ersatz fürs indirekte Licht ohne Raytracing', en: 'Stand-in for indirect light without ray tracing' },
      o: [['0.8', '0.8'], ['', { de: 'Aus', en: 'Off' }], ['0.5', '0.5'], ['1', '1']], order: [1, 2, 0, 3] },
    { v: 'VICTORY_AMBIENT_SPECULAR', type: 'sw', on: '1', off: '', def: '1', l: { de: 'Reflexions-Schätzung', en: 'Reflection estimate' }, h: { de: 'Ersatz für Spiegelungen ohne Raytracing', en: 'Stand-in for reflections without ray tracing' } },
    { v: 'VICTORY_AMBIENT_AIR', type: 'seg', l: { de: 'Nebel-Grenze', en: 'Fog cap' }, h: { de: 'Wie stark Luft und Nebel aufhellen dürfen', en: 'How much air and fog may brighten' },
      o: [['1.5', '1.5'], ['', { de: 'Keine', en: 'None' }], ['1', '1'], ['2', '2']], order: [1, 2, 0, 3] },
    { v: 'VICTORY_WATER_LIGHT', type: 'sw', on: '1', off: '', def: '', l: { de: 'Wasser-Licht', en: 'Water light' }, h: { de: 'An: grünliches Wasser mit dunklen Blöcken', en: 'On: greenish water with dark blocks' } },
    { v: 'VICTORY_LEAVE_OUT', type: 'sw', on: LEAVE_OUT, off: '', def: LEAVE_OUT, l: { de: 'Hitzeflimmern weglassen', en: 'Leave out heat haze' }, h: { de: 'Spart GPU-Zeit und verhindert verschmierte Blöcke', en: 'Saves GPU time and avoids smeared blocks' } },
  ] },
  { id: 'adv', advanced: true, title: { de: 'Erweitert', en: 'Advanced' }, note: { de: 'Technik-Schalter von Victory – nur ändern, wenn du weißt, was sie tun.', en: 'Victory’s technical switches – only change them if you know what they do.' }, items: [
    { v: 'VICTORY_BVH_BUILDER', type: 'sw', on: '1', off: '', def: '', l: { de: 'Raytracing (Shader)', en: 'Ray tracing (shaders)' }, h: { de: 'Nachgebildet mit Shadern – langsam und fehlerhaft', en: 'Emulated with shaders – slow and broken' } },
    { v: 'VICTORY_HW_RT', type: 'sw', on: '1', off: '', def: '', l: { de: 'Hardware-Raytracing (Test)', en: 'Hardware ray tracing (trial)' }, h: { de: 'Auf den Raytracing-Kernen der Karte – statt „Raytracing (Shader)“, nicht zusammen. Shader werden neu übersetzt', en: 'On the card’s ray-tracing cores – instead of “Ray tracing (shaders)”, not with it. Shaders are translated again' } },
    { v: 'VICTORY_EARLY_DEPTH', type: 'sw', on: '1', off: '', def: '1', l: { de: 'Früher Tiefentest', en: 'Early depth test' }, h: { de: 'Ändert die Shader – danach Preload nötig', en: 'Changes the shaders – needs a preload' } },
    { v: 'VICTORY_WC_NO_BACK', type: 'sw', on: '1', off: '', def: '1', l: { de: 'Große Rückkopien überspringen', en: 'Skip big copy-backs' }, h: { de: 'Spart rund 5 ms pro Bild', en: 'Saves about 5 ms per frame' } },
    { v: 'VICTORY_SOFT_VIEWS', type: 'sw', on: 'copies', off: '', def: 'copies', l: { de: 'Soft Views', en: 'Soft views' }, h: { de: 'Keine Hänger bei Szenenschnitten', en: 'No freezes at scene cuts' } },
    { v: 'VICTORY_TEXTURE_NO_WAIT', type: 'sw', on: '1', off: '', def: '1', l: { de: 'Texturen ohne Warten', en: 'Textures without waiting' }, h: { de: 'Texturen werden nachgeladen statt zu warten', en: 'Textures stream in instead of waiting' } },
    { v: 'VICTORY_PORT_CONSTANTS', type: 'sw', on: '1', off: '', def: '', l: { de: 'Konstanten-Heap direkt', en: 'Constants heap in place' }, h: { de: 'Experimentell', en: 'Experimental' } },
    { v: 'VICTORY_RELAY', type: 'seg', l: { de: 'Relay', en: 'Relay' }, h: { de: 'Tempo gegen Dreiecksfehler', en: 'Speed versus triangle errors' }, o: [['2', '2'], ['1', '1'], ['0', { de: '0 Aus', en: '0 Off' }]] },
    { v: 'VICTORY_CARD_STEPS', type: 'seg', l: { de: 'Card Steps', en: 'Card steps' }, h: { de: 'Stufe der Karten-Schritte', en: 'Card step level' }, o: [['2', '2'], ['1', '1'], ['0', { de: '0 Aus', en: '0 Off' }]] },
    { v: 'VICTORY_INDIRECT_BATCH', type: 'seg', l: { de: 'Indirect Batch', en: 'Indirect batch' }, h: { de: 'Bündelt indirekte Zeichenbefehle', en: 'Batches indirect draws' }, o: [['2', '2'], ['1', '1'], ['0', { de: '0 Aus', en: '0 Off' }]] },
    { v: 'VICTORY_CARD_BUFFERS_MIN_KB', type: 'seg', l: { de: 'Karten-Vergleich ab (KB)', en: 'Card compares from (KB)' }, h: { de: 'Puffergröße, ab der verglichen wird', en: 'Buffer size compared from' }, o: [['64', '64'], ['1024', '1024']] },
  ] },
];
// Mandy (ProjectLeonida/mandy): ihr F1-Menü (d3d12\leonida-settings.txt, LEONIDA_*). Leer = Standard der Laufzeit.
const MANDY_SCHEMA = [
  { id: 'perf', title: { de: 'Grafik & Leistung', en: 'Graphics & Performance' }, items: [
    { v: 'LEONIDA_MENU_CONSOLE', type: 'seg', l: { de: 'Konsolen-Profil', en: 'Console profile' }, h: { de: 'Series X: 1080–1440p, schärfer · Series S: 720p → 1080p, schneller', en: 'Series X: 1080–1440p, sharper · Series S: 720p → 1080p, faster' },
      o: [['series-x', 'Series X'], ['series-s', 'Series S']] },
    { v: 'LEONIDA_UPSCALE', type: 'seg', l: { de: 'Upscaler', en: 'Upscaler' }, h: { de: 'DLSS braucht die NVIDIA-Dateien (Installieren → DLSS)', en: 'DLSS needs the NVIDIA files (Install → DLSS)' },
      o: [['', { de: 'Spiel-eigener', en: 'Game’s own' }], ['dlss', 'DLSS'], ['stretch', { de: 'Strecken', en: 'Stretch' }]] },
    { v: 'LEONIDA_RENDER_SCALE', type: 'seg', l: { de: 'Render-Größe (DLSS-Modus)', en: 'Render scale (DLSS mode)' }, h: { de: 'Kleiner = schneller, weicher', en: 'Smaller = faster, softer' },
      o: [['', { de: 'Spiel', en: 'Game' }], ['0.6667', 'Quality'], ['0.6', 'Balanced'], ['0.5', 'Perf.'], ['0.3333', 'Ultra'], ['1', { de: 'Nativ', en: 'Native' }]] },
    { v: 'LEONIDA_RENDER_SCALE_MIN', type: 'seg', l: { de: 'Dynamische Auflösung ab', en: 'Dynamic resolution from' }, h: { de: 'Wie weit das Spiel selbst herunterregeln darf', en: 'How far the game may scale down by itself' },
      o: [['', { de: 'Spiel', en: 'Game' }], ['0.75', '0.75 (1080p)'], ['0.6667', '0.667'], ['0.5', '0.5']] },
    { v: 'LEONIDA_FRAME_GEN', type: 'seg', l: { de: 'Frame Generation', en: 'Frame generation' }, h: { de: 'Auto: 2× auf RTX 40/50 (max. 28 FPS gezeigt). Nicht mit Raytracing', en: 'Auto: 2× on RTX 40/50 (28 shown fps max). Not with ray tracing' },
      o: [['', 'Auto'], ['2', '2×'], ['3', '3×'], ['4', '4×'], ['5', '5×'], ['6', '6×']] },
    { v: 'LEONIDA_FSR_FRAMEGEN', type: 'sw', on: '1', off: '', def: '', l: { de: 'AMD FSR 3 Frame Gen', en: 'AMD FSR 3 frame gen' }, h: { de: 'Statt DLSS – für RTX 20/30 (braucht AMDs DLLs)', en: 'Instead of DLSS – for RTX 20/30 (needs AMD’s DLLs)' } },
    { v: 'LEONIDA_FPS_CAP', type: 'seg', l: { de: 'FPS-Limit', en: 'FPS limit' }, h: { de: 'Obergrenze der angezeigten Bilder', en: 'Cap on shown frames' },
      o: [['', { de: 'Spiel (60)', en: 'Game (60)' }], ['30', '30'], ['60', '60'], ['120', '120'], ['0', { de: 'Kein', en: 'None' }]] },
    { v: 'LEONIDA_BVH_BUILDER', type: 'sw', on: '1', off: '', def: '', l: { de: 'Raytracing (echtes Licht)', en: 'Ray tracing (real lighting)' }, h: { de: 'Langsamer, Shader bauen beim ersten Mal Minuten; schaltet Frame Generation ab', en: 'Slower, shaders build for minutes the first time; turns frame generation off' } },
  ] },
  { id: 'disp', title: { de: 'Anzeige', en: 'Display' }, items: [
    { v: 'LEONIDA_FULLSCREEN', type: 'sw', on: '1', off: '', def: '', l: { de: 'Randloses Vollbild', en: 'Borderless fullscreen' }, h: { de: 'Alt+Enter wechselt im Spiel', en: 'Alt+Enter switches in game' } },
    { v: 'LEONIDA_ASPECT', type: 'seg', l: { de: 'Fensterform', en: 'Window shape' }, h: { de: 'Das Spiel zeichnet 16:9 – Rest mit Balken oder gestreckt', en: 'The game draws 16:9 – the rest with bars or stretched' },
      o: [['', '16:9'], ['21:9', '21:9'], ['32:9', '32:9'], ['auto', { de: 'Wie Bildschirm', en: 'As screen' }]] },
    { v: 'LEONIDA_PRESENT_SCALE', type: 'seg', l: { de: 'Bild in anderer Form', en: 'Picture in another shape' }, h: { de: 'Wie 16:9 in ein breiteres Fenster kommt', en: 'How 16:9 fits a wider window' },
      o: [['', { de: 'Nach Fensterform', en: 'By window shape' }], ['fit', { de: 'Balken', en: 'Bars' }], ['stretch', { de: 'Strecken', en: 'Stretch' }]] },
    { v: 'LEONIDA_FPS_LINE', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'FPS oben anzeigen', en: 'Show FPS at the top' }, h: { de: 'Bildrate oben im Spiel', en: 'Frame rate at the top in game' } },
    { v: 'LEONIDA_PANEL', type: 'sw', on: '1', off: '', def: '', l: { de: 'Statistik-Panel (F3)', en: 'Stats panel (F3)' }, h: { de: 'Beim Start direkt eingeblendet', en: 'Shown right from the start' } },
    { v: 'LEONIDA_MENU_SMOOTH_MOTION', type: 'sw', on: '1', off: '0', def: '0', l: { de: 'NVIDIA Smooth Motion', en: 'NVIDIA Smooth Motion' }, h: { de: 'Treiber verdoppelt die Bilder (RTX 40/50) – laut Mandy noch instabil', en: 'Driver doubles the frames (RTX 40/50) – still unstable per Mandy' } },
  ] },
  { id: 'look', title: { de: 'Bildqualität', en: 'Image quality' }, items: [
    { v: 'LEONIDA_DLSS_PRESET', type: 'seg', l: { de: 'DLSS-Modell', en: 'DLSS model' }, h: { de: 'Voreinstellung des DLSS-Netzes', en: 'DLSS network preset' },
      o: [['', { de: 'Standard (K)', en: 'Default (K)' }], ['K', 'K'], ['J', 'J'], ['M', 'M'], ['L', 'L']] },
    { v: 'LEONIDA_DLSS_SHARPNESS', type: 'seg', l: { de: 'DLSS-Schärfe', en: 'DLSS sharpness' }, h: { de: 'Nachschärfen des DLSS-Bilds', en: 'Sharpening of the DLSS picture' },
      o: [['0', '0'], ['0.25', '0.25'], ['0.5', '0.5'], ['0.75', '0.75'], ['1', '1']] },
    { v: 'LEONIDA_AMBIENT', type: 'sw', on: '0.8', off: '0', def: '0.8', l: { de: 'Licht-Schätzung', en: 'Light estimate' }, h: { de: 'Ersatz fürs indirekte Licht ohne Raytracing', en: 'Stand-in for indirect light without ray tracing' } },
    { v: 'LEONIDA_AMBIENT_AIR', type: 'seg', l: { de: 'Nebel-Grenze', en: 'Fog cap' }, h: { de: 'Wie stark Luft und Nebel aufhellen dürfen', en: 'How much air and fog may brighten' },
      o: [['1.5', '1.5'], ['1', '1'], ['2', '2'], ['', { de: 'Keine', en: 'None' }]] },
    { v: 'LEONIDA_VIPATCH_NO_VIGNETTE', type: 'sw', on: '1', off: '', def: '', l: { de: 'Keine Vignette', en: 'No vignette' }, h: { de: 'Dunkle Bildränder weglassen', en: 'Leave out the dark picture edges' } },
  ] },
  { id: 'adv', advanced: true, title: { de: 'Erweitert', en: 'Advanced' }, note: { de: 'Technik-Schalter von Mandy – nur ändern, wenn du weißt, was sie tun.', en: 'Mandy’s technical switches – only change them if you know what they do.' }, items: [
    { v: 'LEONIDA_RELAY', type: 'seg', l: { de: 'Relay', en: 'Relay' }, h: { de: 'Tempo gegen Dreiecksfehler', en: 'Speed versus triangle errors' }, o: [['2', '2'], ['1', '1'], ['0', { de: '0 Aus', en: '0 Off' }]] },
    { v: 'LEONIDA_CARD_STEPS', type: 'seg', l: { de: 'Card Steps', en: 'Card steps' }, h: { de: 'Stufe der Karten-Schritte', en: 'Card step level' }, o: [['2', '2'], ['1', '1'], ['0', { de: '0 Aus', en: '0 Off' }]] },
    { v: 'LEONIDA_TEXTURE_NO_WAIT', type: 'sw', on: '1', off: '0', def: '0', l: { de: 'Texturen ohne Warten', en: 'Textures without waiting' }, h: { de: 'Texturen werden nachgeladen statt zu warten', en: 'Textures stream in instead of waiting' } },
    { v: 'LEONIDA_PIPELINE_WAIT_MS', type: 'seg', l: { de: 'Auf Shader warten (ms)', en: 'Wait for shaders (ms)' }, h: { de: '0 = fehlende Shader überspringen (kein Hänger, Lücken im Bild)', en: '0 = skip missing shaders (no stall, gaps in the picture)' }, o: [['10000', '10000'], ['30000', '30000'], ['1000', '1000'], ['0', { de: '0 Überspringen', en: '0 Skip' }]] },
    { v: 'LEONIDA_CARD_BUFFERS_MB', type: 'seg', l: { de: 'Karten-Puffer (MB)', en: 'Card buffers (MB)' }, h: { de: 'Speicher für verglichene Puffer', en: 'Memory for compared buffers' }, o: [['1536', '1536'], ['1024', '1024'], ['2048', '2048'], ['512', '512'], ['0', { de: '0 Aus', en: '0 Off' }]] },
    { v: 'LEONIDA_D3D12_DRED', type: 'seg', l: { de: 'Absturz-Spuren', en: 'Crash breadcrumbs' }, h: { de: 'Mehr Infos im Log bei Grafikabstürzen', en: 'More info in the log on GPU crashes' }, o: [['', { de: 'Standard', en: 'Default' }], ['light', 'Light']] },
  ] },
];
// foxhound (readmet3xt-lab/foxhound): keine F1-Menü-Datei – der Launcher gibt das als Startparameter mit
// (FOX_*: -SeriesS, -Res, -Dlss, -FrameGen, -Fps; VICTORY_*: über -More). Leer = foxhounds Standard.
const FOX_SCHEMA = [
  { id: 'perf', title: { de: 'Grafik & Leistung', en: 'Graphics & Performance' }, items: [
    { v: 'FOX_CONSOLE', type: 'seg', l: { de: 'Konsolen-Profil', en: 'Console profile' }, h: { de: 'Series X ist das getestete Profil, Series S schneller und weicher', en: 'Series X is the tested profile, Series S faster and softer' },
      o: [['series-x', 'Series X'], ['series-s', 'Series S']] },
    { v: 'FOX_RES', type: 'seg', l: { de: 'Auflösung (Series X)', en: 'Resolution (Series X)' }, h: { de: 'Wie groß das Spiel rendert und ausgibt', en: 'How large the game renders and outputs' },
      o: [['1440', '1440p'], ['1200', '1920×1200'], ['1080to1440', '1080 → 1440'], ['3440', '3440×1440'], ['4k', '4K']] },
    { v: 'FOX_DLSS', type: 'seg', l: { de: 'DLSS', en: 'DLSS' }, h: { de: 'Braucht NVIDIA Streamline (Installieren → DLSS)', en: 'Needs NVIDIA Streamline (Install → DLSS)' },
      o: [['balanced', 'Balanced'], ['off', { de: 'Aus', en: 'Off' }], ['dlaa', 'DLAA'], ['quality', 'Quality'], ['performance', 'Perf.']], order: [1, 2, 3, 0, 4] },
    { v: 'FOX_FRAMEGEN', type: 'sw', on: '1', off: '', def: '', l: { de: 'Frame Generation (2×)', en: 'Frame generation (2×)' }, h: { de: 'Zeigt jedes Bild doppelt – RTX 40 oder neuer, nur mit DLSS', en: 'Shows every frame twice – RTX 40 or later, DLSS only' } },
    { v: 'FOX_FPS', type: 'seg', l: { de: 'Bildrate des Spiels', en: 'Game frame rate' }, h: { de: '30 ist die des Spiels selbst – 40/60 lassen es schneller laufen, erreicht werden sie noch nicht', en: '30 is the game’s own – 40/60 make it run faster, not reached yet' },
      o: [['', '30'], ['40', '40'], ['60', '60']] },
  ] },
  { id: 'look', title: { de: 'Bildqualität & Anzeige', en: 'Image quality & display' }, items: [
    { v: 'VICTORY_DLSS_PRESET', type: 'seg', l: { de: 'DLSS-Modell', en: 'DLSS model' }, h: { de: 'Voreinstellung des DLSS-Netzes', en: 'DLSS network preset' },
      o: [['', { de: 'Standard', en: 'Default' }], ['k', 'K'], ['j', 'J'], ['m', 'M'], ['l', 'L']] },
    { v: 'VICTORY_AMBIENT', type: 'seg', l: { de: 'Licht-Schätzung (dunkle Bereiche)', en: 'Light estimate (dark areas)' }, h: { de: 'Ersatz fürs indirekte Licht ohne Raytracing', en: 'Stand-in for indirect light without ray tracing' },
      o: [['0.8', '0.8'], ['0', { de: 'Aus', en: 'Off' }], ['0.5', '0.5'], ['1', '1']], order: [1, 2, 0, 3] },
    { v: 'VICTORY_AMBIENT_SPECULAR', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'Reflexions-Schätzung', en: 'Reflection estimate' }, h: { de: 'Ersatz für Spiegelungen ohne Raytracing', en: 'Stand-in for reflections without ray tracing' } },
    { v: 'VICTORY_AMBIENT_AIR', type: 'seg', l: { de: 'Nebel-Grenze', en: 'Fog cap' }, h: { de: 'Wie stark Luft und Nebel aufhellen dürfen', en: 'How much air and fog may brighten' },
      o: [['1.5', '1.5'], ['1', '1'], ['2', '2']] },
    { v: 'VICTORY_LEAVE_OUT', type: 'sw', on: LEAVE_OUT, off: '', def: LEAVE_OUT, l: { de: 'Hitzeflimmern weglassen', en: 'Leave out heat haze' }, h: { de: 'Spart GPU-Zeit und verhindert verschmierte Blöcke', en: 'Saves GPU time and avoids smeared blocks' } },
    { v: 'VICTORY_PANEL', type: 'sw', on: '1', off: '', def: '', l: { de: 'Statistik-Panel', en: 'Stats panel' }, h: { de: 'Beim Start eingeblendet', en: 'Shown from the start' } },
  ] },
  { id: 'adv', advanced: true, title: { de: 'Erweitert', en: 'Advanced' }, note: { de: 'Technik-Schalter von foxhound – nur ändern, wenn du weißt, was sie tun.', en: 'foxhound’s technical switches – only change them if you know what they do.' }, items: [
    { v: 'VICTORY_BVH_BUILDER', type: 'sw', on: '1', off: '', def: '', l: { de: 'Raytracing (Shader)', en: 'Ray tracing (shaders)' }, h: { de: 'Laut foxhound ca. 3 FPS und kaputtes Bild', en: 'About 3 fps and a broken picture per foxhound' } },
    { v: 'VICTORY_TEXTURE_NO_WAIT', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'Texturen ohne Warten', en: 'Textures without waiting' }, h: { de: 'Texturen werden nachgeladen statt zu warten', en: 'Textures stream in instead of waiting' } },
    { v: 'VICTORY_EARLY_DEPTH', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'Früher Tiefentest', en: 'Early depth test' }, h: { de: 'Ändert die Shader – danach werden sie neu übersetzt', en: 'Changes the shaders – they are translated again' } },
    { v: 'VICTORY_RELAY', type: 'seg', l: { de: 'Relay', en: 'Relay' }, h: { de: 'Tempo gegen Dreiecksfehler', en: 'Speed versus triangle errors' }, o: [['2', '2'], ['1', '1'], ['0', { de: '0 Aus', en: '0 Off' }]] },
    { v: 'VICTORY_CARD_STEPS', type: 'seg', l: { de: 'Card Steps', en: 'Card steps' }, h: { de: 'Stufe der Karten-Schritte', en: 'Card step level' }, o: [['2', '2'], ['1', '1'], ['0', { de: '0 Aus', en: '0 Off' }]] },
  ] },
];
let PROJECT = 'mandy';
const schema = () => (PROJECT === 'victory' ? VICTORY_SCHEMA : PROJECT === 'foxhound' ? FOX_SCHEMA : MANDY_SCHEMA);
const L = (x) => (x == null ? '' : typeof x === 'string' ? x : (x[LANG] ?? x.de));
function itemDefault(it) { return it.type === 'sw' ? it.def : it.o[0][0]; }
function itemValue(it, menu) { return it.v in menu ? menu[it.v] : itemDefault(it); }
function findItem(v) { for (const s of schema()) for (const it of s.items) if (it.v === v) return it; return null; }
function optLabel(v, value) { const it = findItem(v); const o = it && it.o && it.o.find(([k]) => k === String(value)); return o ? L(o[1]) : String(value); }
