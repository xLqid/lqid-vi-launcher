// LQID VI Launcher – Start-Einstellungen für VODKA.
// VODKA: Start-Werte (VODKA_*) in lqid-vodka-settings.txt im VODKA-Ordner; die Bild-Werte (kleingeschriebene Schlüssel)
// direkt in VODKAs settings.ini (data\7952987A) – dieselbe Datei, die das Spiel mit F10 schreibt. „default“ nimmt den
// Schlüssel heraus, dann gilt VODKAs eigene Voreinstellung.
// type 'seg': Umschaltleiste, 'sw': Schalter (on = Wert für AN, off = Wert für AUS). Der erste Wert ist der Standard.
const STD = { de: 'Standard', en: 'Default' }, ON = { de: 'An', en: 'On' }, OFF = { de: 'Aus', en: 'Off' };
// Die Werte genau wie in VODKAs crates/larp-game/src/settings.rs (QUALITY, SWITCH, Prozent-Stufen).
const Q = [['default', STD], ['low', { de: 'Niedrig', en: 'Low' }], ['medium', { de: 'Mittel', en: 'Medium' }], ['high', { de: 'Hoch', en: 'High' }], ['ultra', 'Ultra']];
const S = [['default', STD], ['on', ON], ['off', OFF]];
const PCT = (l) => l.map((n) => [`${n}%`, `${n}%`]);
const SCHEMAS = {
  vodka: [
    { id: 'start', title: { de: 'Start', en: 'Start' }, note: { de: 'Diese Werte gibt der Launcher VODKA bei jedem Start mit. Im Spiel: F10 Menü und Steuerung, F9 Leistung, F7 Ich-Perspektive, Alt+Enter Fenster/Vollbild.', en: 'The launcher passes these to VODKA at every start. In game: F10 menu and controls, F9 performance, F7 first person, Alt+Enter window/fullscreen.' }, items: [
      { v: 'VODKA_CONSOLE', type: 'seg', l: { de: 'Konsolen-Profil', en: 'Console profile' }, h: { de: 'Series X: volle Auflösung, braucht mehr Grafikspeicher · Series S: weniger Grafikspeicher (VODKAs Standard)', en: 'Series X: full resolution, needs more video memory · Series S: less video memory (VODKA’s default)' },
        o: [['series-s', 'Series S'], ['series-x', 'Series X']] },
      { v: 'VODKA_RES', type: 'seg', l: { de: 'Auflösung', en: 'Resolution' }, h: { de: 'Ausgabegröße · Standard folgt dem Profil (X: 3840×2160, S: 1920×1080)', en: 'Output size · Default follows the profile (X: 3840×2160, S: 1920×1080)' },
        o: [['default', STD], ['3840x2160', '4K'], ['2560x1440', '1440p'], ['1920x1080', '1080p']] },
      { v: 'VODKA_UW', type: 'sw', on: '1', off: '0', def: '0', l: { de: 'Ultrawide', en: 'Ultrawide' }, h: { de: 'In der Größe deines Monitors spielen (21:9, 32:9) – VI-Ultrawide ist in VODKA eingebaut', en: 'Play at your monitor’s own size (21:9, 32:9) – VI-Ultrawide is built into VODKA' } },
      { v: 'VODKA_RT', type: 'seg', l: { de: 'Raytracing', en: 'Ray tracing' }, h: { de: 'Hardware-Raytracing der Grafikkarte (VODKAs Standard) · Aus spart viel Leistung, dann wirken die Raytracing-Werte unten nicht', en: 'The card’s hardware ray tracing (VODKA’s default) · Off saves a lot of performance, the ray-tracing values below then have no effect' },
        o: [['hardware', { de: 'An (Hardware)', en: 'On (hardware)' }], ['off', OFF]] },
      { v: 'VODKA_HUD', type: 'sw', on: '1', off: '0', def: '0', l: { de: 'Leistungsanzeige', en: 'Performance panel' }, h: { de: 'Die F9-Anzeige (Bildrate, VRAM) gleich beim Start einblenden', en: 'Show the F9 panel (frame rate, VRAM) right from the start' } },
      { v: 'VODKA_BANNER', type: 'sw', on: '1', off: '', def: '', l: { de: '„Compiling pipelines“ ausblenden', en: 'Hide “Compiling pipelines”' }, h: { de: 'Die Leiste oben ausblenden, während Shader im Hintergrund übersetzt werden', en: 'Hide the bar at the top while shaders compile in the background' } },
      { v: 'VODKA_INTRO', type: 'sw', on: '1', off: '', def: '', l: { de: 'Intro-Video zeigen', en: 'Show the intro video' }, h: { de: 'Sonst wird es übersprungen', en: 'Otherwise it is skipped' } },
    ] },
    { id: 'pic', title: { de: 'Bild & Upscaling · settings.ini', en: 'Picture & upscaling · settings.ini' }, note: { de: 'Alles ab hier steht in VODKAs settings.ini – dieselben Werte wie im Spiel unter F10 und in VODKAs eigenem Launcher, Änderungen dort erscheinen hier. Standard = VODKAs eigene Voreinstellung. Die Werte sind genau die, die VODKA kennt.', en: 'Everything from here on lives in VODKA’s settings.ini – the same values as in game under F10 and in VODKA’s own launcher, changes there show up here. Default = VODKA’s own preset. The values are exactly the ones VODKA knows.' }, items: [
      { v: 'frame_rate', type: 'seg', l: { de: 'Bildrate', en: 'Frame rate' }, h: { de: 'Ziel des Spiels (sein eigenes sind 30)', en: 'What the game aims for (its own is 30)' },
        o: [['default', STD], ['60', '60'], ['40', '40'], ['30', '30'], ['20', '20']] },
      { v: 'display_mode', type: 'seg', l: { de: 'Fenster', en: 'Window' }, h: { de: 'Randlos füllt den Monitor (Alt+Tab sofort) · Fenster mit Rahmen · Alt+Enter wechselt im Spiel', en: 'Borderless fills the monitor (instant Alt+Tab) · framed window · Alt+Enter switches in game' },
        o: [['default', STD], ['borderless', { de: 'Randlos', en: 'Borderless' }], ['windowed', { de: 'Fenster', en: 'Windowed' }]] },
      { v: 'hdr', type: 'seg', l: { de: 'HDR10', en: 'HDR10' }, h: { de: 'Braucht HDR in Windows für deinen Monitor, sonst normales SDR · ab dem nächsten Spielstart', en: 'Needs Windows HDR on for your display, otherwise plain SDR · from the next game start' },
        o: [['default', STD], ['on', ON], ['off', OFF]] },
      { v: 'upscaler', type: 'seg', l: { de: 'Upscaler', en: 'Upscaler' }, h: { de: 'NVIDIA DLSS, AMD FSR oder Intel XeSS statt des Upscalers des Spiels (TAAU) · DLSS 5 und Ray Reconstruction brauchen einen davon', en: 'NVIDIA DLSS, AMD FSR or Intel XeSS instead of the game’s own upscaler (TAAU) · DLSS 5 and Ray Reconstruction need one of them' },
        o: [['default', STD], ['dlss', 'DLSS'], ['fsr', 'FSR'], ['xess', 'XeSS'], ['off', { de: 'Spiel (TAAU)', en: 'Game (TAAU)' }]] },
      { v: 'upscaler_mode', type: 'sel', l: { de: 'Upscaler-Modus', en: 'Upscaler mode' }, h: { de: 'Native = DLAA, volle Auflösung (braucht am meisten Grafikleistung) · bei 1080p rechnet Quality mit 720p', en: 'Native = DLAA, full resolution (needs the most GPU power) · at 1080p Quality renders at 720p' },
        o: [['default', STD], ['native', 'Native / DLAA'], ['ultra quality', 'Ultra Quality'], ['quality', 'Quality'], ['balanced', 'Balanced'], ['performance', 'Performance'], ['ultra performance', 'Ultra Performance']] },
      { v: 'upscaler_sharpening', type: 'sel', l: { de: 'Nachschärfen', en: 'Sharpening' }, h: { de: 'Stärke des Nachschärfens beim Upscaling (bei DLSS mit AMD RCAS/CAS)', en: 'Sharpening strength when upscaling (with DLSS via AMD RCAS/CAS)' },
        o: [['default', STD], ['off', OFF], ['0.1', '0.1'], ['0.2', '0.2'], ['0.3', '0.3'], ['0.4', '0.4'], ['0.5', '0.5'], ['0.6', '0.6'], ['0.7', '0.7'], ['0.8', '0.8'], ['0.9', '0.9'], ['1', '1.0']] },
      { v: 'upscaler_sharpener', type: 'seg', l: { de: 'Schärfefilter (DLSS)', en: 'Sharpener (DLSS)' }, h: { de: 'RCAS: mit Entrauschen (VODKAs Standard) · CAS: mehr Mikrokontrast', en: 'RCAS: with denoise (VODKA’s default) · CAS: more micro-contrast' },
        o: [['default', STD], ['rcas', 'RCAS'], ['cas', 'CAS']] },
      { v: 'texture_detail', type: 'seg', l: { de: 'Textur-Detail', en: 'Texture detail' }, h: { de: 'Bei vollem Grafikspeicher eine oder zwei Stufen gröber (VRAM-Zeile in F9)', en: 'One or two levels coarser when video memory fills (VRAM row in F9)' },
        o: [['default', STD], ['full', { de: 'Voll', en: 'Full' }], ['1 level down', '−1'], ['2 levels down', '−2']] },
    ] },
    { id: 'dlss5', title: { de: 'DLSS 5 & Raytracing', en: 'DLSS 5 & ray tracing' }, note: { de: 'DLSS 5 (Neural Rendering) ist in VODKA experimentell: kostet Bildrate und Grafikspeicher, braucht Windows, einen Upscaler (DLSS/FSR/XeSS), NVIDIA-Treiber 610.88 oder neuer und die Datei nvngx_dlssnr.dll – die lädt der Launcher unten (wie VODKAs eigener Launcher, geprüft per SHA-256). RTX 50: von NVIDIA signierte Fassung, RTX 20/30/40: openNR. Die Raytracing-Feinwerte führt VODKA als „ungetestet“: Wirkung je nach Szene.', en: 'DLSS 5 (Neural Rendering) is experimental in VODKA: it costs frame rate and video memory, needs Windows, an upscaler (DLSS/FSR/XeSS), NVIDIA driver 610.88 or newer and the file nvngx_dlssnr.dll – the launcher downloads it below (like VODKA’s own launcher, checked by SHA-256). RTX 50: NVIDIA-signed version, RTX 20/30/40: openNR. VODKA lists the fine ray-tracing values as “untested”: the effect depends on the scene.' }, items: [
      { v: '_nr', type: 'nr', l: { de: 'DLSS 5 – Dateien', en: 'DLSS 5 – files' }, h: '' },
      { v: 'neural_rendering', type: 'seg', l: { de: 'DLSS 5 Neural Rendering', en: 'DLSS 5 Neural Rendering' }, h: { de: 'Neuronale Beleuchtung und Details von NVIDIA · wirkt sofort, auch im Spiel unter F10', en: 'NVIDIA’s neural lighting and detail · takes effect at once, also in game under F10' },
        o: [['default', STD], ['on', ON], ['off', OFF]] },
      { v: 'neural_rendering_scale', type: 'seg', l: { de: 'DLSS 5 Auflösung', en: 'DLSS 5 resolution' }, h: { de: 'Auflösung des Modells · weniger = mehr Bildrate, weniger feine Details (die Anzeige bleibt gleich groß)', en: 'The model’s resolution · lower = more frame rate, less fine detail (the display stays the same size)' },
        o: [['default', STD], ['100%', '100%'], ['75%', '75%'], ['50%', '50%']] },
      { v: 'ray_reconstruction', type: 'seg', l: { de: 'Ray Reconstruction', en: 'Ray Reconstruction' }, h: { de: 'DLSS entrauscht Raytracing-Spiegelungen und -Schatten (nvngx_dlssd.dll liegt schon in dlss)', en: 'DLSS denoises ray-traced reflections and shadows (nvngx_dlssd.dll is already in dlss)' },
        o: [['default', STD], ['on', ON], ['off', OFF]] },
      { v: 'rt_directional_shadows', type: 'seg', l: { de: 'RT-Sonnenschatten', en: 'RT sun shadows' }, h: { de: 'Raytracing-Schatten der Sonne', en: 'Ray-traced shadows of the sun' }, o: Q },
      { v: 'rt_local_shadows', type: 'seg', l: { de: 'RT-Lichtschatten', en: 'RT local shadows' }, h: { de: 'Raytracing-Schatten von Lampen und Lichtern', en: 'Ray-traced shadows of lamps and lights' }, o: Q },
      { v: 'rt_dynamic_shadows', type: 'seg', l: { de: 'RT-Schatten bewegter Dinge', en: 'RT shadows of moving things' }, h: { de: 'Raytracing-Schatten von Figuren und Fahrzeugen', en: 'Ray-traced shadows of people and vehicles' }, o: S },
      { v: 'rt_lod_light_shadows', type: 'seg', l: { de: 'RT ferne Lichter', en: 'RT distant lights' }, h: { de: 'Raytracing-Schatten weit entfernter Lichter', en: 'Ray-traced shadows of far-away lights' }, o: S },
      { v: 'bvh_quality', type: 'seg', l: { de: 'Raytracing-Strukturen', en: 'Ray-tracing structures' }, h: { de: 'Genauigkeit der Raytracing-Geometrie', en: 'Accuracy of the ray-tracing geometry' }, o: Q },
      { v: 'reflection_quality', type: 'seg', l: { de: 'Spiegelungen', en: 'Reflections' }, h: { de: 'Qualität der Spiegelungen · erst beim nächsten Spielstart (VODKA: Absturz beim Ändern im Spiel gemeldet)', en: 'Quality of reflections · from the next game start (VODKA: a crash was reported when changing it in game)' }, o: Q },
      { v: 'global_illumination_quality', type: 'seg', l: { de: 'Globale Beleuchtung', en: 'Global illumination' }, h: { de: 'Indirektes Licht', en: 'Indirect light' }, o: Q },
    ] },
    { id: 'fg', title: { de: 'Frame Generation & Latenz', en: 'Frame generation & latency' }, items: [
      { v: 'frame_generation', type: 'seg', l: { de: 'Frame Generation', en: 'Frame generation' }, h: { de: 'Zusätzliche Bilder zwischen den echten · braucht DLSS, FSR oder XeSS · 3× und 4× mit DLSS ab RTX 40/50', en: 'Extra pictures between the real ones · needs DLSS, FSR or XeSS · 3× and 4× with DLSS on RTX 40/50' },
        o: [['default', STD], ['off', OFF], ['2x', '2×'], ['3x', '3×'], ['4x', '4×']] },
      { v: 'frame_generator', type: 'seg', l: { de: 'Frame Generator', en: 'Frame generator' }, h: { de: 'Wer die Zwischenbilder macht: NVIDIA DLSS, AMD FSR (2×) oder Intel XeSS (Wechsel ab Neustart)', en: 'What makes the in-between pictures: NVIDIA DLSS, AMD FSR (2×) or Intel XeSS (switch takes effect on restart)' },
        o: [['default', STD], ['dlss', 'DLSS'], ['fsr', 'FSR'], ['xess', 'XeSS']] },
      { v: 'reflex', type: 'seg', l: { de: 'NVIDIA Reflex', en: 'NVIDIA Reflex' }, h: { de: 'Weniger Eingabeverzögerung · Boost hält die Grafikkarte auf höchstem Takt', en: 'Less input lag · Boost holds the card at its highest clock' },
        o: [['default', STD], ['on', ON], ['boost', 'Boost'], ['off', OFF]] },
      { v: 'frame_warp', type: 'seg', l: { de: 'Reflex 2 Frame Warp', en: 'Reflex 2 Frame Warp' }, h: { de: 'Experimentell: verschiebt jedes Bild kurz vor der Anzeige auf die neueste Zielrichtung · am besten in der Ich-Perspektive ohne Frame Generation · braucht nvngx_latewarp.dll', en: 'Experimental: warps each picture to your latest aim right before display · best in first person without frame generation · needs nvngx_latewarp.dll' },
        o: [['default', STD], ['on', ON], ['off', OFF]] },
    ] },
    { id: 'fx', title: { de: 'Effekte & Ansicht', en: 'Effects & view' }, items: [
      { v: 'motion_blur', type: 'seg', l: { de: 'Bewegungsunschärfe', en: 'Motion blur' }, h: '', o: S },
      { v: 'depth_of_field', type: 'seg', l: { de: 'Tiefenunschärfe', en: 'Depth of field' }, h: { de: 'Experimentell · ab dem nächsten Spielstart', en: 'Experimental · from the next game start' }, o: S },
      { v: 'vignette', type: 'seg', l: { de: 'Vignette', en: 'Vignette' }, h: { de: 'Dunkle Bildecken · experimentell, ab dem nächsten Spielstart', en: 'Dark corners · experimental, from the next game start' }, o: S },
      { v: 'aim_vignette', type: 'seg', l: { de: 'Ziel- & Tempo-Vignette', en: 'Aim & speed vignette' }, h: { de: 'Dunkler Rand beim Zielen und schnellen Fahren · experimentell, ab dem nächsten Spielstart', en: 'Dark edge when aiming and driving fast · experimental, from the next game start' }, o: S },
      { v: 'dark_edges', type: 'seg', l: { de: 'Dunkle Bildränder', en: 'Dark screen edges' }, h: { de: 'Experimentell, teilweise: zeigen sich eckige Blöcke, wieder einschalten · ab dem nächsten Spielstart', en: 'Experimental, partial: if square blocks show, turn it back on · from the next game start' }, o: S },
      { v: 'heat_haze', type: 'seg', l: { de: 'Hitzeflimmern', en: 'Heat haze' }, h: { de: 'Experimentell · ab dem nächsten Spielstart', en: 'Experimental · from the next game start' }, o: S },
      { v: 'first_person', type: 'seg', l: { de: 'Ich-Perspektive', en: 'First person' }, h: { de: 'Zu Fuß und im Auto · F7 schaltet im Spiel um', en: 'On foot and while driving · F7 toggles in game' }, o: S },
      { v: 'panel_scale', type: 'seg', l: { de: 'Größe der Leistungsanzeige', en: 'Performance panel size' }, h: { de: 'Die F9-Anzeige', en: 'The F9 panel' },
        o: [['default', STD], ['75%', '75%'], ['100%', '100%'], ['125%', '125%'], ['150%', '150%'], ['200%', '200%']] },
    ] },
    { id: 'world', title: { de: 'Welt & Qualität', en: 'World & quality' }, note: { de: 'Sichtweite und Dichte wirken sofort und sparen Prozessor-Last. Die Qualitätsstufen darunter führt VODKA als „ungetestet“.', en: 'Draw distance and density take effect at once and save CPU load. VODKA lists the quality levels below as “untested”.' }, items: [
      { v: 'draw_scale', type: 'sel', l: { de: 'Sichtweite', en: 'Draw distance' }, h: { de: 'Detail-Entfernung von Objekten und Gras', en: 'Detail distance of objects and grass' }, o: [['default', STD], ...PCT([20, 30, 40, 50, 60, 70, 80, 90, 100, 125, 150])] },
      { v: 'crowd_density', type: 'sel', l: { de: 'Fußgänger', en: 'Pedestrians' }, h: { de: 'Wie viele Menschen unterwegs sind', en: 'How many people are about' }, o: [['default', STD], ...PCT([0, 10, 25, 40, 50, 65, 75, 85, 100, 125, 150])] },
      { v: 'traffic_density', type: 'sel', l: { de: 'Verkehr', en: 'Traffic' }, h: { de: 'Fahrende und geparkte Fahrzeuge', en: 'Moving and parked vehicles' }, o: [['default', STD], ...PCT([0, 10, 25, 40, 50, 65, 75, 85, 100, 125, 150])] },
      { v: 'lighting_quality', type: 'seg', l: { de: 'Beleuchtung', en: 'Lighting' }, h: '', o: Q },
      { v: 'directional_shadow_quality', type: 'seg', l: { de: 'Sonnenschatten', en: 'Sun shadows' }, h: '', o: Q },
      { v: 'local_shadow_quality', type: 'seg', l: { de: 'Lichtschatten', en: 'Light shadows' }, h: '', o: Q },
      { v: 'shadow_soft_shadows', type: 'seg', l: { de: 'Weiche Schatten', en: 'Soft shadows' }, h: '', o: Q },
      { v: 'volumetrics_quality', type: 'seg', l: { de: 'Nebel & Lichtstrahlen', en: 'Fog & light shafts' }, h: '', o: Q },
      { v: 'water_quality', type: 'seg', l: { de: 'Wasser', en: 'Water' }, h: '', o: Q },
      { v: 'texture_streaming_quality', type: 'seg', l: { de: 'Textur-Streaming', en: 'Texture streaming' }, h: '', o: Q },
      { v: 'tree_quality', type: 'seg', l: { de: 'Bäume', en: 'Trees' }, h: '', o: Q },
    ] },
  ],
};
const schema = () => SCHEMAS.vodka;
const L = (x) => (x == null ? '' : typeof x === 'string' ? x : (x[LANG] ?? x.de));
function itemDefault(it) { return it.type === 'sw' ? it.def : it.o ? it.o[0][0] : ''; }
function itemValue(it, menu) { return it && it.v in menu ? menu[it.v] : it ? itemDefault(it) : ''; }
function findItem(v) { for (const s of schema()) for (const it of s.items) if (it.v === v) return it; return null; }
function optLabel(v, value) { const it = findItem(v); const o = it && it.o && it.o.find(([k]) => k === String(value)); return o ? L(o[1]) : String(value); }
