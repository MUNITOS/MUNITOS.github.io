(() => {
  'use strict';
  const APP_ID = 'browser';
  const STORE_KEY = 'munitos.browser.v1';
  const MAX_TABS = 12, MAX_HISTORY = 400;
  const ENGINES = {
    google: { label: 'Google', icon: 'G', template: 'https://www.google.com/search?q={q}', external: true },
    bing: { label: 'Bing', icon: 'B', template: 'https://www.bing.com/search?q={q}', external: false },
    duckduckgo: { label: 'DuckDuckGo', icon: '🦆', template: 'https://duckduckgo.com/?q={q}', external: false },
    startpage: { label: 'Startpage', icon: 'S', template: 'https://www.startpage.com/sp/search?query={q}', external: false }
  };
  // Hosts that send X-Frame-Options / CSP frame-ancestors and refuse embedding.
  // These open in a real browser tab (window.open) so searching still works.
  const BLOCKED_HOSTS = [
    'google.com', 'www.google.com', 'youtube.com', 'www.youtube.com', 'm.youtube.com',
    'facebook.com', 'www.facebook.com', 'instagram.com', 'www.instagram.com',
    'twitter.com', 'x.com', 'linkedin.com', 'www.linkedin.com',
    'netflix.com', 'www.netflix.com', 'twitch.tv', 'www.twitch.tv',
    'chatgpt.com', 'chat.openai.com', 'claude.ai', 'gemini.google.com',
    'music.youtube.com', 'accounts.google.com', 'mail.google.com'
  ];
  const isBlockedHost = url => {
    try {
      const h = new URL(url).hostname.toLowerCase();
      return BLOCKED_HOSTS.some(b => h === b || h.endsWith('.' + b));
    } catch { return false; }
  };
  const openExternal = url => {
    try { window.open(url, '_blank', 'noopener,noreferrer'); } catch { }
  };
  const QUICK = [
    { name: 'GitHub', url: 'https://github.com', icon: '🐙' },
    { name: 'Wikipedia', url: 'https://www.wikipedia.org', icon: '📚' },
    { name: 'DuckDuckGo', url: 'https://duckduckgo.com', icon: '🦆' },
    { name: 'MDN', url: 'https://developer.mozilla.org', icon: '📖' },
    { name: 'Google', url: 'https://www.google.com/', icon: 'G', external: true },
    { name: 'Bing', url: 'https://www.bing.com/', icon: 'B' },
    { name: 'Stack Overflow', url: 'https://stackoverflow.com', icon: '💬' },
    { name: 'Mozilla', url: 'https://www.mozilla.org/firefox/', icon: '🦊' }
  ];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = String(text); return n; };
  const normalizeInput = (raw, store) => {
    const v = String(raw || '').trim();
    if (!v || v === 'munitos://home' || v === 'about:home' || v === 'home') return 'munitos://home';
    // Explicit engine shortcuts: "g: query" / "b: query" / "d: query"
    const eng = v.match(/^(g|b|d):\s+(.+)$/i);
    if (eng) {
      const key = { g: 'google', b: 'bing', d: 'duckduckgo' }[eng[1].toLowerCase()];
      return ENGINES[key].template.replace('{q}', encodeURIComponent(eng[2].trim()));
    }
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(v) || v.startsWith('//')) {
      try { return new URL(v.startsWith('//') ? 'https:' + v : v).href; }
      catch { return searchUrl(v, store); }
    }
    if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v) && !/\s/.test(v)) return 'https://' + v;
    return searchUrl(v, store);
  };
  const searchUrl = (q, store) => {
    const engineKey = store && ENGINES[store.engine] ? store.engine : 'duckduckgo';
    return ENGINES[engineKey].template.replace('{q}', encodeURIComponent(String(q || '').trim()));
  };
  const displayUrl = url => {
    if (!url || url === 'munitos://home') return '';
    try { const u = new URL(url); return u.hostname + (u.pathname !== '/' ? u.pathname : '') + u.search; }
    catch { return String(url); }
  };
  const loadStore = () => {
    try {
      const v = JSON.parse(globalThis.localStorage?.getItem(STORE_KEY) || 'null');
      if (v && typeof v === 'object') return {
        bookmarks: Array.isArray(v.bookmarks) ? v.bookmarks.filter(b => b && typeof b.url === 'string').slice(0, 200) : [],
        history: Array.isArray(v.history) ? v.history.filter(h => h && typeof h.url === 'string').slice(0, MAX_HISTORY) : [],
        searchEngine: typeof v.searchEngine === 'string' ? v.searchEngine : 'https://duckduckgo.com/?q={q}',
        engine: ENGINES[v.engine] ? v.engine : 'duckduckgo',
        zoom: [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2].includes(Number(v.zoom)) ? Number(v.zoom) : 1
      };
    } catch { }
    return { bookmarks: [], history: [], searchEngine: 'https://duckduckgo.com/?q={q}', engine: 'duckduckgo', zoom: 1 };
  };

  const mount = ({ root }) => {
    if (!root) throw new Error('BROWSER_ROOT_UNAVAILABLE');
    const store = loadStore();
    const save = () => { try { globalThis.localStorage?.setItem(STORE_KEY, JSON.stringify(store)); } catch { } };
    const cleanupFns = [];
    const on = (t, ty, fn, o) => { t.addEventListener(ty, fn, o); cleanupFns.push(() => t.removeEventListener(ty, fn, o)); };

    const wrap = el('div', 'munitos-browser');
    const tabsBar = el('div', 'b-tabs');
    const toolbar = el('div', 'b-toolbar');
    const backBtn = el('button', 'b-btn', '←'), fwdBtn = el('button', 'b-btn', '→');
    const reloadBtn = el('button', 'b-btn', '↻'), homeBtn = el('button', 'b-btn', '⌂');
    const address = el('div', 'b-address');
    const lock = el('span', 'b-lock', '🔒');
    const input = el('input', 'b-input');
    input.type = 'text'; input.placeholder = 'Search or enter address…'; input.spellcheck = false;
    input.setAttribute('aria-label', 'Address bar');
    const engineSel = el('select', 'b-engine');
    engineSel.setAttribute('aria-label', 'Search engine');
    Object.entries(ENGINES).forEach(([key, e]) => {
      const o = el('option', null, e.label);
      o.value = key;
      engineSel.append(o);
    });
    engineSel.value = store.engine || 'duckduckgo';
    const starBtn = el('button', 'b-btn', '☆');
    const extBtn = el('button', 'b-btn', '↗');
    extBtn.title = 'Open current page in a real browser tab';
    extBtn.setAttribute('aria-label', 'Open externally');
    const zoomBtn = el('button', 'b-btn b-zoom', '100%');
    const fsBtn = el('button', 'b-btn', '⛶');
    address.append(lock, engineSel, input);
    toolbar.append(backBtn, fwdBtn, reloadBtn, homeBtn, address, starBtn, extBtn, zoomBtn, fsBtn);
    const progress = el('div', 'b-progress');
    const view = el('div', 'b-view');
    const startEl = el('div', 'b-start'); startEl.hidden = true;
    view.append(startEl);
    const makeFrame = () => {
      const f = document.createElement('iframe');
      f.className = 'b-frame'; f.title = 'MUNITOS Browser';
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-forms allow-downloads allow-modals allow-pointer-lock allow-presentation');
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      f.loading = 'eager';
      f.hidden = true;
      f.addEventListener('load', () => onFrameLoad(f));
      f.addEventListener('error', () => progress.classList.remove('is-loading'));
      view.append(f);
      return f;
    };
    wrap.append(tabsBar, toolbar, progress, view);
    root.replaceChildren(wrap);

    let tabSeq = 0; const tabs = new Map(); let activeId = null;
    const isBookmarked = url => store.bookmarks.some(b => b.url === url);
    const pushHistory = (url, title) => {
      if (!url || url === 'munitos://home' || url === 'about:blank') return;
      const entry = { url, title: title || displayUrl(url), ts: Date.now() };
      const last = store.history[0];
      if (!last || last.url !== url) store.history.unshift(entry); else last.ts = entry.ts;
      store.history = store.history.slice(0, MAX_HISTORY); save();
    };
    const buildStart = () => {
      startEl.replaceChildren();
      startEl.append(el('h1', null, 'MUNITOS Browser'),
        el('p', null, 'Browse the web, search, bookmark and pick up where you left off — everything stays inside your MUNITOS session.'));
      const row = el('div', 'b-start-search');
      const si = el('input'); si.type = 'text'; si.placeholder = 'Search the web…'; si.setAttribute('aria-label', 'Start page search');
      const sb = el('button', null, 'Search');
      const go = () => { const q = si.value.trim(); if (q) navigate(searchUrl(q, store)); };
      sb.addEventListener('click', go);
      si.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      row.append(si, sb);
      const tiles = el('div', 'b-tiles');
      const mk = (name, url, icon, external) => {
        const t = el('button', 'b-tile');
        t.append(el('span', 'b-tile-ico', icon || '🌐'), el('span', 'b-tile-name', name), el('span', 'b-tile-url', displayUrl(url) || url));
        t.addEventListener('click', () => { if (external) openExternal(url); else navigate(url); }); return t;
      };
      QUICK.forEach(q => tiles.append(mk(q.name, q.url, q.icon, q.external)));
      store.bookmarks.slice(0, 6).forEach(b => tiles.append(mk(b.title || displayUrl(b.url), b.url, '★')));
      const hint = el('div', 'b-hint');
      hint.innerHTML = 'Search with Google / Bing / DuckDuckGo from the address bar — or type <b>g: query</b>, <b>b: query</b>, <b>d: query</b>.<br>Google &amp; YouTube block embedding, so they open in a real browser tab (↗). Everything else loads right here.';
      startEl.append(row, tiles, hint);
    };
    const syncToolbar = tab => {
      const has = Boolean(tab);
      backBtn.disabled = fwdBtn.disabled = reloadBtn.disabled = !has;
      starBtn.disabled = !has || tab.url === 'munitos://home';
      starBtn.textContent = has && tab.url !== 'munitos://home' && isBookmarked(tab.url) ? '★' : '☆';
      zoomBtn.textContent = Math.round((tab?.zoom ?? store.zoom) * 100) + '%';
      if (document.activeElement !== input) input.value = tab && tab.url !== 'munitos://home' ? displayUrl(tab.url) : '';
      const secure = tab?.url?.startsWith('https://');
      lock.textContent = !has || tab.url === 'munitos://home' ? '' : secure ? '🔒' : '⚠';
      lock.classList.toggle('is-insecure', Boolean(tab && tab.url !== 'munitos://home' && !secure));
      const z = tab?.zoom ?? store.zoom;
      const af = tab?.frame;
      if (af) {
        af.style.transform = `scale(${z})`;
        af.style.transformOrigin = 'top left';
        af.style.width = z !== 1 ? `${100 / z}%` : '';
        af.style.height = z !== 1 ? `${100 / z}%` : '';
      }
    };
    const renderTabs = () => {
      tabsBar.replaceChildren();
      for (const tab of tabs.values()) {
        const t = el('div', 'b-tab' + (tab.id === activeId ? ' is-active' : ''));
        const title = el('span', 'b-tab-title', tab.title || displayUrl(tab.url) || 'New Tab');
        title.title = tab.url || '';
        const close = el('button', 'b-tab-close', '×');
        close.setAttribute('aria-label', 'Close tab');
        close.addEventListener('click', e => { e.stopPropagation(); closeTab(tab.id); });
        t.append(title, close);
        t.addEventListener('click', () => activateTab(tab.id));
        tabsBar.append(t);
      }
      const add = el('button', 'b-newtab', '+');
      add.title = 'New tab'; add.setAttribute('aria-label', 'New tab');
      add.addEventListener('click', () => createTab());
      tabsBar.append(add);
    };
    function navigate(rawUrl) {
      const tab = tabs.get(activeId);
      const url = normalizeInput(rawUrl, store);
      // Sites that refuse embedding (Google, YouTube, …) open externally so search still works.
      if (url !== 'munitos://home' && isBlockedHost(url)) {
        openExternal(url);
        pushHistory(url, displayUrl(url));
        if (tab) syncToolbar(tab);
        return;
      }
      if (!tab) { createTab(url); return; }
      tab.url = url; tab.title = displayUrl(url) || 'New Tab';
      if (url === 'munitos://home') { try { tab.frame.src = 'about:blank'; } catch { } tab.frame.hidden = true; startEl.hidden = false; buildStart(); }
      else { startEl.hidden = true; tab.frame.hidden = false; progress.classList.add('is-loading'); tab.frame.src = url; pushHistory(url, tab.title); }
      renderTabs(); syncToolbar(tab);
    }
    function createTab(url = 'munitos://home') {
      if (tabs.size >= MAX_TABS) return null;
      const id = 'tab-' + (++tabSeq);
      const tab = { id, url: 'munitos://home', title: 'New Tab', zoom: store.zoom, frame: makeFrame() };
      tabs.set(id, tab);
      for (const t of tabs.values()) if (t !== tab) t.frame.hidden = true;
      activeId = id; navigate(url); return tab;
    }
    function activateTab(id) {
      const tab = tabs.get(id); if (!tab) return;
      activeId = id;
      const isHome = tab.url === 'munitos://home';
      startEl.hidden = !isHome;
      for (const t of tabs.values()) t.frame.hidden = (t !== tab) || isHome;
      if (isHome) buildStart();
      renderTabs(); syncToolbar(tab);
    }
    function closeTab(id) {
      const tab = tabs.get(id); if (!tab) return;
      tabs.delete(id);
      try { tab.frame.src = 'about:blank'; } catch { }
      tab.frame.remove();
      if (activeId === id) {
        const next = [...tabs.values()].pop();
        activeId = next ? next.id : null;
        if (next) activateTab(next.id);
        else { startEl.hidden = false; buildStart(); syncToolbar(null); renderTabs(); }
        return;
      }
      renderTabs();
    }
    function onFrameLoad(f) {
      progress.classList.remove('is-loading');
      let owner = null;
      for (const t of tabs.values()) if (t.frame === f) { owner = t; break; }
      if (!owner) return;
      try {
        const href = f.contentWindow?.location?.href;
        if (href && href !== 'about:blank') { owner.url = href; owner.title = f.contentWindow.document?.title || displayUrl(href); }
      } catch { }
      if (owner.id === activeId) { renderTabs(); syncToolbar(owner); }
    }
    const toggleBookmark = () => {
      const tab = tabs.get(activeId); if (!tab || tab.url === 'munitos://home') return;
      const ix = store.bookmarks.findIndex(b => b.url === tab.url);
      if (ix >= 0) store.bookmarks.splice(ix, 1);
      else store.bookmarks.unshift({ url: tab.url, title: tab.title || displayUrl(tab.url), ts: Date.now() });
      store.bookmarks = store.bookmarks.slice(0, 200); save(); syncToolbar(tab);
    };
    const cycleZoom = () => {
      const tab = tabs.get(activeId);
      const levels = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
      const next = levels[(levels.indexOf(tab?.zoom ?? store.zoom) + 1) % levels.length] ?? 1;
      store.zoom = next; if (tab) tab.zoom = next; save(); syncToolbar(tab);
    };
    on(backBtn, 'click', () => { const t = tabs.get(activeId); try { t?.frame?.contentWindow?.history.back(); } catch { } });
    on(fwdBtn, 'click', () => { const t = tabs.get(activeId); try { t?.frame?.contentWindow?.history.forward(); } catch { } });
    on(reloadBtn, 'click', () => {
      const tab = tabs.get(activeId); if (!tab) return;
      if (tab.url === 'munitos://home') { buildStart(); return; }
      try { tab.frame.contentWindow?.location.reload(); } catch { tab.frame.src = tab.url; }
      progress.classList.add('is-loading'); setTimeout(() => progress.classList.remove('is-loading'), 1200);
    });
    on(homeBtn, 'click', () => navigate('munitos://home'));
    on(extBtn, 'click', () => {
      const tab = tabs.get(activeId);
      if (tab && tab.url && tab.url !== 'munitos://home') openExternal(tab.url);
    });
    on(engineSel, 'change', () => {
      store.engine = ENGINES[engineSel.value] ? engineSel.value : 'duckduckgo';
      save();
      try { globalThis.MUNITOSNotify?.show?.('Search engine', 'Default engine: ' + ENGINES[store.engine].label, { icon: '🔎' }); } catch { }
    });
    on(starBtn, 'click', toggleBookmark);
    on(zoomBtn, 'click', cycleZoom);
    on(fsBtn, 'click', () => { try { document.fullscreenElement ? document.exitFullscreen?.() : wrap.requestFullscreen?.(); } catch { } });
    on(input, 'keydown', e => { if (e.key === 'Enter') { e.preventDefault(); navigate(input.value); input.blur(); } });
    on(input, 'focus', () => input.select());
    // frame load/error handled per-tab in makeFrame()
    buildStart();
    createTab('munitos://home');
    const api = Object.freeze({
      open: url => navigate(url),
      newTab: url => createTab(url ? normalizeInput(url, store) : 'munitos://home'),
      search: q => navigate(searchUrl(q, store)),
      bookmark: () => toggleBookmark(),
      history: () => [...store.history],
      bookmarks: () => [...store.bookmarks]
    });
    globalThis.MUNITOSBrowserAPI = api;
    return () => {
      cleanupFns.forEach(fn => { try { fn(); } catch { } });
      for (const t of tabs.values()) { try { t.frame.src = 'about:blank'; } catch { } }
      tabs.clear();
      root.replaceChildren();
      if (globalThis.MUNITOSBrowserAPI === api) delete globalThis.MUNITOSBrowserAPI;
    };
  };
  /*__PART3__*/
})();
