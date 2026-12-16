'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');

const REPO_ROOT = path.resolve(__dirname, '..');
const catalog = require('../shared/themes-catalog.js');
const ideManager = require('../ide/manage-ide-wallpapers.cjs');
const ext = require('../ide-extension/extension.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

console.log('Running Antigravity IDE ASCII Wallpapers functional & security tests...\n');

// ---- 1. Theme Catalog & Readability Tests ----
test('Theme catalog contains all 110 unique themes with valid hex colors', () => {
  assert.strictEqual(catalog.THEMES.length, 110, 'Expected exactly 110 themes');
  const seen = new Set();
  const hexRe = /^#[0-9a-f]{6}$/i;
  const colorKeys = ['sky', 'floor', 'beam', 'chrome', 'panel', 'card', 'fg', 'muted', 'border', 'accent', 'ink', 'glyph'];
  for (const t of catalog.THEMES) {
    assert.ok(t.id && !seen.has(t.id), `Duplicate or empty theme id: ${t.id}`);
    seen.add(t.id);
    assert.strictEqual(typeof t.name, 'string');
    assert.strictEqual(typeof t.light, 'boolean');
    for (const k of colorKeys) {
      assert.match(t[k], hexRe, `Invalid hex color ${t.id}.${k}=${t[k]}`);
    }
    assert.ok(catalog.getCategory(t.id), `Missing category for ${t.id}`);
  }
});

test('buildIdeColorCustomizations generates opaque & translucent tokens while keeping popups opaque', () => {
  const aurora = catalog.findTheme('aurora');
  const opaque = catalog.buildIdeColorCustomizations(aurora, { translucent: false });
  assert.strictEqual(opaque['editor.background'], aurora.panel);
  assert.strictEqual(opaque['editorSuggestWidget.background'], aurora.card);

  const trans = catalog.buildIdeColorCustomizations(aurora, { translucent: true, scrimOpacity: 60 });
  assert.match(trans['editor.background'], /^#[0-9a-f]{8}$/i, 'Editor background should be 8-digit translucent hex');
  assert.match(trans['sideBar.background'], /^#[0-9a-f]{8}$/i, 'Sidebar background should be 8-digit translucent hex');
  assert.strictEqual(trans['editorSuggestWidget.background'], aurora.card, 'Autocomplete popup must remain opaque for readability');
  assert.strictEqual(trans['editorHoverWidget.background'], aurora.card, 'Hover popup must remain opaque for readability');
});

test('validateIdePrefs sanitizes invalid inputs and clamps ranges', () => {
  const clean = catalog.validateIdePrefs({
    theme: 'nonexistent-xss<script>',
    intensity: 999,
    scrimOpacity: -50,
    glyphs: 'invalid',
    scale: 'giant',
    scope: 'root',
    favorites: ['aurora', 'aurora', 'bad-id', 123]
  });
  assert.strictEqual(clean.theme, 'aurora');
  assert.strictEqual(clean.intensity, 100);
  assert.strictEqual(clean.scrimOpacity, 0);
  assert.strictEqual(clean.glyphs, 'ascii');
  assert.strictEqual(clean.scale, 'normal');
  assert.strictEqual(clean.scope, 'all');
  assert.deepStrictEqual(clean.favorites, ['aurora']);
});

// ---- 2. Cybersecurity & Static Analysis Tests ----
test('validateMediaFile blocks SVG/HTML/JS and oversized payloads, allows safe image/video', () => {
  assert.strictEqual(catalog.validateMediaFile('image/png', 1024).ok, true);
  assert.strictEqual(catalog.validateMediaFile('image/webp', 5 * 1024 * 1024).ok, true);
  assert.strictEqual(catalog.validateMediaFile('video/mp4', 50 * 1024 * 1024).ok, true);

  assert.strictEqual(catalog.validateMediaFile('image/svg+xml', 512).ok, false, 'SVG must be blocked (XSS vector)');
  assert.strictEqual(catalog.validateMediaFile('text/html', 128).ok, false);
  assert.strictEqual(catalog.validateMediaFile('application/javascript', 128).ok, false);
  assert.strictEqual(catalog.validateMediaFile('image/png', 0).ok, false);
  assert.strictEqual(catalog.validateMediaFile('image/png', 35 * 1024 * 1024).ok, false, 'Image > 30MB must be blocked');
  assert.strictEqual(catalog.validateMediaFile('video/mp4', 250 * 1024 * 1024).ok, false, 'Video > 200MB must be blocked');
});

test('Static security audit: zero Trusted-Types / DOM-XSS / eval sinks in IDE runtime and extension webview', () => {
  const filesToAudit = [
    path.join(REPO_ROOT, 'shared', 'themes-catalog.js'),
    path.join(REPO_ROOT, 'ide', 'ide-wallpapers-runtime.js'),
    path.join(REPO_ROOT, 'ide-extension', 'media', 'webview.js')
  ];
  for (const f of filesToAudit) {
    const src = fs.readFileSync(f, 'utf8');
    const violations = ideManager.checkRuntimeSecurity(src, path.relative(REPO_ROOT, f));
    assert.deepStrictEqual(violations, [], `Security violations in ${f}: ${violations.join('; ')}`);
  }
  // Negative test: scanner catches forbidden sinks
  assert.ok(ideManager.checkRuntimeSecurity('node.innerHTML = "<b>x</b>"', 'test').length > 0);
  assert.ok(ideManager.checkRuntimeSecurity('eval("1+1")', 'test').length > 0);
});

test('Full IDE workbench bundle compiles cleanly in Node vm.Script', () => {
  const bundle = ideManager.buildBundle(REPO_ROOT);
  assert.ok(bundle.length > 100000, 'Expected full 110-scene bundle');
  assert.ok(bundle.includes('drawAsciiScene'));
  assert.ok(bundle.includes('AgyAsciiCatalog'));
  assert.ok(bundle.includes('__agyIdeAsciiInstalled'));
});

// ---- 3. CLI Installer Integration & Safety Tests ----
function createMockIdeFixture() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ide-test-'));
  const appRoot = path.join(tmpRoot, 'resources', 'app');
  const wbDir = ideManager.workbenchDirOf(appRoot);
  fs.mkdirSync(wbDir, { recursive: true });

  fs.writeFileSync(path.join(appRoot, 'package.json'), JSON.stringify({
    name: 'Antigravity IDE',
    version: '1.107.0',
    main: './out/main.js'
  }, null, 2));

  const strictHtml = `<!DOCTYPE html>
<html>
<head>
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'unsafe-eval' blob:; require-trusted-types-for 'script';" />
</head>
<body></body>
<script src="./workbench.js" type="module"></script>
</html>
`;
  fs.writeFileSync(path.join(wbDir, 'workbench.html'), strictHtml);
  fs.writeFileSync(path.join(wbDir, 'workbench-jetski-agent.html'), strictHtml);
  return { tmpRoot, appRoot, wbDir, strictHtml };
}

test('CLI installer full lifecycle: status -> verify -> install -> re-install -> restore preserves CSP & original bytes', () => {
  const fx = createMockIdeFixture();
  try {
    assert.strictEqual(ideManager.resolveIdeAppRoot(fx.tmpRoot), fx.appRoot);

    const st0 = ideManager.statusIde(fx.appRoot);
    assert.strictEqual(st0.installed, false);
    assert.strictEqual(st0.version, '1.107.0');
    assert.deepStrictEqual(st0.errors, []);

    const ver = ideManager.verifyIde(fx.appRoot, { includeAgent: true });
    assert.strictEqual(ver.canInstall, true);
    assert.deepStrictEqual(ver.targets, ['workbench.html', 'workbench-jetski-agent.html']);

    // Install
    const inst = ideManager.installIde(fx.appRoot, { includeAgent: true });
    assert.strictEqual(inst.installed, true);
    assert.ok(fs.existsSync(path.join(fx.wbDir, ideManager.BUNDLE_NAME)));
    assert.ok(fs.existsSync(path.join(fx.wbDir, ideManager.RECEIPT_NAME)));
    assert.ok(fs.existsSync(path.join(fx.wbDir, 'workbench.html.ascii-wallpapers.backup')));

    const patchedHtml = fs.readFileSync(path.join(fx.wbDir, 'workbench.html'), 'utf8');
    assert.ok(patchedHtml.includes(ideManager.MARKER_START));
    assert.ok(patchedHtml.includes(`script-src 'self' 'unsafe-eval' blob:; require-trusted-types-for 'script';`), 'CSP must remain completely untouched');

    // Idempotent re-install must not duplicate tags or overwrite clean backup
    ideManager.installIde(fx.appRoot, { includeAgent: true });
    const repatchedHtml = fs.readFileSync(path.join(fx.wbDir, 'workbench.html'), 'utf8');
    assert.strictEqual(repatchedHtml.split(ideManager.MARKER_START).length, 2, 'Should inject marker exactly once');

    // Restore
    const rest = ideManager.restoreIde(fx.appRoot);
    assert.deepStrictEqual(rest.restored.sort(), ['workbench-jetski-agent.html', 'workbench.html']);
    assert.strictEqual(fs.readFileSync(path.join(fx.wbDir, 'workbench.html'), 'utf8'), fx.strictHtml);
    assert.strictEqual(fs.existsSync(path.join(fx.wbDir, ideManager.BUNDLE_NAME)), false);
    assert.strictEqual(fs.existsSync(path.join(fx.wbDir, ideManager.RECEIPT_NAME)), false);
  } finally {
    fs.rmSync(fx.tmpRoot, { recursive: true, force: true });
  }
});

test('CLI restore refuses to overwrite if a newer IDE update replaced workbench.html', () => {
  const fx = createMockIdeFixture();
  try {
    ideManager.installIde(fx.appRoot);
    // Simulate Antigravity IDE auto-updating workbench.html to a newer clean file
    fs.writeFileSync(path.join(fx.wbDir, 'workbench.html'), '<!DOCTYPE html><html><!-- newer IDE build --></html>');
    assert.throws(
      () => ideManager.restoreIde(fx.appRoot),
      /updated by a newer Antigravity IDE release/
    );
  } finally {
    fs.rmSync(fx.tmpRoot, { recursive: true, force: true });
  }
});

test('CLI restore refuses if backup file fails SHA-256 integrity check', () => {
  const fx = createMockIdeFixture();
  try {
    ideManager.installIde(fx.appRoot);
    fs.writeFileSync(path.join(fx.wbDir, 'workbench.html.ascii-wallpapers.backup'), 'tampered backup');
    assert.throws(
      () => ideManager.restoreIde(fx.appRoot),
      /Backup integrity mismatch/
    );
  } finally {
    fs.rmSync(fx.tmpRoot, { recursive: true, force: true });
  }
});

// ---- 4. Antigravity IDE Extension Manifest & CSP Tests ----
test('IDE extension manifest and strict-CSP nonce webview HTML are valid', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'ide-extension', 'package.json'), 'utf8'));
  assert.strictEqual(pkg.main, './extension.js');
  assert.ok(pkg.contributes.commands.length >= 4);
  assert.ok(pkg.contributes.views.antigravityAscii[0].type === 'webview');

  const loadedCat = ext.loadCatalog(path.join(REPO_ROOT, 'ide-extension'));
  assert.strictEqual(loadedCat.THEMES.length, 110);

  const mockWebview = {
    cspSource: 'vscode-webview://mock',
    asWebviewUri: uri => `vscode-webview://mock/${path.basename(uri.fsPath)}`
  };
  const mockVscode = { Uri: { file: p => ({ fsPath: p }) } };
  const html = ext.buildWebviewHtml(mockWebview, path.join(REPO_ROOT, 'ide-extension'), mockVscode);
  assert.match(html, /script-src 'nonce-[0-9a-f]{32}'/, 'Webview CSP must enforce cryptographic nonce');
  assert.ok(!html.includes("'unsafe-inline'"), 'Webview CSP must not allow unsafe-inline');
  assert.ok(!html.includes("'unsafe-eval'"), 'Webview CSP must not allow unsafe-eval');
});

// ---- 5. Visual Studio Code Support Tests ----
test('VS Code versioned commit-hash directory resolves active build from bin/code.cmd', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vscode-ver-test-'));
  try {
    const oldApp = path.join(tmpRoot, '1111aaaa11', 'resources', 'app');
    const activeApp = path.join(tmpRoot, '2222bbbb22', 'resources', 'app');
    const oldWb = path.join(oldApp, 'out', 'vs', 'code', 'electron-browser', 'workbench');
    const activeWb = path.join(activeApp, 'out', 'vs', 'code', 'electron-browser', 'workbench');
    fs.mkdirSync(oldWb, { recursive: true });
    fs.mkdirSync(activeWb, { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'bin'), { recursive: true });

    const vscodeHtml = `<!DOCTYPE html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src 'self'; script-src 'self' 'unsafe-eval' blob:; require-trusted-types-for 'script';" /></head><body></body><script src="./workbench.js" type="module"></script></html>`;
    fs.writeFileSync(path.join(oldWb, 'workbench.html'), vscodeHtml);
    fs.writeFileSync(path.join(activeWb, 'workbench.html'), vscodeHtml);
    fs.writeFileSync(path.join(activeApp, 'package.json'), JSON.stringify({ name: 'code-oss-dev', version: '1.108.0' }));
    fs.writeFileSync(path.join(activeApp, 'product.json'), JSON.stringify({ nameLong: 'Visual Studio Code', checksums: {} }));
    fs.writeFileSync(path.join(tmpRoot, 'bin', 'code.cmd'), '"%~dp0..\\Code.exe" "%~dp0..\\2222bbbb22\\resources\\app\\out\\cli.js" %*\r\n');

    const resolved = ideManager.resolveIdeAppRoot(tmpRoot, 'vscode');
    assert.strictEqual(resolved, activeApp, 'Should resolve active commit folder from bin/code.cmd');

    const ver = ideManager.verifyIde(resolved);
    assert.strictEqual(ver.canInstall, true);
    assert.strictEqual(ver.product, 'Visual Studio Code');

    ideManager.installIde(resolved);
    const patched = fs.readFileSync(path.join(activeWb, 'workbench.html'), 'utf8');
    assert.ok(patched.includes(ideManager.MARKER_START));
    assert.ok(patched.includes("media-src 'self'"), 'VS Code CSP must remain completely untouched');

    ideManager.restoreIde(resolved);
    assert.strictEqual(fs.readFileSync(path.join(activeWb, 'workbench.html'), 'utf8'), vscodeHtml);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('Legacy VS Code electron-sandbox/workbench layout is supported', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vscode-sandbox-test-'));
  try {
    const appRoot = path.join(tmpRoot, 'resources', 'app');
    const sbWb = path.join(appRoot, 'out', 'vs', 'code', 'electron-sandbox', 'workbench');
    fs.mkdirSync(sbWb, { recursive: true });
    fs.writeFileSync(path.join(appRoot, 'package.json'), JSON.stringify({ name: 'code-oss-dev', version: '1.96.0' }));
    fs.writeFileSync(path.join(sbWb, 'workbench.html'), `<!DOCTYPE html><html><head><meta http-equiv="Content-Security-Policy" content="script-src 'self';" /></head><body><script src="./workbench.js"></script></body></html>`);

    const resolved = ideManager.resolveIdeAppRoot(tmpRoot, 'vscode');
    assert.strictEqual(resolved, appRoot);
    assert.strictEqual(ideManager.workbenchDirOf(appRoot), sbWb);
    assert.strictEqual(ideManager.verifyIde(appRoot).canInstall, true);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

console.log(`\nAll ${passed} Antigravity IDE & VS Code tests passed.`);
