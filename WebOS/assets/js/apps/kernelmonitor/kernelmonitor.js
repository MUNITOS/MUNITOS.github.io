(() => {
  'use strict';
  const APP_ID = 'kernelmonitor';
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = String(x); return n; };
  const pill = (text, cls) => el('span', 'km-pill' + (cls ? ' ' + cls : ''), text);
  const fmtMs = ms => ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`;
  const fmtBytes = b => {
    if (!Number.isFinite(Number(b))) return '—';
    const n = Number(b);
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  };

  const mount = ({ root }) => {
    if (!root) throw new Error('KERNELMON_ROOT_UNAVAILABLE');
    const gk = () => globalThis.MUNITOSGodKernel;
    const wrap = el('div', 'munitos-kernelmon');
    const head = el('div', 'km-head');
    const titleBox = el('div', 'km-title');
    titleBox.innerHTML = 'GodKernel Monitor<small>Live processes · services · IPC · capabilities · doctor</small>';
    const btnRefresh = el('button', 'primary', '↻ Refresh');
    const btnDoctor = el('button', null, '🩺 Run doctor');
    const btnPing = el('button', null, '⚡ IPC ping');
    const btnGrantSelf = el('button', null, 'Grant terminal control');
    btnGrantSelf.title = 'Grant the terminal principal kernel.control (persisted)';
    head.append(titleBox, btnRefresh, btnDoctor, btnPing, btnGrantSelf);

    const stats = el('div', 'km-stats');
    const mkStat = label => {
      const s = el('div', 'km-stat');
      s.append(el('div', 'k', label), el('div', 'v', '—'));
      stats.append(s);
      return s.querySelector('.v');
    };
    const sProc = mkStat('Processes'), sSched = mkStat('Scheduler'), sSvc = mkStat('Services'), sIpc = mkStat('IPC channels'), sWin = mkStat('Windows'), sHeap = mkStat('JS heap');

    const sections = el('div', 'km-sections');
    const card = title => {
      const c = el('section', 'km-card');
      c.append(el('h3', null, title));
      const body = el('div', 'km-list');
      c.append(body);
      sections.append(c);
      return body;
    };
    const procBody = card('Processes');
    const svcBody = card('Services & IPC');
    const eventBody = card('Event Bus (tail)');
    const capBody = card('Capabilities & Audit');
    const healthBody = card('Doctor / Health');
    const winBody = card('Windows');
    wrap.append(head, stats, sections);
    root.replaceChildren(wrap);

    const empty = (body, text) => { body.replaceChildren(el('div', 'km-empty', text)); };
    const row = (body, children) => {
      const r = el('div', 'km-row');
      children.forEach(c => r.append(c));
      body.append(r);
      return r;
    };
    let alive = true;
    let timer = null;

    const render = async () => {
      const k = gk();
      if (!k) {
        empty(procBody, 'GodKernel is not active. Open the desktop build (WebOS/) — kernel boots with the shell.');
        sProc.textContent = sSched.textContent = sSvc.textContent = sIpc.textContent = sWin.textContent = sHeap.textContent = '—';
        return;
      }
      const snap = await k.monitor.snapshot().catch(() => null);
      sProc.textContent = snap ? String(snap.processes.length) : '—';
      sSched.textContent = snap ? `${snap.scheduler.active}/${snap.scheduler.maxActive}` : '—';
      sSvc.textContent = snap ? String(snap.services.length) : '—';
      sIpc.textContent = snap ? String(snap.ipc.length) : '—';
      sWin.textContent = snap ? String(snap.windows.length) : '—';
      sHeap.textContent = snap?.memory ? fmtBytes(snap.memory.usedJSHeap) : 'N/A';

      procBody.replaceChildren();
      const procs = snap?.processes || k.processes.list();
      if (!procs.length) empty(procBody, 'No processes yet. Launch an app or run: kernel sandbox');
      procs.slice(0, 60).forEach(p => {
        const stateCls = p.state === 'RUNNING' ? 'ok' : p.state === 'DEAD' || p.state === 'ZOMBIE' ? 'bad' : p.state === 'READY' ? 'warn' : '';
        const killBtn = el('button', 'km-kill', 'Kill');
        killBtn.addEventListener('click', async () => {
          try {
            k.capabilities.require('kernel', 'kernel.control');
            k.processes.kill(p.pid, { reason: 'kernelmonitor' });
          } catch (e) {
            try { globalThis.MUNITOSNotify?.show?.('Kill denied', String(e?.message || e), { icon: '⛔' }); } catch { }
          }
          setTimeout(render, 150);
        });
        row(procBody, [
          pill('pid ' + p.pid), pill(p.state, stateCls),
          el('span', 'km-mono', `${p.name} · pri ${p.priority} · ${fmtMs(p.cpuMs)}`),
          killBtn
        ]);
      });

      svcBody.replaceChildren();
      (snap?.services || k.services.list()).forEach(s => row(svcBody, [pill(s.provider === 'godkernel' ? 'core' : 'svc', s.provider === 'godkernel' ? 'ok' : ''), el('span', 'km-mono', `${s.name} v${s.version}`)]));
      (snap?.ipc || k.ipc.list()).forEach(c => row(svcBody, [pill('ipc'), el('span', 'km-mono', `${c.channel} · ${c.owner}`)]));

      eventBody.replaceChildren();
      const events = k.events.log().slice(-40).reverse();
      if (!events.length) empty(eventBody, 'No events yet.');
      events.forEach(e => row(eventBody, [pill('#' + e.seq), el('span', 'km-mono', `${e.topic} ← ${e.source}`)]));

      capBody.replaceChildren();
      const caps = k.capabilities.list();
      Object.keys(caps).slice(0, 14).forEach(c => row(capBody, [pill(c, 'ok'), el('span', null, caps[c])]));
      const auditTail = k.capabilities.audit().slice(-8).reverse();
      if (auditTail.length) {
        capBody.append(el('div', 'km-empty', '— audit tail —'));
        auditTail.forEach(a => row(capBody, [pill(a.allowed ? 'ALLOW' : 'DENY', a.allowed ? 'ok' : 'bad'), el('span', 'km-mono', `${a.principal} → ${a.capability}`)]));
      }

      winBody.replaceChildren();
      const wins = snap?.windows || k.windows.list();
      if (!wins.length) empty(winBody, 'No windows open.');
      wins.forEach(w => row(winBody, [
        pill(w.minimized ? 'min' : w.maximized ? 'max' : w.focused ? 'focused' : 'open', w.focused ? 'ok' : ''),
        el('span', null, `${w.name} (${w.id})`)
      ]));
    };

    const runDoctor = async () => {
      healthBody.replaceChildren(el('div', 'km-empty', 'Running checks…'));
      const k = gk();
      if (!k) { empty(healthBody, 'GodKernel unavailable.'); return; }
      const d = await k.monitor.doctor().catch(() => null);
      healthBody.replaceChildren();
      if (!d) { empty(healthBody, 'Doctor failed.'); return; }
      row(healthBody, [pill(`${d.passed}/${d.passed + d.failed} passed`, d.ok ? 'ok' : 'bad'), el('span', null, d.ok ? 'All critical subsystems healthy' : 'Some checks failed — see below')]);
      d.checks.forEach(c => row(healthBody, [pill(c.ok ? 'PASS' : 'FAIL', c.ok ? 'ok' : 'bad'), el('span', 'km-mono', `${c.name}${c.detail ? ' — ' + c.detail : ''}`)]));
    };

    btnRefresh.addEventListener('click', () => void render());
    btnDoctor.addEventListener('click', () => void runDoctor());
    btnPing.addEventListener('click', async () => {
      const k = gk(); if (!k) return;
      try {
        const r = await k.ipc.invoke('kernel.ping', {}, { from: 'kernelmonitor' });
        globalThis.MUNITOSNotify?.show?.('IPC ping', `pong · ${r.build} · ${new Date(r.at).toLocaleTimeString()}`, { icon: '⚡' });
      } catch (e) {
        globalThis.MUNITOSNotify?.show?.('IPC ping failed', String(e?.message || e), { icon: '⛔' });
      }
    });
    btnGrantSelf.addEventListener('click', () => {
      const k = gk(); if (!k) return;
      const ok = k.capabilities.grant('terminal', 'kernel.control');
      globalThis.MUNITOSNotify?.show?.(ok ? 'Granted' : 'Grant failed', 'terminal → kernel.control ' + (ok ? '(persisted)' : ''), { icon: ok ? '🔑' : '⛔' });
      void render();
    });

    const unsub = gk()?.events?.on?.('*', () => { /* poll refresh below drives the UI */ }) || null;
    void render();
    void runDoctor();
    timer = setInterval(() => { if (alive && root.isConnected) void render(); }, 2500);

    return () => {
      alive = false;
      if (timer) clearInterval(timer);
      try { unsub?.(); } catch { }
      root.replaceChildren();
    };
  };
  window.dispatchEvent(new CustomEvent('munitos-internal:application-module-ready', { detail: Object.freeze({ id: APP_ID, mount }) }));
})();
