(() => {
  'use strict';
  const APP_ID = 'calculator';
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = String(x); return n; };
  const KEYS = ['C','⌫','(',')','%','7','8','9','÷','x²','4','5','6','×','√','1','2','3','−','π','0','.','±','+','e','='];
  function evaluate(expr) {
    let s = String(expr).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'Math.PI').replace(/e(?![a-zA-Z])/g, 'Math.E').replace(/√/g, 'Math.sqrt');
    if (!/^[0-9+\-*/().\sA-Za-z]*$/.test(s)) throw new Error('Invalid');
    if (!/^[0-9+\-*/().\sMathPIx]*$/.test(s.replace(/Math\.(PI|E|sqrt)/g, ''))) throw new Error('Invalid chars');
    const fn = new Function('"use strict";return (' + s + ');');
    const v = fn();
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('Math error');
    return v;
  }
  const mount = ({ root }) => {
    if (!root) throw new Error('CALC_ROOT_UNAVAILABLE');
    const wrap = el('div', 'munitos-calc');
    const disp = el('div', 'c-display');
    const exprEl = el('div', 'c-expr', '');
    const valEl = el('div', 'c-value', '0');
    disp.append(exprEl, valEl);
    const grid = el('div', 'c-grid');
    const histEl = el('div', 'c-hist');
    const hist = [];
    let expr = '';
    const renderHist = () => {
      histEl.replaceChildren();
      if (!hist.length) { histEl.append(el('div', null, 'History is empty.')); return; }
      hist.slice(-6).reverse().forEach(h => {
        const b = el('button', null, h);
        b.addEventListener('click', () => { expr = h.split('=')[1]?.trim().replace(/\s.*$/, '') || expr; valEl.textContent = expr || '0'; });
        histEl.append(b, document.createElement('br'));
      });
    };
    const setVal = v => { valEl.textContent = v === '' ? '0' : v; exprEl.textContent = expr ? expr + ' =' : ''; };
    const press = k => {
      if (k === 'C') { expr = ''; setVal(''); return; }
      if (k === '⌫') { expr = expr.slice(0, -1); setVal(expr); return; }
      if (k === '=') {
        if (!expr.trim()) return;
        try {
          const v = evaluate(expr);
          const out = Number.isInteger(v) ? String(v) : String(Math.round(v * 1e10) / 1e10);
          hist.push(expr + ' = ' + out); renderHist();
          exprEl.textContent = expr + ' =';
          expr = out; valEl.textContent = out;
        } catch { valEl.textContent = 'Error'; exprEl.textContent = expr; }
        return;
      }
      if (k === '±') { expr = expr.startsWith('-') ? expr.slice(1) : '-' + expr; setVal(expr); return; }
      if (k === 'x²') { expr = expr ? '(' + expr + ')*(' + expr + ')' : expr; setVal(expr); return; }
      if (k === '√') { expr += '√('; setVal(expr); return; }
      expr += k; setVal(expr);
    };
    KEYS.forEach(k => {
      const b = el('button', 'c-key' + (/[÷×−+%√πe²]/.test(k) ? ' op' : '') + (k === '=' ? ' eq' : '') + (k === 'C' ? ' danger' : ''), k);
      b.addEventListener('click', () => press(k));
      grid.append(b);
    });
    wrap.append(disp, grid, histEl);
    root.replaceChildren(wrap);
    renderHist();
    const kd = e => {
      if (!root.isConnected) return;
      if (/^[0-9.+\-*/%()=]$/.test(e.key)) press(e.key === '*' ? '×' : e.key === '/' ? '÷' : e.key === '-' ? '−' : e.key);
      else if (e.key === 'Enter' || e.key === '=') press('=');
      else if (e.key === 'Backspace') press('⌫');
      else if (e.key === 'Escape') press('C');
    };
    document.addEventListener('keydown', kd);
    return () => { document.removeEventListener('keydown', kd); root.replaceChildren(); };
  };
  window.dispatchEvent(new CustomEvent('munitos-internal:application-module-ready', { detail: Object.freeze({ id: APP_ID, mount }) }));
})();
