## LQID VI Launcher 1.8.0 – larp as third project, saves across projects

- **larp (iceboerg00/larp-amd) added** – the project switch now shows DARNER · CNF · LARP. larp is the Community Enhanced Fork with AMD fixes; it runs on NVIDIA too (DLSS included). The launcher downloads the newest release package from GitHub (pre-releases and withdrawn builds skipped, SHA-256 checked), enters your game folder and, on NVIDIA, sets the driver's shader heap once (`larp.exe nv-profile`, Windows asks for admin rights).
- **larp settings:** mouse & keyboard like Darner (1:1 mouse camera, W = gas, S = brake/reverse at the wheel), console profile, frame rate, borderless fullscreen, intro video. Updates keep saves, shader cache, DLSS/FSR files and your `options.ini` values; "Previous version" switches back.
- **Saves across projects** (Paths page): see when each project last saved and take the saves of Darner, CNF or larp over into the selected one – the target's saves are backed up first. A fresh larp install takes the newest saves automatically.
- Fixed: CNF's console said "F1 menu, F3 stats" (Darner's keys) – it is F10 and F9; the empty "Launcher" section in CNF's settings is gone.

**Deutsch:** larp (iceboerg00/larp-amd) als drittes Projekt (DARNER · CNF · LARP) – läuft auch auf NVIDIA, Paket von GitHub mit Prüfsumme, Maus & Tastatur wie Darner (W = Gas). Spielstände lassen sich auf der Pfade-Seite zwischen allen Projekten übertragen (mit Sicherung); eine neue larp-Installation übernimmt automatisch die neuesten. CNF-Konsole zeigt jetzt F10/F9, leerer „Launcher“-Abschnitt weg.
