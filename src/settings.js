// LQID VI Launcher – alle Einstellungen des Victory-F1-Menüs (scripts/play-nvidia.ps1 liest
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
// CNF (larp): das meiste stellt man im Spiel ein (F10: DLSS/FSR, Frame Generation, Reflex) oder in options.ini
// (Bildrate, Ausgabegröße, Textur-Budget – configure.cmd fragt danach). Hier nur, wie der Launcher startet.
const CNF_SCHEMA = [
  { id: 'perf', title: { de: 'Start', en: 'Start' }, note: { de: 'DLSS/FSR, Frame Generation und Reflex stellst du im Spiel mit F10 ein (bleibt für den nächsten Start), F9 zeigt die Leistung. Bildrate, Ausgabegröße und Textur-Budget stehen in options.ini – „CNF installieren → Prüfen & reparieren“ öffnet die Einrichtung erneut.', en: 'DLSS/FSR, frame generation and Reflex are set in the game with F10 (kept for the next start), F9 shows performance. Frame rate, output size and texture budget live in options.ini – “Install CNF → Check & repair” opens the setup again.' }, items: [
    { v: 'CNF_CONSOLE', type: 'seg', l: { de: 'Konsolen-Profil', en: 'Console profile' }, h: { de: 'Startet series-x.cmd oder series-s.cmd – das Spiel sieht eine Xbox Series X bzw. S', en: 'Starts series-x.cmd or series-s.cmd – the game sees an Xbox Series X or S' },
      o: [['series-x', 'Series X'], ['series-s', 'Series S']] },
    { v: 'CNF_BORDERLESS', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'Randloses Vollbild', en: 'Borderless fullscreen' }, h: { de: 'CNF hat selbst keinen Vollbildmodus: der Launcher nimmt dem Fenster den Rahmen und legt es über den ganzen Bildschirm (auch über die Taskleiste). Aus = normales Fenster', en: 'CNF has no fullscreen mode of its own: the launcher removes the window frame and lays it over the whole screen (taskbar included). Off = normal window' } },
    { v: 'CNF_INTRO', type: 'sw', on: '1', off: '', def: '', l: { de: 'Intro-Video zeigen', en: 'Show the intro video' }, h: { de: 'Sonst wird es übersprungen', en: 'Otherwise it is skipped' } },
  ] },
];
let PROJECT = 'victory';
// larp (iceboerg00/larp-amd): auch im Spiel mit F10; der Launcher setzt vor dem Start darner_mouse und frame_rate in options.ini.
const LARP_SCHEMA = [
  { id: 'perf', title: { de: 'Start', en: 'Start' }, note: { de: 'DLSS/FSR, Frame Generation und Reflex stellst du im Spiel mit F10 ein, F9 zeigt die Leistung. Tasten stehen in bindings.ini im larp-Ordner (Darners Format).', en: 'DLSS/FSR, frame generation and Reflex are set in the game with F10, F9 shows performance. Keys live in bindings.ini in the larp folder (Darner’s format).' }, items: [
    { v: 'LARP_DARNER', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'Maus & Tastatur wie Darner', en: 'Mouse & keyboard like Darner' }, h: { de: 'Maus dreht die Kamera 1:1, am Steuer W = Gas, S = Bremse/Rückwärts. Ins Fenster klicken fängt die Maus, F6 gibt sie frei, [ und ] ändern die Empfindlichkeit', en: 'The mouse turns the camera 1:1, at the wheel W = gas, S = brake/reverse. Click into the window to capture the mouse, F6 lets it go, [ and ] change the sensitivity' } },
    { v: 'LARP_CONSOLE', type: 'seg', l: { de: 'Konsolen-Profil', en: 'Console profile' }, h: { de: 'Series S braucht weniger Grafikspeicher (6–12 GB)', en: 'Series S needs less video memory (6–12 GB)' },
      o: [['series-x', 'Series X'], ['series-s', 'Series S']] },
    { v: 'LARP_FPS', type: 'seg', l: { de: 'Bildrate', en: 'Frame rate' }, h: { de: 'Ziel des Spiels (sein eigenes sind 30)', en: 'What the game aims for (its own is 30)' },
      o: [['60', '60'], ['40', '40'], ['30', '30']] },
    { v: 'LARP_BORDERLESS', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'Randloses Vollbild', en: 'Borderless fullscreen' }, h: { de: 'Der Launcher legt das Spielfenster über den ganzen Bildschirm (im Spiel auch per F10 oder Alt+Enter)', en: 'The launcher lays the game window over the whole screen (also F10 or Alt+Enter in game)' } },
    { v: 'LARP_INTRO', type: 'sw', on: '1', off: '', def: '', l: { de: 'Intro-Video zeigen', en: 'Show the intro video' }, h: { de: 'Sonst wird es übersprungen', en: 'Otherwise it is skipped' } },
  ] },
];
// GIMZZY: der Launcher startet larp.exe selbst (wie sein launch.ps1) – diese Werte gehen als LARP_*-Variablen mit.
const GIMZZY_SCHEMA = [
  { id: 'perf', title: { de: 'Start', en: 'Start' }, note: { de: 'Frame Generation, DLSS und Vollbild stellst du im Spiel mit F10 ein. Der erste Start baut alle Shader (rund 13 Minuten, einmal). F2 gibt die Maus frei; die Tasten stehen in bin\\bindings.ini.', en: 'Frame generation, DLSS and fullscreen are set in the game with F10. The first start builds every shader (about 13 minutes, once). F2 frees the mouse; keys live in bin\\bindings.ini.' }, items: [
    { v: 'GIMZZY_CONSOLE', type: 'seg', l: { de: 'Konsolen-Profil', en: 'Console profile' }, h: { de: 'Series S braucht weniger Grafikspeicher (8–12 GB)', en: 'Series S needs less video memory (8–12 GB)' },
      o: [['series-x', 'Series X'], ['series-s', 'Series S']] },
    { v: 'GIMZZY_RES', type: 'seg', l: { de: 'Auflösung', en: 'Resolution' }, h: { de: 'Größe, in der das Spiel startet', en: 'The size the game starts at' },
      o: [['1920x1080', '1080p'], ['2560x1440', '1440p'], ['3840x2160', '4K'], ['3440x1440', '21:9']] },
    { v: 'GIMZZY_FPS', type: 'seg', l: { de: 'Bildrate', en: 'Frame rate' }, h: { de: 'Ziel des Spiels', en: 'What the game aims for' }, o: [['60', '60'], ['40', '40'], ['30', '30']] },
    { v: 'GIMZZY_RT', type: 'seg', l: { de: 'Raytracing', en: 'Ray tracing' }, h: { de: 'Reduziert oder Aus bringt mehr Bilder pro Sekunde', en: 'Reduced or Off gives more frames per second' },
      o: [['full', { de: 'Voll', en: 'Full' }], ['reduced', { de: 'Reduziert', en: 'Reduced' }], ['off', { de: 'Aus', en: 'Off' }]] },
    { v: 'GIMZZY_GFX', type: 'seg', l: { de: 'Grafik', en: 'Graphics' }, h: { de: 'Ultra kostet Leistung', en: 'Ultra costs performance' }, o: [['default', { de: 'Standard', en: 'Default' }], ['ultra', 'Ultra']] },
    { v: 'GIMZZY_MNK', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'Maus & Tastatur', en: 'Mouse & keyboard' }, h: { de: 'Wie GTA am PC: WASD, Maus-Kamera, Shift sprintet, Leertaste springt, R lädt nach', en: 'Like GTA on PC: WASD, mouse camera, Shift sprints, Space jumps, R reloads' } },
    { v: 'GIMZZY_THREADS', type: 'seg', l: { de: 'Aufnahme-Threads', en: 'Recording threads' }, h: { de: 'Hängt das Spiel in belebten Gegenden für Sekunden, 5 probieren (GIMZZYs Tipp)', en: 'If the game freezes for seconds in busy places, try 5 (GIMZZY’s tip)' },
      o: [['default', { de: 'Standard (8)', en: 'Default (8)' }], ['5', '5'], ['6', '6']] },
    { v: 'GIMZZY_WAIT', type: 'sw', on: '0', off: '', def: '', l: { de: 'Sofort spielen', en: 'Play at once' }, h: { de: 'Nicht auf fertige Shader warten (anfangs Ruckler)', en: 'Don’t wait for shaders (stutters at first)' } },
    { v: 'GIMZZY_BORDERLESS', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'Randloses Vollbild', en: 'Borderless fullscreen' }, h: { de: 'Der Launcher legt das Spielfenster über den ganzen Bildschirm', en: 'The launcher lays the game window over the whole screen' } },
    { v: 'GIMZZY_INTRO', type: 'sw', on: '1', off: '', def: '', l: { de: 'Intro-Video zeigen', en: 'Show the intro video' }, h: { de: 'Sonst wird es übersprungen', en: 'Otherwise it is skipped' } },
  ] },
];
const schema = () => (PROJECT === 'cnf' ? CNF_SCHEMA : PROJECT === 'larp' ? LARP_SCHEMA : PROJECT === 'gimzzy' ? GIMZZY_SCHEMA : VICTORY_SCHEMA);
const L = (x) => (x == null ? '' : typeof x === 'string' ? x : (x[LANG] ?? x.de));
function itemDefault(it) { return it.type === 'sw' ? it.def : it.o[0][0]; }
function itemValue(it, menu) { return it.v in menu ? menu[it.v] : itemDefault(it); }
function findItem(v) { for (const s of schema()) for (const it of s.items) if (it.v === v) return it; return null; }
function optLabel(v, value) { const it = findItem(v); const o = it && it.o && it.o.find(([k]) => k === String(value)); return o ? L(o[1]) : String(value); }
