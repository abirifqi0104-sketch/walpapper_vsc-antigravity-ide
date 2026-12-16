# ASCII Wallpapers for Antigravity IDE, VS Code & Antigravity App

Live, animated ASCII backgrounds and adaptive theming for **[Antigravity IDE](https://antigravity.google)**, **Visual Studio Code (VS Code / VS Code Insiders)**, and the **Antigravity Desktop App**, drawn entirely in text characters. Includes **110 themes**, local image/video upload with automatic palette extraction, code-first readability controls, and zero telemetry — nothing leaves your machine.

- **Repository**: [`abirifqi0104-sketch/walpapper_vsc-antigravity-ide`](https://github.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide)
- **Engineering Spec (PRD, Architecture, UI/UX & Cybersecurity Threat Model)**: [`docs/IDE_ENGINEERING_SPEC.md`](docs/IDE_ENGINEERING_SPEC.md)
- **[Watch the theme demo →](https://mix4o445.github.io/antigravity-ascii-wallpapers/)**

![Jellyfish theme with the picker open](assets/picker.jpg)

> Unofficial community project extending [`erlttt0/antigravity-ascii-wallpapers`](https://github.com/erlttt0/antigravity-ascii-wallpapers) with full **Antigravity IDE & Visual Studio Code** Hybrid Extension + Live Canvas Workbench support. Not affiliated with or endorsed by Google or Microsoft.

## Quick Start for Antigravity IDE & Visual Studio Code (VS Code)

Clone this repository:
```bash
git clone https://github.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide.git
cd walpapper_vsc-antigravity-ide
```

### Option A — Layer 1: IDE Extension (Zero Core-File Changes — Antigravity IDE & VS Code)
- Adds a **Sidebar Theme Studio** with live animated ASCII previews, Status Bar switcher, Command Palette (`Ctrl+Alt+Shift+W`), and automatic `workbench.colorCustomizations` across all 110 themes while keeping IntelliSense/Hover popups opaque.
- Open [`ide-extension/`](ide-extension/) in **Antigravity IDE** or **VS Code** and press `F5`, or package as `.vsix` (see [`ide-extension/README.md`](ide-extension/README.md)).

### Option B — Layer 2: Live Canvas Workbench Engine (Animated ASCII Behind Monaco Editor)
Renders all 110 live animated ASCII scenes (plus local custom image/video uploads — PNG/JPEG/WebP/GIF in VS Code & Antigravity IDE; MP4/WebM in Antigravity IDE) behind Monaco Editor and IDE panels, with **Readability Scrim** (`0%–92%`), **Calm Editor Zone**, floating Theme Picker (`Ctrl+Alt+W`), and Settings Modal (`Alt+Shift+S`). 100% compliant with strict **CSP** and **Trusted Types** (`require-trusted-types-for 'script'`).

**Windows (PowerShell):**
```powershell
# Close Antigravity IDE / VS Code first, then verify all detected IDEs
node .\ide\manage-ide-wallpapers.cjs verify --target all

# Install to Antigravity IDE only
.\ide\install-ide.ps1 -Action install -Target antigravity

# Install to Visual Studio Code (VS Code) only
.\ide\install-ide.ps1 -Action install -Target vscode

# Install to BOTH Antigravity IDE and VS Code at once
.\ide\install-ide.ps1 -Action install -Target all

# Optional: also enable on Antigravity IDE's Jetski Agent view
.\ide\install-ide.ps1 -Action install -Target antigravity -IncludeAgent

# Cleanly restore original files anytime (antigravity | vscode | vscode-insiders | all)
.\ide\install-ide.ps1 -Action uninstall -Target all
```

**macOS / Linux:**
```bash
./ide/install-ide.sh verify --target all
./ide/install-ide.sh install --target vscode
./ide/install-ide.sh install --target antigravity
./ide/install-ide.sh install --target all
./ide/install-ide.sh uninstall --target all
```

### Run Automated Functional & Security Tests
```bash
node tests/ide-wallpapers.test.cjs
node tests/manage-wallpapers.test.cjs
```

## Features

- **110 live themes**: 29 light and 81 dark, including **Your background** (upload your own PNG, JPEG, WebP, GIF, MP4 or WebM, shown as live coloured ASCII or a dimmed picture with app colours extracted automatically). The original set (Cloud Drift, Aurora, Honu Lagoon, Koi Pond, Jellyfish, Paper Boats, Sakura, Fireflies, Moonlit, Ember Dunes, Night Rain, Snowfall, Sky Lanterns, Windy Meadow, Spiral Galaxy, Bamboo Grove, Digital Rain, Morning Tide, Autumn Leaves, Alpine Dawn, Retro Sunset, Lava Lamp, Starry Catnap, Supercell, Black Smokers, Candlelight, Neon Alley, Black Hole, Volcano, Swirling Night, Radar Scope, Ice Giant, Kelp Forest, Signal Glitch, Peacock Feathers, Blueprint, Stained Glass, Ink Wash, Ice Cave, Hot Air Balloons, Coral Reef, Pop Art, Paper Cranes, Matcha, Desert Oasis, Lavender Fields, Windmills, Island Palms, Moire, Zen Garden, Winter Cabin, Christmas Eve and Santa's Sleigh) plus the 56 Extras themes, including the whole Solar System, illustrated scenes, quiet Minimal & Glass themes and two audio-reactive equalizers: Cyber Synthwave, Emerald Matrix, Biolum Waves, Midnight Torii, Hyper Plasma, Frozen Crystal, Ember Hearth, Deep Nebula, Matcha Steam, Tunnel Warp, Obsidian Peaks, Tokyo Rain, Dark Cherry, Velvet Black, Neon Equalizer, Forest Pulse EQ, Acrylic Glass, Velvet Midnight, Smoked Gold, Midnight Sage, Velvet Rose, Espresso Cream, Nord Frost, Copper Dusk, Kyoto Washi, Lilac Haze, Electric Cobalt, Stormy Lighthouse, Orbital Horizon, Pine Campfire, Abyssal Whale, Midnight Express, Floating Islands, Moonlit Pagoda, Manta Reef, Red Arch Bridge, Blade Runner 2049, Sunset Windmills, Winter Cabin, Deep Submarine, Velvet Emerald, Red Code, Solar Corona, Cyber Hex Grid, Ivory Minimal, Weeping Sunset, Full Solar System, Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune and Antigravity Core.
- **Sidebar picker**: themes open in a panel docked to the right, with live previews, names, Shuffle and **All / Dark / Light / Minimal** tabs. Themes are grouped into collapsible sections (Scenes, Solar System, Sea & Ocean, Nature, Space & Sci-Fi, Abstract & EQ, Minimal & Glass), and search matches names and tags, so `planet`, `glass`, `audio` or `japan` all work. Arrow keys move through the grid.
- **Whole-app theming (or wallpaper-only)**: the sidebar, side panel, menus, composer, outer title bar and Windows caption buttons are recolored to match each scene, or uncheck **Settings → Theme app** to keep Antigravity's stock UI chrome.
- **Animated model intelligence slider**: replaces the composer model picker with a magnetic, spring-snapping effort slider (`Light` → `Medium` → `High` → `Extra High` → `Ultra`) featuring streaming sparkles, a confetti burst, and a radial ASCII shockwave in the background on max effort. Matches your active wallpaper theme and Antigravity's font automatically, and can be toggled under **Settings → Model slider**.
- **Three ways to open or switch**: click **Themes** in the top right, press **Ctrl+Alt+W** (or **Cmd+Option+W** on macOS), or type `/theme` in the composer (including direct commands like `/theme catnap`, `/theme random` or `/theme off`).
- **Controls**: Pause freezes the animation, Settings sets intensity, glyph style (**ASCII**, **Braille**, **Blocks**, **Katakana**) and grid density (**Fine**, **Normal**, **Chunky**), and Off restores the stock look instantly.
- **Reacts to your agents & slider**: the scene speeds up and brightens while agents are running, with scene-specific touches (Catnap's ear twitches and tail swishes, Digital Rain adds streams, Aurora flares, Koi and Fireflies liven up). When an agent finishes (or when you select max effort on the slider), a ripple spreads out from the composer. If the window was hidden at the time, the ripple plays when you come back. Turn agent reactivity off under **Settings → React to agents**.
- **Conversation dial**: when the sidebar is hidden, hover the left edge of the window and your recent conversations fan out along a dial at your cursor. A needle follows the one you point at, nearby titles come into focus, the knob on the edge starts a new chat, scrolling pages through older ones, and **Recent / Oldest / A–Z** under the list changes the order (it remembers your choice). It uses your theme's colours and can be turned off in the settings panel.
- **One settings window (Alt+Shift+S)**: every option lives in a single window styled like Antigravity's own Settings, with search and pages for Wallpaper, Your background, Appearance, Conversations, Models & quota, Glass & audio and Updates. Open it with **Alt+Shift+S**, the **Settings** button in Themes, or **Settings** under the conversation dial. It covers custom image/video uploads (ASCII or Picture with dim slider and automatic palette extraction), the clean start screen, hiding the Antigravity logo on new chats, chat width (**Normal / Wide / Full**, or cycle with **Alt+Shift+W**), background fade, chat text size, Acrylic Glass tint, equalizer sensitivity and silence delay, and the dial and its order.
- **Clean start screen (Alt+Shift+C)**: hides the greeting, starter suggestions and project bar on new chats, keeping the logo and composer where they are.
- **Acrylic Glass and audio-reactive equalizers (Windows)**: the Acrylic Glass theme, featured at the top of the Themes picker, makes Antigravity see-through so your desktop shows behind it as Windows 11 acrylic glass (pick its tint under **Settings → Glass & audio**), and the equalizer themes move with whatever is playing on your PC. Both use a tiny helper that Antigravity compiles on first use with the C# compiler built into Windows, so no executables are downloaded.
- **Model quota on screen**: the title bar shows your remaining model quota. When the title bar is crowded (for example with many side-panel tabs) it shrinks to just the rings, and Themes to its icon. Click it to see every model group with its percentage and time until reset. It refreshes every minute and after each agent finishes. Turn it off under **Settings → Show quota**.
- **Automatic mod updates**: checks [`version.json`](version.json) on startup and every 6 hours, syntax-verifies new releases in the background, and shows an **Update & Restart** banner inside **Themes** (or applies cleanly when you quit Antigravity). Turn it off under **Settings → Auto-update**.
- **Stays out of the way**: the background sits behind your text and the composer stays fully interactive. Rendering pauses while the window is hidden, runs at a steady 30 fps while you are using Antigravity, slows to 10 fps while it is in the background, and never lets a heavy scene take more than about a third of one CPU core. Reduced-motion settings are respected.
- **Private**: your themes, prompts, and conversations never leave your machine. The conversation dial reads titles from Antigravity's own sidebar or its local `~/.gemini/antigravity` folder, and the equalizers only listen to your PC's audio output while an equalizer theme is active, on your machine. The quota meter only asks Antigravity's own local server (`127.0.0.1`), and the only external request is checking `raw.githubusercontent.com` for mod updates when **Settings → Auto-update** is enabled. Your preferences are saved locally in `%APPDATA%\Antigravity\ascii-wallpapers-preferences.json` on Windows, `~/Library/Application Support/Antigravity/ascii-wallpapers-preferences.json` on macOS, or `~/.config/Antigravity/ascii-wallpapers-preferences.json` on Linux.

| | | |
|---|---|---|
| ![Aurora](assets/aurora.jpg) | ![Ember Dunes](assets/dunes.jpg) | ![Koi Pond](assets/koi.jpg) |
| ![Sakura](assets/sakura.jpg) | ![Night Rain](assets/rain.jpg) | ![Retro Sunset](assets/retro.jpg) |

## Requirements

- Linux, macOS, or Windows, with Antigravity installed in a default location (`/opt/Antigravity` or `/usr/share/antigravity` on Linux, `/Applications/Antigravity.app` on macOS, `%LOCALAPPDATA%\Programs\antigravity` or `%ProgramFiles%\Antigravity` on Windows), or passed as an argument / `ANTIGRAVITY_APP_PATH`.
- [Node.js](https://nodejs.org) 18 or newer.

Signed macOS builds of Antigravity cannot use this mod. Replacing an archive inside the signed app breaks macOS signature verification. If an earlier install caused a “damaged” warning, follow [Uninstall](#uninstall) below.

Versions **2.29.0** and **2.28.2** were inspected by hand. Other versions are checked automatically before anything is changed (see [Safety checks](#safety-checks)), and the installer refuses any build that fails them.

## Install (Antigravity Desktop App)

### Quick install (recommended)

Close Antigravity completely, then run one command in Terminal (macOS / Linux) or PowerShell (Windows):

**Linux (also works with unsigned macOS builds):**
```bash
curl -fsSL https://raw.githubusercontent.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide/main/install.sh | bash
```
*(Automatically retries with `sudo` if `/Applications` or `/opt` requires administrator privileges.)*

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide/main/install.ps1 | iex
```

Reopen Antigravity and click **Themes** (or press **Cmd+Option+W** / **Ctrl+Alt+W**).

Other one-liner commands on macOS & Linux:
```bash
# Check status without changing anything
curl -fsSL https://raw.githubusercontent.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide/main/install.sh | bash -s -- status

# Dry-run archive rebuild verification
curl -fsSL https://raw.githubusercontent.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide/main/install.sh | bash -s -- verify

# Install to a custom Antigravity path
curl -fsSL https://raw.githubusercontent.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide/main/install.sh | bash -s -- install /path/to/Antigravity.app
```

### Manual install (from local clone or ZIP)

1. Download this repository (**Code → Download ZIP**) and extract it.
2. Close Antigravity completely.
3. Open Terminal (Linux or macOS) or PowerShell (Windows) in the extracted folder and run:

   **Linux / macOS:**
   ```bash
   ./install.sh
   # or directly:
   node manage-wallpapers.cjs install
   ```
   *(If installed in `/opt` or a protected `/Applications` directory, prefix with `sudo` when running `node` directly)*

   **Windows:**
   ```powershell
   .\install.ps1
   # or directly:
   node .\manage-wallpapers.cjs install
   ```

   *(Optional)* If Antigravity is installed in a non-standard location, pass the path directly:
   ```bash
   node manage-wallpapers.cjs install /path/to/Antigravity.app
   ```

4. Reopen Antigravity and click **Themes**.

To check that the archive rebuild works without changing anything, run `node manage-wallpapers.cjs verify` first. `node manage-wallpapers.cjs status` shows the detected app version, whether wallpapers are installed, and whether the build can be patched.

## Coming from the Antigravity Extras pack

The Extras pack is now part of this mod. Close Antigravity and run the normal install command: the installer notices the old Extras patch on top of an earlier install, starts again from its verified backup, and installs everything together. Afterwards you can delete the leftovers of the old pack: `app.asar.clean-start.backup` next to `app.asar`, and the `%APPDATA%\Antigravity\agy-extras` folder.

## After an Antigravity update

Updates replace the app archive, which removes the wallpapers. Close Antigravity and re-run the install command:

```bash
curl -fsSL https://raw.githubusercontent.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide/main/install.sh | bash
```

Or turn on **Auto-reinstall after Antigravity updates** in **Settings (`Alt+Shift+S`) → Updates** (off by default) to have a lightweight background check detect app updates and reinstall automatically once Antigravity closes.

The installer detects the new build, runs the safety checks, and keeps the old build's backup next to the new one as `app.asar.ascii-wallpapers.backup.<old version>-<timestamp>`. You can delete that file once the new version works.

## Uninstall

Close Antigravity completely, then run:

**macOS & Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide/main/install.sh | bash -s -- uninstall
```

**Windows (PowerShell):**
```powershell
$env:ASCII_WALLPAPERS_ACTION = "uninstall"; irm https://raw.githubusercontent.com/abirifqi0104-sketch/walpapper_vsc-antigravity-ide/main/install.ps1 | iex
```

Or from a local folder: `node manage-wallpapers.cjs restore` (`uninstall` is an alias for `restore`). The original archive is kept next to the app as `app.asar.ascii-wallpapers.backup`. Restore checks hashes first and refuses to overwrite a newer app version.

On signed macOS builds, uninstall also removes the wallpaper backup and receipt files from the app bundle and verifies the restored code signature. If the backup is missing or verification fails, replace the app with a [fresh download from Google](https://antigravity.google/download).

## Safety checks

Before patching a build that wasn't inspected by hand, the installer requires all of the following and changes nothing if any fails:

- `package.json` names the app as Antigravity, with `dist/main.js` as its entry point.
- `dist/preload.js` and `dist/main.js` are packed in the archive and don't already contain the mod.
- The patched `dist/preload.js` and `dist/main.js` compile. This catches syntax or name clashes with the new app code. So does `dist/utils.js` when the Acrylic Glass window hook is applied.
- Electron's `EnableEmbeddedAsarIntegrityValidation` fuse is off. On macOS an unreadable fuse blocks installation; on Linux and Windows it produces a warning. If the fuse is on, an edited archive would stop the app from launching.

It also prints a note if an optional hook is missing. In that case only that feature stops working: saved preferences, title bar colors, agent reactivity, or the see-through Acrylic Glass window.

## How it works

The installer appends the wallpaper scripts to Antigravity's `dist/preload.js` and `dist/main.js` inside `app.asar`, makes the window start transparent in `dist/utils.js` (needed by Acrylic Glass), rebuilds the archive, and updates every integrity hash. It then re-verifies every packed file before replacing the archive. It runs through the app's existing isolated preload: Node integration and context isolation stay as shipped.

Agent reactivity uses the running-agent count that Antigravity already sends from the page to the main process for its tray menu (`agent:update-active-count`). The preload watches that call as it passes through. Apart from the conversation titles shown in the dial, it doesn't read the page or your conversations.

| File | Purpose |
|---|---|
| `wallpaper-scenes.js` | The 110 scene renderers (including custom image/video ASCII) |
| `ascii-wallpapers.js` | Theme definitions, picker UI, topbar/sidebar theming and quota bar |
| `model-slider.js` | Animated Shadow DOM model intelligence slider, plus the Extras: settings panel, clean start, conversation dial, acrylic and equalizer bridge, and the wallpaper frame budget |
| `wallpapers-main.js` | Saves preferences, handles `version.json` auto-updates, and runs the Extras' main-process side (acrylic glass, equalizer audio, conversation list) |
| `manage-wallpapers.cjs` | Install, verify, status and restore (Antigravity Desktop App) |
| `shared/themes-catalog.js` | Shared 110-theme catalog, categories, tags, media validator & IDE color mapper |
| `ide/ide-wallpapers-runtime.js` | Trusted-Types & strict-CSP-compliant live canvas runtime for Antigravity IDE |
| `ide/manage-ide-wallpapers.cjs` | Safe CLI installer (`install`, `verify`, `status`, `restore`/`uninstall`) for Antigravity IDE |
| `ide-extension/` | Standalone Antigravity IDE Extension (Sidebar Theme Studio, Status Bar, Command Palette, `workbench.colorCustomizations`) |
| `docs/IDE_ENGINEERING_SPEC.md` | Full PRD, Hybrid System Architecture, UI/UX Readability Spec & Cybersecurity Threat Model |
| `version.json` | Current mod version and release notes for auto-updates |

## Antigravity IDE Support (Hybrid Architecture)

This repository also supports **Antigravity IDE** (`v1.107.0+`) via a two-layer hybrid architecture engineered for code readability and strict Trusted Types / CSP compliance (see [`docs/IDE_ENGINEERING_SPEC.md`](docs/IDE_ENGINEERING_SPEC.md)):

### Layer 1: Antigravity IDE Extension (`ide-extension/`, zero core-file changes)
- Provides a **Sidebar Theme Studio** with live animated ASCII previews, Status Bar switcher, Command Palette (`Ctrl+Alt+Shift+W`), and instant `workbench.colorCustomizations` across all 110 themes while keeping IntelliSense/hover popups crisp and opaque.
- Open `ide-extension/` in Antigravity IDE and press `F5`, or package as `.vsix` (see [`ide-extension/README.md`](ide-extension/README.md)).

### Layer 2: Live Canvas Workbench Engine (`ide/`, optional)
Renders all 110 live animated ASCII scenes (plus local PNG/JPEG/WebP/GIF/MP4/WebM uploads with auto palette extraction) directly behind Monaco Editor and IDE panels, with a configurable **Readability Scrim** (`Alt+Shift+S`) and floating **Theme Picker** (`Ctrl+Alt+W`):

```powershell
# Windows (PowerShell) — dry-run verify, install, and restore
node .\ide\manage-ide-wallpapers.cjs status
node .\ide\manage-ide-wallpapers.cjs verify
.\ide\install-ide.ps1 -Action install
# Optional: also enable on the Jetski Agent view
.\ide\install-ide.ps1 -Action install -IncludeAgent
# Cleanly restore original files
.\ide\install-ide.ps1 -Action uninstall
```

```bash
# macOS / Linux
./ide/install-ide.sh verify
./ide/install-ide.sh install
./ide/install-ide.sh uninstall
```

Run the automated functional & security test suites:
```bash
node tests/manage-wallpapers.test.cjs
node tests/ide-wallpapers.test.cjs
```

## Contributors

- **[NoelDeinhammer](https://github.com/NoelDeinhammer)** (`SplxtSmly.`) — Contributed 50+ new backgrounds and theme categorization (including audio-reactive Equalizer, Acrylic Glass transparent theme, and Solar System themes), plus the `Alt+Shift+S` Settings panel with chat width, clean start screen, chat background fade, chat text size, Acrylic color tinting, and the left-edge hover conversation dial.

## License

MIT. See [LICENSE](LICENSE).
