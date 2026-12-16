(() => {
  'use strict';
  const APP_ID = 'taskmanager';
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = String(x); return n; };
  const fmtMB = b => (b / 1048576).toFixed(1) + ' MB';
  const mount = ({ root }) => {
    if (!root) throw new Error('TASK_ROOT_UNAVAILABLE');
    const wrap = el('div', 'munitos-task');
    const head = el('div', 't-head');
    const refreshBtn = el('button', null, '↻ Refresh');
    const autoChk = document.createElement('label');
    autoChk.style.cssText = 'display:inline-flex;gap:6px;align-items:center;font-size:12px;color:#9aa3ad';
    const autoBox = document.createElement('input'); autoBox.type = 'checkbox'; autoBox.checked = true;
    autoChk.append(autoBox, document.createTextNode('Auto-refresh (2s)'));
    head.append(refreshBtn, autoChk);
    const stats = el('div', 't-stats');
    const mkStat = k => {
      const s = el('div', 't-stat');
      s.append(el('div', 'k', k), el('div', 'v', '—'));
      const bar = el('div', 't-bar'); const fill = el('div', 't-fill'); fill.style.width = '0%';
      bar.append(fill); s.append(bar); stats.append(s);
      return { v: s.querySelector('.v'), fill };
    };
    const sWin = mkStat('Open windows'), sMem = mkStat('JS heap'), sCpu = mkStat('CPU cores'), sUptime = mkStat('Session uptime');
    const tableWrap = el('div', 't-table');
    wrap.append(head, stats, tableWrap);
    root.replaceChildren(wrap);

    const bootAt = Date.now();
    const GK = () => globalThis.MUNITOSGodKernel;
    const getWindows = () => {
      const gk = GK();
      if (gk?.windows?.list) {
        try {
          return gk.windows.list().map(w => ({
            id: String(w.id || ''),
            name: String(w.name || w.id || ''),
            icon: String(w.icon || ''),
            minimized: w.minimized === true || w.status === 'minimized',
            maximized: w.maximized === true || w.status === 'maximized',
            focused: w.focused === true,
            size: String(w.size || '')
          })).filter(w => w.id);
        } catch { }
      }
      // DOM fallback (same behavior as before GodKernel).
      const api = globalThis.MUNITOSApplicationsAPI;
      const layer = document.getElementById('window-layer');
      const list = [];
      if (layer) {
        layer.querySelectorAll('.app-window[data-window-id]').forEach(wn => {
          const id = wn.dataset.windowId || wn.getAttribute('data-window-id');
          if (!id) return;
          const titleEl = wn.querySelector('.window-title, [data-window-title]');
          const app = api?.get?.(id);
          const rect = wn.getBoundingClientRect();
          list.push({
            id,
            name: app?.name || titleEl?.textContent?.trim() || id,
            icon: app?.icon || '',
            minimized: wn.classList.contains('is-minimized') || wn.classList.contains('minimized'),
            maximized: wn.classList.contains('is-maximized'),
            focused: wn.classList.contains('is-focused'),
            size: `${Math.round(rect.width)}×${Math.round(rect.height)}`
          });
        });
      }
      return list;
    };
    const winAction = (action, id) => {
      const gk = GK();
      if (gk?.windows?.[action]) {
        try { return gk.windows[action](id) === true; } catch { }
      }
      const wn = document.querySelector(`#window-layer .app-window[data-window-id="${CSS.escape(id)}"]`);
      if (!wn) return false;
      if (action === 'close') wn.querySelector('[data-window-action="close"], [data-action="close"], .window-close, [aria-label*="Close" i]')?.click();
      else if (action === 'focus' || action === 'restore') {
        const tb = document.querySelector(`[data-window-toggle="${CSS.escape(id)}"]`);
        if (tb) tb.click(); else { wn.hidden = false; wn.classList.remove('is-minimized'); }
      } else if (action === 'minimize') wn.querySelector('[data-window-action="minimize"]')?.click();
      else if (action === 'toggleMaximize') wn.querySelector('[data-window-action="maximize"]')?.click();
      else return false;
      return true;
    };
    const kill = id => { winAction('close', id); setTimeout(render, 120); };
    const focusWin = id => { winAction('focus', id); setTimeout(render, 120); };
    const toggleSnap = id => {
      const wn = document.querySelector(`#window-layer .app-window[data-window-id="${CSS.escape(id)}"]`);
      if (!wn) return;
      globalThis.MUNITOSGodMode?.snap?.(wn.dataset.side === 'left' ? 'full' : 'left');
    };

    let timer = null;
    function render() {
      const wins = getWindows();
      sWin.v.textContent = String(wins.length);
      sWin.fill.style.width = Math.min(100, wins.length * 10) + '%';
      const mem = performance.memory;
      if (mem) {
        sMem.v.textContent = fmtMB(mem.usedJSHeapSize);
        sMem.fill.style.width = Math.min(100, mem.usedJSHeapSize / Math.max(1, mem.jsHeapSizeLimit) * 100) + '%';
      } else { sMem.v.textContent = 'N/A'; }
      sCpu.v.textContent = String(navigator.hardwareConcurrency || '?');
      sCpu.fill.style.width = '55%';
      const up = Math.floor((Date.now() - bootAt) / 1000);
      sUptime.v.textContent = `${String(Math.floor(up / 3600)).padStart(2, '0')}:${String(Math.floor(up / 60) % 60).padStart(2, '0')}:${String(up % 60).padStart(2, '0')}`;
      sUptime.fill.style.width = '30%';

      tableWrap.replaceChildren();
      if (!wins.length) { tableWrap.append(el('div', 't-empty', 'No open windows. Launch something from the Start menu.')); return; }
      const table = document.createElement('table');
      const thead = document.createElement('thead');
      const tr = document.createElement('tr');
      ['Application', 'Status', 'Size', 'Actions'].forEach(h => { const th = document.createElement('th'); th.textContent = h; tr.append(th); });
      thead.append(tr);
      const tbody = document.createElement('tbody');
      wins.forEach(w => {
        const r = document.createElement('tr');
        if (w.focused) r.className = 'is-focused-row';
        const c1 = document.createElement('td');
        const span = el('span', 't-app');
        if (w.icon) { const img = document.createElement('img'); img.src = w.icon; img.alt = ''; img.onerror = () => img.remove(); span.append(img); }
        span.append(document.createTextNode(w.name + ' (' + w.id + ')'));
        c1.append(span);
        const c2 = document.createElement('td');
        c2.textContent = w.minimized ? 'Minimized' : w.maximized ? 'Maximized' : w.focused ? 'Focused' : 'Running';
        const c3 = document.createElement('td'); c3.textContent = w.size;
        const c4 = document.createElement('td');
        const fb = el('button', 't-focus', 'Bring to front');
        fb.addEventListener('click', () => focusWin(w.id));
        const kb = el('button', 't-kill', 'End task');
        kb.addEventListener('click', () => kill(w.id));
        c4.append(fb, kb);
        r.append(c1, c2, c3, c4); tbody.append(r);
      });
      table.append(thead, tbody);
      tableWrap.append(table);
    }
    refreshBtn.addEventListener('click', render);
    const schedule = () => {
      if (timer) clearInterval(timer);
      if (autoBox.checked) timer = setInterval(() => { if (root.isConnected) render(); }, 2000);
    };
    autoBox.addEventListener('change', schedule);
    render(); schedule();
    return () => { if (timer) clearInterval(timer); root.replaceChildren(); };
  };
  window.dispatchEvent(new CustomEvent('munitos-internal:application-module-ready', { detail: Object.freeze({ id: APP_ID, mount }) }));
})();
