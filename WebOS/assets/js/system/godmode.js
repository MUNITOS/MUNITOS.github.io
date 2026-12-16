(() => {
  'use strict';
  if (window.__MUNITOS_GODMODE__) return;
  window.__MUNITOS_GODMODE__ = true;
  const ACCENTS = ['sapphire', 'violet', 'emerald', 'crimson', 'gold', 'cyan'];
  const PREF_KEY = 'munitos.godmode.v1';
  const loadPrefs = () => {
    try {
      const v = JSON.parse(localStorage.getItem(PREF_KEY) || 'null') || {};
      return { accent: ACCENTS.includes(v.accent) ? v.accent : 'sapphire', parallax: v.parallax !== false, widgets: v.widgets !== false };
    } catch { return { accent: 'sapphire', parallax: true, widgets: true }; }
  };
  const prefs = loadPrefs();
  const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch { } };
  const applyAccent = name => {
    prefs.accent = ACCENTS.includes(name) ? name : 'sapphire';
    if (prefs.accent === 'sapphire') delete document.documentElement.dataset.accent;
    else document.documentElement.dataset.accent = prefs.accent;
    savePrefs();
  };
  applyAccent(prefs.accent);
  document.body.classList.toggle('god-parallax', prefs.parallax);

  let stackEl = null;
  const ensureStack = () => {
    if (stackEl && stackEl.isConnected) return stackEl;
    stackEl = document.createElement('div');
    stackEl.className = 'god-notif-stack';
    stackEl.setAttribute('aria-live', 'polite');
    document.body.append(stackEl);
    return stackEl;
  };
  const notify = (title, message = '', opts = {}) => {
    const stack = ensureStack();
    const toast = document.createElement('div');
    toast.className = 'god-toast'; toast.setAttribute('role', 'status');
    const ico = document.createElement('span'); ico.className = 'god-toast-ico'; ico.textContent = opts.icon || '🔔';
    const body = document.createElement('div'); body.className = 'god-toast-body';
    const t = document.createElement('div'); t.className = 'god-toast-title'; t.textContent = String(title || 'MUNITOS');
    body.append(t);
    if (message) { const m = document.createElement('div'); m.className = 'god-toast-msg'; m.textContent = String(message); body.append(m); }
    const x = document.createElement('button');
    x.className = 'god-toast-x'; x.textContent = '×'; x.setAttribute('aria-label', 'Dismiss notification');
    const dismiss = () => { if (!toast.classList.contains('is-leaving')) { toast.classList.add('is-leaving'); setTimeout(() => toast.remove(), 280); } };
    x.addEventListener('click', dismiss);
    toast.append(ico, body, x);
    if (opts.onClick) { toast.style.cursor = 'pointer'; toast.addEventListener('click', e => { if (e.target !== x) { try { opts.onClick(); } catch { } dismiss(); } }); }
    stack.append(toast);
    while (stack.children.length > 5) stack.firstElementChild?.remove();
    setTimeout(dismiss, opts.timeout ?? 5200);
    return dismiss;
  };
  Object.defineProperty(window, 'MUNITOSNotify', { value: Object.freeze({ show: notify, toast: notify }), writable: false, configurable: true, enumerable: true });

  const launch = id => {
    const api = window.MUNITOSApplicationsAPI;
    if (!api) return;
    try {
      const app = api.get?.(id);
      if (app && !app.installed) { const r = api.install?.(id); r?.catch?.(() => {}); }
      api.launch?.(id);
    } catch (e) { console.warn('launch failed', id, e); }
  };

  const buildWidgets = () => {
    const desktop = document.getElementById('desktop');
    if (!desktop || document.querySelector('.god-widgets')) return;
    const wrap = document.createElement('div'); wrap.className = 'god-widgets';
    const clockW = document.createElement('div'); clockW.className = 'god-widget';
    const clockEl = document.createElement('div'); clockEl.className = 'w-clock'; clockEl.textContent = '--:--';
    const dateEl = document.createElement('div'); dateEl.className = 'w-date'; dateEl.textContent = '—';
    clockW.append(clockEl, dateEl);
    const sysW = document.createElement('div'); sysW.className = 'god-widget';
    const rows = {};
    [['Apps', 'apps'], ['Windows', 'wins'], ['Heap', 'heap'], ['Cores', 'cores'], ['Network', 'net']].forEach(([label, key]) => {
      const r = document.createElement('div'); r.className = 'w-row';
      const s = document.createElement('span'); s.textContent = label;
      const b = document.createElement('b'); b.textContent = '—';
      r.append(s, b); sysW.append(r); rows[key] = b;
    });
    const actW = document.createElement('div'); actW.className = 'god-widget';
    const actTitle = document.createElement('div');
    actTitle.style.cssText = 'font-size:11px;letter-spacing:.12em;opacity:.7;font-weight:700;margin-bottom:8px';
    actTitle.textContent = 'QUICK LAUNCH';
    const actGrid = document.createElement('div'); actGrid.className = 'w-actions';
    [['🌐', 'browser'], ['💻', 'codestudio'], ['🧮', 'calculator'], ['📁', 'fileexplorer'], ['🗒', 'notepad'], ['📊', 'taskmanager']].forEach(([icon, id]) => {
      const b = document.createElement('button');
      b.textContent = icon; b.title = id; b.setAttribute('aria-label', 'Launch ' + id);
      b.addEventListener('click', () => launch(id));
      actGrid.append(b);
    });
    actW.append(actTitle, actGrid);
    wrap.append(clockW, sysW, actW);
    desktop.append(wrap);
    const tick = () => {
      if (!wrap.isConnected) return;
      const now = new Date();
      clockEl.textContent = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(now);
      dateEl.textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(now);
      const api = window.MUNITOSApplicationsAPI;
      rows.apps.textContent = String(api?.list?.().filter(a => a.installed).length ?? '—');
      rows.wins.textContent = String(document.querySelectorAll('.app-window[data-window-id]').length);
      const mem = performance.memory;
      rows.heap.textContent = mem ? (mem.usedJSHeapSize / 1048576).toFixed(1) + ' MB' : 'N/A';
      rows.cores.textContent = String(navigator.hardwareConcurrency || '?');
      rows.net.textContent = navigator.onLine ? 'Online' : 'Offline';
    };
    tick(); setInterval(tick, 2000);
  };
  let paletteCleanup = null;
  const cycleAccent = () => {
    const next = ACCENTS[(ACCENTS.indexOf(prefs.accent) + 1) % ACCENTS.length];
    applyAccent(next);
    notify('Accent theme', 'Now using ' + next, { icon: '🎨' });
  };
  const openPalette = () => {
    if (paletteCleanup) { paletteCleanup(); return; }
    const api = window.MUNITOSApplicationsAPI;
    const apps = api?.list?.() || [];
    const backdrop = document.createElement('div'); backdrop.className = 'god-palette-backdrop';
    const pal = document.createElement('div'); pal.className = 'god-palette';
    pal.setAttribute('role', 'dialog'); pal.setAttribute('aria-label', 'Command palette');
    const input = document.createElement('input');
    input.type = 'text'; input.placeholder = 'Search apps, actions…'; input.setAttribute('aria-label', 'Search commands');
    const listEl = document.createElement('div'); listEl.className = 'god-pal-list';
    const foot = document.createElement('div'); foot.className = 'god-pal-foot';
    foot.innerHTML = '<span>↑↓ navigate</span><span>↵ launch</span><span>esc close</span><span>Ctrl+K toggle</span>';
    pal.append(input, listEl, foot); backdrop.append(pal); document.body.append(backdrop);
    let items = []; let active = 0;
    const actions = [
      { label: 'Open Browser', hint: 'browser', icon: '🌐', run: () => launch('browser') },
      { label: 'Open Code Studio', hint: 'codestudio', icon: '💻', run: () => launch('codestudio') },
      { label: 'Open Task Manager', hint: 'taskmanager', icon: '📊', run: () => launch('taskmanager') },
      { label: 'Toggle accent theme', hint: 'theme', icon: '🎨', run: () => cycleAccent() }
    ];
    const recompute = () => {
      const q = input.value.trim().toLowerCase();
      const appItems = apps.filter(a => !q || (a.name + ' ' + a.id).toLowerCase().includes(q)).map(a => ({
        label: a.name, hint: a.installed ? 'installed' : 'available', icon: a.icon, isImage: true, run: () => launch(a.id)
      }));
      items = [...appItems, ...actions.filter(a => !q || (a.label + ' ' + a.hint).toLowerCase().includes(q))];
      active = Math.min(active, Math.max(0, items.length - 1));
      listEl.replaceChildren();
      if (!items.length) {
        const d = document.createElement('div');
        d.style.cssText = 'padding:16px;color:#8b93a7;font-size:13px'; d.textContent = 'No results.';
        listEl.append(d); return;
      }
      items.forEach((item, i) => {
        const b = document.createElement('button');
        b.className = 'god-pal-item' + (i === active ? ' is-active' : '');
        if (item.isImage && item.icon) {
          const img = document.createElement('img'); img.src = item.icon; img.alt = '';
          img.onerror = () => { const s = document.createElement('span'); s.textContent = '▦'; img.replaceWith(s); };
          b.append(img);
        } else { const s = document.createElement('span'); s.textContent = item.icon || '▦'; s.style.fontSize = '18px'; b.append(s); }
        const lb = document.createElement('span'); lb.textContent = item.label;
        const sm = document.createElement('small'); sm.textContent = item.hint || '';
        b.append(lb, sm);
        b.addEventListener('click', () => { close(); item.run(); });
        b.addEventListener('mouseenter', () => { active = i; syncActive(); });
        listEl.append(b);
      });
    };
    const syncActive = () => {
      [...listEl.children].forEach((c, i) => c.classList.toggle('is-active', i === active));
      listEl.children[active]?.scrollIntoView({ block: 'nearest' });
    };
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(items.length - 1, active + 1); syncActive(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); syncActive(); }
      else if (e.key === 'Enter') { e.preventDefault(); const it = items[active]; close(); it?.run(); }
    };
    const onBackdrop = e => { if (e.target === backdrop) close(); };
    input.addEventListener('input', () => { active = 0; recompute(); });
    input.addEventListener('keydown', onKey);
    backdrop.addEventListener('pointerdown', onBackdrop);
    const close = () => {
      input.removeEventListener('keydown', onKey);
      backdrop.removeEventListener('pointerdown', onBackdrop);
      backdrop.remove(); paletteCleanup = null;
    };
    paletteCleanup = close;
    recompute(); setTimeout(() => input.focus(), 30);
  };
  const focusedWindowEl = () => {
    const wins = [...document.querySelectorAll('.app-window[data-window-id]')].filter(w => !w.classList.contains('is-minimized'));
    return wins[wins.length - 1] || null;
  };
  const snapWindow = (elWin, side) => {
    if (!elWin) return;
    const layer = document.getElementById('window-layer') || document.getElementById('desktop');
    const bounds = layer?.getBoundingClientRect();
    if (!bounds) return;
    const w = Math.round(bounds.width / 2);
    const h = Math.round(bounds.height);
    if (side === 'left') Object.assign(elWin.style, { left: '0px', top: '0px', width: w + 'px', height: h + 'px' });
    else if (side === 'right') Object.assign(elWin.style, { left: (bounds.width - w) + 'px', top: '0px', width: w + 'px', height: h + 'px' });
    else if (side === 'full') Object.assign(elWin.style, { left: '0px', top: '0px', width: bounds.width + 'px', height: bounds.height + 'px' });
    elWin.classList.remove('god-snap-flash');
    void elWin.offsetWidth;
    elWin.classList.add('god-snap-flash');
  };

  document.addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey;
    const k = String(e.key || '').toLowerCase();
    if (mod && k === 'k') { e.preventDefault(); openPalette(); }
    else if (mod && e.shiftKey && k === 'b') { e.preventDefault(); launch('browser'); }
    else if (mod && e.shiftKey && k === 'c') { e.preventDefault(); launch('codestudio'); }
    else if (mod && e.shiftKey && k === 't') { e.preventDefault(); launch('taskmanager'); }
    else if ((e.metaKey || e.ctrlKey) && e.altKey && k === 'l') { e.preventDefault(); snapWindow(focusedWindowEl(), 'left'); }
    else if ((e.metaKey || e.ctrlKey) && e.altKey && k === 'r') { e.preventDefault(); snapWindow(focusedWindowEl(), 'right'); }
    else if ((e.metaKey || e.ctrlKey) && e.altKey && k === 'f') { e.preventDefault(); snapWindow(focusedWindowEl(), 'full'); }
    else if (e.key === 'Meta' || e.key === 'OS') {
      const btn = document.getElementById('start-button');
      btn?.click();
    }
  });

  document.addEventListener('pointermove', e => {
    if (!prefs.parallax) return;
    const x = (e.clientX / Math.max(1, innerWidth)) - 0.5;
    const y = (e.clientY / Math.max(1, innerHeight)) - 0.5;
    document.documentElement.style.setProperty('--god-px', (x * -14).toFixed(1) + 'px');
    document.documentElement.style.setProperty('--god-py', (y * -10).toFixed(1) + 'px');
  }, { passive: true });

  const focusObserver = new MutationObserver(() => {
    const active = document.querySelector('.app-window[data-window-active="true"]');
    document.querySelectorAll('.app-window.is-focused').forEach(w => w.classList.remove('is-focused'));
    active?.classList.add('is-focused');
  });
  focusObserver.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-window-active'] });

  const boot = () => {
    if (prefs.widgets) buildWidgets();
    document.querySelectorAll('.clock-block').forEach(cb => {
      const timeEl = cb.querySelector('#clock-time') || cb.children[0];
      const dateEl = cb.querySelector('#clock-date') || cb.children[1];
      if (timeEl && !timeEl.classList.contains('clock-time')) timeEl.classList.add('clock-time');
      if (dateEl && !dateEl.classList.contains('clock-date')) dateEl.classList.add('clock-date');
      if (!cb.dataset.godbound) {
        cb.dataset.godbound = '1';
        cb.setAttribute('role', 'button');
        cb.setAttribute('title', 'Open Task Manager');
        cb.style.cursor = 'pointer';
        cb.addEventListener('click', () => launch('taskmanager'));
      }
    });
    const startSearch = document.querySelector('.god-start-search');
    if (!startSearch) {
      const tiles = document.getElementById('start-tiles');
      const menu = document.getElementById('start-menu');
      if (tiles && menu) {
        const s = document.createElement('input');
        s.type = 'search'; s.className = 'god-start-search';
        s.placeholder = 'Search apps…';
        s.setAttribute('aria-label', 'Search applications');
        s.style.cssText = 'width:min(520px,calc(100% - 32px));height:44px;margin:14px auto 4px;display:block;padding:0 18px;border-radius:22px;border:1px solid rgba(var(--god-accent-rgb),.45);background:rgba(10,12,20,.55);color:#fff;outline:none;font-size:14px';
        s.addEventListener('input', () => {
          const q = s.value.trim().toLowerCase();
          tiles.querySelectorAll('.start-tile, .start-tile-pair').forEach(t => {
            const pairTiles = t.classList.contains('start-tile-pair') ? [...t.querySelectorAll('.start-tile')] : [t];
            if (t.classList.contains('start-tile-pair')) {
              const any = pairTiles.some(x => (x.textContent || '').toLowerCase().includes(q) || (x.dataset.launchApp || '').includes(q));
              t.style.display = any || !q ? '' : 'none';
            } else {
              t.style.display = !q || (t.textContent || '').toLowerCase().includes(q) ? '' : 'none';
            }
          });
        });
        const content = menu.querySelector('.start-content');
        if (content) content.prepend(s);
      }
    }
    notify('MUNITOS God Mode', 'Press Ctrl+K for the command palette. Drag windows, snap with Ctrl+Alt+L/R/F.', { icon: '✨' });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
  window.addEventListener('munitos:desktop-ready', () => setTimeout(boot, 350));

  Object.defineProperty(window, 'MUNITOSGodMode', {
    value: Object.freeze({
      version: '2.9.1',
      notify, openPalette, launch,
      setAccent: applyAccent,
      cycleAccent,
      prefs: () => ({ ...prefs }),
      snap: side => snapWindow(focusedWindowEl(), side)
    }),
    writable: false, configurable: true, enumerable: true
  });
})();
