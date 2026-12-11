# LQID VI Launcher

A free Windows launcher for two GTA VI PC projects, switchable with one click: [LarpCity](https://git.larpcity.xyz/larpcity/larp) and [VODKA](https://github.com/skuza-oss/vodka). One click to play, the start settings in one place, automatic updates with a one-click way back, and a one-click installer, for each of them.

**[⬇ Download the latest release](../../releases/latest)**: a single portable `LQID-VI-Launcher.exe`, nothing to install.

![Play](docs/play.png)

> **No game files are included.** This launcher only downloads, starts and manages LarpCity and VODKA. You need your own legally obtained copy of the game.

## Features

- **Two projects**: switch between **LarpCity** and **VODKA** in the sidebar. Each has its own folder, settings, update source, previous version and installer; the game is the same. A dot on a project shows that an update is waiting there.
- **Play**: starts the chosen project with your settings; GPU scheduling, DLSS files, install and game at a glance; a live console.
- **Settings**
  - LarpCity: keyboard driving (W = gas, S = brake/reverse), console profile, frame rate, borderless fullscreen, intro video. DLSS/FSR, frame generation and Reflex stay in the game's F10 menu.
  - VODKA: console profile, resolution, ultrawide, performance panel, intro video; plus frame rate, DLSS/FSR and mode (DLAA to Performance), frame generation (2× to 4×), Reflex and Ray Reconstruction, written straight into VODKA's own `settings.ini`, the same file the in-game F10 menu uses.
- **Updates**: checked on start and every 30 minutes, and the launcher fetches them itself. It asks first and shows what changed; every download is checked against the release's SHA-256.
  - **Automatic**: optional, new versions install by themselves while the game is closed.
  - **Pre-releases**: optional, release candidates and test builds too.
  - **Your stuff stays**: saves, shader cache, runtimes, controls, mods and your settings move along with every update.
  - **Previous version**: an update runs worse? Go back to the one before with one click.
  - **Sources**: LarpCity from [git.larpcity.xyz](https://git.larpcity.xyz/larpcity/larp/releases) (the project's own server), falling back to the old GitHub repository and the GTA HUB copy. VODKA from [GitHub](https://github.com/skuza-oss/vodka/releases), falling back to its [GTA HUB mirror](https://git.gtahub.st/skuza/vodka).
- **Install**
  - LarpCity: downloads the package, sets the game folder and, on NVIDIA, the driver shader heap (`larp.exe nv-profile`, once, asks for admin).
  - VODKA: downloads `vodka-win64.zip`, then its runtimes through VODKA's own `get-runtimes.ps1` (D3D12 Agility SDK, DLSS, DLSS Ray Reconstruction, Streamline, FSR, SDL3; pinned SHA-256 and signatures), sets the NVIDIA driver profile (`vodka.exe nvprofile`) and takes over your LarpCity saves if VODKA has none yet (LarpCity's stay untouched).
  - Or install either one from a zip you downloaded yourself.
- **Launcher updates**: the launcher checks this repository for new releases and updates itself after asking.
- **Deutsch / English**, remembers its window size and position, your own banner picture.

| VODKA | Updates |
|---|---|
| ![VODKA](docs/vodka.png) | ![Updates](docs/updates.png) |
| **Settings** | **Install VODKA** |
| ![Settings](docs/settings.png) | ![Install](docs/vodka-install.png) |

## Getting started

1. Download `LQID-VI-Launcher.exe` from the [releases](../../releases/latest).
2. Under **Paths**, pick your game executable (`game_scarlett_master.exe`). VODKA can also use the game folder LarpCity already knows.
3. Pick the project in the sidebar, open **Install LarpCity** or **Install VODKA** and click **Install** (default folders `C:\Dev\larp` and `C:\Dev\vodka`).
4. Click **PLAY**. The very first start builds all shaders once, which takes a while.

Requirements: Windows 10/11, an NVIDIA RTX card (RTX 40/50 for frame generation, hardware-accelerated GPU scheduling on). VODKA supports NVIDIA RTX only and needs a CPU with AVX2.

## Building from source

```bash
npm install
npm start          # run
npm run dist       # build dist/LQID-VI-Launcher.exe
```

## License

[GPL-3.0](LICENSE). Free to use, share and change; changed versions you share must stay open source.

This project is not affiliated with Rockstar Games, Take-Two Interactive, or the LarpCity or VODKA authors.

---

### Deutsch

Kostenloser Windows-Launcher für zwei GTA-VI-PC-Projekte, umschaltbar mit einem Klick: **LarpCity** und **VODKA**. Für beide: Spielen mit einem Klick, Start-Einstellungen, Updates, die der Launcher selbst holt (er fragt vorher und zeigt die Änderungen, prüft SHA-256, behält die **„Vorherige Version“**), und Installation mit einem Klick. Spielstände, Shader-Cache, Laufzeitdateien und Einstellungen bleiben bei jedem Update erhalten.

LarpCity kommt von git.larpcity.xyz (GitHub und die GTA-HUB-Kopie als Ausweich-Quellen), VODKA von GitHub (skuza-oss/vodka, Spiegel auf GTA HUB). Bei VODKA lädt der Launcher auch die Laufzeitdateien (D3D12 Agility SDK, DLSS, Streamline, FSR, SDL3) und übernimmt deine LarpCity-Spielstände, falls VODKA noch keine hat. VODKAs Bild-Einstellungen (Bildrate, DLSS, Frame Generation, Reflex, Ray Reconstruction) stehen in VODKAs eigener settings.ini, dieselbe wie im Spiel unter F10. Der Launcher aktualisiert sich selbst über dieses Repository.

**Keine Spieldateien enthalten**: du brauchst deine eigene, legal erworbene Kopie.

Start: `LQID-VI-Launcher.exe` aus den [Releases](../../releases/latest) laden, unter **Pfade** das Spiel wählen, links das Projekt wählen, unter **LarpCity installieren** bzw. **VODKA installieren** auf **Installieren** klicken, dann **SPIELEN**.
