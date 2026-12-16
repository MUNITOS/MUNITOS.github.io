(() => {
  'use strict';

  const VERSION = '2.9.1';
  const KERNEL_BUILD = 'godkernel-1.0';
  if (window.__MUNITOS_GODKERNEL__) return;
  window.__MUNITOS_GODKERNEL__ = true;

  const now = () => Date.now();
  const clamp = (v, min, max, fb) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb;
  };
  const safe = (fn, fb) => { try { return fn(); } catch { return fb; } };
  const freezeCopy = value => {
    if (!value || typeof value !== 'object') return value;
    if (Array.isArray(value)) return Object.freeze(value.map(freezeCopy));
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = freezeCopy(v);
    return Object.freeze(out);
  };
  const kv = (store, key, fb) => {
    try {
      const raw = store?.getItem(key);
      return raw ? JSON.parse(raw) : fb;
    } catch { return fb; }
  };
  const setKv = (store, key, value) => {
    try { store?.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  };

  /* ============================================================
     Event Bus — typed, bounded, observable
     ============================================================ */
  const listeners = new Map(); // topic -> Set<{fn, once, owner}>
  const eventLog = [];
  const EVENT_LOG_MAX = 240;

  const emit = (topic, payload = {}, source = 'kernel') => {
    const t = String(topic || '').trim();
    if (!t) return null;
    const evt = Object.freeze({
      topic: t,
      source: String(source || 'kernel'),
      at: now(),
      seq: (emit._seq = (emit._seq || 0) + 1),
      payload: freezeCopy(payload && typeof payload === 'object' ? payload : { value: payload })
    });
    eventLog.push(evt);
    if (eventLog.length > EVENT_LOG_MAX) eventLog.splice(0, eventLog.length - EVENT_LOG_MAX);
    const set = listeners.get(t);
    if (set) {
      for (const sub of [...set]) {
        try { sub.fn(evt.payload, evt); } catch (e) { console.warn('[godkernel] listener error', t, e); }
        if (sub.once) set.delete(sub);
      }
    }
    const wild = listeners.get('*');
    if (wild && t !== '*') {
      for (const sub of [...wild]) {
        try { sub.fn(evt.payload, evt); } catch { }
        if (sub.once) wild.delete(sub);
      }
    }
    try { window.dispatchEvent(new CustomEvent('munitos:kernel-event', { detail: evt })); } catch { }
    return evt;
  };

  const on = (topic, fn, opts = {}) => {
    const t = String(topic || '').trim();
    if (!t || typeof fn !== 'function') return () => {};
    let set = listeners.get(t);
    if (!set) { set = new Set(); listeners.set(t, set); }
    const sub = { fn, once: opts.once === true, owner: String(opts.owner || 'anonymous') };
    set.add(sub);
    return () => { set.delete(sub); };
  };

  const off = (topic, fn) => {
    const set = listeners.get(String(topic || ''));
    if (!set) return false;
    for (const sub of [...set]) if (!fn || sub.fn === fn) set.delete(sub);
    return true;
  };

  /* Capability Broker — granular permissions + audit trail */
  const CAPS = Object.freeze({
    'fs.read': 'Read files from the virtual filesystem',
    'fs.write': 'Write/create files in the virtual filesystem',
    'fs.list': 'List virtual filesystem directories',
    'app.launch': 'Launch desktop applications',
    'app.list': 'List registered applications',
    'window.manage': 'Focus/minimize/close/maximize windows',
    'package.execute': 'Execute installed packages',
    'package.manage': 'Install/remove/update packages',
    'net.fetch': 'Perform network fetches',
    'worker.run': 'Submit tasks to the worker pool',
    'kernel.inspect': 'Inspect kernel state (ps/top/services)',
    'kernel.control': 'Control kernel (kill/schedule/IPC admin)',
    'notify.show': 'Show desktop notifications',
    'system.info': 'Read system information'
  });
  const principals = new Map();
  const auditLog = [];
  const AUDIT_MAX = 400;
  const grantStore = (() => { try { return globalThis.localStorage; } catch { return null; } })();
  const GRANT_KEY = 'munitos.godkernel.grants.v1';
  const persistGrants = () => {
    const data = {};
    for (const [id, p] of principals) data[id] = { grants: [...p.grants], denies: p.denies ? [...p.denies] : [] };
    setKv(grantStore, GRANT_KEY, data);
  };
  const restoreGrants = () => {
    const data = kv(grantStore, GRANT_KEY, {});
    if (!data || typeof data !== 'object') return;
    for (const [id, saved] of Object.entries(data)) {
      if (!principals.has(id)) principals.set(id, { id, label: id, grants: new Set(), denies: new Set(), parentId: null });
      const p = principals.get(id);
      const grants = Array.isArray(saved) ? saved : (saved && Array.isArray(saved.grants) ? saved.grants : []);
      const denies = saved && !Array.isArray(saved) && Array.isArray(saved.denies) ? saved.denies : [];
      grants.forEach(g => { if (CAPS[String(g)]) p.grants.add(String(g)); });
      if (!p.denies) p.denies = new Set();
      denies.forEach(g => { if (CAPS[String(g)]) p.denies.add(String(g)); });
    }
  };
  const ensurePrincipal = (id, label, parentId = null) => {
    const key = String(id || 'anonymous').trim() || 'anonymous';
    let p = principals.get(key);
    if (!p) {
      p = { id: key, label: String(label || key), grants: new Set(), parentId: parentId ? String(parentId) : null };
      principals.set(key, p);
    }
    return p;
  };
  const grant = (principalId, cap) => {
    const c = String(cap || '');
    if (!CAPS[c]) return false;
    const p = ensurePrincipal(principalId);
    p.grants.add(c);
    p.denies?.delete(c);
    persistGrants();
    emit('kernel:capability-granted', { principal: String(principalId), capability: c }, 'godkernel');
    return true;
  };
  const revoke = (principalId, cap) => {
    const p = principals.get(String(principalId || ''));
    if (!p) return false;
    const c = String(cap || '');
    if (!CAPS[c]) return false;
    p.grants.delete(c);
    if (!p.denies) p.denies = new Set();
    p.denies.add(c);
    persistGrants();
    emit('kernel:capability-revoked', { principal: String(principalId), capability: c }, 'godkernel');
    return true;
  };
  const audit = (principal, capability, allowed, detail = '') => {
    const rec = Object.freeze({
      at: now(), principal: String(principal || 'anonymous'),
      capability: String(capability || ''), allowed: allowed === true,
      detail: String(detail || '').slice(0, 240)
    });
    auditLog.push(rec);
    if (auditLog.length > AUDIT_MAX) auditLog.splice(0, auditLog.length - AUDIT_MAX);
    return rec;
  };
  ensurePrincipal('kernel', 'GodKernel', null);
  ensurePrincipal('desktop', 'Desktop Shell', 'kernel');
  ensurePrincipal('terminal', 'Terminal', 'kernel');
  ensurePrincipal('system-ui', 'System UI', 'kernel');
  ['fs.read', 'fs.list', 'app.launch', 'app.list', 'kernel.inspect', 'system.info', 'worker.run'].forEach(c => ensurePrincipal('terminal').grants.add(c));
  ['fs.read', 'fs.write', 'fs.list', 'app.launch', 'app.list', 'window.manage', 'notify.show', 'kernel.inspect', 'system.info', 'worker.run', 'package.execute'].forEach(c => ensurePrincipal('desktop').grants.add(c));
  ['fs.read', 'fs.list', 'app.list', 'window.manage', 'kernel.inspect', 'system.info', 'notify.show', 'worker.run'].forEach(c => ensurePrincipal('system-ui').grants.add(c));
  Object.keys(CAPS).forEach(c => ensurePrincipal('kernel').grants.add(c));
  restoreGrants();

  const can = (principalId, capability, resource = '') => {
    const cap = String(capability || '');
    if (!CAPS[cap]) { audit(principalId, cap, false, 'unknown capability'); return false; }
    const p = principals.get(String(principalId || ''));
    let ok = false;
    if (p && p.denies?.has(cap)) { audit(principalId, cap, false, String(resource || '')); return false; }
    if (p && p.grants.has(cap)) ok = true;
    if (!ok && p?.parentId) {
      let cur = principals.get(p.parentId);
      const seen = new Set();
      while (cur && !seen.has(cur.id)) {
        seen.add(cur.id);
        if (cur.grants.has(cap)) { ok = true; break; }
        cur = cur.parentId ? principals.get(cur.parentId) : null;
      }
    }
    if (!ok && cap.startsWith('fs.') && globalThis.MUNITOSCoreAPI?.authorization?.can) {
      try {
        const coreCap = cap === 'fs.read' ? 'filesystem.read' : cap === 'fs.write' ? 'filesystem.write' : 'filesystem.list';
        ok = globalThis.MUNITOSCoreAPI.authorization.can(coreCap, String(resource || '/')) === true;
      } catch { }
    }
    audit(principalId, cap, ok, String(resource || ''));
    return ok;
  };
  const requireCap = (principalId, capability, resource = '') => {
    if (!can(principalId, capability, resource)) {
      const e = new Error('CAPABILITY_DENIED:' + capability);
      e.code = 'CAPABILITY_DENIED';
      emit('kernel:capability-denied', { principal: String(principalId), capability: String(capability) }, 'godkernel');
      throw e;
    }
    return true;
  };

  /* Service Registry */
  const services = new Map();
  const registerService = (name, api, opts = {}) => {
    const key = String(name || '').trim().toLowerCase();
    if (!key || !/^[a-z0-9][a-z0-9._-]{1,63}$/.test(key) || !api || typeof api !== 'object') return false;
    services.set(key, Object.freeze({
      name: key, version: String(opts.version || VERSION),
      provider: String(opts.provider || 'system'), api, registeredAt: now()
    }));
    emit('kernel:service-registered', { service: key, provider: String(opts.provider || 'system') }, 'godkernel');
    return true;
  };
  const getService = name => services.get(String(name || '').trim().toLowerCase())?.api || null;
  const listServices = () => [...services.values()].map(s => freezeCopy({ name: s.name, version: s.version, provider: s.provider, registeredAt: s.registeredAt }));

  /* Process Manager + Scheduler */
  const PROC_STATES = Object.freeze(['NEW', 'READY', 'RUNNING', 'SLEEPING', 'STOPPED', 'ZOMBIE', 'DEAD']);
  const processes = new Map();
  let nextPid = 1000;
  const MAX_PROCESSES = 512;
  const jobSeq = { value: 0 };

  const yieldToBrowser = async () => {
    const sched = globalThis.scheduler || globalThis.navigator?.scheduler;
    if (typeof sched?.yield === 'function') { try { await sched.yield(); return; } catch { } }
    if (typeof sched?.postTask === 'function') { try { await sched.postTask(() => {}, { priority: 'user-visible' }); return; } catch { } }
    if (typeof globalThis.requestIdleCallback === 'function') {
      await new Promise(r => globalThis.requestIdleCallback(r, { timeout: 50 }));
      return;
    }
    if (typeof globalThis.requestAnimationFrame === 'function') {
      await new Promise(r => globalThis.requestAnimationFrame(r));
      return;
    }
    await new Promise(r => setTimeout(r, 0));
  };

  const publicProc = p => p ? freezeCopy({
    pid: p.pid, name: p.name, kind: p.kind, state: p.state,
    priority: p.priority, parentPid: p.parentPid, principal: p.principal,
    startedAt: p.startedAt, updatedAt: p.updatedAt, cpuMs: p.cpuMs, meta: p.meta || {}
  }) : null;

  const spawn = (name, opts = {}) => {
    if (processes.size >= MAX_PROCESSES) throw new Error('PROCESS_LIMIT_REACHED');
    const pid = ++nextPid;
    const rec = {
      pid, name: String(name || ('proc-' + pid)).slice(0, 96),
      kind: String(opts.kind || 'task'), state: 'NEW',
      priority: clamp(opts.priority ?? 0, -20, 19, 0),
      parentPid: opts.parentPid ? Number(opts.parentPid) : null,
      principal: String(opts.principal || 'anonymous'),
      startedAt: now(), updatedAt: now(), cpuMs: 0,
      controller: new AbortController(),
      meta: opts.meta && typeof opts.meta === 'object' ? opts.meta : {},
      timerIds: new Set(), intervalIds: new Set()
    };
    processes.set(pid, rec);
    emit('kernel:process-spawned', { pid, name: rec.name, kind: rec.kind, priority: rec.priority }, 'godkernel');
    return publicProc(rec);
  };

  const setState = (pid, state) => {
    const p = processes.get(Number(pid));
    if (!p || !PROC_STATES.includes(state)) return null;
    p.state = state; p.updatedAt = now();
    emit('kernel:process-state', { pid: p.pid, name: p.name, state }, 'godkernel');
    return publicProc(p);
  };

  const kill = (pid, opts = {}) => {
    const num = Number(pid);
    const p = processes.get(num);
    if (!p) return false;
    for (const child of [...processes.values()].filter(c => c.parentPid === num)) kill(child.pid, { reason: 'parent-killed' });
    try { p.controller.abort(new Error(String(opts.reason || 'killed'))); } catch { }
    for (const id of p.timerIds) clearTimeout(id);
    for (const id of p.intervalIds) clearInterval(id);
    p.timerIds.clear(); p.intervalIds.clear();
    p.state = 'ZOMBIE';
    p.updatedAt = now();
    emit('kernel:process-killed', { pid: p.pid, name: p.name, reason: String(opts.reason || 'killed') }, 'godkernel');
    setTimeout(() => { if (processes.get(num)?.state === 'ZOMBIE') processes.delete(num); }, 0);
    return true;
  };

  const getProcess = pid => publicProc(processes.get(Number(pid)));
  const listProcesses = () => [...processes.values()]
    .sort((a, b) => (b.priority - a.priority) || (a.pid - b.pid))
    .map(publicProc);

  /* Scheduler: priority queues with cooperative slicing */
  const queues = new Map();
  let schedulerRunning = false;
  let activeJobs = 0;
  const MAX_ACTIVE = Math.max(1, Math.min(16, Number(globalThis.navigator?.hardwareConcurrency) || 4));

  const schedule = (fn, opts = {}) => {
    if (typeof fn !== 'function') return Promise.reject(new TypeError('SCHEDULER_FN_REQUIRED'));
    const priority = clamp(opts.priority ?? 0, -20, 19, 0);
    const name = String(opts.name || 'scheduled-task').slice(0, 96);
    const timeoutMs = clamp(opts.timeoutMs ?? 30000, 100, 300000, 30000);
    const parentPid = opts.parentPid ? Number(opts.parentPid) : null;
    return new Promise((resolve, reject) => {
      const proc = spawn(name, { kind: opts.kind || 'scheduled', priority, parentPid, principal: opts.principal || 'kernel', meta: opts.meta || {} });
      const job = { id: ++jobSeq.value, fn, resolve, reject, priority, timeoutMs, pid: proc.pid, enqueuedAt: now() };
      setState(proc.pid, 'READY');
      let q = queues.get(priority);
      if (!q) { q = []; queues.set(priority, q); }
      q.push(job);
      emit('kernel:job-enqueued', { jobId: job.id, pid: proc.pid, name, priority }, 'godkernel');
      pump();
    });
  };

  const pump = () => {
    if (schedulerRunning) return;
    schedulerRunning = true;
    (async () => {
      try {
        while (activeJobs < MAX_ACTIVE) {
          let bestPriority = null;
          let bestQueue = null;
          for (const [prio, q] of queues) {
            if (q.length && (bestPriority === null || prio > bestPriority)) { bestPriority = prio; bestQueue = q; }
          }
          if (!bestQueue) break;
          const job = bestQueue.shift();
          if (!bestQueue.length) queues.delete(bestPriority);
          activeJobs++;
          void runJob(job);
        }
      } finally { schedulerRunning = false; }
    })();
  };

  const runJob = async job => {
    const rec = processes.get(job.pid);
    const started = now();
    if (rec) setState(job.pid, 'RUNNING');
    let timer = null;
    try {
      const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('SCHEDULER_TIMEOUT')), job.timeoutMs); });
      const result = await Promise.race([
        job.fn({ pid: job.pid, signal: rec?.controller?.signal, yieldNow: yieldToBrowser }),
        timeout
      ]);
      if (rec) { rec.cpuMs += now() - started; setState(job.pid, 'DEAD'); }
      job.resolve(result);
      emit('kernel:job-finished', { jobId: job.id, pid: job.pid, ms: now() - started }, 'godkernel');
    } catch (e) {
      if (rec) { rec.cpuMs += now() - started; setState(job.pid, 'DEAD'); }
      job.reject(e);
      emit('kernel:job-failed', { jobId: job.id, pid: job.pid, error: String(e?.message || e).slice(0, 240) }, 'godkernel');
    } finally {
      if (timer) clearTimeout(timer);
      activeJobs = Math.max(0, activeJobs - 1);
      pump();
    }
  };

  const schedulerStats = () => freezeCopy({
    active: activeJobs, maxActive: MAX_ACTIVE,
    queued: [...queues.values()].reduce((n, q) => n + q.length, 0),
    processes: processes.size, nextPid
  });

  /* IPC — request/response channels between principals & processes */
  const ipcHandlers = new Map(); // channel -> {handler, owner}
  let ipcSeq = 0;
  const ipcRegister = (channel, handler, opts = {}) => {
    const key = String(channel || '').trim().toLowerCase();
    if (!key || typeof handler !== 'function') return false;
    ipcHandlers.set(key, { handler, owner: String(opts.owner || 'kernel') });
    emit('kernel:ipc-registered', { channel: key, owner: String(opts.owner || 'kernel') }, 'godkernel');
    return true;
  };
  const ipcInvoke = async (channel, payload = {}, opts = {}) => {
    const key = String(channel || '').trim().toLowerCase();
    const entry = ipcHandlers.get(key);
    if (!entry) throw new Error('IPC_CHANNEL_NOT_FOUND:' + key);
    const timeoutMs = clamp(opts.timeoutMs ?? 15000, 50, 120000, 15000);
    const id = ++ipcSeq;
    emit('kernel:ipc-call', { id, channel: key, from: String(opts.from || 'anonymous') }, 'godkernel');
    let timer = null;
    try {
      const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('IPC_TIMEOUT')), timeoutMs); });
      const result = await Promise.race([entry.handler(payload, { channel: key, from: opts.from || null, id }), timeout]);
      emit('kernel:ipc-result', { id, channel: key, ok: true }, 'godkernel');
      return result;
    } catch (e) {
      emit('kernel:ipc-result', { id, channel: key, ok: false, error: String(e?.message || e).slice(0, 200) }, 'godkernel');
      throw e;
    } finally { if (timer) clearTimeout(timer); }
  };
  const ipcList = () => [...ipcHandlers.entries()].map(([channel, v]) => freezeCopy({ channel, owner: v.owner }));

  /* Window Bridge — safe facade over the Desktop WindowManager.
     Resolution order: explicit bridge -> MUNITOSApplicationsAPI-adjacent DOM taskbar toggle -> DOM fallback. */
  let windowBridge = null;
  const setWindowBridge = bridge => {
    if (!bridge || typeof bridge !== 'object') return false;
    windowBridge = Object.freeze({
      list: typeof bridge.list === 'function' ? () => bridge.list() : () => [],
      focus: typeof bridge.focus === 'function' ? id => bridge.focus(id) : null,
      close: typeof bridge.close === 'function' ? id => bridge.close(id) : null,
      minimize: typeof bridge.minimize === 'function' ? id => bridge.minimize(id) : null,
      restore: typeof bridge.restore === 'function' ? id => bridge.restore(id) : null,
      toggleMaximize: typeof bridge.toggleMaximize === 'function' ? id => bridge.toggleMaximize(id) : null,
      showDesktop: typeof bridge.showDesktop === 'function' ? () => bridge.showDesktop() : null
    });
    emit('kernel:window-bridge-ready', { methods: Object.keys(windowBridge) }, 'godkernel');
    return true;
  };
  const domWindows = () => {
    const api = globalThis.MUNITOSApplicationsAPI;
    const layer = document.getElementById('window-layer');
    const out = [];
    if (!layer) return out;
    layer.querySelectorAll('.app-window[data-window-id]').forEach(wn => {
      const id = wn.dataset.windowId || wn.getAttribute('data-window-id');
      if (!id) return;
      const titleEl = wn.querySelector('.window-title, [data-window-title]');
      const app = safe(() => api?.get?.(id), null);
      const rect = safe(() => wn.getBoundingClientRect(), null);
      out.push({
        id, name: app?.name || titleEl?.textContent?.trim() || id,
        icon: app?.icon || '', minimized: wn.hidden === true || wn.classList.contains('is-minimized'),
        maximized: wn.classList.contains('is-maximized'),
        focused: wn.classList.contains('is-focused'),
        size: rect ? `${Math.round(rect.width)}×${Math.round(rect.height)}` : ''
      });
    });
    return out;
  };
  const listWindows = () => {
    if (windowBridge) {
      try {
        const raw = windowBridge.list() || [];
        return raw.map(w => {
          const id = String(w.id || w.appId || '');
          return freezeCopy({
            id, name: String(w.name || id), icon: String(w.icon || ''),
            minimized: w.status === 'minimized',
            maximized: w.status === 'maximized' || w.element?.classList?.contains?.('is-maximized') === true,
            focused: false, size: ''
          });
        });
      } catch { }
    }
    return domWindows().map(freezeCopy);
  };
  const windowAction = (action, id) => {
    requireCap('kernel', 'window.manage');
    const key = String(id || '').trim();
    if (!key) return false;
    if (windowBridge && typeof windowBridge[action] === 'function') {
      const r = windowBridge[action](key);
      emit('kernel:window-action', { action, id: key, via: 'bridge' }, 'godkernel');
      return r !== false;
    }
    // DOM fallback through real window controls (same path Task Manager used).
    const wn = document.querySelector(`#window-layer .app-window[data-window-id="${CSS.escape(key)}"]`);
    if (!wn) return false;
    if (action === 'close') {
      wn.querySelector('[data-window-action="close"], [data-action="close"], .window-close, [aria-label*="Close" i]')?.click();
    } else if (action === 'focus' || action === 'restore') {
      const tb = document.querySelector(`[data-window-toggle="${CSS.escape(key)}"]`);
      if (tb) tb.click(); else { wn.hidden = false; wn.classList.remove('is-minimized'); }
    } else if (action === 'minimize') {
      wn.querySelector('[data-window-action="minimize"]')?.click();
    } else if (action === 'toggleMaximize') {
      wn.querySelector('[data-window-action="maximize"]')?.click();
    } else return false;
    emit('kernel:window-action', { action, id: key, via: 'dom' }, 'godkernel');
    return true;
  };

  /* Resource Monitor + Doctor */
  const BOOT_AT = now();
  const snapshot = async () => {
    const nav = globalThis.navigator || {};
    const mem = safe(() => performance.memory, null);
    const appsApi = globalThis.MUNITOSApplicationsAPI;
    const apps = safe(() => appsApi?.list?.() || [], []);
    const wins = safe(() => listWindows(), []);
    const kernel = safe(() => globalThis.MUNITOSKernelAPI?.status?.(), null);
    const worker = safe(() => globalThis.MUNITOSWorkerAPI?.status?.(), null);
    const coreApi = globalThis.MUNITOSCoreAPI;
    let fsStats = null;
    try { fsStats = coreApi?.filesystem?.stats?.() || null; } catch { }
    let storage = null;
    try {
      if (nav.storage?.estimate) {
        const e = await nav.storage.estimate();
        storage = { usage: e.usage || 0, quota: e.quota || 0 };
      }
    } catch { }
    return freezeCopy({
      version: VERSION, build: KERNEL_BUILD, uptimeMs: now() - BOOT_AT,
      time: new Date().toISOString(),
      hardware: {
        cores: nav.hardwareConcurrency || null,
        deviceMemoryGB: nav.deviceMemory || null,
        platform: String(nav.platform || 'browser'),
        online: nav.onLine === true,
        secureContext: globalThis.isSecureContext === true
      },
      memory: mem ? { usedJSHeap: mem.usedJSHeapSize, limit: mem.jsHeapSizeLimit } : null,
      storage,
      scheduler: schedulerStats(),
      processes: listProcesses(),
      windows: wins,
      apps: apps.map(a => ({ id: a.id, name: a.name, installed: a.installed === true })),
      services: listServices(),
      ipc: ipcList(),
      principals: [...principals.values()].map(p => ({ id: p.id, label: p.label, grants: [...p.grants], parentId: p.parentId })),
      auditTail: auditLog.slice(-30),
      eventsTail: eventLog.slice(-30).map(e => ({ topic: e.topic, source: e.source, at: e.at, seq: e.seq })),
      kernel: kernel ? { version: kernel.version || null, packageCount: kernel.packageCount ?? null, installedCount: kernel.installedCount ?? null } : null,
      worker: worker ? { status: worker.status ?? null, workers: worker.workers ?? null, queue: worker.queued ?? null } : null,
      fs: fsStats ? { nodes: fsStats.nodes ?? fsStats.nodeCount ?? null, bytes: fsStats.bytes ?? fsStats.totalBytes ?? null } : null
    });
  };

  const doctor = async () => {
    const checks = [];
    const check = (name, ok, detail = '') => checks.push({ name, ok: ok === true, detail: String(detail || '') });
    check('config', !!globalThis.MUNITOSConfig, globalThis.MUNITOSConfig?.version || '');
    check('core-api', !!globalThis.MUNITOSCoreAPI, '');
    check('kernel-api', !!globalThis.MUNITOSKernelAPI, globalThis.MUNITOSKernelAPI?.version || '');
    check('worker-api', typeof globalThis.MUNITOSWorkerAPI?.run === 'function', '');
    check('antivirus-api', typeof globalThis.MUNITOSAntivirusAPI?.scanPackage === 'function', '');
    check('apps-api', !!globalThis.MUNITOSApplicationsAPI, String(globalThis.MUNITOSApplicationsAPI?.list?.().length ?? ''));
    check('fs-api', !!globalThis.MUNITOSCoreAPI?.filesystem, '');
    check('service-worker', 'serviceWorker' in navigator, globalThis.__MUNITOS_SW__ ? 'active' : 'supported');
    check('indexeddb', typeof globalThis.indexedDB?.open === 'function', '');
    check('opfs', typeof globalThis.navigator?.storage?.getDirectory === 'function', '');
    check('offscreen-canvas', typeof globalThis.OffscreenCanvas === 'function', '');
    check('webgl2', (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })(), '');
    check('broadcast-channel', typeof globalThis.BroadcastChannel === 'function', '');
    try {
      const sum = await globalThis.MUNITOSWorkerAPI?.run?.('sum', { values: [19, 23] }, { timeout: 5000 }).catch(() => null);
      check('worker-sum', sum?.total === 42, JSON.stringify(sum || {}).slice(0, 120));
    } catch (e) { check('worker-sum', false, String(e?.message || e)); }
    const failed = checks.filter(c => !c.ok);
    return freezeCopy({ ok: failed.length === 0, passed: checks.length - failed.length, failed: failed.length, checks });
  };

  /* ============================================================
     Sandboxed code runner
     - User JS runs in a dedicated Blob Worker (no DOM, no page globals)
     - Strict message protocol; source is antivirus-scanned first
     - Hard timeout + output caps; worker is terminated after the run
     ============================================================ */
  const SANDBOX_WORKER_SRC = `
    'use strict';
    const logs = [];
    let captured = '';
    const push = text => {
      captured += String(text) + '\\n';
      if (captured.length > 20000) captured = captured.slice(0, 20000);
    };
    const api = {
      log: (...a) => { logs.push(a.map(v => { try { return typeof v === 'string' ? v : JSON.stringify(v); } catch { return String(v); } }).join(' ')); },
      print: (...a) => api.log(...a),
      error: (...a) => api.log('ERROR:', ...a),
      warn: (...a) => api.log('WARN:', ...a)
    };
    api.console = api;
    self.onmessage = async event => {
      const { id, code } = event.data || {};
      try {
        const fn = new Function('api', 'console', '"use strict";\\n' + String(code || ''));
        const result = await fn(api, api);
        if (result !== undefined) {
          try { api.log('=>', typeof result === 'string' ? result : JSON.stringify(result)); }
          catch { api.log('=>', String(result)); }
        }
        self.postMessage({ id, ok: true, logs, text: captured.slice(0, 20000) });
      } catch (e) {
        logs.push('ERROR: ' + String(e && e.message || e));
        self.postMessage({ id, ok: false, logs, text: captured.slice(0, 20000), error: String(e && e.message || e) });
      }
    };
  `;

  const runSandboxed = async (code, opts = {}) => {
    const source = String(code ?? '');
    const timeoutMs = clamp(opts.timeoutMs ?? 8000, 100, 60000, 8000);
    const principal = String(opts.principal || 'terminal');
    requireCap(principal === 'kernel' ? 'kernel' : principal, principal === 'kernel' ? 'worker.run' : 'worker.run');
    // Antivirus pre-scan (fail-closed only on explicit dangerous verdict when available).
    let scan = null;
    try {
      if (typeof globalThis.MUNITOSKernelAPI?.packages?.execute !== 'function' && globalThis.MUNITOSWorkerAPI?.run) {
        scan = await globalThis.MUNITOSWorkerAPI.run('antivirus-scan', { source, mode: 'normal', packageName: '' }, { timeout: 15000, cache: false, flag: 'analysis' }).catch(() => null);
      }
    } catch { scan = null; }
    if (scan && scan.status === 'dangerous') {
      audit(principal, 'worker.run', false, 'sandbox denied by antivirus: ' + (scan.summary || 'dangerous'));
      throw new Error('SANDBOX_ANTIVIRUS_DENIED:' + (scan.summary || 'dangerous'));
    }
    const proc = spawn('sandbox-run', { kind: 'sandbox', principal, meta: { bytes: source.length } });
    setState(proc.pid, 'RUNNING');
    const started = now();
    return await new Promise((resolve, reject) => {
      let worker = null;
      let done = false;
      const finish = (fn, value) => {
        if (done) return;
        done = true;
        try { worker?.terminate(); } catch { }
        const rec = processes.get(proc.pid);
        if (rec) { rec.cpuMs += now() - started; setState(proc.pid, 'DEAD'); }
        fn(value);
      };
      try {
        const blob = new Blob([SANDBOX_WORKER_SRC], { type: 'text/javascript' });
        const url = URL.createObjectURL(blob);
        worker = new Worker(url);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (e) {
        finish(reject, e);
        return;
      }
      const timer = setTimeout(() => finish(reject, new Error('SANDBOX_TIMEOUT')), timeoutMs);
      worker.onmessage = event => {
        clearTimeout(timer);
        const data = event.data || {};
        if (data.ok) finish(resolve, freezeCopy({ ok: true, logs: data.logs || [], text: data.text || '', ms: now() - started, pid: proc.pid, scan: scan ? { status: scan.status, riskPercentage: scan.riskPercentage ?? null } : null }));
        else finish(reject, new Error(String(data.error || 'SANDBOX_ERROR')));
      };
      worker.onerror = e => { clearTimeout(timer); finish(reject, e?.message ? new Error(String(e.message)) : new Error('SANDBOX_WORKER_ERROR')); };
      try { worker.postMessage({ id: proc.pid, code: source }); }
      catch (e) { clearTimeout(timer); finish(reject, e); }
    });
  };

  /* ============================================================
     Public API — MUNITOSGodKernel
     ============================================================ */
  const launchApp = async (id, opts = {}) => {
    requireCap(String(opts.principal || 'terminal'), 'app.launch');
    const api = globalThis.MUNITOSApplicationsAPI;
    if (!api?.launch) throw new Error('APPLICATIONS_API_UNAVAILABLE');
    const appId = String(id || '').trim();
    if (!appId) throw new Error('APP_ID_REQUIRED');
    const app = safe(() => api.get?.(appId), null);
    if (app && app.installed === false) {
      await api.install?.(appId);
    }
    const proc = spawn('app:' + appId, { kind: 'app', principal: String(opts.principal || 'terminal'), meta: { appId } });
    setState(proc.pid, 'RUNNING');
    try {
      const state = api.launch(appId);
      emit('kernel:app-launched', { appId, pid: proc.pid }, 'godkernel');
      return freezeCopy({ ok: true, appId, pid: proc.pid, opened: !!state });
    } catch (e) {
      setState(proc.pid, 'DEAD');
      throw e;
    }
  };

  const buildKernelServices = () => {
    registerService('godkernel.events', Object.freeze({ emit, on, off, log: () => freezeCopy(eventLog.slice(-120)) }), { provider: 'godkernel' });
    registerService('godkernel.processes', Object.freeze({ spawn, kill, get: getProcess, list: listProcesses, setState }), { provider: 'godkernel' });
    registerService('godkernel.scheduler', Object.freeze({ schedule, stats: schedulerStats, yieldNow: yieldToBrowser }), { provider: 'godkernel' });
    registerService('godkernel.ipc', Object.freeze({ register: ipcRegister, invoke: ipcInvoke, list: ipcList }), { provider: 'godkernel' });
    registerService('godkernel.capabilities', Object.freeze({
      list: () => CAPS,
      can, require: requireCap, grant, revoke,
      audit: () => freezeCopy(auditLog.slice(-120)),
      principals: () => [...principals.values()].map(p => freezeCopy({ id: p.id, label: p.label, parentId: p.parentId, grants: [...p.grants] })),
      ensurePrincipal
    }), { provider: 'godkernel' });
    registerService('godkernel.windows', Object.freeze({
      list: listWindows,
      action: windowAction,
      focus: id => windowAction('focus', id),
      close: id => windowAction('close', id),
      setBridge: setWindowBridge
    }), { provider: 'godkernel' });
    registerService('godkernel.monitor', Object.freeze({ snapshot, doctor }), { provider: 'godkernel' });
    registerService('godkernel.sandbox', Object.freeze({ run: runSandboxed }), { provider: 'godkernel' });
    registerService('godkernel.apps', Object.freeze({
      launch: launchApp,
      list: () => safe(() => globalThis.MUNITOSApplicationsAPI?.list?.() || [], [])
    }), { provider: 'godkernel' });
  };
  buildKernelServices();

  ipcRegister('kernel.ping', async () => ({ ok: true, build: KERNEL_BUILD, at: now() }), { owner: 'godkernel' });
  ipcRegister('kernel.snapshot', async () => snapshot(), { owner: 'godkernel' });
  ipcRegister('kernel.doctor', async () => doctor(), { owner: 'godkernel' });
  ipcRegister('windows.list', async () => listWindows(), { owner: 'godkernel' });
  ipcRegister('apps.launch', async (payload = {}) => launchApp(payload.appId || payload.id, { principal: payload.principal || 'terminal' }), { owner: 'godkernel' });

  const godKernel = Object.freeze({
    version: VERSION,
    build: KERNEL_BUILD,
    bootedAt: BOOT_AT,
    events: Object.freeze({ emit, on, off, log: () => freezeCopy(eventLog.slice(-200)) }),
    capabilities: Object.freeze({
      list: () => CAPS, can, require: requireCap, grant, revoke,
      audit: () => freezeCopy(auditLog.slice(-200)),
      principals: () => [...principals.values()].map(p => freezeCopy({ id: p.id, label: p.label, parentId: p.parentId, grants: [...p.grants] })),
      ensurePrincipal
    }),
    processes: Object.freeze({ spawn, kill, get: getProcess, list: listProcesses }),
    scheduler: Object.freeze({ schedule, stats: schedulerStats, yieldNow: yieldToBrowser }),
    ipc: Object.freeze({ register: ipcRegister, invoke: ipcInvoke, list: ipcList }),
    services: Object.freeze({ register: registerService, get: getService, list: listServices }),
    windows: Object.freeze({
      list: listWindows,
      focus: id => windowAction('focus', id),
      close: id => windowAction('close', id),
      minimize: id => windowAction('minimize', id),
      restore: id => windowAction('restore', id),
      toggleMaximize: id => windowAction('toggleMaximize', id),
      setBridge: setWindowBridge
    }),
    apps: Object.freeze({
      launch: launchApp,
      list: () => safe(() => globalThis.MUNITOSApplicationsAPI?.list?.() || [], [])
    }),
    sandbox: Object.freeze({ run: runSandboxed }),
    monitor: Object.freeze({ snapshot, doctor }),
    status: () => freezeCopy({
      build: KERNEL_BUILD, version: VERSION, uptimeMs: now() - BOOT_AT,
      processes: processes.size, services: services.size, ipcChannels: ipcHandlers.size,
      scheduler: schedulerStats(),
      capabilities: Object.keys(CAPS).length
    })
  });

  Object.defineProperty(globalThis, 'MUNITOSGodKernel', {
    value: godKernel, writable: false, configurable: true, enumerable: true
  });
  Object.defineProperty(globalThis, Symbol.for('MUNITOS.godkernel.internal'), {
    value: Object.freeze({ emit, on, processes, services, principals, auditLog, eventLog }),
    writable: false, configurable: false, enumerable: false
  });

  emit('kernel:ready', { build: KERNEL_BUILD, version: VERSION }, 'godkernel');
  try { globalThis.dispatchEvent(new CustomEvent('MUNITOSGodKernelReady', { detail: { version: VERSION, build: KERNEL_BUILD } })); } catch { }
})();
