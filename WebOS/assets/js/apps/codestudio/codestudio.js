(() => {
  'use strict';
  const APP_ID = 'codestudio';
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = String(x); return n; };
  const DEFAULT_HTML = '<!doctype html>\n<html>\n<head><meta charset="utf-8"><title>Hello MUNITOS</title></head>\n<body style="font-family:system-ui;padding:24px">\n  <h1>Hello from Code Studio</h1>\n  <p>Edit the code on the left and press <b>Run</b>.</p>\n</body>\n</html>';
  const mount = ({ root }) => {
    if (!root) throw new Error('CODE_ROOT_UNAVAILABLE');
    const fs = globalThis.MUNITOSCoreAPI?.filesystem || globalThis[Symbol.for('MUNITOS.fs.internal')]?.api || null;
    const home = '/home/munitos';
    const wrap = el('div', 'munitos-code');
    const bar = el('div', 'cs-bar');
    const pathInput = el('input', 'cs-path');
    pathInput.placeholder = home + '/project/index.html'; pathInput.value = home + '/project/index.html';
    const btnNew = el('button', null, 'New'), btnOpen = el('button', null, 'Open'),
      btnSave = el('button', null, 'Save'), btnRun = el('button', 'primary', 'Run'),
      btnDl = el('button', null, 'Download');
    const fileInput = document.createElement('input'); fileInput.type = 'file';
    fileInput.accept = '.html,.js,.css,.txt,.json'; fileInput.hidden = true;
    bar.append(btnNew, btnOpen, btnSave, btnRun, btnDl, pathInput, fileInput);
    const main = el('div', 'cs-main');
    const ew = el('div', 'cs-editor-wrap');
    const lines = el('div', 'cs-lines', '1');
    const edit = el('textarea', 'cs-edit');
    edit.spellcheck = false; edit.value = DEFAULT_HTML;
    const hl = el('pre', 'cs-highlight');
    hl.setAttribute('aria-hidden', 'true');
    const hlCode = document.createElement('code');
    hl.append(hlCode);
    ew.append(hl, lines, edit);
    const prev = el('div', 'cs-preview');
    const phead = el('div', 'cs-preview-head'); phead.append(el('span', null, 'Preview'));
    const frame = document.createElement('iframe');
    frame.className = 'cs-frame'; frame.title = 'Code preview';
    frame.setAttribute('sandbox', 'allow-scripts allow-modals allow-popups');
    prev.append(phead, frame);
    main.append(ew, prev);
    const findbar = el('div', 'cs-findbar');
    findbar.hidden = true;
    const findInput = el('input'); findInput.placeholder = 'Find…'; findInput.setAttribute('aria-label', 'Find');
    const replInput = el('input'); replInput.placeholder = 'Replace with…'; replInput.setAttribute('aria-label', 'Replace with');
    const btnFindNext = el('button', null, 'Find next ↓');
    const btnRepl = el('button', null, 'Replace');
    const btnReplAll = el('button', null, 'Replace all');
    const findCount = el('span', null, '');
    findCount.style.cssText = 'font-size:11px;color:#9aa3ad';
    findbar.append(findInput, btnFindNext, replInput, btnRepl, btnReplAll, findCount);
    const status = el('div', 'cs-status');
    const stL = el('span', null, 'Ready'), stR = el('span', null, '');
    status.append(stL, stR);
    wrap.append(bar, findbar, main, status);
    root.replaceChildren(wrap);
    const setStatus = (m, err) => { stL.textContent = m; stL.style.color = err ? '#fca5a5' : ''; };
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const highlight = code => {
      let h = esc(code);
      h = h.replace(/(\/\/.*$)|(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)/gm, (m, com, com2, str) => {
        const txt = com || com2 || str;
        const cls = str ? 'tk-str' : 'tk-com';
        return `<span class="${cls}">${txt}</span>`;
      });
      h = h.replace(/\b(const|let|var|function|return|if|else|for|while|do|new|class|extends|import|from|export|await|async|try|catch|throw|switch|case|break|continue|typeof|instanceof|in|of|void|delete|yield)\b/g, '<span class="tk-kw">$1</span>');
      h = h.replace(/\b(true|false|null|undefined|this)\b/g, '<span class="tk-lit">$1</span>');
      h = h.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tk-num">$1</span>');
      h = h.replace(/(&lt;\/?[a-zA-Z][\w-]*)/g, '<span class="tk-tag">$1</span>');
      return h + '\n';
    };
    const syncLines = () => {
      const n = edit.value.split('\n').length;
      let s = ''; for (let i = 1; i <= n; i++) s += i + '\n';
      lines.textContent = s; lines.scrollTop = edit.scrollTop;
      hlCode.innerHTML = highlight(edit.value);
      hl.scrollTop = edit.scrollTop; hl.scrollLeft = edit.scrollLeft;
      const before = edit.value.slice(0, edit.selectionStart);
      stR.textContent = `Ln ${before.split('\n').length}, Col ${before.length - before.lastIndexOf('\n')} · ${edit.value.length} chars`;
    };
    const run = async () => {
      const code = edit.value;
      const isHtml = /\.html?$/i.test(pathInput.value) || /<(!doctype|html|body)/i.test(code.slice(0, 500));
      if (isHtml) { frame.srcdoc = code; setStatus('Running HTML preview…'); return; }
      if (/\.m?js$/i.test(pathInput.value)) {
        setStatus('Running in GodKernel sandbox…');
        try {
          const gk = globalThis.MUNITOSGodKernel;
          if (!gk?.sandbox?.run) throw new Error('GodKernel sandbox unavailable — open the desktop build.');
          const result = await gk.sandbox.run(code, { principal: 'desktop', timeoutMs: 8000 });
          const logs = result.logs || [];
          setStatus((logs.length ? logs.join('\n') : 'JS executed (no output).') + `  ·  ${result.ms ?? 0}ms · pid ${result.pid ?? '?'}`);
        } catch (e) { setStatus('JS error: ' + (e?.message || e), true); }
        return;
      }
      frame.srcdoc = '<pre style="font-family:monospace;padding:16px;white-space:pre-wrap">' + code.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</pre>';
      setStatus('Previewing as text.');
    };
    const save = () => {
      const path = (pathInput.value.trim() || (home + '/project/index.html'));
      if (!fs) { setStatus('Virtual filesystem unavailable.', true); return; }
      try {
        const dir = path.slice(0, path.lastIndexOf('/'));
        if (dir && dir !== path && !fs.exists?.(dir)) { try { fs.mkdir?.(dir, { recursive: true }); } catch { } }
        if (fs.exists?.(path)) fs.write?.(path, edit.value, { replace: true });
        else fs.createFile?.(path, edit.value);
        pathInput.value = path; setStatus('Saved to ' + path);
      } catch (e) { setStatus('Save failed: ' + (e?.message || e), true); }
    };
    const open = path => {
      if (!path || !fs) return;
      try {
        const content = fs.read?.(path);
        if (typeof content !== 'string') { setStatus('Cannot read ' + path, true); return; }
        edit.value = content; pathInput.value = path; syncLines(); setStatus('Opened ' + path);
      } catch (e) { setStatus('Open failed: ' + (e?.message || e), true); }
    };
    const download = () => {
      const url = URL.createObjectURL(new Blob([edit.value], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url; a.download = pathInput.value.split('/').pop() || 'code.txt';
      a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    const findNext = () => {
      const q = findInput.value;
      if (!q) return;
      const from = edit.selectionEnd;
      const ix = edit.value.indexOf(q, from);
      const target = ix >= 0 ? ix : edit.value.indexOf(q);
      if (target < 0) { findCount.textContent = 'Not found'; return; }
      edit.focus();
      edit.setSelectionRange(target, target + q.length);
      const count = edit.value.split(q).length - 1;
      findCount.textContent = `${count} match${count === 1 ? '' : 'es'}`;
    };
    const doReplace = all => {
      const q = findInput.value; if (!q) return;
      const r = replInput.value;
      if (all) {
        const count = edit.value.split(q).length - 1;
        edit.value = edit.value.split(q).join(r);
        findCount.textContent = `Replaced ${count}`;
      } else {
        const s = edit.selectionStart, en2 = edit.selectionEnd;
        if (edit.value.slice(s, en2) === q) {
          edit.value = edit.value.slice(0, s) + r + edit.value.slice(en2);
          edit.setSelectionRange(s, s + r.length);
          findCount.textContent = 'Replaced 1';
        } else { findNext(); return; }
      }
      syncLines();
    };
    btnFindNext.addEventListener('click', findNext);
    btnRepl.addEventListener('click', () => doReplace(false));
    btnReplAll.addEventListener('click', () => doReplace(true));
    findInput.addEventListener('keydown', e => { if (e.key === 'Enter') findNext(); });
    const kd = e => {
      if (e.key === 'Tab' && document.activeElement === edit) {
        e.preventDefault();
        const s = edit.selectionStart;
        edit.value = edit.value.slice(0, s) + '  ' + edit.value.slice(edit.selectionEnd);
        edit.selectionStart = edit.selectionEnd = s + 2; syncLines();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); save(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); findbar.hidden = false; findInput.focus(); findInput.select(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'h' || e.key === 'H')) { e.preventDefault(); findbar.hidden = false; replInput.focus(); }
    };
    document.addEventListener('keydown', kd);
    edit.addEventListener('input', syncLines);
    edit.addEventListener('scroll', () => { lines.scrollTop = edit.scrollTop; hl.scrollTop = edit.scrollTop; hl.scrollLeft = edit.scrollLeft; });
    edit.addEventListener('click', syncLines);
    edit.addEventListener('keyup', syncLines);
    btnNew.addEventListener('click', () => { edit.value = DEFAULT_HTML; pathInput.value = home + '/project/index.html'; syncLines(); setStatus('New file'); });
    btnOpen.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
      const f = fileInput.files?.[0]; if (!f) return;
      try { edit.value = await f.text(); pathInput.value = home + '/project/' + f.name; syncLines(); setStatus('Loaded ' + f.name); }
      catch { setStatus('Load failed', true); }
    });
    btnSave.addEventListener('click', save);
    btnRun.addEventListener('click', run);
    btnDl.addEventListener('click', download);
    syncLines(); run();
    globalThis.MUNITOSCodeStudioAPI = Object.freeze({ open, save, run, getCode: () => edit.value, setCode: v => { edit.value = String(v ?? ''); syncLines(); } });
    return () => { document.removeEventListener('keydown', kd); root.replaceChildren(); delete globalThis.MUNITOSCodeStudioAPI; };
  };
  /*__CODE3__*/
})();
