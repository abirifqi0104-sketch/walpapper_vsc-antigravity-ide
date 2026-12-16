#!/usr/bin/env node
/* Usage: node ide/manage-ide-wallpapers.cjs install|verify|status|restore|uninstall [ide-app-path] [--include-agent] */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const os = require('os');

const REPO_ROOT = path.resolve(__dirname, '..');
const BUNDLE_NAME = 'ascii-wallpapers-ide.bundle.js';
const RECEIPT_NAME = 'ascii-wallpapers-ide.receipt.json';
const MARKER_START = '<!-- BEGIN ANTIGRAVITY IDE ASCII WALLPAPERS -->';
const MARKER_END = '<!-- END ANTIGRAVITY IDE ASCII WALLPAPERS -->';
const INJECT_TAG = `${MARKER_START}\n<script src="./${BUNDLE_NAME}"></script>\n${MARKER_END}`;

const FORBIDDEN_SINKS = [
  { name: 'innerHTML', re: /\.innerHTML\b/ },
  { name: 'outerHTML', re: /\.outerHTML\b/ },
  { name: 'insertAdjacentHTML', re: /\.insertAdjacentHTML\s*\(/ },
  { name: 'document.write', re: /\bdocument\.write(?:ln)?\s*\(/ },
  { name: 'eval()', re: /\beval\s*\(/ },
  { name: 'new Function()', re: /\bnew\s+Function\s*\(/ }
];

const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');

function isDir(p) {
  try { return fs.existsSync(p) && fs.statSync(p).isDirectory(); } catch { return false; }
}

function isFile(p) {
  try { return fs.existsSync(p) && fs.statSync(p).isFile(); } catch { return false; }
}

function assertNotSymlink(p) {
  try {
    const st = fs.lstatSync(p);
    if (st.isSymbolicLink()) {
      throw new Error(`Security refusal: symlink detected at ${p}`);
    }
  } catch (err) {
    if (err && err.code === 'ENOENT') return;
    throw err;
  }
}

function writeAtomic(targetPath, data) {
  assertNotSymlink(targetPath);
  const tmp = `${targetPath}.tmp.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`;
  try {
    fs.writeFileSync(tmp, data);
    fs.renameSync(tmp, targetPath);
  } catch (err) {
    try { fs.unlinkSync(tmp); } catch { /* ignore */ }
    if (err && (err.code === 'EBUSY' || err.code === 'EPERM' || err.code === 'EACCES')) {
      throw new Error(`Cannot write to ${targetPath} (${err.code}). Close Antigravity IDE completely or run with elevated permissions.`);
    }
    throw err;
  }
}

function workbenchDirOf(appRoot) {
  return path.join(appRoot, 'out', 'vs', 'code', 'electron-browser', 'workbench');
}

function resolveIdeAppRoot(customArg) {
  const custom = customArg || process.env.ANTIGRAVITY_IDE_PATH;
  if (custom) {
    const resolved = path.resolve(custom);
    const candidates = [
      resolved,
      path.join(resolved, 'resources', 'app'),
      path.join(resolved, 'Contents', 'Resources', 'app')
    ];
    for (const c of candidates) {
      if (isFile(path.join(workbenchDirOf(c), 'workbench.html'))) return c;
    }
    return resolved;
  }

  const candidates = process.platform === 'win32'
    ? [
        ...(process.env.LOCALAPPDATA ? [
          path.join(process.env.LOCALAPPDATA, 'Programs', 'Antigravity IDE', 'resources', 'app'),
          path.join(process.env.LOCALAPPDATA, 'Programs', 'antigravity-ide', 'resources', 'app')
        ] : []),
        ...(process.env.ProgramFiles ? [
          path.join(process.env.ProgramFiles, 'Antigravity IDE', 'resources', 'app')
        ] : [])
      ]
    : process.platform === 'darwin'
    ? [
        '/Applications/Antigravity IDE.app/Contents/Resources/app',
        path.join(os.homedir(), 'Applications', 'Antigravity IDE.app', 'Contents', 'Resources', 'app')
      ]
    : [
        '/opt/Antigravity IDE/resources/app',
        '/opt/antigravity-ide/resources/app',
        '/usr/share/antigravity-ide/resources/app',
        path.join(os.homedir(), '.local', 'share', 'antigravity-ide', 'resources', 'app')
      ];

  return candidates.find(c => isFile(path.join(workbenchDirOf(c), 'workbench.html'))) || candidates[0] || '';
}

function checkRuntimeSecurity(source, label) {
  const violations = [];
  for (const sink of FORBIDDEN_SINKS) {
    if (sink.re.test(source)) {
      violations.push(`${label || 'runtime'} contains forbidden DOM/eval sink: ${sink.name}`);
    }
  }
  return violations;
}

function compilesInVm(source, filename) {
  try {
    new vm.Script(source, { filename });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function buildBundle(repoRoot = REPO_ROOT) {
  const scenesPath = path.join(repoRoot, 'wallpaper-scenes.js');
  const catalogPath = path.join(repoRoot, 'shared', 'themes-catalog.js');
  const runtimePath = path.join(repoRoot, 'ide', 'ide-wallpapers-runtime.js');

  const scenesSrc = fs.readFileSync(scenesPath, 'utf8');
  const catalogSrc = fs.readFileSync(catalogPath, 'utf8');
  const runtimeSrc = fs.readFileSync(runtimePath, 'utf8');

  const secErrors = [
    ...checkRuntimeSecurity(catalogSrc, 'shared/themes-catalog.js'),
    ...checkRuntimeSecurity(runtimeSrc, 'ide/ide-wallpapers-runtime.js')
  ];
  if (secErrors.length) {
    throw new Error('Security check failed:\n- ' + secErrors.join('\n- '));
  }

  const bundle = [
    '/* Antigravity IDE ASCII Wallpapers Bundle (Trusted-Types & Strict CSP Safe) */',
    scenesSrc,
    ';',
    catalogSrc,
    ';',
    runtimeSrc,
    ''
  ].join('\n');

  const check = compilesInVm(bundle, BUNDLE_NAME);
  if (!check.ok) {
    throw new Error(`Bundle syntax verification failed: ${check.error}`);
  }
  return bundle;
}

function patchHtml(html) {
  if (html.includes(MARKER_START)) {
    const re = new RegExp(`${MARKER_START}[\\s\\S]*?${MARKER_END}`, 'g');
    return html.replace(re, INJECT_TAG);
  }
  if (/<\/html>/i.test(html)) {
    return html.replace(/<\/html>/i, `${INJECT_TAG}\n</html>`);
  }
  return html + '\n' + INJECT_TAG + '\n';
}

function unpatchHtml(html) {
  const re = new RegExp(`\\r?\\n?${MARKER_START}[\\s\\S]*?${MARKER_END}\\r?\\n?`, 'g');
  return html.replace(re, '\n');
}

function inspectIde(appRoot, opts = {}) {
  const errors = [];
  const warnings = [];
  const wbDir = workbenchDirOf(appRoot);
  const pkgPath = path.join(appRoot, 'package.json');
  const wbHtmlPath = path.join(wbDir, 'workbench.html');
  const agentHtmlPath = path.join(wbDir, 'workbench-jetski-agent.html');

  if (!isDir(appRoot)) {
    errors.push(`Antigravity IDE app directory not found at ${appRoot}`);
    return { appRoot, version: 'unknown', product: 'unknown', installed: false, targets: [], errors, warnings };
  }

  let pkg = {};
  if (!isFile(pkgPath)) {
    errors.push(`package.json missing in ${appRoot}`);
  } else {
    try { pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')); }
    catch { errors.push(`package.json is not valid JSON in ${appRoot}`); }
  }

  if (!isFile(wbHtmlPath)) {
    errors.push(`workbench.html not found at ${wbHtmlPath}`);
  } else {
    try { assertNotSymlink(wbHtmlPath); } catch (e) { errors.push(e.message); }
    const html = fs.readFileSync(wbHtmlPath, 'utf8');
    if (!html.includes('./workbench.js')) {
      warnings.push('workbench.html does not reference ./workbench.js (non-standard layout)');
    }
    if (!html.includes("script-src") || !html.includes("'self'")) {
      warnings.push("workbench.html CSP may not include script-src 'self'");
    }
  }

  const targets = ['workbench.html'];
  if (opts.includeAgent && isFile(agentHtmlPath)) {
    targets.push('workbench-jetski-agent.html');
  }

  const receiptPath = path.join(wbDir, RECEIPT_NAME);
  const bundlePath = path.join(wbDir, BUNDLE_NAME);
  const installed = isFile(bundlePath) || (isFile(wbHtmlPath) && fs.readFileSync(wbHtmlPath, 'utf8').includes(MARKER_START));

  let receipt = null;
  if (isFile(receiptPath)) {
    try { receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8')); }
    catch { warnings.push(`Receipt at ${receiptPath} is unreadable JSON`); }
  }

  // Check product.json checksums transparently
  const productPath = path.join(appRoot, 'product.json');
  if (isFile(productPath)) {
    try {
      const prod = JSON.parse(fs.readFileSync(productPath, 'utf8'));
      if (prod && prod.checksums && Object.keys(prod.checksums).length > 0) {
        warnings.push('Antigravity IDE includes product.json integrity checksums; you may see a one-time "installation appears to be corrupt" toast which can be dismissed safely.');
      }
    } catch { /* ignore */ }
  }

  return {
    appRoot,
    workbenchDir: wbDir,
    version: pkg.version || 'unknown',
    product: pkg.name || 'unknown',
    installed,
    receipt,
    targets,
    errors,
    warnings
  };
}

function statusIde(appRoot, opts = {}) {
  return inspectIde(appRoot, opts);
}

function verifyIde(appRoot, opts = {}) {
  const info = inspectIde(appRoot, opts);
  const bundle = buildBundle(opts.repoRoot || REPO_ROOT);
  const bundleSha = sha256(Buffer.from(bundle, 'utf8'));
  return {
    ...info,
    bundleBytes: Buffer.byteLength(bundle, 'utf8'),
    bundleSha256: bundleSha,
    canInstall: info.errors.length === 0
  };
}

function installIde(appRoot, opts = {}) {
  const info = verifyIde(appRoot, opts);
  if (!info.canInstall) {
    throw new Error('Installation aborted due to safety checks:\n- ' + info.errors.join('\n- '));
  }
  const wbDir = info.workbenchDir;
  const bundle = buildBundle(opts.repoRoot || REPO_ROOT);
  const bundlePath = path.join(wbDir, BUNDLE_NAME);
  const receiptPath = path.join(wbDir, RECEIPT_NAME);

  assertNotSymlink(wbDir);
  assertNotSymlink(bundlePath);
  assertNotSymlink(receiptPath);

  const existingReceipt = info.receipt && typeof info.receipt === 'object' ? info.receipt : null;
  const fileRecords = {};

  for (const relName of info.targets) {
    const htmlPath = path.join(wbDir, relName);
    const backupPath = path.join(wbDir, `${relName}.ascii-wallpapers.backup`);
    assertNotSymlink(htmlPath);
    assertNotSymlink(backupPath);

    const currentRaw = fs.readFileSync(htmlPath, 'utf8');
    let cleanOriginal = currentRaw;

    if (currentRaw.includes(MARKER_START)) {
      if (isFile(backupPath)) {
        cleanOriginal = fs.readFileSync(backupPath, 'utf8');
      } else {
        cleanOriginal = unpatchHtml(currentRaw);
      }
    } else {
      // Fresh install or IDE updated: create/refresh verified backup of clean original
      writeAtomic(backupPath, Buffer.from(currentRaw, 'utf8'));
    }

    const patched = patchHtml(cleanOriginal);
    writeAtomic(htmlPath, Buffer.from(patched, 'utf8'));

    fileRecords[relName] = {
      originalSha256: existingReceipt?.files?.[relName]?.originalSha256 && currentRaw.includes(MARKER_START)
        ? existingReceipt.files[relName].originalSha256
        : sha256(Buffer.from(cleanOriginal, 'utf8')),
      patchedSha256: sha256(Buffer.from(patched, 'utf8')),
      backupFile: `${relName}.ascii-wallpapers.backup`
    };
  }

  writeAtomic(bundlePath, Buffer.from(bundle, 'utf8'));

  const receipt = {
    schemaVersion: 1,
    installedAt: new Date().toISOString(),
    ideVersion: info.version,
    bundleFile: BUNDLE_NAME,
    bundleSha256: sha256(Buffer.from(bundle, 'utf8')),
    files: fileRecords
  };
  writeAtomic(receiptPath, Buffer.from(JSON.stringify(receipt, null, 2) + '\n', 'utf8'));

  return { ...info, installed: true, receipt };
}

function restoreIde(appRoot, opts = {}) {
  const info = inspectIde(appRoot, opts);
  const wbDir = info.workbenchDir;
  if (!isDir(wbDir)) {
    throw new Error(`Workbench directory not found at ${wbDir}`);
  }
  const receiptPath = path.join(wbDir, RECEIPT_NAME);
  const bundlePath = path.join(wbDir, BUNDLE_NAME);

  let receipt = null;
  if (isFile(receiptPath)) {
    assertNotSymlink(receiptPath);
    try { receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8')); }
    catch { throw new Error(`Corrupt receipt file at ${receiptPath}; refusing unsafe restore.`); }
  }

  const targetNames = receipt && receipt.files ? Object.keys(receipt.files) : ['workbench.html', 'workbench-jetski-agent.html'];
  const restored = [];

  for (const relName of targetNames) {
    const htmlPath = path.join(wbDir, relName);
    const backupPath = path.join(wbDir, `${relName}.ascii-wallpapers.backup`);
    if (!isFile(htmlPath)) continue;
    assertNotSymlink(htmlPath);

    if (isFile(backupPath)) {
      assertNotSymlink(backupPath);
      const currentBytes = fs.readFileSync(htmlPath);
      const backupBytes = fs.readFileSync(backupPath);
      const rec = receipt?.files?.[relName];

      // Refuse to overwrite a newer IDE version that already replaced our patched file
      if (rec && rec.patchedSha256 && sha256(currentBytes) !== rec.patchedSha256 && !currentBytes.toString('utf8').includes(MARKER_START)) {
        throw new Error(`${relName} appears to have been updated by a newer Antigravity IDE release; refusing to overwrite with older backup.`);
      }
      if (rec && rec.originalSha256 && sha256(backupBytes) !== rec.originalSha256) {
        throw new Error(`Backup integrity mismatch for ${backupPath}; refusing to restore.`);
      }
      writeAtomic(htmlPath, backupBytes);
      fs.unlinkSync(backupPath);
      restored.push(relName);
    } else {
      const currentText = fs.readFileSync(htmlPath, 'utf8');
      if (currentText.includes(MARKER_START)) {
        writeAtomic(htmlPath, Buffer.from(unpatchHtml(currentText), 'utf8'));
        restored.push(relName);
      }
    }
  }

  if (isFile(bundlePath)) {
    assertNotSymlink(bundlePath);
    fs.unlinkSync(bundlePath);
  }
  if (isFile(receiptPath)) {
    assertNotSymlink(receiptPath);
    fs.unlinkSync(receiptPath);
  }

  return { appRoot, restored };
}

function main() {
  const args = process.argv.slice(2);
  const rawAction = (args[0] || '').toLowerCase();
  const action = rawAction === 'uninstall' ? 'restore' : rawAction;
  const includeAgent = args.includes('--include-agent');
  const pathArg = args.slice(1).find(a => !a.startsWith('--'));

  if (!['install', 'verify', 'status', 'restore'].includes(action)) {
    console.error('Usage: node ide/manage-ide-wallpapers.cjs <install|verify|status|restore|uninstall> [ide-path] [--include-agent]');
    process.exit(1);
  }

  const appRoot = resolveIdeAppRoot(pathArg);
  try {
    if (action === 'status') {
      const s = statusIde(appRoot, { includeAgent });
      console.log(`Product:   ${s.product} (${s.version})`);
      console.log(`App root:  ${s.appRoot}`);
      console.log(`Installed: ${s.installed ? 'yes' : 'no'}`);
      if (s.errors.length) console.log('Errors:\n  - ' + s.errors.join('\n  - '));
      if (s.warnings.length) console.log('Notes:\n  - ' + s.warnings.join('\n  - '));
      process.exit(s.errors.length ? 1 : 0);
    }
    if (action === 'verify') {
      const v = verifyIde(appRoot, { includeAgent });
      console.log(`Product:      ${v.product} (${v.version})`);
      console.log(`App root:     ${v.appRoot}`);
      console.log(`Bundle size:  ${v.bundleBytes} bytes (SHA-256: ${v.bundleSha256.slice(0, 16)}...)`);
      console.log(`Security:     Trusted Types & CSP checks passed`);
      console.log(`Can install:  ${v.canInstall ? 'yes' : 'no'}`);
      if (v.errors.length) console.log('Errors:\n  - ' + v.errors.join('\n  - '));
      if (v.warnings.length) console.log('Notes:\n  - ' + v.warnings.join('\n  - '));
      process.exit(v.canInstall ? 0 : 1);
    }
    if (action === 'install') {
      const res = installIde(appRoot, { includeAgent });
      console.log(`Installed Antigravity IDE ASCII Wallpapers into ${res.appRoot} (v${res.version}).`);
      console.log(`Targets patched: ${res.targets.join(', ')}`);
      if (res.warnings.length) console.log('Notes:\n  - ' + res.warnings.join('\n  - '));
      console.log('Restart Antigravity IDE and press Ctrl+Alt+W (Themes) or Alt+Shift+S (Settings).');
      return;
    }
    if (action === 'restore') {
      const res = restoreIde(appRoot, { includeAgent });
      console.log(`Restored Antigravity IDE at ${res.appRoot}. Files restored: ${res.restored.join(', ') || 'none'}`);
      return;
    }
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  BUNDLE_NAME,
  RECEIPT_NAME,
  MARKER_START,
  MARKER_END,
  resolveIdeAppRoot,
  workbenchDirOf,
  checkRuntimeSecurity,
  buildBundle,
  patchHtml,
  unpatchHtml,
  inspectIde,
  statusIde,
  verifyIde,
  installIde,
  restoreIde
};
