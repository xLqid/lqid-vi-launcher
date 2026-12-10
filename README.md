# LQID VI Launcher

A free Windows launcher for [LarpCity](https://git.larpcity.xyz/larpcity/larp): one click to play, the start settings in one place, automatic LarpCity updates with a one-click way back, and a one-click installer.

**[⬇ Download the latest release](../../releases/latest)** – a single portable `LQID-VI-Launcher.exe`, nothing to install.

![Play](docs/play.png)

> **No game files are included.** This launcher only downloads, starts and manages LarpCity. You need your own legally obtained copy of the game.

## Features

- **Play** – starts LarpCity (Series X or Series S profile) with your settings; GPU scheduling, DLSS files, install and game at a glance; a live console.
- **Settings** – keyboard driving (W = gas, S = brake/reverse), console profile, frame rate, borderless fullscreen, intro video. DLSS/FSR, frame generation and Reflex stay in the game's own F10 menu.
- **Updates** – checked on start and every 30 minutes. Only the NVIDIA Windows releases are used, and every download is checked against the release's SHA-256.
  - **Automatic** – new versions install by themselves while the game is closed (can be turned off).
  - **Pre-releases** – optional: release candidates and test builds too.
  - **Your stuff stays** – saves, shader cache, game folder, `controls.ini` and your `options.ini` values move along with every update.
  - **Previous version** – an update runs worse? Go back to the one before with one click.
  - **Official source** – releases come from [git.larpcity.xyz](https://git.larpcity.xyz/larpcity/larp/releases), the project's own server. If it cannot be reached, the launcher falls back to the old GitHub repository and then the read-only copy on GTA HUB (both may lag behind).
- **Install LarpCity** – downloads the package, sets the game folder and, on NVIDIA, the driver shader heap (`larp.exe nv-profile`, once, asks for admin). Or install from a zip you downloaded yourself.
- **Launcher updates** – the launcher checks this repository for new releases and updates itself after asking.
- **Deutsch / English**, remembers its window size and position, your own banner picture.

| Settings | Updates |
|---|---|
| ![Settings](docs/settings.png) | ![Updates](docs/updates.png) |
| **Install LarpCity** | |
| ![Install](docs/install.png) | |

## Getting started

1. Download `LQID-VI-Launcher.exe` from the [releases](../../releases/latest).
2. Under **Paths**, pick your game executable (`game_scarlett_master.exe`).
3. Open **Install LarpCity** and click **Install** (default folder `C:\Dev\larp`).
4. Click **PLAY**. The very first start builds all shaders once, which takes a while.

Requirements: Windows 10/11, an NVIDIA RTX card (RTX 40/50 for frame generation, hardware-accelerated GPU scheduling on).

## Building from source

```bash
npm install
npm start          # run
npm run dist       # build dist/LQID-VI-Launcher.exe
```

## License

[GPL-3.0](LICENSE). Free to use, share and change; changed versions you share must stay open source.

This project is not affiliated with Rockstar Games, Take-Two Interactive or the LarpCity authors.

---

### Deutsch

Kostenloser Windows-Launcher für **LarpCity**: Spielen mit einem Klick, Start-Einstellungen (Fahren mit W/S, Series X/S, Bildrate, randloses Vollbild), automatische LarpCity-Updates mit SHA-256-Prüfung und **„Vorherige Version“**, Installation mit einem Klick. Spielstände, Shader-Cache und Einstellungen bleiben bei jedem Update erhalten. Die Updates kommen von git.larpcity.xyz, dem eigenen Server des Projekts; GitHub und die GTA-HUB-Kopie sind nur Ausweich-Quellen. Der Launcher aktualisiert sich selbst über dieses Repository.

**Keine Spieldateien enthalten** – du brauchst deine eigene, legal erworbene Kopie.

Start: `LQID-VI-Launcher.exe` aus den [Releases](../../releases/latest) laden, unter **Pfade** das Spiel wählen, unter **LarpCity installieren** auf **Installieren** klicken, dann **SPIELEN**.
