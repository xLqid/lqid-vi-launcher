## LQID VI Launcher 1.2.0 – Mandy

- **Project switch: Mandy or Victory.** New switch in the sidebar. Mandy (ProjectLeonida/mandy, formerly Project Leonida) is the default; Victory stays available with all its features.
- **Everything works for Mandy:** play with live log and preload progress, settings, updates with "previous version", "rebuild", install/repair (Git, C++ tools, Rust, download, NVIDIA DLSS files, build) and the system status.
- **Mandy's own settings.** The settings page shows Mandy's F1 menu (d3d12\leonida-settings.txt): console profile, upscaler, render scale, dynamic resolution, frame generation (Auto/2×–6×), AMD FSR 3, FPS limit, ray tracing, fullscreen, window shape, FPS line, stats panel, Smooth Motion, DLSS model and sharpness, light estimate, fog cap, vignette and advanced switches.
- **Preload shaders for Mandy:** *Standard* (every shader + the pipelines used last, Mandy's default), *Everything* (also every pipeline the game ever created, via `leonida warm`, fewer stutters) or *Off*.
- After an update Mandy is rebuilt; changed runtime code is rebuilt automatically before the next start.

**Deutsch:** Neuer Projekt-Umschalter Mandy/Victory, Mandy ist Standard. Spielen, Einstellungen (Mandys F1-Menü), Updates, Zurück zur vorherigen Version, Installation und Shader-Vorladen („Alles“ = alle je gesehenen Pipelines) funktionieren jetzt für Mandy.
