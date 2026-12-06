## LQID VI Launcher 1.7.0 – CNF instead of foxhound

- **CNF (larp) replaces foxhound.** The project switch shows DARNER · CNF. CNF comes as a ready-made package from git.gtahub.st/recklessfish/CNF-Larp: the launcher downloads larp.zip, checks its SHA-256 against the release notes, unpacks it to `C:\Dev\CNF\current`, runs `configure.cmd` once (game folder, size, DLSS/Streamline/FSR, driver setting) and starts `series-x.cmd` or `series-s.cmd`.
- **Updates for CNF:** a newer release is offered on the Updates page; saves (`data\`), shader cache, DLSS/Streamline/FSR files, `game-dir.txt` and `bindings.ini` move over, and your values in `options.ini` are kept. The version before stays in `previous` – "Previous version" switches back.
- **Settings for CNF:** console profile (Series X/S) and intro video; DLSS/FSR, frame generation and Reflex are set in the game with F10.
- **Darner fixed:** Darner renamed its starter – the script with `-Exe`/`-Preload` is now `scripts\build-darner.ps1` (`play-nvidia.ps1` became a one-click starter). The launcher uses it and builds `release`.
- foxhound removed.

**Deutsch:** CNF (larp) ersetzt foxhound (Umschalter DARNER · CNF): Paket von GTA HUB mit Prüfsumme, Einrichten über configure.cmd, Start als Series X/S, Updates mit Übernahme von Spielständen, Cache, DLSS/FSR-Dateien und options.ini-Werten, „Vorherige Version“. Darner startet wieder (neues Startskript build-darner.ps1).
