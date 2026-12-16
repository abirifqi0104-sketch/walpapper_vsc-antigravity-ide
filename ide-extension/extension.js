'use strict';

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const CONFIG_SECTION = 'antigravityAsciiWallpapers';

function loadCatalog(extensionPath) {
  const candidates = [
    path.join(extensionPath, 'media', 'themes-catalog.js'),
    path.resolve(extensionPath, '..', 'shared', 'themes-catalog.js')
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return require(p);
  }
  throw new Error('Could not locate shared/themes-catalog.js');
}

function resolveSharedAsset(extensionPath, mediaName, rootRelativePath) {
  const localMedia = path.join(extensionPath, 'media', mediaName);
  if (fs.existsSync(localMedia)) return localMedia;
  const repoFile = path.resolve(extensionPath, '..', rootRelativePath);
  if (fs.existsSync(repoFile)) return repoFile;
  return null;
}

function getValidatedConfig(vscode, catalog) {
  const cfg = vscode.workspace.getConfiguration(CONFIG_SECTION);
  return {
    ...catalog.validateIdePrefs({
      theme: cfg.get('theme', 'aurora'),
      scrimOpacity: cfg.get('scrimOpacity', 62),
      glyphs: cfg.get('glyphs', 'ascii'),
      scale: cfg.get('scale', 'normal'),
      paused: cfg.get('paused', false)
    }),
    translucentMode: Boolean(cfg.get('translucentMode', false))
  };
}

async function applyThemeColors(vscode, catalog, state) {
  const wbCfg = vscode.workspace.getConfiguration('workbench');
  const existing = wbCfg.get('colorCustomizations') || {};
  const managedKeys = Object.keys(catalog.buildIdeColorCustomizations(catalog.THEMES[0], { translucent: false }));

  if (state.theme === 'off') {
    const cleaned = { ...existing };
    for (const key of managedKeys) delete cleaned[key];
    await wbCfg.update('colorCustomizations', cleaned, vscode.ConfigurationTarget.Global);
    return;
  }

  const theme = catalog.findTheme(state.theme) || catalog.THEMES[0];
  const tokens = catalog.buildIdeColorCustomizations(theme, {
    translucent: state.translucentMode,
    scrimOpacity: state.scrimOpacity
  });
  await wbCfg.update('colorCustomizations', { ...existing, ...tokens }, vscode.ConfigurationTarget.Global);
}

function buildWebviewHtml(webview, extensionPath, vscode) {
  const nonce = crypto.randomBytes(16).toString('hex');
  const scenesPath = resolveSharedAsset(extensionPath, 'wallpaper-scenes.js', 'wallpaper-scenes.js');
  const catalogPath = resolveSharedAsset(extensionPath, 'themes-catalog.js', path.join('shared', 'themes-catalog.js'));
  const scriptPath = path.join(extensionPath, 'media', 'webview.js');

  const scenesUri = scenesPath ? webview.asWebviewUri(vscode.Uri.file(scenesPath)) : '';
  const catalogUri = catalogPath ? webview.asWebviewUri(vscode.Uri.file(catalogPath)) : '';
  const scriptUri = webview.asWebviewUri(vscode.Uri.file(scriptPath));
  const cspSource = webview.cspSource;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${cspSource} data: blob:; media-src ${cspSource} data: blob:; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Antigravity ASCII Theme Studio</title>
  <style nonce="${nonce}">
    * { box-sizing: border-box; }
    body { margin: 0; padding: 10px; font-family: var(--vscode-font-family); font-size: 12px; color: var(--vscode-foreground); background: var(--vscode-sideBar-background); }
    .hero { position: relative; width: 100%; height: 140px; border-radius: 8px; overflow: hidden; border: 1px solid var(--vscode-panel-border); margin-bottom: 10px; }
    .hero canvas { width: 100%; height: 100%; display: block; }
    .hero-badge { position: absolute; left: 8px; bottom: 8px; padding: 3px 8px; border-radius: 999px; background: rgba(0,0,0,.62); color: #fff; font-weight: 600; font-size: 11px; }
    .row { display: flex; gap: 6px; align-items: center; margin-bottom: 8px; flex-wrap: wrap; }
    input[type="search"], select { width: 100%; padding: 5px 8px; border-radius: 5px; border: 1px solid var(--vscode-input-border); background: var(--vscode-input-background); color: var(--vscode-input-foreground); font: inherit; }
    button { padding: 5px 8px; border-radius: 5px; border: 1px solid var(--vscode-button-border, transparent); background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); cursor: pointer; font: 500 11px/1.2 inherit; }
    button.primary { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
    button[aria-pressed="true"] { outline: 1px solid var(--vscode-focusBorder); }
    .card { padding: 8px; border-radius: 6px; border: 1px solid var(--vscode-panel-border); background: var(--vscode-editorWidget-background); margin-bottom: 8px; }
    .label-row { display: flex; justify-content: space-between; font-weight: 600; margin-bottom: 4px; }
    input[type="range"] { width: 100%; }
    .list { display: flex; flex-direction: column; gap: 4px; max-height: 360px; overflow-y: auto; }
    .item { display: flex; justify-content: space-between; align-items: center; width: 100%; text-align: left; padding: 6px 8px; border-radius: 5px; border: 1px solid transparent; background: transparent; color: var(--vscode-foreground); }
    .item:hover { background: var(--vscode-list-hoverBackground); }
    .item[aria-pressed="true"] { background: var(--vscode-list-activeSelectionBackground); color: var(--vscode-list-activeSelectionForeground); border-color: var(--vscode-focusBorder); }
    .swatch { width: 12px; height: 12px; border-radius: 50%; display: inline-block; margin-right: 6px; vertical-align: middle; border: 1px solid rgba(255,255,255,.25); }
    .muted { opacity: 0.72; font-size: 11px; }
  </style>
</head>
<body>
  <div id="app"></div>
  ${scenesUri ? `<script nonce="${nonce}" src="${scenesUri}"></script>` : ''}
  ${catalogUri ? `<script nonce="${nonce}" src="${catalogUri}"></script>` : ''}
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
}

function activate(context) {
  const vscode = require('vscode');
  const catalog = loadCatalog(context.extensionPath);

  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 95);
  statusBar.command = 'antigravityAscii.pickTheme';
  context.subscriptions.push(statusBar);

  let activeWebview = null;

  function refreshStatusBar() {
    const state = getValidatedConfig(vscode, catalog);
    const theme = catalog.findTheme(state.theme);
    statusBar.text = state.theme === 'off' ? '$(sparkle) ASCII: Off' : `$(sparkle) ${theme ? theme.name : state.theme}`;
    statusBar.tooltip = 'Antigravity ASCII Wallpapers — Click to switch theme';
    statusBar.show();
    if (activeWebview) {
      activeWebview.postMessage({ type: 'state', state });
    }
  }

  async function updateSetting(key, value) {
    await vscode.workspace.getConfiguration(CONFIG_SECTION).update(key, value, vscode.ConfigurationTarget.Global);
  }

  async function selectAndApplyTheme(themeId) {
    await updateSetting('theme', themeId);
    const state = getValidatedConfig(vscode, catalog);
    await applyThemeColors(vscode, catalog, state);
    refreshStatusBar();
  }

  // Sidebar Webview Provider
  const provider = {
    resolveWebviewView(webviewView) {
      activeWebview = webviewView.webview;
      const repoRoot = path.resolve(context.extensionPath, '..');
      webviewView.webview.options = {
        enableScripts: true,
        localResourceRoots: [
          vscode.Uri.file(path.join(context.extensionPath, 'media')),
          vscode.Uri.file(repoRoot)
        ]
      };
      webviewView.webview.html = buildWebviewHtml(webviewView.webview, context.extensionPath, vscode);

      webviewView.webview.onDidReceiveMessage(async msg => {
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'ready') {
          webviewView.webview.postMessage({ type: 'state', state: getValidatedConfig(vscode, catalog) });
        } else if (msg.type === 'selectTheme' && typeof msg.theme === 'string') {
          await selectAndApplyTheme(msg.theme);
        } else if (msg.type === 'updateSetting' && typeof msg.key === 'string') {
          const allowed = new Set(['scrimOpacity', 'translucentMode', 'glyphs', 'scale', 'paused']);
          if (!allowed.has(msg.key)) return;
          await updateSetting(msg.key, msg.value);
          const state = getValidatedConfig(vscode, catalog);
          if (msg.key === 'scrimOpacity' || msg.key === 'translucentMode') {
            await applyThemeColors(vscode, catalog, state);
          }
          refreshStatusBar();
        }
      });

      webviewView.onDidDispose(() => {
        if (activeWebview === webviewView.webview) activeWebview = null;
      });
    }
  };

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('antigravityAscii.pickerView', provider)
  );

  // Commands
  context.subscriptions.push(
    vscode.commands.registerCommand('antigravityAscii.pickTheme', async () => {
      const items = [
        { label: '$(circle-slash) Off (Restore default IDE colors)', themeId: 'off', description: 'Reset' },
        ...catalog.THEMES.map(t => ({
          label: t.name,
          description: `${t.light ? 'Light' : 'Dark'} • ${catalog.getCategory(t.id)}`,
          detail: catalog.THEME_TAGS[t.id] || '',
          themeId: t.id
        }))
      ];
      const picked = await vscode.window.showQuickPick(items, {
        placeHolder: 'Search 110 Antigravity ASCII Wallpaper themes...',
        matchOnDescription: true,
        matchOnDetail: true
      });
      if (picked) {
        await selectAndApplyTheme(picked.themeId);
      }
    }),

    vscode.commands.registerCommand('antigravityAscii.shuffleTheme', async () => {
      const state = getValidatedConfig(vscode, catalog);
      const pool = catalog.THEMES.filter(t => t.id !== 'custom' && t.id !== state.theme);
      const next = pool[Math.floor(Math.random() * pool.length)];
      if (next) {
        await selectAndApplyTheme(next.id);
        vscode.window.setStatusBarMessage(`ASCII Wallpaper: ${next.name}`, 2500);
      }
    }),

    vscode.commands.registerCommand('antigravityAscii.resetTheme', async () => {
      await selectAndApplyTheme('off');
      vscode.window.setStatusBarMessage('ASCII Wallpapers colors reset to IDE defaults.', 2500);
    }),

    vscode.commands.registerCommand('antigravityAscii.toggleTranslucent', async () => {
      const state = getValidatedConfig(vscode, catalog);
      await updateSetting('translucentMode', !state.translucentMode);
      const updated = getValidatedConfig(vscode, catalog);
      await applyThemeColors(vscode, catalog, updated);
      refreshStatusBar();
      vscode.window.setStatusBarMessage(
        `ASCII Wallpapers translucency: ${updated.translucentMode ? 'ON (Live Canvas mode)' : 'OFF (Opaque extension mode)'}`,
        3000
      );
    }),

    vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration(CONFIG_SECTION)) refreshStatusBar();
    })
  );

  refreshStatusBar();
}

function deactivate() {}

module.exports = {
  activate,
  deactivate,
  loadCatalog,
  buildWebviewHtml
};
