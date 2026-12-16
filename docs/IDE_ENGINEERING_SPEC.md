# Antigravity IDE — ASCII Wallpapers Engineering Specification
> **Version:** 1.0.0-ide  
> **Scope:** Product Requirements (PRD), Hybrid System Architecture, UI/UX Readability Spec, Cybersecurity Threat Model, and Verification Strategy.

---

## 1. Product Requirements Document (PRD)

### 1.1 Background & Problem Statement
`antigravity-ascii-wallpapers` was originally engineered exclusively for the **Antigravity Desktop App**, which packages its renderer inside `resources/app.asar` (`dist/main.js`, `dist/preload.js`, `dist/utils.js`).  
**Antigravity IDE** (`v1.107.0+`) is built on a VS Code / Electron workbench architecture with unpacked assets under `resources/app/out/vs/code/electron-browser/workbench/` (`workbench.html`, `workbench.js`, `workbench-jetski-agent.html`) and enforces strict **Content-Security-Policy (CSP)** and **Trusted Types** (`require-trusted-types-for 'script'`).

Users who code in **Antigravity IDE** need the same 110 animated ASCII wallpapers, custom image/video upload with automatic palette extraction, and cohesive IDE theming — engineered specifically for **code readability**, **zero-regression safety**, and **defense-in-depth security**.

### 1.2 Target Users & Personas
- **Full-Stack & Systems Developers** using Antigravity IDE daily who want expressive ambient backgrounds without sacrificing syntax-highlighting contrast or CPU/battery budget.
- **Security-Conscious Engineers** who require strict CSP compliance, zero telemetry, verifiable local-only execution, and reversible installation.

### 1.3 Functional Requirements
| ID | Requirement | Priority | Delivery Layer |
|---|---|---|---|
| **FR-01** | Support all **110 live ASCII themes** (29 light, 81 dark) across 7 categories (`Scenes`, `Solar System`, `Sea & Ocean`, `Nature`, `Space & Sci-Fi`, `Abstract & EQ`, `Minimal & Glass`) by reusing `wallpaper-scenes.js` directly. | P0 | Shared + Both |
| **FR-02** | **Hybrid Operation**: Work out-of-the-box as a pure Antigravity IDE Extension (`.vsix`) for instant `workbench.colorCustomizations` theming + Sidebar Live Preview Webview, AND optionally activate the **Live Canvas Workbench Engine** to render behind Monaco Editor, Sidebar, Panel, and Agent view. | P0 | Extension + Workbench |
| **FR-03** | **Custom Image/Video Upload** (`PNG`, `JPEG`, `WebP`, `GIF`, `MP4`, `WebM`) supporting both **Coloured ASCII** mode and **Dimmed Picture** mode with automatic HSL palette extraction. | P0 | Workbench + Extension |
| **FR-04** | **Code-First Readability Controls**: Wallpaper Opacity (`10%–100%`), Editor Readability Scrim (`0%–92%`), Surface Scope (`Editor + Workbench`, `Workbench Chrome Only`, `Editor Only`), Glyph Style (`ASCII`, `Braille`, `Blocks`, `Katakana`), and Grid Density (`Fine`, `Normal`, `Chunky`). | P0 | Both |
| **FR-05** | **Native IDE UX**: Command Palette commands, Status Bar theme indicator, Activity Bar Sidebar Picker, plus in-workbench floating Picker (`Ctrl+Alt+W`) and Settings Modal (`Alt+Shift+S`). | P0 | Both |
| **FR-06** | **Safe CLI Lifecycle**: `status`, `verify` (dry-run), `install`, and `restore` / `uninstall` with SHA-256 verified backups, receipt tracking, and atomic file replacement. | P0 | CLI Installer |
| **FR-07** | **Performance & Accessibility**: 30 fps active / 10 fps unfocused / 0 fps hidden, automatic CPU frame budget throttling, and `prefers-reduced-motion` respect. | P0 | Workbench + Webview |

### 1.4 Non-Goals (v1.0)
- No cloud sync, external telemetry, or remote asset downloads.
- No modification of macOS signed bundles where code-signature sealing would break launch.
- No silent bypass or weakening of `workbench.html` Content-Security-Policy headers.

---

## 2. Hybrid System Architecture

```mermaid
flowchart TB
  subgraph Shared["Shared Core (Single Source of Truth)"]
    SC["wallpaper-scenes.js\n(110 Canvas2D Scene Renderers)"]
    TC["shared/themes-catalog.js\n(110 Themes, Categories, Tags, Color Map Generator)"]
  end

  subgraph Ext["Layer 1: Antigravity IDE Extension (ide-extension/)"]
    EX["extension.js\n(Commands, Status Bar, Color Customizations)"]
    WV["Sidebar Webview\n(Live ASCII Preview + Theme Picker + Settings)"]
    EX --> WV
  end

  subgraph WB["Layer 2: Optional Live Canvas Workbench Engine (ide/)"]
    CLI["manage-ide-wallpapers.cjs\n(install / verify / status / restore)"]
    RT["ide-wallpapers-runtime.js\n(Trusted-Types DOM, Scrim, Picker, Custom Media)"]
    HTML["Antigravity IDE workbench.html\n(+ optional workbench-jetski-agent.html)"]
    CLI -->|Atomic + Verified Backup| HTML
    HTML -->|script-src self| RT
    RT --> SC
  end

  SC --> WV
  TC --> EX
  TC --> RT
  EX <-->|Shared Preferences JSON / Settings| RT
```

### 2.1 Repository Layout
```text
antigravity-ascii-wallpapers/
├── shared/
│   └── themes-catalog.js          # UMD catalog: 110 themes, categories, tags, VS Code color mapper
├── ide/
│   ├── ide-wallpapers-runtime.js  # Trusted-Types-safe workbench canvas engine + Picker + Settings
│   ├── manage-ide-wallpapers.cjs  # Safe CLI installer (install, verify, status, restore/uninstall)
│   ├── install-ide.ps1            # Windows PowerShell launcher
│   └── install-ide.sh             # macOS/Linux Bash launcher
├── ide-extension/
│   ├── package.json               # VS Code / Antigravity IDE extension manifest
│   ├── extension.js               # Commands, Status Bar, workbench.colorCustomizations, Webview
│   ├── media/
│   │   ├── icon.svg               # Activity bar icon
│   │   └── webview.js             # Strict CSP + Trusted-Types sidebar picker script
│   └── README.md                  # Extension usage & packaging guide
├── docs/
│   └── IDE_ENGINEERING_SPEC.md    # This document
└── tests/
    ├── manage-wallpapers.test.cjs # Existing Desktop App tests (untouched, must stay green)
    └── ide-wallpapers.test.cjs    # Comprehensive IDE functional + security test suite
```

### 2.2 Preference Synchronization Contract
- **IDE Extension** stores user preferences in VS Code workspace/user settings (`antigravityAsciiWallpapers.*`) and writes a sanitized JSON snapshot to `%APPDATA%\Antigravity IDE\ascii-wallpapers-ide-prefs.json` (Windows), `~/Library/Application Support/Antigravity IDE/ascii-wallpapers-ide-prefs.json` (macOS), or `~/.config/Antigravity IDE/ascii-wallpapers-ide-prefs.json` (Linux).
- **Workbench Runtime** stores active state in `localStorage` (`asciiWallpaperIdePrefs.v1`) and validates every field through a strict schema sanitizer (`validatePrefs`) on read/write.

---

## 3. UI/UX & Readability Design

### 3.1 Code-First Layering Strategy
Code editors fail when animated backgrounds compete with syntax tokens. The IDE runtime uses a deterministic 3-layer stack:
1. **Canvas / Media Backdrop (`z-index: 0`, `pointer-events: none`)**: Fixed full-viewport canvas rendered via `drawAsciiScene` (or dimmed `<img>`/`<video>` in Picture mode).
2. **Readability Scrim (`z-index: 0`, `pointer-events: none`)**: Adaptive translucent tint derived from the active theme's `panel`/`sky` color (`scrimOpacity`, default `62%` for dark themes and `72%` for light themes) so Monaco Editor text maintains strong legibility.
3. **IDE Workbench Surfaces (`z-index: 1+`)**: Selective CSS custom-property translucency on `.monaco-workbench`, `.monaco-editor`, `.monaco-editor-background`, `.part.sidebar`, `.part.panel`, and `.part.activitybar` — keeping popups, IntelliSense menus, hover tooltips, and modals **opaque** for instant visual hierarchy.

### 3.2 Isolation & Accessibility
- **Shadow DOM UI**: The floating Theme Picker (`Ctrl+Alt+W`) and Settings Modal (`Alt+Shift+S`) mount inside a closed/open ShadowRoot (`#agy-ide-ascii-host`) so zero CSS rules leak into Monaco Editor or Antigravity IDE components.
- **Keyboard Navigation**: `Ctrl+Alt+W` (toggle picker), `Alt+Shift+S` (toggle settings), `Escape` (close), `Arrow` keys (navigate grid), `Enter` (apply).
- **Reduced Motion**: Automatically defaults `paused: true` when `prefers-reduced-motion: reduce` is active.

---

## 4. Cybersecurity & Threat Model (STRIDE)

| Threat Category | Attack Vector | Mitigation Implemented |
|---|---|---|
| **XSS / Script Injection (Tampering / Elevation)** | Untrusted theme names, search queries, or filenames injected into DOM via `innerHTML`. | **Zero `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, or `new Function`** across all IDE runtime and webview code. Full compliance with `require-trusted-types-for 'script'`. |
| **CSP Weakening** | Patching `workbench.html` to add `'unsafe-inline'` or remote URLs to `script-src`. | **Zero CSP modification**. Local bundle (`ascii-wallpapers-ide.bundle.js`) is placed in the same directory as `workbench.js` and loaded via `<script src="./ascii-wallpapers-ide.bundle.js"></script>` under existing `script-src 'self'`. Webview uses per-render cryptographic `nonce` (`crypto.randomBytes(16).toString('hex')`). |
| **Arbitrary File Write / Symlink Attack** | Malicious symlink in target directory or `..` path traversal via CLI arguments. | `lstatSync` rejects symlinks for target HTML, backup, receipt, and bundle paths. `resolveIdeRoot` normalizes and validates expected `package.json` + `workbench.html` markers before writing. |
| **Corrupted IDE Installation** | Partial write on crash/lock (`EBUSY`/`EPERM`) or restoring an outdated backup onto a newer IDE version. | **Atomic write** (write temp file + `renameSync`), **SHA-256 hash verification** on both backup and current file before restore, and refusal to overwrite if IDE version/hash diverged. |
| **Malicious / Oversized Media Upload (DoS)** | Uploading SVG with embedded `<script>`, polyglot HTML, or multi-GB file. | Strict MIME allowlist (`image/png`, `image/jpeg`, `image/webp`, `image/gif`, `video/mp4`, `video/webm` — **SVG explicitly blocked**), file size caps (`30 MB` image, `200 MB` video), decoded strictly through Canvas2D / `<video>` blob URLs with `URL.revokeObjectURL` cleanup. |
| **Data Exfiltration / Privacy** | Sending workspace code, filenames, or prompts to external servers. | **Zero network calls** in IDE runtime, extension, and CLI installer. Everything executes 100% locally. |

### 4.1 Transparency on `product.json` Checksums
Antigravity IDE (like VS Code) ships `checksums` in `product.json` to detect modifications to `workbench.html`. When the optional Live Canvas Workbench Engine is installed, the IDE may display a one-time *"Your installation appears to be corrupt"* notification (which can be dismissed via the gear icon → *"Don't Show Again"*). By design, our installer **does not tamper with `product.json` integrity checksums** and instead keeps `restore` / `uninstall` 100% clean and verifiable. Users who want zero file modifications can use **Layer 1 (the `.vsix` Extension)** standalone.

---

## 5. Testing & Verification Plan
1. **Installer Unit & Integration Tests (`tests/ide-wallpapers.test.cjs`)**:
   - Auto-detection of Windows/macOS/Linux Antigravity IDE paths.
   - `status`, `verify`, `install`, idempotent re-install, and `restore`/`uninstall` on synthetic IDE fixtures.
   - Refusal on symlink targets, invalid directories, corrupt receipts, or version-mismatched backups.
2. **Static Security Audit Tests**:
   - Automated AST/regex scan asserting **zero** `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval(`, `new Function(` in `ide/ide-wallpapers-runtime.js` and `ide-extension/media/webview.js`.
   - `vm.Script` syntax compilation verification for the full concatenated workbench bundle (`wallpaper-scenes.js` + `themes-catalog.js` + `ide-wallpapers-runtime.js`).
3. **Theme Catalog & Readability Tests**:
   - All 110 themes have unique IDs, valid `#rrggbb` colors, valid category assignments, and valid VS Code `workbench.colorCustomizations` output.
   - MIME allowlist rejects `image/svg+xml`, `text/html`, `application/javascript` and oversized payloads.
4. **Regression Check**:
   - Existing `tests/manage-wallpapers.test.cjs` continues to pass 100%.
   - Read-only `status` and `verify` dry-run against the local Antigravity IDE installation.
