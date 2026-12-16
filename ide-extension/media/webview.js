/* Antigravity IDE Extension — Sidebar Theme Studio Webview
 * Strictly CSP & Trusted-Types safe: zero innerHTML, zero eval. */
(() => {
  'use strict';
  const vscode = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : null;
  const catalog = globalThis.AgyAsciiCatalog;
  const root = document.getElementById('app');
  if (!root || !catalog) return;

  let state = {
    theme: 'aurora',
    scrimOpacity: 62,
    translucentMode: false,
    glyphs: 'ascii',
    scale: 'normal',
    paused: false
  };
  let query = '';
  let filter = 'all';
  let simTime = 0;
  let lastTick = 0;

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') node.className = String(v);
        else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
        else if (v === true) node.setAttribute(k, '');
        else node.setAttribute(k, String(v));
      }
    }
    for (const c of children) {
      if (c === null || c === undefined || c === false) continue;
      node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    return node;
  }

  function post(msg) {
    if (vscode) vscode.postMessage(msg);
  }

  const heroCanvas = el('canvas', { width: '320', height: '140' });
  const heroCtx = heroCanvas.getContext('2d');
  const heroBadge = el('span', { class: 'hero-badge' }, 'Aurora');

  const scrimVal = el('span', { class: 'muted' }, '62%');
  const scrimSlider = el('input', { type: 'range', min: '0', max: '92', value: '62' });
  scrimSlider.addEventListener('input', () => {
    state.scrimOpacity = Number(scrimSlider.value);
    scrimVal.textContent = state.scrimOpacity + '%';
  });
  scrimSlider.addEventListener('change', () => {
    post({ type: 'updateSetting', key: 'scrimOpacity', value: state.scrimOpacity });
  });

  const translucentCheck = el('input', { type: 'checkbox' });
  translucentCheck.addEventListener('change', () => {
    state.translucentMode = translucentCheck.checked;
    post({ type: 'updateSetting', key: 'translucentMode', value: state.translucentMode });
  });

  const glyphSelect = el('select', {},
    ...catalog.GLYPHS.map(g => el('option', { value: g }, 'Glyphs: ' + g))
  );
  glyphSelect.addEventListener('change', () => {
    state.glyphs = glyphSelect.value;
    post({ type: 'updateSetting', key: 'glyphs', value: state.glyphs });
  });

  const scaleSelect = el('select', {},
    ...catalog.SCALES.map(s => el('option', { value: s }, 'Grid: ' + s))
  );
  scaleSelect.addEventListener('change', () => {
    state.scale = scaleSelect.value;
    post({ type: 'updateSetting', key: 'scale', value: state.scale });
  });

  const searchInput = el('input', { type: 'search', placeholder: 'Search 110 themes...' });
  searchInput.addEventListener('input', () => {
    query = searchInput.value.trim().toLowerCase();
    renderList();
  });

  const pauseBtn = el('button', { type: 'button' }, 'Pause');
  pauseBtn.addEventListener('click', () => {
    state.paused = !state.paused;
    pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
    post({ type: 'updateSetting', key: 'paused', value: state.paused });
  });

  const shuffleBtn = el('button', { type: 'button', class: 'primary' }, 'Shuffle');
  shuffleBtn.addEventListener('click', () => {
    const pool = catalog.THEMES.filter(t => t.id !== 'custom' && t.id !== state.theme);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) {
      state.theme = pick.id;
      post({ type: 'selectTheme', theme: pick.id });
      syncControls();
      renderList();
    }
  });

  const offBtn = el('button', { type: 'button' }, 'Reset');
  offBtn.addEventListener('click', () => {
    state.theme = 'off';
    post({ type: 'selectTheme', theme: 'off' });
    syncControls();
    renderList();
  });

  const filterRow = el('div', { class: 'row' });
  const filterBtns = [];
  for (const [id, label] of [['all', 'All'], ['dark', 'Dark'], ['light', 'Light'], ['minimal', 'Minimal']]) {
    const b = el('button', { type: 'button', 'aria-pressed': String(id === filter) }, label);
    b.addEventListener('click', () => {
      filter = id;
      for (const fb of filterBtns) fb.setAttribute('aria-pressed', String(fb === b));
      renderList();
    });
    filterBtns.push(b);
    filterRow.appendChild(b);
  }

  const listWrap = el('div', { class: 'list' });

  function renderList() {
    listWrap.replaceChildren();
    for (const t of catalog.THEMES) {
      const cat = catalog.getCategory(t.id);
      if (filter === 'dark' && t.light) continue;
      if (filter === 'light' && !t.light) continue;
      if (filter === 'minimal' && cat !== 'minimal') continue;
      if (query) {
        const hay = `${t.name} ${t.id} ${cat} ${catalog.THEME_TAGS[t.id] || ''}`.toLowerCase();
        if (!hay.includes(query)) continue;
      }
      const btn = el('button', { class: 'item', type: 'button', 'aria-pressed': String(state.theme === t.id) },
        el('span', {},
          el('span', { class: 'swatch', style: { background: t.accent } }),
          t.name
        ),
        el('span', { class: 'muted' }, t.light ? 'Light' : 'Dark')
      );
      btn.addEventListener('click', () => {
        state.theme = t.id;
        post({ type: 'selectTheme', theme: t.id });
        syncControls();
        renderList();
      });
      listWrap.appendChild(btn);
    }
  }

  function syncControls() {
    const t = catalog.findTheme(state.theme);
    heroBadge.textContent = state.theme === 'off' ? 'Default IDE Colors' : (t ? t.name : state.theme);
    scrimSlider.value = String(state.scrimOpacity);
    scrimVal.textContent = state.scrimOpacity + '%';
    translucentCheck.checked = Boolean(state.translucentMode);
    glyphSelect.value = state.glyphs;
    scaleSelect.value = state.scale;
    pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
  }

  root.append(
    el('div', { class: 'hero' }, heroCanvas, heroBadge),
    el('div', { class: 'row' }, shuffleBtn, pauseBtn, offBtn),
    el('div', { class: 'card' },
      el('div', { class: 'label-row' }, el('span', {}, 'Readability Scrim'), scrimVal),
      scrimSlider,
      el('label', { class: 'row', style: { marginTop: '6px', marginBottom: '0' } },
        translucentCheck,
        el('span', {}, 'Translucent colors (for Live Canvas Engine)')
      )
    ),
    el('div', { class: 'row' }, glyphSelect, scaleSelect),
    el('div', { class: 'row' }, searchInput),
    filterRow,
    listWrap
  );

  function animate(now) {
    requestAnimationFrame(animate);
    if (state.paused || document.hidden || typeof drawAsciiScene !== 'function') return;
    if (now - lastTick < 50) return;
    const dt = lastTick ? Math.min(0.1, (now - lastTick) / 1000) : 0.05;
    lastTick = now;
    simTime += dt;
    const theme = catalog.findTheme(state.theme) || catalog.THEMES[0];
    drawAsciiScene(heroCtx, 320, 140, theme, simTime, 1, null, {
      glyphs: state.glyphs,
      scale: 'fine'
    });
  }

  window.addEventListener('message', event => {
    const msg = event.data;
    if (msg && msg.type === 'state' && msg.state) {
      state = { ...state, ...msg.state };
      syncControls();
      renderList();
    }
  });

  syncControls();
  renderList();
  requestAnimationFrame(animate);
  post({ type: 'ready' });
})();
