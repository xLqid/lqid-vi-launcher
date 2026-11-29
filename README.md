# LQID VI Launcher

A free Windows launcher for [VIctory-NVIDIA](https://github.com/trustno1-coder/VIctory-NVIDIA): one click to play, every F1 setting in one place, Victory updates with rollback, shader preload with a progress bar, and a one-click Victory installer.

**[⬇ Download the latest release](../../releases/latest)** – a single portable `LQID-VI-Launcher.exe`, nothing to install.

![Play](docs/play.png)

> **No game files are included.** This launcher only starts and manages VIctory-NVIDIA. You need your own legally obtained copy of the game.

## Features

- **Play** – starts Victory with your settings; status of GPU scheduling, DLSS files, build and game at a glance; a live console.
- **Shader preload with progress** – percentage, steps and remaining work instead of a wall of text. Runs only when needed (a new shader translator or graphics driver), or always/never.
- **Settings** – every option of Victory's F1 menu (DLSS, frame generation 2×–6×, resolution, mouse & keyboard, image quality, advanced switches), saved to the same file the F1 menu uses.
- **Victory updates** – checked on start and every 30 minutes, installed and rebuilt with one click.
  - **Previous version** – an update runs worse? Go back to the build before it with one click.
  - **Skip** – skip an update until a newer one comes out.
  - **Update sources** – the original repository, or the best fork if the original is ever offline (ranked automatically, with a warning before third-party code is built).
- **Rebuilds by itself** – if Victory's code is newer than the program, it is rebuilt before the game starts.
- **Install Victory** – sets up everything on a new PC: Git, Visual Studio Build Tools, Rust, Victory, NVIDIA DLSS & Frame Generation, and the build. Steps that are already done are skipped.
- **Launcher updates** – the launcher checks this repository for new releases and updates itself after asking.
- **Deutsch / English**, remembers its window size and position, your own banner picture.

| Preload | Settings |
|---|---|
| ![Preload](docs/preload.png) | ![Settings](docs/settings.png) |
| **Updates** | **Install Victory** |
| ![Updates](docs/updates.png) | ![Install](docs/install.png) |

## Getting started

1. Download `LQID-VI-Launcher.exe` from the [releases](../../releases/latest).
2. Put it anywhere – ideally in your Victory folder, then it finds Victory by itself.
3. No Victory yet? Open **Install Victory** and click **Install**.
4. Under **Paths**, pick your Victory folder and your game executable (`game_scarlett_master.exe`).
5. Click **PLAY**.

Requirements: Windows 10/11, an NVIDIA RTX card for DLSS (RTX 40/50 for frame generation, hardware-accelerated GPU scheduling on).

## Building from source

```bash
npm install
npm start          # run
npm run dist       # build dist/LQID-VI-Launcher.exe
```

## How it changes Victory

The launcher applies one small patch to Victory (`src/patches/`): when you restart from the F1 menu (preload, clear shader cache, the first-start warm-up), the game hands the restart to the launcher instead of opening a PowerShell window of its own. Everything else is Victory as published.

## License

[GPL-3.0](LICENSE), like VIctory-NVIDIA. Free to use, share and change; changed versions you share must stay open source.

This project is not affiliated with Rockstar Games, Take-Two Interactive or the VIctory-NVIDIA authors.

---

### Deutsch

Kostenloser Windows-Launcher für VIctory-NVIDIA: Spielen mit einem Klick, alle F1-Einstellungen, Victory-Updates mit **„Vorherige Version“** und **„Überspringen“**, Shader-Preload mit Fortschrittsbalken, automatisches Neubauen und Victory-Installation mit einem Klick. Der Launcher aktualisiert sich selbst über dieses Repository.

**Keine Spieldateien enthalten** – du brauchst deine eigene, legal erworbene Kopie.

Start: `LQID-VI-Launcher.exe` aus den [Releases](../../releases/latest) laden, am besten in den Victory-Ordner legen, unter **Pfade** Victory-Ordner und Spiel wählen, **SPIELEN**.
