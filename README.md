# LQID VI Launcher

A free Windows launcher for GTA VI on PC. It isn't tied to one project: it always runs whichever community project is the best at the time and switches when a better one comes along. **Right now that is [VODKA](https://github.com/skuza-oss/vodka).** One click to play, the start and picture settings in one place, automatic updates with a one-click way back, and a one-click installer.

**[⬇ Download the latest release](../../releases/latest)**: a single portable `LQID-VI-Launcher.exe`, nothing to install.

![Play](docs/play.png)

> **No game files are included.** This launcher only downloads, starts and manages the project (currently VODKA). You need your own legally obtained copy of the game.

## Features

- **Play**: starts `vodka.exe` with your settings; GPU scheduling, DLSS files, install and game at a glance; a live console.
- **Settings**
  - Start: console profile, resolution, ultrawide, performance panel, hide the “Compiling pipelines” bar, intro video.
  - Picture and all of VODKA's settings with its own keys and values: window, HDR10, frame rate, DLSS/FSR/XeSS and all six modes, sharpening, frame generation (2× to 4×) and generator, Reflex and Reflex 2 Frame Warp, screen effects, first person, draw distance, crowd and traffic density and the quality levels. These go straight into VODKA's own `settings.ini`, the same file the in-game F10 menu uses.
  - **DLSS 5 (Neural Rendering)** and ray tracing: hardware ray tracing on/off, Ray Reconstruction, ray-traced shadows, reflections, global illumination. For DLSS 5 the launcher downloads the runtime `nvngx_dlssnr.dll` from the same pinned archive as VODKA's own launcher (SHA-256 checked; NVIDIA-signed for RTX 50, openNR for RTX 20/30/40) and checks card, driver (610.88+) and upscaler.
  - Controls are VODKA's own: F10 → Controls in the game, or `bindings.ini` next to `vodka.exe`.
- **Updates**: checked on start and every 30 minutes, and the launcher fetches them itself. It asks first and shows what changed; every download is checked against the release's SHA-256.
  - **Automatic**: optional, new versions install by themselves while the game is closed.
  - **Pre-releases**: optional, test builds too.
  - **Your stuff stays**: saves, shader cache, runtimes, controls, mods and your settings move along with every update.
  - **Previous version**: an update runs worse? Go back to the one before with one click.
  - **Sources**: [GitHub](https://github.com/skuza-oss/vodka/releases), falling back to the [GTA HUB mirror](https://git.gtahub.st/skuza/vodka).
- **Same saves as VODKA's own launcher**: if `vodka-launcher.exe` has run on the PC, this launcher uses its save and shader-cache folders (from `%APPDATA%\app.skuza.vodka\launcher-config.json`), so both play the same save. On the switch, VODKA's launcher's saves win; this launcher's own are backed up first. Shown under **Paths**.
- **Mods** (optional): a page of its own where each mod is installed, updated, switched on or off, or removed completely (from every folder, VODKA's own launcher included) with one click. Settings the mods save themselves (Modmee's saved characters and looks, Protagonist Swap's choices) are backed up in `mod-settings` and survive VODKA updates and rollbacks. Nothing is installed unless you click it. Mods go into the `mods` folder next to `vodka.exe` and stay through VODKA updates; a mod that is switched off is moved to `mods-off`, so switching it on again needs no download. Downloads are checked against the release's SHA-256.
  - [Protagonist Swap Mod](https://github.com/Sweet-Victory/protagonist-swap-mod) by Sweet-Victory: play any story character in place of Lucia or Jason (F5 in game).
  - [Modmee Character Editor](https://github.com/Modmee/modmee-character-editor) by Modmee: an in-game character editor for Lucia and Jason (F5 in game). It runs on [VISE](https://github.com/letilav0/VISE) by letilav0, which is installed with it – only VISE's core, without its own menu (F4/F10) and without its mouse/keyboard layer, so VODKA's controls stay as they are. Modmee and the Protagonist Swap Mod both use F5 and the game's dressing routine, so only one of them is switched on at a time.
  - Kerosene is no longer included: it hooks the same part of the game as Modmee and says itself not to run them together. An installed Kerosene shows up with a **Remove** button only.
- **Save backups**: before every game start and every mod change the launcher copies all saves to `save-backups` (only when something changed, the last 20 are kept). Under **Paths → Save backups** any of them can be brought back – the current state is backed up first. A character mod that wrote a broken look into a save (a character without head and body) can't destroy a good save this way.
- **Install**: downloads `vodka-win64.zip`, then its runtimes through VODKA's own `get-runtimes.ps1` (D3D12 Agility SDK, DLSS, DLSS Ray Reconstruction, Streamline, FSR, SDL3; pinned SHA-256 and signatures), and sets the NVIDIA driver profile (`vodka.exe nvprofile`). Or install from a zip you downloaded yourself.
- **Earlier projects**: the launcher started with Darner, CNF, GIMZZY and LarpCity. **Coming from LarpCity** (supported up to launcher 1.14): an old LarpCity folder still supplies the game folder, and its saves are taken over if VODKA has none yet. The old folder itself stays untouched.
- **Launcher updates**: the launcher checks this repository for new releases and updates itself after asking.
- **Deutsch / English**, remembers its window size and position, your own banner picture.

| Settings | Updates |
|---|---|
| ![Settings](docs/settings.png) | ![Updates](docs/updates.png) |
| **Mods** | **Install VODKA** |
| ![Mods](docs/mods.png) | ![Install](docs/install.png) |

## Getting started

1. Download `LQID-VI-Launcher.exe` from the [releases](../../releases/latest).
2. Under **Paths**, pick your game executable (`game_scarlett_master.exe`).
3. Open **Install VODKA** and click **Check & repair** (default folder `C:\Dev\vodka`).
4. Click **PLAY**. The very first start builds all shaders once, which takes a while.

Requirements: Windows 10/11, an NVIDIA RTX card (RTX 40/50 for frame generation, hardware-accelerated GPU scheduling on) and a CPU with AVX2.

## Building from source

```bash
npm install
npm start          # run
npm run dist       # build dist/LQID-VI-Launcher.exe
```

## License

[GPL-3.0](LICENSE). Free to use, share and change; changed versions you share must stay open source.

This project is not affiliated with Rockstar Games, Take-Two Interactive, or the authors of VODKA, of the mods it offers, or of any other project it has run.

---

### Deutsch

Kostenloser Windows-Launcher für GTA VI auf dem PC. Er legt sich nicht auf ein Projekt fest, sondern nimmt immer das, was gerade am besten läuft, und wechselt, wenn ein besseres kommt. **Zurzeit ist das VODKA.** Mit dabei: Spielen mit einem Klick, Start- und Bild-Einstellungen, Updates, die der Launcher selbst holt (er fragt vorher und zeigt die Änderungen, prüft SHA-256, behält die **„Vorherige Version“**), und Installation mit einem Klick samt Laufzeitdateien (D3D12 Agility SDK, DLSS, Streamline, FSR, SDL3). Spielstände, Shader-Cache, Laufzeitdateien, Steuerung und Einstellungen bleiben bei jedem Update erhalten.

VODKA kommt von GitHub (skuza-oss/vodka, Spiegel auf GTA HUB). Lief VODKAs eigener Launcher schon einmal, nutzt dieser Launcher denselben Spielstand- und Shader-Cache-Ordner; beim Umstieg gelten VODKAs Spielstände, die eigenen werden vorher gesichert. Unter **Mods** lassen sich optionale Mods einzeln installieren, aktualisieren und an- oder ausschalten (zurzeit der Protagonist Swap Mod – jede Story-Figur statt Lucia oder Jason spielen – und der Modmee Character Editor auf VISE, F5 im Spiel; die beiden schließen sich gegenseitig aus); ohne deinen Klick wird nichts installiert. Vor jedem Spielstart und jeder Mod-Änderung sichert der Launcher alle Spielstände (Pfade → Spielstand-Sicherungen). Alle Bild-Einstellungen von VODKA – auch DLSS 5 (die nötige Datei lädt der Launcher, geprüft per SHA-256) und Raytracing – stehen in VODKAs eigener settings.ini, dieselbe wie im Spiel unter F10; die Steuerung ist VODKAs eigene (F10 → Steuerung). LarpCity unterstützt der Launcher seit 1.15 nicht mehr; ein alter LarpCity-Ordner liefert nur noch Spielordner und Spielstände für den Umstieg.

**Keine Spieldateien enthalten**: du brauchst deine eigene, legal erworbene Kopie.

Start: `LQID-VI-Launcher.exe` aus den [Releases](../../releases/latest) laden, unter **Pfade** das Spiel wählen, unter **VODKA installieren** auf **Prüfen & reparieren** klicken, dann **SPIELEN**.
