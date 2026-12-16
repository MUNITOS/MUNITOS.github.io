(() => {
  'use strict';
  const VERSION = '2.9.1';
  const core = globalThis[Symbol.for('MUNITOS.core.internal')];
  const register = core?.commands?.registerCommand?.bind(core.commands);
  if (typeof register !== 'function') return;
  const line = (text, cls = 'output') => Object.freeze({ type: 'line', text: String(text), cls });
  const launchApp = id => { try { return globalThis.MUNITOSApplicationsAPI?.launch?.(id); } catch { return null; } };

  const regs = [
    ['open', 'open <app|url>', 'Launch a desktop app or open a URL in the built-in browser.', async ({ args = [] } = {}) => {
      const target = String(args[0] || '').trim();
      if (!target) return [line('Usage: open <app|url>', 'warning')];
      const api = globalThis.MUNITOSApplicationsAPI;
      const apps = api?.list?.() || [];
      const found = apps.find(a => a.id === target.toLowerCase() || a.name.toLowerCase() === target.toLowerCase());
      if (found) {
        if (!found.installed) { try { await api.install?.(found.id); } catch { } }
        launchApp(found.id);
        return [line('Opening ' + found.name + '…', 'success')];
      }
      if (/^(https?:\/\/|[\w-]+(\.[\w-]+)+(\/\S*)?)/i.test(target)) {
        launchApp('browser');
        setTimeout(() => globalThis.MUNITOSBrowserAPI?.open?.(target), 350);
        return [line('Opening ' + target + ' in Browser…', 'success')];
      }
      return [line('Unknown app or URL: ' + target, 'danger'), line('Try: open browser | open codestudio | open https://github.com', 'muted')];
    }],
    ['browser', 'browser [url]', 'Open the built-in web browser, optionally at a URL.', ({ args = [] } = {}) => {
      launchApp('browser');
      const url = String(args[0] || '').trim();
      if (url) setTimeout(() => globalThis.MUNITOSBrowserAPI?.open?.(url), 350);
      return [line(url ? 'Opening ' + url + ' in Browser…' : 'Browser launched.', 'success')];
    }],
    ['search', 'search [-g|-b|-d] <query>', 'Search the web with Google, Bing or DuckDuckGo.', ({ args = [] } = {}) => {
      const parts = [...args];
      let engine = 'duckduckgo';
      if (parts[0] === '-g') { engine = 'google'; parts.shift(); }
      else if (parts[0] === '-b') { engine = 'bing'; parts.shift(); }
      else if (parts[0] === '-d') { engine = 'duckduckgo'; parts.shift(); }
      const q = parts.join(' ').trim();
      if (!q) return [line('Usage: search [-g|-b|-d] <query>   (e.g. search -g munitos webos)', 'warning')];
      const templates = {
        google: 'https://www.google.com/search?q={q}',
        bing: 'https://www.bing.com/search?q={q}',
        duckduckgo: 'https://duckduckgo.com/?q={q}'
      };
      const url = templates[engine].replace('{q}', encodeURIComponent(q));
      launchApp('browser');
      setTimeout(() => {
        const api = globalThis.MUNITOSBrowserAPI;
        if (api?.search && engine === 'duckduckgo') api.search(q);
        else if (api?.open) api.open(url);
        else try { window.open(url, '_blank', 'noopener,noreferrer'); } catch { }
      }, 350);
      const label = { google: 'Google', bing: 'Bing', duckduckgo: 'DuckDuckGo' }[engine];
      return [line(`Searching ${label} for “${q}”…`, 'success'), line(url, 'muted')];
    }],
    ['sysinfo', 'sysinfo', 'Print detailed runtime, CPU, memory, GPU and storage information.', async () => {
      const nav = globalThis.navigator || {}, mem = performance.memory;
      let gpu = 'Unknown';
      try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2') || c.getContext('webgl');
        const ext = gl?.getExtension?.('WEBGL_debug_renderer_info');
        if (gl && ext) gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || 'Unknown');
      } catch { }
      let storage = 'Unknown';
      try {
        if (nav.storage?.estimate) {
          const es = await nav.storage.estimate();
          storage = `${((es.usage || 0) / 1048576).toFixed(1)} MB used / ${((es.quota || 0) / 1048576).toFixed(1)} MB quota`;
        }
      } catch { }
      return [
        line('MUNITOS WebOS ' + VERSION, 'accent'),
        line('Runtime: Browser-native (host page)'),
        line('User agent: ' + String(nav.userAgent || 'Unknown').slice(0, 140), 'muted'),
        line('CPU cores: ' + String(nav.hardwareConcurrency || 'Unknown')),
        line('Device memory: ' + (nav.deviceMemory ? nav.deviceMemory + ' GB (estimate)' : 'Unknown')),
        line('GPU: ' + gpu),
        line('Screen: ' + screen.width + 'x' + screen.height + ' @' + (devicePixelRatio || 1) + 'x'),
        line('JS heap: ' + (mem ? `${(mem.usedJSHeapSize / 1048576).toFixed(1)} / ${(mem.jsHeapSizeLimit / 1048576).toFixed(1)} MB` : 'Unknown')),
        line('Storage: ' + storage),
        line('Connection: ' + String(nav.connection?.effectiveType || 'unknown') + (nav.onLine ? ' (online)' : ' (offline)')),
        line('Secure context: ' + (globalThis.isSecureContext ? 'yes' : 'no')),
        line('Apps: ' + String(globalThis.MUNITOSApplicationsAPI?.list?.().length ?? '?') + ' registered'),
        line('Service Worker: ' + (nav.serviceWorker ? 'supported' : 'unsupported') + (globalThis.__MUNITOS_SW__ ? ' (active)' : ''))
      ];
    }],
    ['apps', 'apps', 'List registered desktop applications.', () => {
      const list = globalThis.MUNITOSApplicationsAPI?.list?.() || [];
      if (!list.length) return [line('No applications registered.', 'warning')];
      const out = [line('Applications (' + list.length + '):', 'accent')];
      list.forEach(a => out.push(line('  ' + a.id.padEnd(24) + ' ' + (a.installed ? '[installed]' : '[available]') + '  ' + a.name + ' — v' + a.version, a.installed ? 'output' : 'muted')));
      out.push(line('Use `open <app>` to launch.', 'muted'));
      return out;
    }],
    ['edit', 'edit <path>', 'Open a file in Code Studio.', ({ args = [] } = {}) => {
      const path = String(args[0] || '').trim();
      if (!path) return [line('Usage: edit <path>', 'warning')];
      launchApp('codestudio');
      setTimeout(() => globalThis.MUNITOSCodeStudioAPI?.open?.(path), 350);
      return [line('Opening ' + path + ' in Code Studio…', 'success')];
    }],
    ['godmode', 'godmode [status|accent <name>|palette|snap <left|right|full>]', 'Control the God Mode visual engine.', ({ args = [] } = {}) => {
      const gm = globalThis.MUNITOSGodMode;
      const sub = String(args[0] || 'status').toLowerCase();
      if (!gm) return [line('God Mode is not active on this page.', 'warning'), line('Open the desktop (WebOS/) to use the visual engine.', 'muted')];
      if (sub === 'status') {
        const p = gm.prefs ? gm.prefs() : {};
        return [line('MUNITOS God Mode — ' + (gm.version || VERSION), 'accent'),
          line('Accent: ' + (p.accent || 'sapphire')),
          line('Parallax: ' + (p.parallax ? 'on' : 'off') + ' · Widgets: ' + (p.widgets ? 'on' : 'off')),
          line('Notify API: ' + (globalThis.MUNITOSNotify ? 'ready' : 'missing')),
          line('Usage: godmode accent violet|emerald|crimson|gold|cyan|sapphire · godmode palette · godmode snap left', 'muted')];
      }
      if (sub === 'accent') {
        const name = String(args[1] || '').toLowerCase();
        if (!name) return [line('Usage: godmode accent <sapphire|violet|emerald|crimson|gold|cyan>', 'warning')];
        gm.setAccent?.(name);
        return [line('Accent set to ' + name, 'success')];
      }
      if (sub === 'palette') { gm.openPalette?.(); return [line('Command palette opened (Ctrl+K).', 'success')]; }
      if (sub === 'snap') {
        const side = String(args[1] || 'left').toLowerCase();
        gm.snap?.(side);
        return [line('Snapped focused window: ' + side, 'success')];
      }
      return [line('Usage: godmode [status|accent <name>|palette|snap <left|right|full>]', 'warning')];
    }],
    ['notify', 'notify <title> [message]', 'Show a desktop notification toast.', ({ args = [] } = {}) => {
      const title = String(args[0] || '').trim();
      if (!title) return [line('Usage: notify <title> [message]', 'warning')];
      const msg = args.slice(1).join(' ');
      if (globalThis.MUNITOSNotify?.show) globalThis.MUNITOSNotify.show(title, msg, { icon: '🔔' });
      else if (globalThis.MUNITOSGodMode?.notify) globalThis.MUNITOSGodMode.notify(title, msg, { icon: '🔔' });
      else return [line('Notifications are not active on this page — open the desktop.', 'warning')];
      return [line('Notification shown: ' + title, 'success')];
    }],
    ['theme', 'theme [accent]', 'Cycle or preview the accent theme.', ({ args = [] } = {}) => {
      const gm = globalThis.MUNITOSGodMode;
      if (!gm) return [line('Themes need the desktop visual engine — open WebOS/.', 'warning')];
      const name = String(args[0] || '').toLowerCase();
      if (name) { gm.setAccent?.(name); return [line('Accent: ' + name, 'success')]; }
      gm.cycleAccent?.();
      return [line('Cycled accent theme.', 'success')];
    }],
    ['kernel', 'kernel [status|ps|top|services|events|ipc|capabilities|doctor|benchmark|sandbox <js>|kill <pid>]', 'GodKernel control plane: processes, services, IPC, capabilities, diagnostics.', async ({ args = [] } = {}) => {
      const gk = globalThis.MUNITOSGodKernel;
      const sub = String(args[0] || 'status').toLowerCase();
      if (!gk) return [line('GodKernel is not active on this page.', 'warning'), line('Open the desktop (WebOS/) — the kernel boots with the desktop shell.', 'muted')];
      try { gk.capabilities.require('terminal', 'kernel.inspect'); }
      catch { return [line('kernel: CAPABILITY_DENIED (kernel.inspect)', 'danger')]; }
      if (sub === 'status') {
        const s = gk.status();
        return [line(`GodKernel ${s.build} · v${s.version}`, 'accent'),
          line(`Uptime: ${(s.uptimeMs / 1000).toFixed(1)}s · Processes: ${s.processes} · Services: ${s.services} · IPC channels: ${s.ipcChannels} · Capabilities: ${s.capabilities}`),
          line(`Scheduler: active ${s.scheduler.active}/${s.scheduler.maxActive} · queued ${s.scheduler.queued}`),
          line('Try: kernel ps · kernel top · kernel services · kernel doctor · kernel sandbox', 'muted')];
      }
      if (sub === 'ps' || sub === 'top') {
        const list = gk.processes.list();
        if (!list.length) return [line('No processes. Launch an app or run a sandbox job.', 'muted')];
        const out = [line(sub === 'top' ? 'TOP — live process table' : 'Processes', 'accent')];
        out.push(line('  PID     PRI  STATE      CPU(ms)  NAME', 'muted'));
        list.slice(0, 40).forEach(p => out.push(line(`  ${String(p.pid).padEnd(7)} ${String(p.priority).padEnd(4)} ${String(p.state).padEnd(10)} ${String(p.cpuMs).padEnd(8)} ${p.name} (${p.kind})`)));
        if (list.length > 40) out.push(line(`  … and ${list.length - 40} more`, 'muted'));
        const wins = gk.windows.list();
        if (wins.length) {
          out.push(line('Windows:', 'accent'));
          wins.slice(0, 20).forEach(w => out.push(line(`  ${w.id.padEnd(24)} ${w.minimized ? 'minimized' : w.maximized ? 'maximized' : w.focused ? 'focused' : 'normal'}  ${w.name}`)));
        }
        return out;
      }
      if (sub === 'services') {
        const list = gk.services.list();
        const out = [line(`Services (${list.length}):`, 'accent')];
        list.forEach(s => out.push(line(`  ${s.name.padEnd(28)} v${s.version}  ${s.provider}`)));
        return out;
      }
      if (sub === 'events') {
        const log = gk.events.log().slice(-40);
        if (!log.length) return [line('No kernel events yet.', 'muted')];
        const out = [line('Recent kernel events:', 'accent')];
        log.forEach(e => out.push(line(`  #${e.seq} ${e.topic}  ← ${e.source}`, 'muted')));
        return out;
      }
      if (sub === 'ipc') {
        const list = gk.ipc.list();
        const out = [line(`IPC channels (${list.length}):`, 'accent')];
        list.forEach(c => out.push(line(`  ${c.channel.padEnd(24)} owner=${c.owner}`)));
        out.push(line('Invoke from devtools: await MUNITOSGodKernel.ipc.invoke("kernel.ping")', 'muted'));
        return out;
      }
      if (sub === 'capabilities' || sub === 'caps') {
        const caps = gk.capabilities.list();
        const out = [line('Capabilities:', 'accent')];
        Object.entries(caps).forEach(([k, desc]) => out.push(line(`  ${k.padEnd(20)} ${desc}`, 'muted')));
        const audit = gk.capabilities.audit().slice(-8);
        if (audit.length) {
          out.push(line('Recent audit:', 'accent'));
          audit.forEach(a => out.push(line(`  ${a.allowed ? 'ALLOW' : 'DENY '}  ${a.principal} → ${a.capability} ${a.detail ? '· ' + a.detail : ''}`, a.allowed ? 'muted' : 'danger')));
        }
        return out;
      }
      if (sub === 'doctor') {
        const d = await gk.monitor.doctor();
        const out = [line(`Doctor: ${d.passed}/${d.passed + d.failed} checks passed`, d.ok ? 'accent' : 'danger')];
        d.checks.forEach(c => out.push(line(`  ${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? ' — ' + c.detail : ''}`, c.ok ? 'output' : 'danger')));
        return out;
      }
      if (sub === 'benchmark') {
        const t0 = performance.now();
        const N = 200;
        for (let i = 0; i < N; i++) gk.events.emit('kernel:benchmark', { i }, 'terminal');
        const emitMs = performance.now() - t0;
        const t1 = performance.now();
        const sum = await gk.scheduler.schedule(async ({ yieldNow }) => {
          let acc = 0;
          for (let i = 0; i < 50000; i++) { acc += i % 7; if (i % 10000 === 0) await yieldNow(); }
          return acc;
        }, { name: 'kernel-benchmark', priority: 5, principal: 'terminal' });
        const schedMs = performance.now() - t1;
        return [line('Kernel benchmark', 'accent'),
          line(`Events: ${N} emits in ${emitMs.toFixed(1)}ms (${(N / Math.max(0.01, emitMs) * 1000).toFixed(0)} ev/s)`),
          line(`Scheduler: cooperative job in ${schedMs.toFixed(1)}ms (checksum ${sum})`)];
      }
      if (sub === 'sandbox') {
        const code = args.slice(1).join(' ').trim() || 'api.log("hello from godkernel sandbox", 6 * 7); return 42;';
        try {
          const r = await gk.sandbox.run(code, { principal: 'terminal', timeoutMs: 8000 });
          const out = [line(`Sandbox pid ${r.pid} · ${r.ms}ms · scan=${r.scan ? r.scan.status : 'n/a'}`, 'accent')];
          (r.logs || []).forEach(l => out.push(line('  ' + l)));
          if (!r.logs?.length) out.push(line('  (no output)', 'muted'));
          return out;
        } catch (e) { return [line('sandbox: ' + (e?.message || e), 'danger')]; }
      }
      if (sub === 'kill') {
        const pid = Number(args[1]);
        if (!Number.isFinite(pid)) return [line('Usage: kernel kill <pid>', 'warning')];
        try { gk.capabilities.require('terminal', 'kernel.control'); }
        catch { return [line('kernel kill: CAPABILITY_DENIED (kernel.control). Grant it first: kernel grant terminal kernel.control', 'danger')]; }
        const ok = gk.processes.kill(pid, { reason: 'terminal' });
        return [line(ok ? `Killed pid ${pid}` : `pid ${pid} not found`, ok ? 'success' : 'danger')];
      }
      if (sub === 'grant' || sub === 'revoke') {
        try { gk.capabilities.require('terminal', 'kernel.control'); }
        catch { return [line('kernel ' + sub + ': CAPABILITY_DENIED (kernel.control). The terminal principal needs it granted by an admin session first.', 'danger')]; }
        const principal = String(args[1] || '').trim();
        const cap = String(args[2] || '').trim();
        if (!principal || !cap) return [line(`Usage: kernel ${sub} <principal> <capability>`, 'warning')];
        const ok = sub === 'grant' ? gk.capabilities.grant(principal, cap) : gk.capabilities.revoke(principal, cap);
        return [line(`${sub === 'grant' ? 'Granted' : 'Revoked'} ${cap} ${ok ? 'for' : 'from'} ${principal}`, ok ? 'success' : 'danger')];
      }
      return [line('Usage: kernel [status|ps|top|services|events|ipc|capabilities|doctor|benchmark|sandbox <js>|kill <pid>]', 'warning')];
    }],
    ['about', 'about', 'About MUNITOS WebOS.', () => [
      line('MUNITOS WebOS ' + VERSION, 'accent'),
      line('A complete operating environment that runs entirely in your browser:'),
      line('  • Desktop with windows, taskbar and start menu'),
      line('  • Browser with tabs, bookmarks and history'),
      line('  • Code Studio, File Explorer, Notepad, Calculator, Task Manager'),
      line('  • Managed terminal, virtual filesystem and package system with antivirus scanning'),
      line('  • Offline PWA shell (service worker)'),
      line('Licensed under MFUPL v1.0 — free to use, protected against abuse.'),
      line('Try: open browser · open codestudio · sysinfo · apps', 'muted')
    ]]
  ];

  for (const [name, usage, desc, run] of regs) {
    try {
      register(name, {
        description: desc, usage,
        executor: async input => { try { return await run(input || {}); } catch (e) { return [line(name + ': ' + (e?.message || e), 'danger')]; } },
        aliases: []
      });
    } catch (e) { console.warn('shell-extras register failed:', name, e); }
  }
  window.MUNITOSShellExtrasReady = true;
})();
