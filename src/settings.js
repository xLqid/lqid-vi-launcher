// LQID VI Launcher – Start-Einstellungen für LarpCity (lqid-larp-settings.txt im LarpCity-Ordner).
// Das meiste stellt man im Spiel ein (F10: DLSS/FSR, Frame Generation, Reflex). Der Launcher setzt vor dem Start
// frame_rate (und stream_budget) in options.ini und keyboard_driving in controls.ini.
// type 'seg': Umschaltleiste, 'sw': Schalter (on = Wert für AN, off = Wert für AUS). Der erste Wert ist der Standard.
const SCHEMA = [
  { id: 'perf', title: { de: 'Start', en: 'Start' }, note: { de: 'DLSS/FSR, Frame Generation und Reflex stellst du im Spiel mit F10 ein, F9 zeigt die Leistung, F7 die Ich-Perspektive. Tasten: controls.ini im LarpCity-Ordner (oder F10 → Steuerung).', en: 'DLSS/FSR, frame generation and Reflex are set in the game with F10, F9 shows performance, F7 first person. Keys: controls.ini in the LarpCity folder (or F10 → Controls).' }, items: [
    { v: 'LARP_KBDRIVE', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'Fahren mit der Tastatur', en: 'Keyboard driving' }, h: { de: 'Am Steuer: W = Gas, S = Bremse/Rückwärts, A/D lenken, Shift/Ctrl neigen, Leertaste Handbremse', en: 'At the wheel: W = gas, S = brake/reverse, A/D steer, Shift/Ctrl lean, Space handbrake' } },
    { v: 'LARP_CONSOLE', type: 'seg', l: { de: 'Konsolen-Profil', en: 'Console profile' }, h: { de: 'Series S braucht weniger Grafikspeicher (6–12 GB)', en: 'Series S needs less video memory (6–12 GB)' },
      o: [['series-x', 'Series X'], ['series-s', 'Series S']] },
    { v: 'LARP_FPS', type: 'seg', l: { de: 'Bildrate', en: 'Frame rate' }, h: { de: 'Ziel des Spiels (sein eigenes sind 30)', en: 'What the game aims for (its own is 30)' },
      o: [['60', '60'], ['40', '40'], ['30', '30']] },
    { v: 'LARP_BORDERLESS', type: 'sw', on: '1', off: '0', def: '1', l: { de: 'Randloses Vollbild', en: 'Borderless fullscreen' }, h: { de: 'Der Launcher legt das Spielfenster über den ganzen Bildschirm (im Spiel auch per F10 oder Alt+Enter)', en: 'The launcher lays the game window over the whole screen (also F10 or Alt+Enter in game)' } },
    { v: 'LARP_INTRO', type: 'sw', on: '1', off: '', def: '', l: { de: 'Intro-Video zeigen', en: 'Show the intro video' }, h: { de: 'Sonst wird es übersprungen', en: 'Otherwise it is skipped' } },
  ] },
];
const schema = () => SCHEMA;
const L = (x) => (x == null ? '' : typeof x === 'string' ? x : (x[LANG] ?? x.de));
function itemDefault(it) { return it.type === 'sw' ? it.def : it.o[0][0]; }
function itemValue(it, menu) { return it && it.v in menu ? menu[it.v] : it ? itemDefault(it) : ''; }
function findItem(v) { for (const s of schema()) for (const it of s.items) if (it.v === v) return it; return null; }
function optLabel(v, value) { const it = findItem(v); const o = it && it.o && it.o.find(([k]) => k === String(value)); return o ? L(o[1]) : String(value); }
