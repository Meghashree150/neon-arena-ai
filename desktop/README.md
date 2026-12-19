# NeonX Desktop

NeonX is a native Windows game. Open **NeonX.exe** to play. It runs offline and uses the Windows .NET Framework.

## Controls

- WASD or arrow keys move.
- Shift activates a dash.
- Space starts, pauses or resumes.
- Collect cyan cores. Gold shields absorb one hit and purple magnets attract nearby cores.

Choose Core Rush, Survival or Time Trial and set the rival difficulty in the side panel. Scores and totals are saved locally in the current Windows user's application data folder.

## Build

Run `powershell -NoProfile -File .\build.ps1` from this folder on Windows with .NET Framework 4.x installed. The script compiles `NeonX.cs` and creates the application icon and executable.
