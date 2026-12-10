## LQID VI Launcher 1.13.1

- **LarpCity now comes from its own server, git.larpcity.xyz** (the project's official home since December 2026). The old GitHub repository and the GTA HUB copy are only used when git.larpcity.xyz cannot be reached. Checksums come from the release notes or the release's SHA256SUMS.txt.
- **Asks again before every LarpCity update** and shows what changed: the release notes of each new version (headlines and points; checksum tables left out) in the dialog and on the Updates page. Install now, Later or Skip. "Automatic updates" is off now; turn it on in Settings if you want updates without asking.
- **Fixed: LarpCity v1.3.0 was not found.** It is one release for NVIDIA, AMD and Linux, and its name ("NVIDIA, AMD and Linux") was filtered out. The launcher now picks releases by tag and file (`larp-…-windows-FULL.zip`), so shared releases count and AMD, Linux and Intel Arc builds stay out.
- `user.ps1` and `user.env` (LarpCity's own launch settings since v1.3.1) move along with every update.

### Deutsch

LarpCity kommt jetzt von git.larpcity.xyz, dem eigenen Server des Projekts; GitHub und die GTA-HUB-Kopie sind nur noch Ausweich-Quellen. Der Launcher fragt wieder vor jedem LarpCity-Update und zeigt die Änderungen der neuen Versionen (im Fenster und auf der Update-Seite). „Updates automatisch“ ist jetzt aus und lässt sich in den Einstellungen wieder einschalten. Behoben: LarpCity v1.3.0 wurde nicht gefunden, weil das gemeinsame Release für NVIDIA, AMD und Linux am Namen aussortiert wurde. `user.ps1` und `user.env` ziehen bei Updates mit um.
