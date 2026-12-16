/* Antigravity IDE — Live ASCII Wallpapers Workbench Runtime
 * 100% Trusted-Types & strict CSP compliant: zero innerHTML, zero eval, zero network calls.
 * Reuses drawAsciiScene (wallpaper-scenes.js) and AgyAsciiCatalog (shared/themes-catalog.js). */
(() => {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.self !== window.top) return;
  if (window.__agyIdeAsciiInstalled) return;
  window.__agyIdeAsciiInstalled = true;

  const catalog = globalThis.AgyAsciiCatalog;
  if (!catalog || !Array.isArray(catalog.THEMES)) return;

  const PREFS_KEY = 'asciiWallpaperIdePrefs.v2';
  const LEGACY_PREFS_KEY = 'asciiWallpaperIdePrefs.v1';
  const IDB_NAME = 'agyIdeAsciiMediaDB';
  const IDB_STORE = 'media';
  const themes = catalog.THEMES.map(t => ({ ...t }));
  const customThemeObj = themes.find(t => t.id === 'custom');
  const reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  const CUSTOM_DEF = {
    light: false, sky: '#0b0f16', floor: '#05070b', beam: '#61708c', chrome: '#0d111a',
    panel: '#111622', card: '#1a2233', fg: '#eef2f9', muted: '#94a3b8', border: '#2d3952',
    accent: '#8d9cb8', ink: '#eef2f9', glyph: '#262b36',
    pal: ['#262b36', '#3d4659', '#61708c', '#8d9cb8', '#c3cee2', '#eef2f9']
  };

  let prefs = catalog.validateIdePrefs(loadRawPrefs(), { paused: Boolean(reduced.matches) });
  let pickerOpen = false;
  let settingsOpen = false;
  let focused = typeof document.hasFocus === 'function' ? document.hasFocus() : true;
  let rafId = 0;
  let previewRafId = 0;
  let lastFrameAt = 0;
  let simTime = 0;
  let frameBudgetMs = 33.3;

  // DOM handles
  let backdropRoot = null;
  let canvas = null;
  let ctx = null;
  let mediaEl = null;
  let scrimEl = null;
  let styleEl = null;
  let headObserver = null;
  let uiHost = null;
  let shadow = null;
  let pickerDrawer = null;
  let settingsModal = null;
  let triggerBtn = null;
  let previewCanvases = [];

  // Custom media state
  const customMedia = {
    url: '',
    el: null,
    kind: '',
    name: '',
    mode: 'ascii',
    dim: 25,
    palette: CUSTOM_DEF.pal.slice(),
    palRgb: [[38, 43, 54], [61, 70, 89], [97, 112, 140], [141, 156, 184], [195, 206, 226], [238, 242, 249]],
    gen: 0
  };
  let sampleCanvas = null;
  let sampleCtx = null;
  let sampleCacheKey = '';
  let sampleCacheBuf = null;

  function loadRawPrefs() {
    try {
      const raw = window.localStorage.getItem(PREFS_KEY);
      if (raw) return JSON.parse(raw);
      const legacy = window.localStorage.getItem(LEGACY_PREFS_KEY);
      if (legacy) {
        const p = JSON.parse(legacy);
        return { theme: p?.theme, favorites: p?.favorites, glyphs: p?.glyphs, scale: p?.scale };
      }
      return null;
    } catch {
      return null;
    }
  }

  function savePrefs() {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota or restricted storage errors
    }
  }

  function currentTheme() {
    if (prefs.theme === 'off') return null;
    return themes.find(t => t.id === prefs.theme) || themes[0];
  }

  // Pure Trusted-Types-safe DOM element builder (never uses innerHTML)
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs && typeof attrs === 'object') {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') node.className = String(v);
        else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
        else if (v === true) node.setAttribute(k, '');
        else node.setAttribute(k, String(v));
      }
    }
    for (const child of children) {
      if (child === null || child === undefined || child === false) continue;
      if (typeof child === 'string' || typeof child === 'number') {
        node.appendChild(document.createTextNode(String(child)));
      } else {
        node.appendChild(child);
      }
    }
    return node;
  }

  // Color & palette extraction helpers for custom image/video uploads
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const rgbHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const hexRgb = h => {
    const m = String(h || '').match(/^#?([0-9a-f]{6})$/i);
    if (!m) return [128, 128, 128];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    if (mx === mn) return [0, 0, l];
    const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    const h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? ((b - r) / d + 2) : ((r - g) / d + 4);
    return [h / 6, s, l];
  }

  function hslToRgb(h, s, l) {
    if (s === 0) { const v = l * 255; return [v, v, v]; }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = t => {
      t = (t + 1) % 1;
      return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
    };
    return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
  }

  const hslHex = (h, s, l) => rgbHex(...hslToRgb(((h % 1) + 1) % 1, clamp01(s), clamp01(l)));

  function extractThemeFromMedia(source) {
    const w = 64, h = 40;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return { ...CUSTOM_DEF };
    try { g.drawImage(source, 0, 0, w, h); } catch { return { ...CUSTOM_DEF }; }
    let data;
    try { data = g.getImageData(0, 0, w, h).data; } catch { return { ...CUSTOM_DEF }; }
    const bins = new Map();
    let lumSum = 0, count = 0, bestScore = -1, bestRgb = [141, 156, 184];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const r = data[i], gr = data[i + 1], b = data[i + 2];
      lumSum += (0.2126 * r + 0.7152 * gr + 0.0722 * b) / 255;
      count++;
      const [, s, l] = rgbToHsl(r, gr, b);
      const score = s * (1 - Math.abs(l - 0.52) * 1.6);
      if (score > bestScore) { bestScore = score; bestRgb = [r, gr, b]; }
      const key = ((r >> 5) << 6) | ((gr >> 5) << 3) | (b >> 5);
      let entry = bins.get(key);
      if (!entry) { entry = { r: 0, g: 0, b: 0, n: 0 }; bins.set(key, entry); }
      entry.r += r; entry.g += gr; entry.b += b; entry.n++;
    }
    if (!count) return { ...CUSTOM_DEF };
    const light = (lumSum / count) > 0.58;
    const clusters = [...bins.values()].map(e => ({ r: e.r / e.n, g: e.g / e.n, b: e.b / e.n, n: e.n })).sort((a, b) => b.n - a.n);
    const picked = [];
    for (const cl of clusters) {
      if (picked.length >= 6) break;
      if (picked.every(p => Math.hypot(p.r - cl.r, p.g - cl.g, p.b - cl.b) > 38)) picked.push(cl);
    }
    for (const cl of clusters) {
      if (picked.length >= 6) break;
      if (!picked.includes(cl)) picked.push(cl);
    }
    while (picked.length < 6) picked.push(picked[picked.length - 1] || { r: 120, g: 130, b: 150, n: 1 });
    picked.sort((a, b) => (0.2126 * a.r + 0.7152 * a.g + 0.0722 * a.b) - (0.2126 * b.r + 0.7152 * b.g + 0.0722 * b.b));
    const pal = picked.map(p => rgbHex(p.r, p.g, p.b));
    const dom = clusters[0] || { r: bestRgb[0], g: bestRgb[1], b: bestRgb[2] };
    const [dh, ds] = rgbToHsl(dom.r, dom.g, dom.b);
    const [ah, as] = rgbToHsl(bestRgb[0], bestRgb[1], bestRgb[2]);
    const baseS = Math.min(0.45, Math.max(0.08, ds * 0.65));
    const accS = Math.min(0.85, Math.max(0.32, as * 0.95));
    const accH = bestScore > 0.08 ? ah : dh;
    if (light) {
      return {
        light: true,
        sky: hslHex(dh, baseS, 0.88), floor: hslHex(dh, baseS * 0.85, 0.93), beam: hslHex(accH, accS * 0.7, 0.72),
        chrome: hslHex(dh, baseS, 0.90), panel: hslHex(dh, baseS * 0.7, 0.97), card: hslHex(dh, baseS * 0.75, 0.94),
        fg: hslHex(dh, Math.min(0.35, baseS), 0.15), muted: hslHex(dh, Math.min(0.28, baseS), 0.36),
        border: hslHex(dh, baseS * 0.8, 0.78), accent: hslHex(accH, accS, 0.40),
        ink: '#ffffff', glyph: hslHex(dh, baseS * 0.7, 0.48), pal
      };
    }
    return {
      light: false,
      sky: hslHex(dh, baseS, 0.08), floor: hslHex(dh, baseS, 0.13), beam: hslHex(accH, accS * 0.8, 0.45),
      chrome: hslHex(dh, baseS, 0.09), panel: hslHex(dh, baseS, 0.11), card: hslHex(dh, baseS * 0.9, 0.17),
      fg: hslHex(dh, Math.min(0.22, baseS), 0.94), muted: hslHex(dh, Math.min(0.24, baseS), 0.68),
      border: hslHex(dh, baseS * 0.85, 0.28), accent: hslHex(accH, accS, 0.68),
      ink: hslHex(accH, accS * 0.85, 0.76), glyph: hslHex(dh, baseS * 0.8, 0.22), pal
    };
  }

  function applyCustomPalette(themeData) {
    const src = themeData && typeof themeData === 'object' ? themeData : CUSTOM_DEF;
    if (customThemeObj) {
      for (const k of ['light', 'sky', 'floor', 'beam', 'chrome', 'panel', 'card', 'fg', 'muted', 'border', 'accent', 'ink', 'glyph']) {
        if (src[k] !== undefined) customThemeObj[k] = src[k];
      }
    }
    const pal = Array.isArray(src.pal) && src.pal.length >= 2 ? src.pal.slice(0, 8) : CUSTOM_DEF.pal.slice();
    customMedia.palette = pal;
    customMedia.palRgb = pal.map(hexRgb);
    if (typeof drawAsciiScene === 'function' && typeof drawAsciiScene.setCustomPalette === 'function') {
      drawAsciiScene.setCustomPalette(pal);
    }
    customMedia.gen++;
    sampleCacheKey = '';
  }

  function sampleCustomGrid(cols, rows, cellAspect) {
    const srcEl = customMedia.el;
    if (!srcEl || !customMedia.url || cols <= 0 || rows <= 0) return null;
    const isVid = customMedia.kind === 'video';
    const sw = isVid ? srcEl.videoWidth : srcEl.naturalWidth;
    const sh = isVid ? srcEl.videoHeight : srcEl.naturalHeight;
    if (!sw || !sh) return null;
    if (isVid && srcEl.readyState < 2) {
      return sampleCacheBuf && sampleCacheBuf.cols === cols && sampleCacheBuf.rows === rows ? sampleCacheBuf : null;
    }
    const key = cols + '|' + rows + '|' + customMedia.gen;
    if (!isVid && sampleCacheKey === key && sampleCacheBuf) return sampleCacheBuf;
    if (!sampleCanvas) {
      sampleCanvas = document.createElement('canvas');
      sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    }
    if (!sampleCtx) return null;
    if (sampleCanvas.width !== cols || sampleCanvas.height !== rows) {
      sampleCanvas.width = cols;
      sampleCanvas.height = rows;
    }
    const targetAspect = (cols * (cellAspect || 0.66)) / rows;
    const srcAspect = sw / sh;
    let sx = 0, sy = 0, cw = sw, ch = sh;
    if (srcAspect > targetAspect) { cw = sh * targetAspect; sx = (sw - cw) / 2; }
    else { ch = sw / targetAspect; sy = (sh - ch) / 2; }
    try { sampleCtx.drawImage(srcEl, sx, sy, cw, ch, 0, 0, cols, rows); } catch { return null; }
    let px;
    try { px = sampleCtx.getImageData(0, 0, cols, rows).data; } catch { return null; }
    const n = cols * rows;
    if (!sampleCacheBuf || sampleCacheBuf.cols !== cols || sampleCacheBuf.rows !== rows) {
      sampleCacheBuf = { cols, rows, lum: new Float32Array(n), idx: new Uint8Array(n) };
    }
    const { lum, idx } = sampleCacheBuf, pal = customMedia.palRgb, pn = pal.length;
    for (let p = 0, o = 0; p < n; p++, o += 4) {
      const r = px[o], g = px[o + 1], b = px[o + 2];
      lum[p] = Math.min(1, Math.max(0.08, ((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255) * 1.12));
      let best = 0, bd = 1e9;
      for (let k = 0; k < pn; k++) {
        const dr = r - pal[k][0], dg = g - pal[k][1], db = b - pal[k][2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bd) { bd = d; best = k; }
      }
      idx[p] = best;
    }
    if (!isVid) sampleCacheKey = key;
    return sampleCacheBuf;
  }
  globalThis.__agyCustomSample = sampleCustomGrid;

  // IndexedDB local persistence for uploaded custom image/video
  function openMediaDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function persistCustomMedia(record) {
    try {
      const db = await openMediaDb();
      await new Promise((res, rej) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(record, 'current');
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
    } catch { /* ignore */ }
  }

  async function clearPersistedMedia() {
    try {
      const db = await openMediaDb();
      await new Promise((res, rej) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete('current');
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
    } catch { /* ignore */ }
  }

  async function restorePersistedMedia() {
    try {
      const db = await openMediaDb();
      const rec = await new Promise((res, rej) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get('current');
        req.onsuccess = () => res(req.result || null);
        req.onerror = () => rej(req.error);
      });
      if (rec && rec.blob && rec.kind) {
        await mountCustomBlob(rec.blob, rec.kind, rec.name || 'Custom background', rec.mode || 'ascii', rec.dim ?? 25, false);
      }
    } catch { /* ignore */ }
  }

  function revokeCustomMediaUrl() {
    if (customMedia.url) {
      try { URL.revokeObjectURL(customMedia.url); } catch { /* ignore */ }
      customMedia.url = '';
    }
    if (mediaEl) {
      mediaEl.remove();
      mediaEl = null;
    }
    customMedia.el = null;
  }

  function mountCustomBlob(blob, kind, name, mode, dim, persist) {
    return new Promise((resolve, reject) => {
      revokeCustomMediaUrl();
      const url = URL.createObjectURL(blob);
      const node = kind === 'video' ? document.createElement('video') : document.createElement('img');
      if (kind === 'video') {
        node.muted = true;
        node.loop = true;
        node.playsInline = true;
        node.autoplay = true;
      }
      const onReady = () => {
        customMedia.url = url;
        customMedia.el = node;
        customMedia.kind = kind;
        customMedia.name = name;
        customMedia.mode = mode === 'picture' ? 'picture' : 'ascii';
        customMedia.dim = Number.isFinite(dim) ? Math.max(0, Math.min(85, dim)) : 25;
        applyCustomPalette(extractThemeFromMedia(node));
        if (persist) {
          persistCustomMedia({ blob, kind, name, mode: customMedia.mode, dim: customMedia.dim });
        }
        syncBackdropAndStyles();
        resolve();
      };
      const onError = () => {
        try { URL.revokeObjectURL(url); } catch { /* ignore */ }
        reject(new Error(
          kind === 'video'
            ? 'Video playback was blocked by this IDE\'s strict media-src CSP (use PNG, JPEG, WebP, or animated GIF in VS Code).'
            : 'Failed to decode media file.'
        ));
      };
      if (kind === 'video') {
        node.addEventListener('loadeddata', onReady, { once: true });
      } else {
        node.addEventListener('load', onReady, { once: true });
      }
      node.addEventListener('error', onError, { once: true });
      node.src = url;
    });
  }

  // ---- IDE Workbench Backdrop & Readability Styles ----
  function ensureBackdrop() {
    if (!document.body) return;
    if (!backdropRoot || !backdropRoot.isConnected) {
      backdropRoot = el('div', { id: 'agy-ide-ascii-backdrop', 'aria-hidden': 'true' });
      canvas = el('canvas', { id: 'agy-ide-ascii-canvas' });
      scrimEl = el('div', { id: 'agy-ide-ascii-scrim' });
      backdropRoot.appendChild(canvas);
      backdropRoot.appendChild(scrimEl);
      document.body.insertBefore(backdropRoot, document.body.firstChild);
      ctx = canvas.getContext('2d');
      resizeCanvas();
    }
    if (!styleEl || !styleEl.isConnected) {
      styleEl = document.createElement('style');
      styleEl.id = 'agy-ide-ascii-style';
      document.head.appendChild(styleEl);
    } else if (document.head.lastElementChild !== styleEl) {
      document.head.appendChild(styleEl);
    }
    if (!headObserver && typeof MutationObserver === 'function' && document.head) {
      headObserver = new MutationObserver(() => {
        if (styleEl && styleEl.isConnected && document.head.lastElementChild !== styleEl) {
          document.head.appendChild(styleEl);
        }
      });
      headObserver.observe(document.head, { childList: true });
    }
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function buildWorkbenchCss(theme) {
    if (!theme) {
      return '#agy-ide-ascii-backdrop{display:none!important;}';
    }
    const isBlend = prefs.layerMode !== 'behind';
    const isPic = prefs.theme === 'custom' && Boolean(customMedia.url && customMedia.el) && customMedia.mode === 'picture';
    const scrimAlpha = Math.max(0, Math.min(0.92, prefs.scrimOpacity / 100));
    const blendOpacity = Math.max(0.08, Math.min(0.95, 1 - scrimAlpha));
    const blendMode = theme.light ? 'multiply' : 'screen';

    if (isBlend) {
      // Full-Screen Blend Layer: renders seamlessly over Activity Bar, Explorer, Monaco Editor, WebGL Terminal, and Agent Chat!
      const picOpacity = Math.max(0.1, Math.min(0.85, (100 - customMedia.dim) / 100));
      return [
        `#agy-ide-ascii-backdrop{position:fixed;inset:0;z-index:90;pointer-events:none;overflow:hidden;mix-blend-mode:${isPic ? 'normal' : blendMode};opacity:${isPic ? picOpacity : blendOpacity};}`,
        '#agy-ide-ascii-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}',
        '.agy-ide-pic{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;}',
        '#agy-ide-ascii-scrim{display:none!important;}',
        `.monaco-editor .suggest-widget,.monaco-editor .monaco-hover,.context-view .monaco-menu-container,.quick-input-widget,.monaco-dialog-box{position:relative;z-index:200!important;}`
      ].join('\n');
    }

    // Behind Workbench Mode: ID-specificity transparent panels + always-last <style>
    const chromeTint = catalog.withAlpha(theme.chrome, Math.min(0.45, scrimAlpha * 0.65));
    const barTint = catalog.withAlpha(theme.sky, Math.min(0.55, scrimAlpha * 0.75 + 0.12));
    const tabActiveTint = catalog.withAlpha(theme.card, Math.min(0.65, scrimAlpha * 0.8 + 0.16));
    const applyEditor = prefs.scope === 'all' || prefs.scope === 'editor';
    const applyChrome = prefs.scope === 'all' || prefs.scope === 'chrome';

    const rules = [
      '#agy-ide-ascii-backdrop{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;mix-blend-mode:normal;opacity:1;}',
      '#agy-ide-ascii-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}',
      '.agy-ide-pic{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;}',
      `#agy-ide-ascii-scrim{position:absolute;inset:0;background:${catalog.withAlpha(theme.panel, isPic ? customMedia.dim / 100 : scrimAlpha)};pointer-events:none;}`,
      'html,body,.monaco-workbench{background:transparent!important;background-color:transparent!important;}',
      '.monaco-workbench{position:relative;z-index:1;}',
      '.monaco-workbench .monaco-grid-view,.monaco-workbench .monaco-grid-branch-node,.monaco-workbench .split-view-view,.monaco-workbench .monaco-pane-view,.monaco-workbench .pane,.monaco-workbench .pane-body{background-color:transparent!important;}'
    ];

    if (applyEditor) {
      rules.push(
        `:root,body,.monaco-workbench{--vscode-editor-background:transparent!important;--vscode-editorGutter-background:transparent!important;--vscode-breadcrumb-background:transparent!important;--vscode-editorStickyScroll-background:${chromeTint}!important;--vscode-editorGroupHeader-noTabsBackground:transparent!important;}`,
        '#workbench\\.parts\\.editor,#workbench\\.parts\\.editor>.content,.monaco-workbench .part.editor,.monaco-workbench .part.editor>.content,.monaco-workbench .editor-group-container,.monaco-workbench .editor-container,.monaco-workbench .editor-instance,.monaco-workbench .monaco-editor,.monaco-workbench .monaco-editor-background,.monaco-workbench .monaco-editor .margin,.monaco-workbench .monaco-editor .overflow-guard,.monaco-workbench .monaco-editor .monaco-scrollable-element,.monaco-workbench .breadcrumbs-control,.monaco-workbench .monaco-breadcrumbs{background:transparent!important;background-color:transparent!important;}',
        `.monaco-workbench .monaco-editor .sticky-widget{background-color:${chromeTint}!important;}`
      );
    }

    if (applyChrome) {
      rules.push(
        `:root,body,.monaco-workbench{--vscode-sideBar-background:transparent!important;--vscode-sideBarSectionHeader-background:${chromeTint}!important;--vscode-activityBar-background:${barTint}!important;--vscode-panel-background:transparent!important;--vscode-panelSection-dropBackground:${chromeTint}!important;--vscode-terminal-background:transparent!important;--vscode-editorGroupHeader-tabsBackground:${chromeTint}!important;--vscode-tab-inactiveBackground:transparent!important;--vscode-tab-activeBackground:${tabActiveTint}!important;--vscode-titleBar-activeBackground:${barTint}!important;--vscode-titleBar-inactiveBackground:${barTint}!important;--vscode-statusBar-background:${barTint}!important;--vscode-auxiliaryBar-background:transparent!important;--vscode-chat-requestBackground:${chromeTint}!important;}`,
        '#workbench\\.parts\\.sidebar,#workbench\\.parts\\.sidebar>.content,#workbench\\.parts\\.sidebar .composite.title,#workbench\\.parts\\.sidebar .pane-header,#workbench\\.parts\\.sidebar .monaco-list,#workbench\\.parts\\.sidebar .monaco-list-rows,#workbench\\.parts\\.sidebar .monaco-tl-row,#workbench\\.parts\\.sidebar .monaco-scrollable-element{background:transparent!important;background-color:transparent!important;}',
        `#workbench\\.parts\\.activitybar,#workbench\\.parts\\.activitybar>.content,#workbench\\.parts\\.titlebar,#workbench\\.parts\\.statusbar{background-color:${barTint}!important;border-color:${theme.border}!important;}`,
        `#workbench\\.parts\\.editor .editor-group-container>.title,.monaco-workbench .tabs-and-actions-container,.monaco-workbench .tabs-container{background-color:${chromeTint}!important;}`,
        `.monaco-workbench .tab:not(.active){background-color:transparent!important;}.monaco-workbench .tab.active{background-color:${tabActiveTint}!important;}`,
        '#workbench\\.parts\\.panel,#workbench\\.parts\\.panel>.content,#workbench\\.parts\\.panel .composite.title,#workbench\\.parts\\.panel .pane-header,#workbench\\.parts\\.panel .monaco-list,#workbench\\.parts\\.panel .monaco-list-rows,#workbench\\.parts\\.panel .terminal-outer-container,#workbench\\.parts\\.panel .terminal-wrapper,#workbench\\.parts\\.panel .terminal,#workbench\\.parts\\.panel .xterm,#workbench\\.parts\\.panel .xterm-viewport,#workbench\\.parts\\.panel .xterm-screen{background:transparent!important;background-color:transparent!important;}',
        '#workbench\\.parts\\.auxiliarybar,#workbench\\.parts\\.auxiliarybar>.content,#workbench\\.parts\\.auxiliarybar .composite.title,#workbench\\.parts\\.auxiliarybar .pane-header,#workbench\\.parts\\.auxiliarybar .monaco-list,#workbench\\.parts\\.auxiliarybar .monaco-list-rows,#workbench\\.parts\\.auxiliarybar .interactive-session,#workbench\\.parts\\.auxiliarybar .interactive-list{background:transparent!important;background-color:transparent!important;}',
        `#workbench\\.parts\\.sidebar,#workbench\\.parts\\.auxiliarybar,#workbench\\.parts\\.panel{border-color:${theme.border}!important;}`
      );
    }

    rules.push(
      `:root,body,.monaco-workbench{--vscode-editorWidget-background:${theme.card}!important;--vscode-editorSuggestWidget-background:${theme.card}!important;--vscode-editorHoverWidget-background:${theme.card}!important;--vscode-quickInput-background:${theme.card}!important;--vscode-menu-background:${theme.card}!important;}`,
      `.monaco-editor .suggest-widget,.monaco-editor .monaco-hover,.context-view .monaco-menu-container,.quick-input-widget,.monaco-dialog-box{background-color:${theme.card}!important;border-color:${theme.border}!important;}`
    );
    return rules.join('\n');
  }

  function syncBackdropAndStyles() {
    ensureBackdrop();
    const theme = currentTheme();
    window.__agyBgMask = prefs.calmEditor ? 'on' : 'off';

    if (styleEl) {
      styleEl.textContent = buildWorkbenchCss(theme);
    }

    const isPic = Boolean(theme && theme.id === 'custom' && customMedia.url && customMedia.el && customMedia.mode === 'picture');
    if (canvas) {
      canvas.hidden = !theme || isPic;
    }

    if (isPic && backdropRoot) {
      if (!mediaEl || mediaEl !== customMedia.el) {
        if (mediaEl) mediaEl.remove();
        mediaEl = customMedia.el;
        mediaEl.className = 'agy-ide-pic';
        backdropRoot.insertBefore(mediaEl, scrimEl);
      }
      mediaEl.hidden = false;
      if (customMedia.kind === 'video') {
        try {
          if (!prefs.paused && !document.hidden) mediaEl.play().catch(() => {});
          else mediaEl.pause();
        } catch { /* ignore */ }
      }
    } else if (mediaEl) {
      mediaEl.hidden = true;
      if (customMedia.kind === 'video') {
        try { mediaEl.pause(); } catch { /* ignore */ }
      }
    }

    updateTriggerTheme();
    syncUiControls();
  }

  // ---- Animation Loop with Frame Budget & Visibility Throttling ----
  function renderOnce(dtSeconds) {
    const theme = currentTheme();
    if (!theme || !canvas || !ctx || canvas.hidden) return;
    if (typeof drawAsciiScene !== 'function') return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const calm = prefs.calmEditor ? { l: w * 0.18, r: w * 0.82, t: 0 } : { l: 0, r: 0, t: 0 };
    simTime += dtSeconds;
    const t0 = performance.now();
    drawAsciiScene(ctx, w, h, theme, simTime, prefs.intensity / 100, calm, {
      energy: 0,
      pulse: 0,
      glyphs: prefs.glyphs,
      scale: prefs.scale
    });
    const elapsed = performance.now() - t0;
    // Dynamic CPU cap: never let a heavy scene consume > ~33% of a core
    frameBudgetMs = Math.max(33.3, Math.min(120, elapsed * 3));
  }

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    if (document.hidden || prefs.paused || prefs.theme === 'off') return;
    const minInterval = focused ? frameBudgetMs : Math.max(100, frameBudgetMs);
    if (now - lastFrameAt < minInterval) return;
    const dt = lastFrameAt ? Math.min(0.1, (now - lastFrameAt) / 1000) : 0.033;
    lastFrameAt = now;
    renderOnce(dt);
  }

  // ---- Shadow DOM UI (Trigger Pill, Floating Theme Picker, Settings Modal) ----
  const UI_CSS = `
    :host{all:initial;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:12px;color:#eef2f9;}
    .trig{position:fixed;right:14px;bottom:28px;z-index:2147483000;display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;border:1px solid var(--bd);background:var(--card);color:var(--fg);cursor:pointer;font:600 11px/1 inherit;box-shadow:0 4px 16px rgba(0,0,0,.35);backdrop-filter:blur(8px);transition:transform .12s ease,opacity .15s ease;opacity:.88;}
    .trig:hover{opacity:1;transform:translateY(-1px);}
    .dot{width:8px;height:8px;border-radius:50%;background:var(--acc);display:inline-block;}
    .drawer{position:fixed;top:38px;right:12px;bottom:30px;width:340px;max-width:calc(100vw - 24px);z-index:2147483001;background:var(--panel);color:var(--fg);border:1px solid var(--bd);border-radius:12px;box-shadow:0 16px 48px rgba(0,0,0,.55);display:flex;flex-direction:column;overflow:hidden;}
    .drawer[hidden],.modal-bg[hidden]{display:none!important;}
    .hdr{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid var(--bd);background:var(--card);}
    .title{font-weight:700;font-size:13px;}
    .row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}
    .btn{padding:5px 9px;border-radius:6px;border:1px solid var(--bd);background:var(--card);color:var(--fg);cursor:pointer;font:500 11px/1.2 inherit;}
    .btn:hover{border-color:var(--acc);}
    .btn[aria-pressed="true"],.btn.pri{background:var(--acc);color:var(--btn-fg);border-color:var(--acc);}
    .bar{padding:8px 12px;display:flex;flex-direction:column;gap:8px;border-bottom:1px solid var(--bd);}
    .search{width:100%;box-sizing:border-box;padding:6px 10px;border-radius:6px;border:1px solid var(--bd);background:var(--card);color:var(--fg);font:12px inherit;outline:none;}
    .search:focus{border-color:var(--acc);}
    .grid-wrap{flex:1;overflow-y:auto;padding:8px 10px;display:flex;flex-direction:column;gap:10px;}
    .sec-hd{display:flex;align-items:center;justify-content:space-between;width:100%;background:transparent;border:none;color:var(--muted);font:600 11px/1 inherit;text-transform:uppercase;letter-spacing:.04em;padding:4px 2px;cursor:pointer;}
    .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
    .card{position:relative;display:flex;flex-direction:column;padding:0;border-radius:8px;border:1px solid var(--bd);background:var(--card);color:var(--fg);cursor:pointer;overflow:hidden;text-align:left;}
    .card[aria-pressed="true"]{outline:2px solid var(--acc);border-color:var(--acc);}
    .card canvas{width:100%;height:68px;display:block;}
    .card-meta{display:flex;align-items:center;justify-content:space-between;padding:5px 7px;font-size:11px;gap:4px;}
    .card-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;}
    .fav{position:absolute;top:4px;right:4px;width:22px;height:22px;border-radius:50%;border:none;background:rgba(0,0,0,.45);color:#fff;cursor:pointer;font-size:12px;display:grid;place-items:center;}
    .fav[aria-pressed="true"]{color:#ffd54f;}
    .modal-bg{position:fixed;inset:0;z-index:2147483002;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px;}
    .modal{width:460px;max-width:100%;max-height:85vh;background:var(--panel);color:var(--fg);border:1px solid var(--bd);border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.6);display:flex;flex-direction:column;overflow:hidden;}
    .modal-body{padding:14px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;}
    .field{display:flex;flex-direction:column;gap:5px;padding:8px 10px;border-radius:8px;background:var(--card);border:1px solid var(--bd);}
    .field-top{display:flex;align-items:center;justify-content:space-between;font-weight:600;}
    .hint{font-size:11px;color:var(--muted);}
    input[type="range"]{width:100%;accent-color:var(--acc);}
    .status-msg{font-size:11px;color:var(--acc);min-height:14px;}
  `;

  function updateTriggerTheme() {
    if (!uiHost) return;
    const t = currentTheme() || themes[0];
    uiHost.style.setProperty('--panel', t.panel);
    uiHost.style.setProperty('--card', t.card);
    uiHost.style.setProperty('--fg', t.fg);
    uiHost.style.setProperty('--muted', t.muted);
    uiHost.style.setProperty('--bd', t.border);
    uiHost.style.setProperty('--acc', t.accent);
    uiHost.style.setProperty('--btn-fg', t.light ? '#ffffff' : t.sky);
    if (triggerBtn) {
      const lbl = triggerBtn.querySelector('.trig-lbl');
      if (lbl) lbl.textContent = prefs.theme === 'off' ? 'ASCII: Off' : t.name;
    }
  }

  let searchInput, filterBtns = [], pauseBtn, offBtn, gridWrap;
  let activeFilter = 'all';
  const collapsedSecs = new Set();
  let intensityInput, intensityVal, scrimInput, scrimVal, layerModeSelect, scopeSelect, glyphSelect, scaleSelect;
  let calmCheck, recolorCheck, customModeSelect, customDimInput, customDimVal, uploadStatus;

  function renderThemeGrid() {
    if (!gridWrap) return;
    const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
    gridWrap.replaceChildren();
    previewCanvases = [];

    const bySec = new Map(catalog.SEC_DEFS.map(([id]) => [id, []]));
    for (const t of themes) {
      const isFav = prefs.favorites.includes(t.id);
      const sec = catalog.getCategory(t.id);
      const tabOk = activeFilter === 'all'
        || (activeFilter === 'favorites' && isFav)
        || (activeFilter === 'dark' && !t.light)
        || (activeFilter === 'light' && t.light)
        || (activeFilter === 'minimal' && sec === 'minimal');
      if (!tabOk) continue;
      if (q) {
        const hay = `${t.name} ${t.id} ${sec} ${catalog.THEME_TAGS[t.id] || ''} ${t.light ? 'light' : 'dark'}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      (bySec.get(sec) || bySec.get('scenes')).push(t);
    }

    let total = 0;
    for (const [sid, slabel] of catalog.SEC_DEFS) {
      const list = bySec.get(sid);
      if (!list || !list.length) continue;
      total += list.length;
      const isCollapsed = !q && collapsedSecs.has(sid);
      const hd = el('button', { class: 'sec-hd', type: 'button', 'aria-expanded': String(!isCollapsed) },
        el('span', {}, `${isCollapsed ? '▸' : '▾'} ${slabel}`),
        el('span', {}, String(list.length))
      );
      hd.addEventListener('click', () => {
        if (collapsedSecs.has(sid)) collapsedSecs.delete(sid);
        else collapsedSecs.add(sid);
        renderThemeGrid();
      });
      gridWrap.appendChild(hd);
      if (isCollapsed) continue;

      const grid = el('div', { class: 'grid' });
      for (const t of list) {
        const isFav = prefs.favorites.includes(t.id);
        const cv = el('canvas', { width: '160', height: '68', 'aria-hidden': 'true' });
        const favBtn = el('button', {
          class: 'fav', type: 'button', 'aria-pressed': String(isFav),
          title: isFav ? 'Remove favorite' : 'Add favorite'
        }, isFav ? '★' : '☆');
        favBtn.addEventListener('click', e => {
          e.stopPropagation();
          const set = new Set(prefs.favorites);
          if (set.has(t.id)) set.delete(t.id);
          else set.add(t.id);
          prefs.favorites = [...set];
          savePrefs();
          renderThemeGrid();
        });
        const card = el('button', {
          class: 'card', type: 'button', 'data-theme': t.id,
          'aria-pressed': String(prefs.theme === t.id)
        },
          cv,
          favBtn,
          el('div', { class: 'card-meta' },
            el('span', { class: 'card-name' }, t.name),
            el('span', { class: 'hint' }, t.id === 'custom' ? (customMedia.url ? customMedia.mode.toUpperCase() : 'Upload') : (t.light ? 'Light' : 'Dark'))
          )
        );
        card.addEventListener('click', () => {
          if (t.id === 'custom' && !customMedia.url) {
            toggleSettings(true);
            return;
          }
          selectTheme(t.id);
        });
        grid.appendChild(card);
        previewCanvases.push({ cv, theme: t });
      }
      gridWrap.appendChild(grid);
    }

    if (!total) {
      gridWrap.appendChild(el('div', { class: 'hint', style: { padding: '16px', textAlign: 'center' } }, 'No themes match your search.'));
    }
    paintPreviews(0);
  }

  function paintPreviews(tSec) {
    if (!pickerOpen || typeof drawAsciiScene !== 'function') return;
    for (const item of previewCanvases) {
      const pctx = item.cv.getContext('2d');
      if (!pctx) continue;
      drawAsciiScene(pctx, 160, 68, item.theme, tSec, 1, null, { glyphs: prefs.glyphs, scale: 'fine' });
    }
  }

  function startPreviewLoop() {
    if (previewRafId) return;
    let last = 0;
    const tick = now => {
      if (!pickerOpen) { previewRafId = 0; return; }
      previewRafId = requestAnimationFrame(tick);
      if (now - last < 140) return;
      last = now;
      paintPreviews(now / 1000);
    };
    previewRafId = requestAnimationFrame(tick);
  }

  function selectTheme(id) {
    prefs = catalog.validateIdePrefs({ ...prefs, theme: id });
    savePrefs();
    syncBackdropAndStyles();
    renderOnce(0);
    if (pickerOpen) {
      for (const btn of shadow.querySelectorAll('.card[data-theme]')) {
        btn.setAttribute('aria-pressed', String(btn.getAttribute('data-theme') === prefs.theme));
      }
    }
  }

  function syncUiControls() {
    if (pauseBtn) {
      pauseBtn.setAttribute('aria-pressed', String(prefs.paused));
      pauseBtn.textContent = prefs.paused ? 'Resume' : 'Pause';
    }
    if (offBtn) offBtn.setAttribute('aria-pressed', String(prefs.theme === 'off'));
    if (intensityInput) { intensityInput.value = String(prefs.intensity); intensityVal.textContent = prefs.intensity + '%'; }
    if (scrimInput) { scrimInput.value = String(prefs.scrimOpacity); scrimVal.textContent = prefs.scrimOpacity + '%'; }
    if (layerModeSelect) layerModeSelect.value = prefs.layerMode;
    if (scopeSelect) scopeSelect.value = prefs.scope;
    if (glyphSelect) glyphSelect.value = prefs.glyphs;
    if (scaleSelect) scaleSelect.value = prefs.scale;
    if (calmCheck) calmCheck.checked = prefs.calmEditor;
    if (recolorCheck) recolorCheck.checked = prefs.recolor;
    if (customModeSelect) customModeSelect.value = customMedia.mode;
    if (customDimInput) { customDimInput.value = String(customMedia.dim); customDimVal.textContent = customMedia.dim + '%'; }
  }

  function togglePicker(force) {
    pickerOpen = typeof force === 'boolean' ? force : !pickerOpen;
    if (pickerOpen) settingsOpen = false;
    if (pickerDrawer) pickerDrawer.hidden = !pickerOpen;
    if (settingsModal) settingsModal.hidden = !settingsOpen;
    if (pickerOpen) {
      renderThemeGrid();
      startPreviewLoop();
      if (searchInput) searchInput.focus();
    }
  }

  function toggleSettings(force) {
    settingsOpen = typeof force === 'boolean' ? force : !settingsOpen;
    if (settingsOpen) pickerOpen = false;
    if (settingsModal) settingsModal.hidden = !settingsOpen;
    if (pickerDrawer) pickerDrawer.hidden = !pickerOpen;
    syncUiControls();
  }

  function buildUi() {
    if (!document.body || uiHost) return;
    uiHost = el('div', { id: 'agy-ide-ascii-host' });
    shadow = uiHost.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = UI_CSS;
    shadow.appendChild(style);

    triggerBtn = el('button', { class: 'trig', type: 'button', title: 'Antigravity ASCII Themes (Ctrl+Alt+W)' },
      el('span', { class: 'dot' }),
      el('span', { class: 'trig-lbl' }, 'ASCII')
    );
    triggerBtn.addEventListener('click', () => togglePicker());

    // Picker Drawer
    searchInput = el('input', { class: 'search', type: 'search', placeholder: 'Search 110 themes (e.g. aurora, japan, planet)...' });
    searchInput.addEventListener('input', () => renderThemeGrid());

    const shuffleBtn = el('button', { class: 'btn', type: 'button' }, 'Shuffle');
    shuffleBtn.addEventListener('click', () => {
      const pool = themes.filter(t => t.id !== 'custom' && t.id !== prefs.theme);
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) selectTheme(pick.id);
    });

    pauseBtn = el('button', { class: 'btn', type: 'button', 'aria-pressed': String(prefs.paused) }, prefs.paused ? 'Resume' : 'Pause');
    pauseBtn.addEventListener('click', () => {
      prefs.paused = !prefs.paused;
      savePrefs();
      syncBackdropAndStyles();
    });

    const settingsBtn = el('button', { class: 'btn', type: 'button' }, 'Settings');
    settingsBtn.addEventListener('click', () => toggleSettings(true));

    offBtn = el('button', { class: 'btn', type: 'button', 'aria-pressed': String(prefs.theme === 'off') }, 'Off');
    offBtn.addEventListener('click', () => selectTheme(prefs.theme === 'off' ? 'aurora' : 'off'));

    const closePickerBtn = el('button', { class: 'btn', type: 'button', 'aria-label': 'Close' }, '✕');
    closePickerBtn.addEventListener('click', () => togglePicker(false));

    const tabRow = el('div', { class: 'row' });
    filterBtns = [];
    for (const [id, label] of [['all', 'All'], ['favorites', '★ Favs'], ['dark', 'Dark'], ['light', 'Light'], ['minimal', 'Minimal']]) {
      const b = el('button', { class: 'btn', type: 'button', 'aria-pressed': String(id === activeFilter) }, label);
      b.addEventListener('click', () => {
        activeFilter = id;
        for (const fb of filterBtns) fb.setAttribute('aria-pressed', String(fb === b));
        renderThemeGrid();
      });
      filterBtns.push(b);
      tabRow.appendChild(b);
    }

    gridWrap = el('div', { class: 'grid-wrap' });
    pickerDrawer = el('aside', { class: 'drawer', hidden: true, role: 'dialog', 'aria-label': 'ASCII Wallpaper Themes' },
      el('div', { class: 'hdr' },
        el('span', { class: 'title' }, 'ASCII Wallpapers IDE'),
        el('div', { class: 'row' }, settingsBtn, closePickerBtn)
      ),
      el('div', { class: 'bar' },
        searchInput,
        el('div', { class: 'row' }, shuffleBtn, pauseBtn, offBtn),
        tabRow
      ),
      gridWrap
    );

    // Settings Modal
    intensityVal = el('span', { class: 'hint' }, prefs.intensity + '%');
    intensityInput = el('input', { type: 'range', min: '10', max: '100', value: String(prefs.intensity) });
    intensityInput.addEventListener('input', () => {
      prefs.intensity = Number(intensityInput.value);
      intensityVal.textContent = prefs.intensity + '%';
      savePrefs();
      renderOnce(0);
    });

    scrimVal = el('span', { class: 'hint' }, prefs.scrimOpacity + '%');
    scrimInput = el('input', { type: 'range', min: '0', max: '92', value: String(prefs.scrimOpacity) });
    scrimInput.addEventListener('input', () => {
      prefs.scrimOpacity = Number(scrimInput.value);
      scrimVal.textContent = prefs.scrimOpacity + '%';
      savePrefs();
      syncBackdropAndStyles();
    });

    layerModeSelect = el('select', { class: 'search' },
      el('option', { value: 'blend' }, 'Full-Screen Blend (All Panels: Explorer, Editor, Terminal, Agent)'),
      el('option', { value: 'behind' }, 'Behind Workbench (Transparent Panels)')
    );
    layerModeSelect.addEventListener('change', () => {
      prefs.layerMode = layerModeSelect.value;
      savePrefs();
      syncBackdropAndStyles();
    });

    scopeSelect = el('select', { class: 'search' },
      el('option', { value: 'all' }, 'Editor + Workbench Chrome'),
      el('option', { value: 'editor' }, 'Code Editor Only'),
      el('option', { value: 'chrome' }, 'Workbench Chrome Only')
    );
    scopeSelect.addEventListener('change', () => {
      prefs.scope = scopeSelect.value;
      savePrefs();
      syncBackdropAndStyles();
    });

    glyphSelect = el('select', { class: 'search' },
      ...catalog.GLYPHS.map(g => el('option', { value: g }, g.charAt(0).toUpperCase() + g.slice(1)))
    );
    glyphSelect.addEventListener('change', () => {
      prefs.glyphs = glyphSelect.value;
      savePrefs();
      renderOnce(0);
    });

    scaleSelect = el('select', { class: 'search' },
      ...catalog.SCALES.map(s => el('option', { value: s }, s.charAt(0).toUpperCase() + s.slice(1)))
    );
    scaleSelect.addEventListener('change', () => {
      prefs.scale = scaleSelect.value;
      savePrefs();
      renderOnce(0);
    });

    calmCheck = el('input', { type: 'checkbox' });
    calmCheck.addEventListener('change', () => {
      prefs.calmEditor = calmCheck.checked;
      savePrefs();
      syncBackdropAndStyles();
      renderOnce(0);
    });

    recolorCheck = el('input', { type: 'checkbox' });
    recolorCheck.addEventListener('change', () => {
      prefs.recolor = recolorCheck.checked;
      savePrefs();
      syncBackdropAndStyles();
    });

    // Custom Background Upload (strict MIME & size validation)
    const fileInput = el('input', {
      type: 'file',
      accept: 'image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm',
      hidden: true
    });
    uploadStatus = el('div', { class: 'status-msg' }, '');
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      const check = catalog.validateMediaFile(file.type, file.size);
      if (!check.ok) {
        uploadStatus.textContent = check.error;
        return;
      }
      uploadStatus.textContent = 'Processing local media...';
      try {
        await mountCustomBlob(file, check.kind, file.name, customMedia.mode, customMedia.dim, true);
        selectTheme('custom');
        uploadStatus.textContent = `Loaded: ${file.name} (local only)`;
      } catch (err) {
        uploadStatus.textContent = err.message || 'Could not load media.';
      }
    });

    const uploadBtn = el('button', { class: 'btn pri', type: 'button' }, 'Upload Image / Video');
    uploadBtn.addEventListener('click', () => fileInput.click());

    const clearMediaBtn = el('button', { class: 'btn', type: 'button' }, 'Clear Custom');
    clearMediaBtn.addEventListener('click', async () => {
      revokeCustomMediaUrl();
      await clearPersistedMedia();
      applyCustomPalette(CUSTOM_DEF);
      if (prefs.theme === 'custom') selectTheme('aurora');
      uploadStatus.textContent = 'Custom media cleared.';
    });

    customModeSelect = el('select', { class: 'search' },
      el('option', { value: 'ascii' }, 'Live Coloured ASCII'),
      el('option', { value: 'picture' }, 'Dimmed Picture / Video')
    );
    customModeSelect.addEventListener('change', () => {
      customMedia.mode = customModeSelect.value === 'picture' ? 'picture' : 'ascii';
      syncBackdropAndStyles();
    });

    customDimVal = el('span', { class: 'hint' }, customMedia.dim + '%');
    customDimInput = el('input', { type: 'range', min: '0', max: '85', value: String(customMedia.dim) });
    customDimInput.addEventListener('input', () => {
      customMedia.dim = Number(customDimInput.value);
      customDimVal.textContent = customMedia.dim + '%';
      syncBackdropAndStyles();
    });

    const closeModalBtn = el('button', { class: 'btn', type: 'button' }, 'Done');
    closeModalBtn.addEventListener('click', () => toggleSettings(false));

    settingsModal = el('div', { class: 'modal-bg', hidden: true, role: 'dialog', 'aria-label': 'ASCII Wallpaper Settings' },
      el('div', { class: 'modal' },
        el('div', { class: 'hdr' },
          el('span', { class: 'title' }, 'ASCII Wallpapers Settings (Alt+Shift+S)'),
          closeModalBtn
        ),
        el('div', { class: 'modal-body' },
          el('div', { class: 'field' },
            el('div', { class: 'field-top' }, el('span', {}, 'Readability Scrim (Code Contrast)'), scrimVal),
            scrimInput,
            el('div', { class: 'hint' }, 'Higher values keep syntax highlighting razor-sharp over animated scenes.')
          ),
          el('div', { class: 'field' },
            el('div', { class: 'field-top' }, el('span', {}, 'Wallpaper Intensity'), intensityVal),
            intensityInput
          ),
          el('div', { class: 'field' },
            el('div', { class: 'field-top' }, el('span', {}, 'Wallpaper Layer Mode')),
            layerModeSelect,
            el('div', { class: 'hint' }, 'Full-Screen Blend guarantees visibility over Explorer, Editor, WebGL Terminal & Agent Chat.')
          ),
          el('div', { class: 'field' },
            el('div', { class: 'field-top' }, el('span', {}, 'Surface Scope')),
            scopeSelect
          ),
          el('div', { class: 'field' },
            el('div', { class: 'field-top' }, el('span', {}, 'Glyph Style & Grid Density')),
            el('div', { class: 'row' }, glyphSelect, scaleSelect)
          ),
          el('div', { class: 'field' },
            el('label', { class: 'row' }, calmCheck, el('span', {}, 'Calm center editor zone (reduces motion behind code)')),
            el('label', { class: 'row' }, recolorCheck, el('span', {}, 'Theme IDE chrome (sidebar, activity bar, status bar)'))
          ),
          el('div', { class: 'field' },
            el('div', { class: 'field-top' }, el('span', {}, 'Your Background (Local Image / Video)')),
            el('div', { class: 'row' }, uploadBtn, clearMediaBtn, fileInput),
            customModeSelect,
            el('div', { class: 'field-top' }, el('span', {}, 'Picture Dimmer'), customDimVal),
            customDimInput,
            uploadStatus
          )
        )
      )
    );
    settingsModal.addEventListener('click', e => {
      if (e.target === settingsModal) toggleSettings(false);
    });

    shadow.appendChild(triggerBtn);
    shadow.appendChild(pickerDrawer);
    shadow.appendChild(settingsModal);
    document.body.appendChild(uiHost);
    updateTriggerTheme();
    syncUiControls();
  }

  // ---- Global Keyboard Shortcuts & Lifecycle ----
  window.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.altKey && (e.key === 'w' || e.key === 'W')) {
      e.preventDefault();
      togglePicker();
    } else if (e.altKey && e.shiftKey && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      toggleSettings();
    } else if (e.key === 'Escape' && (pickerOpen || settingsOpen)) {
      togglePicker(false);
      toggleSettings(false);
    }
  });

  window.addEventListener('resize', () => {
    resizeCanvas();
    renderOnce(0);
  });
  window.addEventListener('focus', () => { focused = true; });
  window.addEventListener('blur', () => { focused = false; });
  document.addEventListener('visibilitychange', () => { syncBackdropAndStyles(); });
  window.addEventListener('storage', e => {
    if (e.key === PREFS_KEY) {
      prefs = catalog.validateIdePrefs(loadRawPrefs(), prefs);
      syncBackdropAndStyles();
      renderOnce(0);
    }
  });

  function boot() {
    ensureBackdrop();
    buildUi();
    syncBackdropAndStyles();
    restorePersistedMedia();
    renderOnce(0);
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
