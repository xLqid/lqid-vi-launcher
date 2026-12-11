// LQID VI Launcher – Start-Einstellungen je Projekt.
// LarpCity: lqid-larp-settings.txt im LarpCity-Ordner. Das meiste stellt man im Spiel ein (F10: DLSS/FSR, Frame
// Generation, Reflex). Der Launcher setzt vor dem Start frame_rate (und stream_budget) in options.ini und
// keyboard_driving in controls.ini.
// VODKA: Start-Werte (VODKA_*) in lqid-vodka-settings.txt im VODKA-Ordner; die Bild-Werte (kleingeschriebene Schlüssel)
// direkt in VODKAs settings.ini (data\7952987A) – dieselbe Datei, die das Spiel mit F10 schreibt. „default“ nimmt den
// Schlüssel heraus, dann gilt VODKAs eigene Voreinstellung.
// type 'seg': Umschaltleiste, 'sw': Schalter (on = Wert für AN, off = Wert für AUS). Der erste Wert ist der Standard.
const STD = { de: 'Standard', en: 'Default' }, ON = { de: 'An', en: 'On' }, OFF = { de: 'Aus', en: 'Off' };
const SCHEMAS = {
  larp: [
    { id: 'perf', title: { de: 'Start', en: 'Start' }, note: { de: 'DLSS/FSR, Frame Generation und Reflex stellst du im Spiel mit F10 ein, F9 zeigt die Leistung, F7 die Ich-Perspektive. Tasten: controls.ini im LarpCity-Ordner (oder F10 → Steuerung).', en: 'DLSS/FSR, frame generation and Reflex are set in the game with F10, F9 shows performance, F7 first person. Keys: controls.ini in the LarpCity folder (or F10 → Controls).' }, items: [
      { v: 'LARP_KBDRIVE', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'Fahren mit der Tastatur', en: 'Keyboard driving' }, h: { de: 'Am Steuer: W = Gas, S = Bremse/Rückwärts, A/D lenken, Shift/Ctrl neigen, Leertaste Handbremse', en: 'At the wheel: W = gas, S = brake/reverse, A/D steer, Shift/Ctrl lean, Space handbrake' } },
      { v: 'LARP_CONSOLE', type: 'seg', l: { de: 'Konsolen-Profil', en: 'Console profile' }, h: { de: 'Series S braucht weniger Grafikspeicher (6–12 GB)', en: 'Series S needs less video memory (6–12 GB)' },
        o: [['series-x', 'Series X'], ['series-s', 'Series S']] },
      { v: 'LARP_FPS', type: 'seg', l: { de: 'Bildrate', en: 'Frame rate' }, h: { de: 'Ziel des Spiels (sein eigenes sind 30)', en: 'What the game aims for (its own is 30)' },
        o: [['60', '60'], ['40', '40'], ['30', '30']] },
      { v: 'LARP_BORDERLESS', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'Randloses Vollbild', en: 'Borderless fullscreen' }, h: { de: 'Der Launcher legt das Spielfenster über den ganzen Bildschirm (im Spiel auch per F10 oder Alt+Enter)', en: 'The launcher lays the game window over the whole screen (also F10 or Alt+Enter in game)' } },
      { v: 'LARP_INTRO', type: 'sw', on: '1', off: '', def: '', l: { de: 'Intro-Video zeigen', en: 'Show the intro video' }, h: { de: 'Sonst wird es übersprungen', en: 'Otherwise it is skipped' } },
    ] },
  ],
  vodka: [
    { id: 'start', title: { de: 'Start', en: 'Start' }, note: { de: 'Diese Werte gibt der Launcher VODKA bei jedem Start mit. Im Spiel: F10 Menü und Steuerung, F9 Leistung, F7 Ich-Perspektive, Alt+Enter Fenster/Vollbild.', en: 'The launcher passes these to VODKA at every start. In game: F10 menu and controls, F9 performance, F7 first person, Alt+Enter window/fullscreen.' }, items: [
      { v: 'VODKA_CONSOLE', type: 'seg', l: { de: 'Konsolen-Profil', en: 'Console profile' }, h: { de: 'Series X: volle Auflösung, braucht mehr Grafikspeicher · Series S: weniger Grafikspeicher (VODKAs Standard)', en: 'Series X: full resolution, needs more video memory · Series S: less video memory (VODKA’s default)' },
        o: [['series-s', 'Series S'], ['series-x', 'Series X']] },
      { v: 'VODKA_RES', type: 'seg', l: { de: 'Auflösung', en: 'Resolution' }, h: { de: 'Ausgabegröße · Standard folgt dem Profil (X: 3840×2160, S: 1920×1080)', en: 'Output size · Default follows the profile (X: 3840×2160, S: 1920×1080)' },
        o: [['default', STD], ['3840x2160', '4K'], ['2560x1440', '1440p'], ['1920x1080', '1080p']] },
      { v: 'VODKA_UW', type: 'sw', on: '1', off: '0', def: '0', l: { de: 'Ultrawide', en: 'Ultrawide' }, h: { de: 'In der Größe deines Monitors spielen (21:9, 32:9) – VI-Ultrawide ist in VODKA eingebaut', en: 'Play at your monitor’s own size (21:9, 32:9) – VI-Ultrawide is built into VODKA' } },
      { v: 'VODKA_HUD', type: 'sw', on: '1', off: '0', def: '0', l: { de: 'Leistungsanzeige', en: 'Performance panel' }, h: { de: 'Die F9-Anzeige (Bildrate, VRAM) gleich beim Start einblenden', en: 'Show the F9 panel (frame rate, VRAM) right from the start' } },
      { v: 'VODKA_BANNER', type: 'sw', on: '1', off: '', def: '', l: { de: '„Compiling pipelines“ ausblenden', en: 'Hide “Compiling pipelines”' }, h: { de: 'Die Leiste oben ausblenden, während Shader im Hintergrund übersetzt werden', en: 'Hide the bar at the top while shaders compile in the background' } },
      { v: 'VODKA_INTRO', type: 'sw', on: '1', off: '', def: '', l: { de: 'Intro-Video zeigen', en: 'Show the intro video' }, h: { de: 'Sonst wird es übersprungen', en: 'Otherwise it is skipped' } },
    ] },
    { id: 'pic', title: { de: 'Bild · settings.ini', en: 'Picture · settings.ini' }, note: { de: 'Diese Werte stehen in VODKAs settings.ini – dieselben wie im Spiel unter F10, Änderungen dort erscheinen hier. Standard = VODKAs eigene Voreinstellung.', en: 'These live in VODKA’s settings.ini – the same as in game under F10, changes there show up here. Default = VODKA’s own preset.' }, items: [
      { v: 'frame_rate', type: 'seg', l: { de: 'Bildrate', en: 'Frame rate' }, h: { de: 'Ziel des Spiels (sein eigenes sind 30)', en: 'What the game aims for (its own is 30)' },
        o: [['default', STD], ['60', '60'], ['40', '40'], ['30', '30']] },
      { v: 'upscaler', type: 'seg', l: { de: 'Upscaler', en: 'Upscaler' }, h: { de: 'NVIDIA DLSS oder AMD FSR statt des Upscalers des Spiels', en: 'NVIDIA DLSS or AMD FSR instead of the game’s own upscaler' },
        o: [['default', STD], ['dlss', 'DLSS'], ['fsr', 'FSR'], ['off', OFF]] },
      { v: 'upscaler_mode', type: 'seg', l: { de: 'Upscaler-Modus', en: 'Upscaler mode' }, h: { de: 'DLAA = volle Auflösung (nur Series X, braucht am meisten VRAM)', en: 'DLAA = full resolution (Series X only, needs the most VRAM)' },
        o: [['default', STD], ['native', 'DLAA'], ['quality', 'Quality'], ['balanced', 'Balanced'], ['performance', 'Perf.']] },
      { v: 'frame_generation', type: 'seg', l: { de: 'Frame Generation', en: 'Frame generation' }, h: { de: 'Zusätzliche Bilder zwischen den echten (3× und 4× mit RTX 50) · braucht DLSS oder FSR', en: 'Extra pictures between the real ones (3× and 4× on RTX 50) · needs DLSS or FSR' },
        o: [['default', STD], ['off', OFF], ['2x', '2×'], ['3x', '3×'], ['4x', '4×']] },
      { v: 'reflex', type: 'seg', l: { de: 'NVIDIA Reflex', en: 'NVIDIA Reflex' }, h: { de: 'Weniger Eingabeverzögerung · Boost hält die Grafikkarte auf höchstem Takt', en: 'Less input lag · Boost holds the card at its highest clock' },
        o: [['default', STD], ['on', ON], ['boost', 'Boost'], ['off', OFF]] },
      { v: 'ray_reconstruction', type: 'seg', l: { de: 'Ray Reconstruction', en: 'Ray Reconstruction' }, h: { de: 'DLSS entrauscht Raytracing-Spiegelungen und -Schatten', en: 'DLSS denoises ray-traced reflections and shadows' },
        o: [['default', STD], ['on', ON], ['off', OFF]] },
    ] },
  ],
};
const schema = () => SCHEMAS[PROJECT] || SCHEMAS.larp;
const L = (x) => (x == null ? '' : typeof x === 'string' ? x : (x[LANG] ?? x.de));
function itemDefault(it) { return it.type === 'sw' ? it.def : it.o[0][0]; }
function itemValue(it, menu) { return it && it.v in menu ? menu[it.v] : it ? itemDefault(it) : ''; }
function findItem(v) { for (const s of schema()) for (const it of s.items) if (it.v === v) return it; return null; }
function optLabel(v, value) { const it = findItem(v); const o = it && it.o && it.o.find(([k]) => k === String(value)); return o ? L(o[1]) : String(value); }
