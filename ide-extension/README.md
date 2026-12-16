# Antigravity IDE & VS Code — ASCII Wallpapers Extension

Layer 1 of the Hybrid architecture. Works out-of-the-box in both **Antigravity IDE** and **Visual Studio Code** (`v1.90+`) with **zero modification** to IDE installation files.

## Features
- **Sidebar Theme Studio**: Live animated ASCII preview of all 110 themes inside Antigravity IDE's Activity Bar.
- **Instant IDE Color Theming**: Automatically applies matching `workbench.colorCustomizations` to Editor, Sidebar, Activity Bar, Title Bar, Status Bar, Panel, and Terminal while keeping IntelliSense/Hover popups crisp and opaque.
- **Command Palette & Status Bar**: Click the Status Bar item or press `Ctrl+Alt+Shift+W` (`Cmd+Alt+Shift+W` on macOS) to search and switch all 110 themes.
- **Live Canvas Synergy**: Enable **Translucent colors** when paired with the optional Live Canvas Workbench Engine (`../ide/manage-ide-wallpapers.cjs`).

## Quick Load in Antigravity IDE or VS Code
1. Open the `ide-extension` folder in **Antigravity IDE** or **Visual Studio Code** and press `F5` (Extension Development Host), **or**
2. Package into a `.vsix` file (copy `../wallpaper-scenes.js` and `../shared/themes-catalog.js` into `media/` first if building a standalone `.vsix`, then run `npx @vscode/vsce package`), and install via **Extensions → Install from VSIX...**.
