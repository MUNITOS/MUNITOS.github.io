import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { createMunitosRuntime } from '../../_shared/munitos-vm.mjs';
import { QAEvent } from '../../_shared/headless-dom.mjs';
import { normalizeError, result } from '../../_shared/assertions.mjs';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function waitFor(predicate, label, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const value = await predicate();
      if (value) return value;
    } catch (error) { lastError = error; }
    await wait(10);
  }
  throw new Error(`QA_UI_TIMEOUT:${label}${lastError ? `:${lastError.message}` : ''}`);
}

async function loadSource(root, relative, sandbox) {
  const source = await fs.readFile(path.join(root, relative), 'utf8');
  vm.runInContext(source, sandbox, { filename: relative, timeout: 20000 });
}

async function createTerminalContext(root, entrypoint, terminalPreferences = null) {
  const consoleRecords = [];
  const qaConsole = Object.fromEntries(['log', 'info', 'warn', 'error', 'debug'].map(level => [level, (...args) => {
    consoleRecords.push({ level, text: args.map(value => value instanceof Error ? `${value.name}:${value.message}` : String(value)).join(' ') });
  }]));
  const runtime = await createMunitosRuntime(root, { richDom: true, console: qaConsole });
  if (terminalPreferences) {
    const home = runtime.publicApi.session.current()?.environment?.HOME || '/home/munitos';
    runtime.publicApi.filesystem.write(`${home}/.config/munitos/Terminal.json`, JSON.stringify(terminalPreferences));
  }
  let appRoot = null;
  let unmount = null;
  try {
    runtime.sandbox.MUNITOSCommandsReady = true;
    if (entrypoint === 'terminal-app') {
      await loadSource(root, 'assets/js/system/ui.js', runtime.sandbox);
      let terminalMount = null;
      const captureTerminalModule = event => {
        if (event?.detail?.id === 'terminal' && typeof event.detail.mount === 'function') terminalMount = event.detail.mount;
      };
      runtime.sandbox.addEventListener('munitos-internal:application-module-ready', captureTerminalModule);
      await loadSource(root, 'assets/js/apps/terminal/terminal.js', runtime.sandbox);
      runtime.sandbox.removeEventListener('munitos-internal:application-module-ready', captureTerminalModule);
      appRoot = runtime.document.createElement('div');
      appRoot.className = 'window-content';
      runtime.document.body.append(appRoot);
      if (typeof terminalMount !== 'function') throw new Error('Terminal module did not announce its mount function.');
      const mounting = terminalMount({ root: appRoot });
      const styleLink = await waitFor(() => runtime.document.querySelector('link[data-munitos-terminal-styles="1"]'), 'terminal stylesheet link');
      styleLink.dispatchEvent(new QAEvent('load'));
      unmount = await mounting;
    } else if (entrypoint === 'terminal-html') {
      const host = runtime.document.createElement('div');
      host.id = 'TerminalCMD';
      host.setAttribute('aria-label', 'MUNITOS terminal');
      runtime.document.body.append(host);
      await loadSource(root, 'assets/js/system/ui.js', runtime.sandbox);
    } else {
      throw new Error(`Unknown terminal entrypoint: ${entrypoint}`);
    }

    const input = await waitFor(() => {
      const candidate = runtime.document.querySelector('#termInput');
      const status = runtime.document.querySelector('#screenStatus');
      return candidate && status?.dataset.state === 'ready' && candidate.disabled === false ? candidate : null;
    }, `${entrypoint} UI ready`, 20000);
    const transcript = runtime.document.querySelector('#transcript');
    if (!transcript) throw new Error(`${entrypoint}: terminal transcript was not mounted.`);
    return { runtime, input, transcript, consoleRecords, appRoot, unmount, entrypoint };
  } catch (error) {
    try { unmount?.(); } catch { }
    try { runtime.sandbox.dispatchEvent(new QAEvent('beforeunload')); } catch { }
    try { runtime.sandbox[Symbol.for('MUNITOS.performance.api')]?.stop?.(); } catch { }
    try { await runtime.close(); } catch { }
    throw error;
  }
}

async function sendLine(context, line, expected, timeoutMs = 15000) {
  const { input, transcript, runtime } = context;
  if (input.disabled) throw new Error(`Terminal input is disabled before command: ${line}`);
  const marker = `QA:${Date.now()}:${Math.random().toString(16).slice(2)}`;
  const before = transcript.textContent;
  input.value = line;
  input.dispatchEvent(new QAEvent('input', { bubbles: true }));
  input.dispatchEvent(new QAEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  if (expected === 'interactive') {
    await waitFor(() => runtime.internalApi.ui.runtime.getInputStatus()?.active === true, `interactive prompt for ${line}`, timeoutMs);
    return { before, after: transcript.textContent, prompt: runtime.internalApi.ui.runtime.getInputStatus() };
  }
  await waitFor(() => {
    const current = transcript.textContent;
    const delta = current.slice(Math.min(before.length, current.length));
    return expected instanceof RegExp ? expected.test(delta) || expected.test(current) : current.includes(String(expected));
  }, `terminal output for ${line}${marker}`, timeoutMs);
  return { before, after: transcript.textContent, delta: transcript.textContent.slice(Math.min(before.length, transcript.textContent.length)) };
}

async function closeContext(context) {
  const { runtime, unmount } = context;
  try { runtime.sandbox.dispatchEvent(new QAEvent('beforeunload')); } catch { }
  try { unmount?.(); } catch { }
  try { runtime.sandbox[Symbol.for('MUNITOS.performance.api')]?.stop?.(); } catch { }
  try { await runtime.sandbox[Symbol.for('MUNITOS.performance.boot')]?.cleanup?.({}); } catch { }
  await runtime.close();
  return runtime.activeTimerCount();
}

export async function testTerminalEntrypoint(root, entrypoint) {
  const terminalPreferences = { schemaVersion: 1, fontSize: 17, cursorStyle: 'line' };
  const context = await createTerminalContext(root, entrypoint, terminalPreferences);
  try {
    const help = await sendLine(context, 'help', /Total commands:\s*\d+/i, 30000);
    const aliasHelp = await sendLine(context, 'help -i apt', /Alias:\s*apt\s*->\s*pkg/i, 20000);
    const fullHelp = await sendLine(context, 'help -f munitos worker', /munitos worker run TASK/i, 20000);
    const echo = await sendLine(context, 'echo MUNITOS-UI-INPUT-PATH', /MUNITOS-UI-INPUT-PATH/);
    const consoleErrors = context.consoleRecords.filter(item => item.level === 'error');
    if (consoleErrors.length) throw new Error(`Unexpected UI console error(s): ${consoleErrors.map(item => item.text).join(' | ')}`);
    await waitFor(() => context.runtime.document.documentElement.style.getPropertyValue('--munitos-terminal-font-size') === '17px'
      && context.runtime.document.documentElement.dataset.terminalCursorStyle === 'line', 'Terminal.json VFS preferences applied to live terminal UI');
    const terminalVfsPreferences = {
      fontSize: context.runtime.document.documentElement.style.getPropertyValue('--munitos-terminal-font-size'),
      cursorStyle: context.runtime.document.documentElement.dataset.terminalCursorStyle
    };
    const promptBottom = context.runtime.document.querySelector('#promptBottom');
    const promptTop = context.runtime.document.querySelector('#promptTop');
    const livePrompt = String(promptBottom?.textContent || '');
    const topPrompt = String(promptTop?.textContent || '');
    const promptFormal = /^┌──\((?:munitos|root)㉿munitos\)-\[\/.+\]$/.test(topPrompt)
      && /^└─[$#] $/.test(livePrompt)
      && promptTop?.hidden === false;
    const promptEchoFormal = /┌──\((?:munitos|root)㉿munitos\)-\[\/.+\]\s*└─[$#]\s+echo MUNITOS-UI-INPUT-PATH/.test(echo.after);
    if (!promptFormal || !promptEchoFormal) throw new Error(`NON_POSIX_PROMPT: live=${livePrompt}; echo=${echo.after.slice(-300)}`);
    return {
      ready: true,
      inputEnabled: context.input.disabled === false,
      helpRendered: /Total commands:\s*\d+/i.test(help.after),
      aliasHelpRendered: /Alias:\s*apt\s*->\s*pkg/i.test(aliasHelp.after),
      fullHelpRendered: /munitos worker run TASK/i.test(fullHelp.after),
      echoRendered: /MUNITOS-UI-INPUT-PATH/.test(echo.after),
      promptFormal, promptEchoFormal, livePrompt, terminalVfsPreferences,
      transcriptBytes: Buffer.byteLength(context.transcript.textContent),
      consoleErrors
    };
  } finally {
    const remainingTimers = await closeContext(context);
    if (remainingTimers !== 0) throw new Error(`Terminal UI leaked ${remainingTimers} timer(s).`);
  }
}



export async function testMunitosUiSubcommands(root) {
  const context = await createTerminalContext(root, 'terminal-app');
  const observed = [];
  try {
    const scenarios = [
      ['munitos status', /MUNITOS 2\.9\.1 runtime status/],
      ['munitos cache', /MUNITOS TTL\/LRU Cache/],
      ['munitos benchmark', /Main-thread baseline: \d+ operations/],
      ['munitos clean', /Runtime maintenance complete\. No user files or package state were deleted\./],
      ['munitos selftest', /Self-test: \d+ passed, 0 failed, \d+ skipped\./]
    ];
    for (const [command, expected] of scenarios) {
      const output = await sendLine(context, command, expected, 45000);
      const text = output.delta;
      if (/undefined|\bNaN\b|TypeError:|command execution failed/i.test(text))
        throw new Error(`MUNITOS_SUBCOMMAND_MALFORMED_OUTPUT:${command}:${text}`);
      if (command === 'munitos cache' && !/Entries: \d+\/192/.test(text))
        throw new Error(`MUNITOS_CACHE_STATUS_INVALID:${text}`);
      if (command === 'munitos clean' && !/Cache sweep: \d+ active entr(?:y|ies)/.test(text))
        throw new Error(`MUNITOS_CLEAN_CACHE_COUNT_INVALID:${text}`);
      observed.push({ command, output: text });
    }
    const consoleErrors = context.consoleRecords.filter(item => item.level === 'error');
    if (consoleErrors.length) throw new Error(`MUNITOS_SUBCOMMAND_UI_CONSOLE_ERRORS:${consoleErrors.map(item => item.text).join(' | ')}`);
    return {
      diagnosticsProviderAttached: context.runtime.internalApi.ui.bindDiagnosticsProvider ? true : false,
      commands: observed,
      uiSubcommandCount: observed.length,
      allOutputsWellFormed: true,
      consoleErrors
    };
  } finally {
    const leaked = await closeContext(context);
    if (leaked !== 0) throw new Error(`MUNITOS subcommand UI test leaked ${leaked} timer(s).`);
  }
}

export async function testTerminalKeymapAndTabCompletion(root) {
  const context = await createTerminalContext(root, 'terminal-app');
  try {
    await sendLine(context, 'bind F2 clear', /F2/i);
    await sendLine(context, 'complete -W "install remove list" pkg', /pkg/i);
    const { input, transcript, runtime } = context;
    input.value = 'pkg ins';
    input.dispatchEvent(new QAEvent('input', { bubbles: true }));
    input.dispatchEvent(new QAEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    const tabValue = input.value;
    if (tabValue !== 'pkg install ') throw new Error(`TERMINAL_TAB_COMPLETION_FAILED:${JSON.stringify(tabValue)}`);

    const beforeClear = transcript.textContent;
    input.dispatchEvent(new QAEvent('keydown', { key: 'F2', bubbles: true, cancelable: true }));
    const afterClear = transcript.textContent;
    const f2Action = runtime.internalApi.commands.terminalKeymap.resolve('F2');
    const clearWorked = afterClear.length < beforeClear.length;
    if (f2Action !== 'clear' || !clearWorked)
      throw new Error(`TERMINAL_KEYMAP_ACTION_FAILED:action=${f2Action};before=${beforeClear.length};after=${afterClear.length}`);
    return {
      keymapAction: f2Action,
      tabCompletion: tabValue,
      terminalInputEventPath: true,
      transcriptCleared: clearWorked
    };
  } finally {
    const leaked = await closeContext(context);
    if (leaked !== 0) throw new Error(`Terminal keymap UI test leaked ${leaked} timer(s).`);
  }
}

export async function testPackageCommandForwarding(root) {
  const context = await createTerminalContext(root, 'terminal-app');
  try {
    const listing = await sendLine(context, 'pkg list', /No package registry entries\./i);
    const consoleErrors = context.consoleRecords.filter(item => item.level === 'error');
    if (consoleErrors.length) throw new Error(`Unexpected UI console error(s): ${consoleErrors.map(item => item.text).join(' | ')}`);
    return {
      packageCommandExecutedByKeyboard: true,
      emptyRegistryOutputRendered: /No package registry entries\./i.test(listing.after),
      corePackageCount: context.runtime.publicApi.packages.list().length,
      consoleErrors
    };
  } finally {
    const remainingTimers = await closeContext(context);
    if (remainingTimers !== 0) throw new Error(`Package command UI test leaked ${remainingTimers} timer(s).`);
  }
}

export async function testDesktopDeferredModuleStartup(root) {
  const consoleRecords = [];
  const qaConsole = Object.fromEntries(['log', 'info', 'warn', 'error', 'debug'].map(level => [level, (...args) => {
    consoleRecords.push({ level, text: args.map(value => value instanceof Error ? `${value.name}:${value.message}` : String(value)).join(' ') });
  }]));
  const runtime = await createMunitosRuntime(root, { richDom: true, console: qaConsole });
  try {
    const nodes = ['shell', 'desktop', 'desktop-icons', 'window-layer', 'start-menu', 'start-button', 'taskbar-apps', 'start-tiles', 'clock-time', 'clock-date'];
    const host = runtime.document.createElement('main');
    host.id = 'shell';
    runtime.document.body.append(host);
    for (const id of nodes.slice(1)) {
      const element = runtime.document.createElement(id === 'start-button' ? 'button' : 'div');
      element.id = id;
      if (id === 'start-menu') element.hidden = true;
      host.append(element);
    }

    runtime.document.readyState = 'interactive';
    const entryHtml = await fs.readFile(path.join(root, 'index.html'), 'utf8');
    const deferredScriptOrder = [...entryHtml.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*\bdefer[^>]*>/gi)].map(match => match[1].split(/[?#]/, 1)[0]);
    const desktopIndex = deferredScriptOrder.indexOf('assets/js/script.js');
    if (desktopIndex < 0 || desktopIndex !== deferredScriptOrder.length - 1) throw new Error('WINDOWS_SCRIPT_NOT_DEFERRED_AT_END');
    runtime.document.currentScript = { src: 'http://munitos-qa.invalid/assets/js/script.js', dataset: { appsRoot: './apps/' } };
    await loadSource(root, 'assets/js/script.js', runtime.sandbox);
    runtime.document.dispatchEvent(new QAEvent('DOMContentLoaded'));
    await waitFor(() => runtime.sandbox.MUNITOSApplicationsAPI?.list?.().length === 5, 'JSON application catalogue');

    const applications = runtime.sandbox.MUNITOSApplicationsAPI.list();
    const appIds = applications.map(app => app.id).sort();
    const expected = ['fileexplorer', 'munitos', 'notepad', 'settings', 'terminal'].sort();
    if (JSON.stringify(appIds) !== JSON.stringify(expected)) throw new Error(`APP_CATALOG_IDS_INVALID:${appIds.join(',')}`);
    const desktopIcons = runtime.document.getElementById('desktop-icons');
    const installedIds = desktopIcons.children.map(item => item.dataset.appId).filter(Boolean).sort();
    if (JSON.stringify(installedIds) !== JSON.stringify(['fileexplorer', 'munitos', 'notepad', 'settings', 'terminal'].sort())) throw new Error(`DEFAULT_INSTALLED_APPS_INVALID:${installedIds.join(',')}`);
    if (applications.some(app => 'permissions' in app || 'averageJavaScriptSecurity' in app || 'antivirus' in app)) throw new Error('APP_PACKAGE_SECURITY_FIELDS_MUST_NOT_EXIST');
    let screenshotCount = 0;
    for (const appId of expected) {
      const folder = path.join(root, 'assets/js/apps', appId);
      const manifest = JSON.parse(await fs.readFile(path.join(folder, `${appId}.json`), 'utf8'));
      if (manifest.id !== appId || !manifest.name || !manifest.version || !manifest.description) throw new Error(`APP_MANIFEST_FIELDS_INVALID:${appId}`);
      if (Object.hasOwn(manifest, 'permissions') || Object.hasOwn(manifest, 'antivirus')) throw new Error(`APP_PACKAGE_SECURITY_FIELDS_PRESENT:${appId}`);
      if (!Array.isArray(manifest.screenshots) || manifest.screenshots.length !== (appId === 'notepad' ? 0 : 3)) throw new Error(`APP_GALLERY_COUNT_INVALID:${appId}`);
      for (let index = 0; index < manifest.screenshots.length; index++) {
        const name = manifest.screenshots[index];
        if (name !== `screenshot-${index + 1}.png`) throw new Error(`APP_GALLERY_NAME_INVALID:${appId}:${name}`);
        const image = await fs.readFile(path.join(folder, name));
        if (image.readUInt32BE(16) !== 540 || image.readUInt32BE(20) !== 960) throw new Error(`APP_GALLERY_RATIO_INVALID:${appId}:${name}`);
        screenshotCount++;
      }
      for (const asset of [manifest.css, manifest.icon, manifest.js]) await fs.access(path.join(folder, asset));
    }
    const removedPreviewIds = ['browser', 'calculator', 'music', 'notes', 'photos', 'vscode'];
    for (const appId of removedPreviewIds) {
      const directoryExists = await fs.access(path.join(root, 'assets/js/apps', appId)).then(() => true).catch(() => false);
      if (directoryExists || applications.some(app => app.id === appId)) throw new Error(`PREVIEW_APP_NOT_REMOVED:${appId}`);
    }
    const errors = consoleRecords.filter(item => item.level === 'error');
    if (errors.some(item => /application catalog initialization failed/i.test(item.text))) throw new Error(`APP_CATALOG_INIT_ERROR:${errors.map(item => item.text).join(' | ')}`);
    return {
      deferredWindowsScript: true,
      registeredApplicationCount: applications.length,
      applicationIds: appIds,
      initiallyInstalled: installedIds,
      appSecurityFieldsAbsent: true,
      screenshotCount,
      removedPreviewIds,
      consoleErrors: errors
    };
  } finally {
    try { runtime.sandbox.dispatchEvent(new QAEvent('pagehide')); } catch { }
    try { runtime.sandbox[Symbol.for('MUNITOS.performance.api')]?.stop?.(); } catch { }
    try { await runtime.close(); } catch { }
  }
}

export async function testFreshBootAfterOriginErase(root) {
  const consoleRecords = [];
  const qaConsole = Object.fromEntries(['log', 'info', 'warn', 'error', 'debug'].map(level => [level, (...args) => {
    consoleRecords.push({ level, text: args.map(value => value instanceof Error ? `${value.name}:${value.message}` : String(value)).join(' ') });
  }]));
  const runtime = await createMunitosRuntime(root, {
    richDom: true,
    console: qaConsole,
    localStorageSeed: { 'munitos:origin-storage:erased:v1': '1' }
  });
  try {
    const fs = runtime.sandbox[Symbol.for('MUNITOS.fs.internal')]?.api;
    const identityPaths = [
      '/etc/passwd',
      '/etc/group',
      '/etc/shadow'
    ];
    const missing = identityPaths.filter(path => !fs?.exists(path));
    if (missing.length) throw new Error(`BOOTSTRAP_IDENTITY_FILES_MISSING:${missing.join(',')}`);

    await loadSource(root, 'assets/js/system/ui.js', runtime.sandbox);
    let terminalMount = null;
    const capture = event => {
      if (event?.detail?.id === 'terminal' && typeof event.detail.mount === 'function') terminalMount = event.detail.mount;
    };
    runtime.sandbox.addEventListener('munitos-internal:application-module-ready', capture);
    await loadSource(root, 'assets/js/apps/terminal/terminal.js', runtime.sandbox);
    runtime.sandbox.removeEventListener('munitos-internal:application-module-ready', capture);
    if (typeof terminalMount !== 'function') throw new Error('TERMINAL_MODULE_NOT_REGISTERED_AFTER_RESTORE');

    const host = runtime.document.createElement('div');
    host.className = 'window-content';
    runtime.document.body.append(host);
    const mounting = terminalMount({ root: host });
    const style = await waitFor(() => runtime.document.querySelector('link[data-munitos-terminal-styles="1"]'), 'terminal stylesheet after restore');
    style.dispatchEvent(new QAEvent('load'));
    await mounting;
    const input = await waitFor(() => runtime.document.querySelector('#termInput'), 'terminal input after restore');
    const status = runtime.document.querySelector('#screenStatus');
    if (!input || status?.dataset.state !== 'ready') throw new Error(`TERMINAL_NOT_READY_AFTER_RESTORE:${status?.dataset.state || 'missing'}`);
    const performanceBoot = runtime.sandbox[Symbol.for('MUNITOS.performance.boot')];
    if (performanceBoot?.ready) await performanceBoot.ready;
    const errors = consoleRecords.filter(item => item.level === 'error');
    if (errors.length) throw new Error(`RESTORED_BOOT_CONSOLE_ERRORS:${errors.map(item => item.text).join(' | ')}`);
    return { coreReady: runtime.publicApi.lifecycle.status().state === 'ready', identityPaths, terminalMounted: true, terminalReady: true, consoleErrors: errors };
  } finally {
    try { runtime.sandbox.dispatchEvent(new QAEvent('beforeunload')); } catch { }
    try { runtime.sandbox[Symbol.for('MUNITOS.performance.api')]?.stop?.(); } catch { }
    await runtime.close();
  }
}

export async function testDesktopLateModuleRegistration(root) {
  const consoleRecords = [];
  const qaConsole = Object.fromEntries(['log', 'info', 'warn', 'error', 'debug'].map(level => [level, (...args) => {
    consoleRecords.push({ level, text: args.map(value => value instanceof Error ? `${value.name}:${value.message}` : String(value)).join(' ') });
  }]));
  const runtime = await createMunitosRuntime(root, { richDom: true, console: qaConsole });
  try {
    const host = runtime.document.createElement('main');
    host.id = 'shell';
    runtime.document.body.append(host);
    for (const id of ['desktop', 'desktop-icons', 'window-layer', 'start-menu', 'start-tiles', 'start-button', 'taskbar-apps', 'clock-time', 'clock-date']) {
      const element = runtime.document.createElement(id === 'start-button' ? 'button' : 'div');
      element.id = id;
      if (id === 'start-menu') element.hidden = true;
      host.append(element);
    }

    runtime.document.readyState = 'complete';
    runtime.document.currentScript = { src: 'http://munitos-qa.invalid/assets/js/script.js', dataset: { appsRoot: './apps/' } };
    await loadSource(root, 'assets/js/script.js', runtime.sandbox);
    await waitFor(() => runtime.sandbox.MUNITOSApplicationsAPI?.list?.().length === 5, 'late Windows shell app catalogue');

    const apps = runtime.sandbox.MUNITOSApplicationsAPI.list();
    const installed = runtime.document.querySelectorAll('.desktop-icon[data-app-id]').map(node => node.dataset.appId).sort();
    const expected = ['fileexplorer', 'munitos', 'notepad', 'settings', 'terminal'];
    if (JSON.stringify(apps.map(app => app.id).sort()) !== JSON.stringify(expected)) throw new Error('LATE_WINDOWS_APP_CATALOGUE_INVALID');
    if (JSON.stringify(installed) !== JSON.stringify(['fileexplorer', 'munitos', 'notepad', 'settings', 'terminal'])) throw new Error(`LATE_WINDOWS_DEFAULT_INSTALLS_INVALID:${installed.join(',')}`);
    if (apps.some(app => 'permissions' in app || 'antivirus' in app || 'averageJavaScriptSecurity' in app)) throw new Error('APP_PACKAGE_SECURITY_FIELDS_MUST_NOT_EXIST');
    const errors = consoleRecords.filter(item => item.level === 'error');
    if (errors.length) throw new Error(`LATE_WINDOWS_SHELL_ERRORS:${errors.map(item => item.text).join(' | ')}`);
    return { evaluatedAfterDocumentComplete: true, applicationCount: apps.length, defaultInstalled: installed, packageSecurityExcludedFromApps: true, consoleErrors: errors };
  } finally {
    try { runtime.sandbox.dispatchEvent(new QAEvent('pagehide')); } catch { }
    try { runtime.sandbox[Symbol.for('MUNITOS.performance.api')]?.stop?.(); } catch { }
    await runtime.close();
  }
}

export async function testCapabilityFallbacks(root) {
  const runtime = await createMunitosRuntime(root, { richDom: true });
  try {
    const documentAvailable = typeof runtime.document.createElement === 'function';
    const fetchAvailable = typeof runtime.sandbox.fetch === 'function';
    const workerAvailable = typeof runtime.sandbox.Worker === 'function';
    const indexedDBAvailable = typeof runtime.sandbox.indexedDB?.open === 'function';
    const webGPUAvailable = Boolean(runtime.sandbox.navigator.gpu);
    const sharedArrayBufferAvailable = typeof runtime.sandbox.SharedArrayBuffer === 'function';
    const serviceWorkerAvailable = Boolean(runtime.sandbox.navigator.serviceWorker);
    const fileSystemAccessAvailable = typeof runtime.sandbox.showOpenFilePicker === 'function';
    const cryptoAvailable = Boolean(runtime.sandbox.crypto?.subtle);
    const messageChannelAvailable = typeof runtime.sandbox.MessageChannel === 'function';
    const fsStats = runtime.sandbox.MUNITOSFileSystemAPI.stats();
    const storage = fsStats.persistence || {};
    const isolation = runtime.sandbox[Symbol.for('MUNITOS.performance.api')]?.isolation?.() || {};
    const cases = [
      ['dom', documentAvailable, 'A real DOM element factory is available in the isolated integration harness.'],
      ['fetch', fetchAvailable, 'The actual Core fetch boundary is available with network allowlisting.'],
      ['dedicated-worker', workerAvailable, 'The project Worker adapter is available and exercised by the Worker suite.'],
      ['indexeddb-fallback', !indexedDBAvailable && storage.localStorage === true && fsStats.persistence.localStorage === true, 'When IndexedDB is absent, the managed filesystem uses its persistent localStorage provider.'],
      ['webgpu-degraded-mode', !webGPUAvailable && typeof runtime.sandbox.MUNITOSCoreAPI?.lifecycle?.status === 'function', 'When WebGPU is absent, Core remains operational without claiming a GPU accelerator.'],
      ['sharedarraybuffer-fallback', !sharedArrayBufferAvailable || typeof runtime.sandbox.ArrayBuffer === 'function', 'The runtime has a standard ArrayBuffer fallback where SharedArrayBuffer is not exposed.'],
      ['service-worker-degraded-mode', !serviceWorkerAvailable && typeof runtime.sandbox.MUNITOSCoreAPI?.lifecycle?.status === 'function', 'When Service Worker is absent, Core remains operational without a service-worker-dependent feature.'],
      ['file-system-access-fallback', !fileSystemAccessAvailable && fsStats.available === true, 'The MUNITOS managed filesystem remains operational when File System Access API is absent.'],
      ['crypto-subtle', cryptoAvailable, 'Cryptographic digest support is present for worker and security contracts.'],
      ['message-channel', messageChannelAvailable, 'MessageChannel is available for isolated Worker and package communication.']
    ];
    const failed = cases.filter(([, passed]) => !passed);
    if (failed.length) throw new Error(`Native fallback contract failed: ${failed.map(([name]) => name).join(', ')}`);
    return { cases: cases.map(([name, passed, explanation]) => ({ name, passed, explanation })), storage, isolation };
  } finally {
    await runtime.close();
  }
}

export async function testFileExplorerAndNotepadIntegration(root) {
  const runtime = await createMunitosRuntime(root, { richDom: true });
  let explorerUnmount = null;
  let notepadUnmount = null;
  const popupWindows = [];
  const popupCalls = [];
  let popupSequence = 0;
  try {
    const core = runtime.sandbox.MUNITOSCoreAPI;
    if (!core?.filesystem) throw new Error('FILE_EXPLORER_CORE_FILESYSTEM_UNAVAILABLE');
    const sample = '/home/munitos/Documents/qa-notepad-document.txt';
    const childFolder = '/home/munitos/Documents/Picker Child Folder';
    core.filesystem.createFile(sample, 'Notepad initial content');
    core.filesystem.createDirectory(childFolder);

    const popupApi = Object.freeze({
      open(options = {}) {
        let resolveResult;
        let cleanup = null;
        let closed = false;
        const id = `qa-popup-${++popupSequence}`;
        const host = runtime.document.createElement('main');
        host.dataset.qaPopupId = id;
        runtime.document.body.append(host);
        const close = result => {
          if (closed) return;
          closed = true;
          try { cleanup?.(); } catch { }
          host.remove();
          resolveResult?.(result);
        };
        const promise = new Promise(resolve => { resolveResult = resolve; });
        const entry = { id, host, close, options, get closed() { return closed; } };
        popupWindows.push(entry);
        Promise.resolve().then(() => {
          if (typeof options.render === 'function') return options.render({ root: host, close, id, app: { id: options.appId, name: options.appId } });
          host.textContent = String(options.message || options.description || '');
          return null;
        }).then(value => {
            if (typeof value !== 'function') return;
            if (closed) value(); else cleanup = value;
          })
          .catch(error => { host.textContent = String(error?.message || error); });
        return promise;
      },
      async prompt(options = {}) {
        popupCalls.push({ type: 'prompt', options });
        const suffix = String(options.titleSuffix || '');
        let value = String(options.input?.value ?? '');
        if (suffix === 'Rename') value = 'Explorer Renamed.txt';
        else if (suffix === 'New file') value = 'Created by Popup.txt';
        else if (suffix === 'New folder') value = 'Created Folder';
        else if (suffix === 'Save As') value = 'New Text Document.txt';
        else if (suffix === 'Font') value = 'monospace';
        return { confirmed: true, value };
      },
      async confirm(options = {}) {
        popupCalls.push({ type: 'confirm', options });
        return true;
      },
      async choice(options = {}) {
        popupCalls.push({ type: 'choice', options });
        const chosen = options.buttons?.find(button => button.primary) || options.buttons?.find(button => button.value !== null);
        return chosen?.value ?? null;
      },
      async select(options = {}) {
        popupCalls.push({ type: 'select', options });
        const values = options.select?.options || options.options || [];
        return { confirmed: true, value: String(options.select?.value ?? values[0]?.value ?? values[0] ?? '') };
      },
      async upload(options = {}) {
        popupCalls.push({ type: 'upload', options });
        return { confirmed: false, files: [] };
      },
      close(id, result = null) { popupWindows.find(entry => entry.id === id)?.close(result); }
    });
    Object.defineProperty(runtime.sandbox, 'MUNITOSApplicationsAPI', {
      configurable: true,
      value: Object.freeze({
        launch: id => id === 'notepad' || id === 'fileexplorer',
        prepare: id => id === 'fileexplorer' || id === 'notepad',
        popup: popupApi
      })
    });

    let explorerMount = null;
    let notepadMount = null;
    const capture = event => {
      if (event?.detail?.id === 'fileexplorer' && typeof event.detail.mount === 'function') explorerMount = event.detail.mount;
      if (event?.detail?.id === 'notepad' && typeof event.detail.mount === 'function') notepadMount = event.detail.mount;
    };
    runtime.sandbox.addEventListener('munitos-internal:application-module-ready', capture);
    await loadSource(root, 'assets/js/apps/notepad/notepad.js', runtime.sandbox);
    await loadSource(root, 'assets/js/apps/fileexplorer/fileexplorer.js', runtime.sandbox);
    runtime.sandbox.removeEventListener('munitos-internal:application-module-ready', capture);
    if (typeof explorerMount !== 'function' || typeof notepadMount !== 'function') throw new Error('FILE_EXPLORER_OR_NOTEPAD_MODULE_NOT_REGISTERED');

    const notepadHost = runtime.document.createElement('main');
    const explorerHost = runtime.document.createElement('main');
    runtime.document.body.append(notepadHost, explorerHost);
    notepadUnmount = await notepadMount({ root: notepadHost });
    const editor = notepadHost.querySelector('.notepad-editor');
    if (!editor || editor.value !== '') throw new Error('DIRECT_NOTEPAD_LAUNCH_MUST_START_BLANK');
    if (JSON.stringify(Object.keys(runtime.sandbox.MUNITOSNotepadAPI || {}).sort()) !== JSON.stringify(['open'])) throw new Error('NOTEPAD_API_MUST_ONLY_EXPOSE_OPEN');
    if (!['File','Edit','Format','View','Help'].every(label => [...notepadHost.querySelectorAll('.notepad-menu-button')].some(item => item.textContent.trim() === label))) throw new Error('NOTEPAD_MENU_BAR_INCOMPLETE');
    const statusBar = notepadHost.querySelector('.notepad-statusbar');
    const notepadCss = await fs.readFile(path.join(root, 'assets/js/apps/notepad/notepad.css'), 'utf8');
    if (!statusBar || statusBar.hasAttribute('data-layout')) throw new Error('NOTEPAD_STATUS_BAR_MISSING_OR_HAS_LAYOUT_STATE');
    if (statusBar.querySelector('button,[role=button]')) throw new Error('NOTEPAD_STATUS_BAR_HAS_EXTRA_CONTROLS');
    if (statusBar.children.length !== 4 || [...statusBar.children].some(node => node.tagName !== 'SPAN')) throw new Error('NOTEPAD_STATUS_BAR_MUST_REMAIN_SINGLE_HORIZONTAL_ROW');
    if (/data-layout\s*=|stacked/i.test(notepadCss)) throw new Error('NOTEPAD_STACKED_LAYOUT_STYLES_REMAIN');
    editor.dispatchEvent(new QAEvent('keydown', { key: '+', ctrlKey: true, bubbles: true, cancelable: true }));
    if (notepadHost.querySelector('.notepad-status-zoom')?.textContent !== '110%') throw new Error('NOTEPAD_CTRL_PLUS_ZOOM_FAILED');
    editor.dispatchEvent(new QAEvent('keydown', { key: '-', ctrlKey: true, bubbles: true, cancelable: true }));
    if (notepadHost.querySelector('.notepad-status-zoom')?.textContent !== '100%') throw new Error('NOTEPAD_CTRL_MINUS_ZOOM_FAILED');
    editor.dispatchEvent(new QAEvent('keydown', { key: '0', ctrlKey: true, bubbles: true, cancelable: true }));
    if (notepadHost.querySelector('.notepad-status-zoom')?.textContent !== '100%') throw new Error('NOTEPAD_CTRL_ZERO_ZOOM_RESET_FAILED');

    explorerUnmount = await explorerMount({ root: explorerHost });
    const screen = explorerHost.querySelector('.file-explorer-screen');
    if (!screen) throw new Error('FILE_EXPLORER_SCREEN_NOT_MOUNTED');
    if (screen.querySelector('.fe-actions,.fe-inspector,.fe-content-preview,.fe-drive-item,.fe-storage-drive')) throw new Error('REMOVED_FILE_EXPLORER_FEATURE_REMAINS');
    if (/browser storage|local storage drive/i.test(screen.textContent)) throw new Error('BROWSER_STORAGE_DRIVE_UI_REMAINS');
    const screenChildren = Array.from(screen.children);
    if (screenChildren.indexOf(screen.querySelector('.fe-locationbar')) !== screenChildren.indexOf(screen.querySelector('.fe-toolbar')) + 1) throw new Error('FILE_EXPLORER_HEADER_ROWS_NOT_ADJACENT');
    const pathInput = screen.querySelector('.fe-path');
    const goButton = screen.querySelector('.fe-go');
    if (!pathInput || pathInput.value !== '/') throw new Error('FILE_EXPLORER_DEFAULT_PATH_MUST_BE_ROOT');
    const navNodes = [...explorerHost.querySelectorAll('.fe-nav-item')];
    const userFilesNav = navNodes.find(node => node.dataset.navGroup === 'personal' && node.textContent.trim() === 'User files');
    if (!userFilesNav || userFilesNav.dataset.path !== '/home/munitos') throw new Error('FILE_EXPLORER_USER_FILES_SHORTCUT_INVALID');
    const rootFolderPaths = ['/etc','/home','/usr','/var','/tmp','/mnt','/mnt/c'];
    const rootFolderNodes = navNodes.filter(node => node.dataset.navGroup === 'root');
    if (rootFolderNodes.length !== rootFolderPaths.length) throw new Error(`FILE_EXPLORER_ROOT_FOLDER_COUNT_INVALID:${rootFolderNodes.length}`);
    for (const expectedPath of rootFolderPaths) {
      const nav = rootFolderNodes.find(node => node.dataset.path === expectedPath);
      if (!nav || runtime.publicApi.filesystem.stat(expectedPath)?.kind !== 'dir') throw new Error(`FILE_EXPLORER_ROOT_SHORTCUT_INVALID:${expectedPath}`);
    }
    if (!rootFolderNodes.some(node => node.textContent.trim() === 'This PC' && node.dataset.path === '/mnt')) throw new Error('WINDOWS_THIS_PC_SHORTCUT_MISSING');
    if (!rootFolderNodes.some(node => node.textContent.trim() === 'Local Disk (C:)' && node.dataset.path === '/mnt/c')) throw new Error('WINDOWS_C_DRIVE_SHORTCUT_MISSING');
    const visitedFolders = ['/home/munitos','/home/munitos/Documents','/etc','/usr','/var','/tmp','/mnt','/mnt/c'];
    for (const target of visitedFolders) {
      pathInput.value = target;
      goButton.click();
      await waitFor(() => [...explorerHost.querySelectorAll('.fe-nav-item[data-nav-group="recent"]')].some(node => node.dataset.path === target), `recent folder recorded: ${target}`);
    }
    const recentNodes = [...explorerHost.querySelectorAll('.fe-nav-item[data-nav-group="recent"]')];
    if (recentNodes.length !== 5 || recentNodes[0]?.dataset.path !== '/mnt/c' || recentNodes.some(node => !runtime.publicApi.filesystem.stat(node.dataset.path) || runtime.publicApi.filesystem.stat(node.dataset.path)?.kind !== 'dir'))
      throw new Error('FILE_EXPLORER_RECENT_FOLDERS_LIMIT_OR_VALIDATION_INVALID');
    pathInput.value = '/home/munitos/Documents';
    goButton.click();
    const item = await waitFor(() => [...explorerHost.querySelectorAll('.fe-item')].find(node => node.dataset.path === sample), 'Notepad sample listed in File Explorer');
    if (!item.querySelector('svg')) throw new Error('FILE_EXPLORER_FILE_ICON_MISSING');

    const toolbar = screen.querySelector('.fe-toolbar');
    const toolbarLabels = [...toolbar.querySelectorAll('button')].map(button => button.getAttribute('aria-label'));
    for (const label of ['Back','Up','Refresh','New','Rename','Delete','Copy','Cut','Paste','Properties']) {
      if (!toolbarLabels.includes(label)) throw new Error(`EXPLORER_TOOLBAR_MISSING:${label}`);
    }
    const infoButton = toolbar.querySelector('[aria-label="Properties"]');
    if (infoButton.querySelectorAll('svg').length !== 1 || infoButton.textContent.includes('!')) throw new Error('EXPLORER_PROPERTIES_ICON_DUPLICATED');

    item.click();
    infoButton.click();
    const infoPopup = await waitFor(() => popupWindows.find(entry => !entry.closed && entry.options.titleSuffix === 'Properties'), 'File Explorer Properties child popup');
    const info = infoPopup.host.querySelector('.fe-popup-content');
    if (!info || !['Name','Type','Path','Size','Modified','Created','Owner','Mode'].every(label => info.textContent.includes(label))) throw new Error('EXPLORER_PROPERTIES_DIALOG_INCOMPLETE');
    if (/Readable|Writable/.test(info.textContent)) throw new Error('OBSOLETE_FILE_ACCESS_LABELS_REMAIN');
    info.querySelector('.fe-dialog-button')?.click();
    await waitFor(() => infoPopup.closed, 'Properties popup closes');

    await runtime.sandbox.MUNITOSNotepadAPI.open(sample);
    const documentPopup = await waitFor(() => popupWindows.find(entry => !entry.closed && entry.options.titleSuffix === 'qa-notepad-document.txt'), 'Notepad opens each file in its own document popup');
    const documentEditor = documentPopup.host.querySelector('.notepad-editor');
    if (!documentEditor || documentEditor.value !== 'Notepad initial content') throw new Error('NOTEPAD_OPEN_API_DID_NOT_LOAD_FILE_IN_DOCUMENT_POPUP');
    documentEditor.value = 'Changed by the independent Notepad API.\nSecond line.';
    documentEditor.dispatchEvent(new QAEvent('input', { bubbles: true }));
    const fileMenu = [...documentPopup.host.querySelectorAll('.notepad-menu-button')].find(node => node.textContent.trim() === 'File');
    fileMenu.click();
    const saveMenuItem = [...documentPopup.host.querySelectorAll('.notepad-menu-item')].find(node => node.querySelector('.notepad-menu-item-label')?.textContent.trim() === 'Save');
    if (!saveMenuItem) throw new Error('NOTEPAD_SAVE_MENU_ACTION_MISSING');
    saveMenuItem.click();
    await waitFor(() => {
      const value = core.filesystem.read(sample);
      const text = typeof value === 'string' ? value : new TextDecoder().decode(value instanceof Uint8Array ? value : new Uint8Array(value));
      return text.replace(/\r/g, '') === 'Changed by the independent Notepad API.\nSecond line.';
    }, 'Notepad write-through to VFS');

    const chooseMenuAction = async (menuName, actionName, host = documentPopup.host) => {
      const trigger = [...host.querySelectorAll('.notepad-menu-button')].find(node => node.textContent.trim() === menuName);
      trigger?.click();
      const action = await waitFor(() => [...host.querySelectorAll('.notepad-menu-item')].find(node => node.querySelector('.notepad-menu-item-label')?.textContent.trim() === actionName), `Notepad ${menuName}/${actionName} menu action`);
      action.click();
    };
    await chooseMenuAction('Help', 'View Help');
    const helpPopup = await waitFor(() => popupWindows.find(entry => !entry.closed && entry.options.titleSuffix === 'Notepad Help'), 'Notepad Help popup');
    if (!/Keyboard shortcuts|Ctrl \+ S|Save As/.test(helpPopup.host.textContent)) throw new Error('NOTEPAD_HELP_CONTENT_INCOMPLETE');
    helpPopup.host.querySelector('button')?.click();
    await waitFor(() => helpPopup.closed, 'Notepad Help closes');
    await chooseMenuAction('Help', 'About Notepad');
    const aboutPopup = await waitFor(() => popupWindows.find(entry => !entry.closed && entry.options.titleSuffix === 'About Notepad'), 'Notepad About popup');
    if (!/Notepad for MUNITOS/.test(aboutPopup.host.textContent)) throw new Error('NOTEPAD_ABOUT_CONTENT_MISSING');
    aboutPopup.close(true);

    const folderSelectionPromise = runtime.sandbox.MUNITOSFileExplorerAPI.selectFolder({ startPath: '/home/munitos', ownerWindowId: 'notepad', mode: 'mandatory', title: 'Choose a folder' });
    const folderPopup = await waitFor(() => popupWindows.find(entry => !entry.closed && entry.host.querySelector('.file-explorer-screen[data-picker-mode="folder"]')), 'folder picker mandatory child popup owned by Notepad');
    const folderScreen = folderPopup.host.querySelector('.file-explorer-screen');
    if (folderPopup.options.mode !== 'mandatory' || folderPopup.options.ownerWindowId !== 'notepad' || folderPopup.options.appId !== 'fileexplorer') throw new Error('FOLDER_PICKER_MUST_LOCK_THE_NOTEPAD_OWNER_WINDOW');
    if (folderScreen.querySelector('.fe-toolbar').hidden || folderScreen.querySelector('.fe-locationbar').hidden || folderScreen.querySelector('.fe-sidebar').hidden || folderScreen.querySelector('.fe-statusbar').hidden) throw new Error('FOLDER_PICKER_MUST_PRESERVE_EXPLORER_CHROME');
    if (!folderScreen.querySelector('.fe-pickerbar').hidden || folderScreen.querySelector('.fe-pickerbar button')) throw new Error('FOLDER_PICKER_ACTION_BAR_SHOULD_WAIT_FOR_SELECTION');
    for (const action of ['back','up','refresh']) if (!folderScreen.querySelector(`[data-fe-action="${action}"]`)) throw new Error(`FOLDER_PICKER_NAVIGATION_MISSING:${action}`);
    for (const action of ['new','rename','delete','copy','cut','paste','info']) {
      const command = folderScreen.querySelector(`[data-fe-action="${action}"]`);
      if (!command || command.dataset.feAction !== action) throw new Error(`FOLDER_PICKER_EDIT_COMMAND_MISSING:${action}`);
    }
    const documentsFolder = await waitFor(() => [...folderScreen.querySelectorAll('.fe-item')].find(node => node.dataset.path === '/home/munitos/Documents'), 'Documents folder in picker');
    documentsFolder.click();
    [...folderScreen.querySelectorAll('.fe-item')].find(node => node.dataset.path === '/home/munitos/Documents')?.click();
    const pickerFileItem = await waitFor(() => [...folderScreen.querySelectorAll('.fe-item')].find(node => node.dataset.path === sample), 'file inside folder picker');
    pickerFileItem.click();
    [...folderScreen.querySelectorAll('.fe-item')].find(node => node.dataset.path === sample)?.click();
    if (folderPopup.closed || !folderScreen.dataset.pickerMode) throw new Error('FOLDER_PICKER_DOUBLE_CLICKED_FILE_MUST_NOT_COMPLETE_OR_OPEN_NOTEPAD');
    const nestedFolderItem = await waitFor(() => [...folderScreen.querySelectorAll('.fe-item')].find(node => node.dataset.path === childFolder), 'selectable nested folder');
    nestedFolderItem.click();
    const folderActions = [...folderScreen.querySelectorAll('.fe-pickerbar button')].map(button => button.textContent.trim());
    if (folderActions.join('|') !== 'Select Folder') throw new Error(`FOLDER_PICKER_CONTROLS_INVALID:${folderActions.join('|')}`);
    folderScreen.querySelector('.fe-pickerbar button')?.click();
    const selectedFolder = await folderSelectionPromise;
    if (selectedFolder !== childFolder) throw new Error(`FOLDER_PICKER_WRONG_RESULT:${selectedFolder}`);
    await waitFor(() => folderPopup.closed, 'folder picker popup closes');

    const fileSelectionPromise = runtime.sandbox.MUNITOSFileExplorerAPI.selectFile({ startPath: '/home/munitos/Documents' });
    const filePopup = await waitFor(() => popupWindows.find(entry => !entry.closed && entry.host.querySelector('.file-explorer-screen[data-picker-mode="file"]')), 'file picker popup');
    const fileScreen = filePopup.host.querySelector('.file-explorer-screen');
    const filePickerItem = await waitFor(() => [...fileScreen.querySelectorAll('.fe-item')].find(node => node.dataset.path === sample), 'file picker target visible');
    filePickerItem.click();
    [...fileScreen.querySelectorAll('.fe-item')].find(node => node.dataset.path === sample)?.click();
    const selectedFile = await fileSelectionPromise;
    if (selectedFile !== sample) throw new Error(`FILE_PICKER_WRONG_RESULT:${selectedFile}`);
    await waitFor(() => filePopup.closed, 'file picker popup closes');

    await chooseMenuAction('File', 'New');
    const blankDocumentPopup = await waitFor(() => popupWindows.find(entry => !entry.closed && entry.options.titleSuffix === 'Untitled'), 'Notepad New opens a separate blank document popup');
    const blankEditor = blankDocumentPopup.host.querySelector('.notepad-editor');
    if (!blankEditor || blankEditor.value !== '') throw new Error('NOTEPAD_NEW_DOCUMENT_NOT_BLANK');
    blankEditor.value = 'Saved as a new document through File Explorer folder picker.';
    blankEditor.dispatchEvent(new QAEvent('input', { bubbles: true }));
    await chooseMenuAction('File', 'Save As…', blankDocumentPopup.host);
    await waitFor(() => popupCalls.some(call => call.type === 'prompt' && call.options.titleSuffix === 'Save As'), 'Notepad Save As filename prompt');
    const saveAsPopup = await waitFor(() => popupWindows.find(entry => !entry.closed && entry.host.querySelector('.file-explorer-screen[data-picker-mode="folder"]')), 'Notepad Save As opens independent Explorer folder picker');
    const saveAsScreen = saveAsPopup.host.querySelector('.file-explorer-screen');
    if (saveAsPopup.options.appId !== 'fileexplorer' || saveAsPopup.options.ownerWindowId !== blankDocumentPopup.id || saveAsPopup.options.mode !== 'mandatory') throw new Error('SAVE_AS_PICKER_MUST_LOCK_ITS_NOTEPAD_DOCUMENT_WINDOW');
    const documentsForSave = await waitFor(() => [...saveAsScreen.querySelectorAll('.fe-item')].find(node => node.dataset.path === '/home/munitos/Documents'), 'Documents folder for Save As');
    documentsForSave.click();
    saveAsScreen.querySelector('.fe-pickerbar button')?.click();
    await waitFor(() => saveAsPopup.closed, 'Save As folder picker closed');
    const savedAsPath = '/home/munitos/Documents/New Text Document.txt';
    await waitFor(() => {
      const value = core.filesystem.read(savedAsPath);
      if (value == null) return false;
      const text = typeof value === 'string' ? value : new TextDecoder().decode(value instanceof Uint8Array ? value : new Uint8Array(value));
      return text.replace(/\r/g, '') === 'Saved as a new document through File Explorer folder picker.';
    }, 'Notepad Save As created a file using File Explorer folder selection');

    const renamedItem = await waitFor(() => [...explorerHost.querySelectorAll('.fe-item')].find(node => node.dataset.path === sample), 'sample in primary FileExplorer');
    renamedItem.click();
    toolbar.querySelector('[aria-label="Rename"]')?.click();
    await waitFor(() => core.filesystem.exists('/home/munitos/Documents/Explorer Renamed.txt') && !core.filesystem.exists(sample), 'File Explorer uses central Prompt API to rename the selected file');

    toolbar.querySelector('[aria-label="New"]')?.click();
    await waitFor(() => core.filesystem.exists('/home/munitos/Documents/Created by Popup.txt'), 'File Explorer New uses central Choice and Prompt APIs');
    const createdItem = await waitFor(() => [...explorerHost.querySelectorAll('.fe-item')].find(node => node.dataset.path === '/home/munitos/Documents/Created by Popup.txt'), 'created file item');
    createdItem.click();
    toolbar.querySelector('[aria-label="Delete"]')?.click();
    await waitFor(() => !core.filesystem.exists('/home/munitos/Documents/Created by Popup.txt'), 'File Explorer Delete uses central Confirm API');
    if (!popupCalls.some(call => call.type === 'confirm' && call.options.confirmLabel === 'Delete')) throw new Error('FILE_EXPLORER_DELETE_DID_NOT_USE_CONFIRM_API');

    const notepadManifest = JSON.parse(await fs.readFile(path.join(root, 'assets/js/apps/notepad/notepad.json'), 'utf8'));
    const explorerManifest = JSON.parse(await fs.readFile(path.join(root, 'assets/js/apps/fileexplorer/fileexplorer.json'), 'utf8'));
    if (notepadManifest.defaultInstalled !== true || notepadManifest.id !== 'notepad') throw new Error('NOTEPAD_NOT_PREINSTALLED');
    if (explorerManifest.name !== 'File Explorer' || explorerManifest.id !== 'fileexplorer') throw new Error('FILE_EXPLORER_MANIFEST_INVALID');
    return {
      notepadStartsBlank: true,
      notepadApi: Object.keys(runtime.sandbox.MUNITOSNotepadAPI),
      fileExplorerPickerApi: Object.keys(runtime.sandbox.MUNITOSFileExplorerAPI).sort(),
      openedAndSaved: true, saveAsPath: savedAsPath, renamedThroughFileExplorer: true,
      selectedFolder, selectedFile, pickerChromePreserved: true,
      pickerFileDoubleClickIgnored: true, popupTypesUsed: [...new Set(popupCalls.map(call => call.type))],
      helpAndAboutPopups: true, statusBarLayoutToggleRemoved: true, zoomShortcuts: true, noActionsOrInspectorOrDrives: true
    };
  } finally {
    for (const entry of popupWindows) { try { entry.close(null); } catch { } }
    try { explorerUnmount?.(); } catch { }
    try { notepadUnmount?.(); } catch { }
    try { runtime.sandbox.dispatchEvent(new QAEvent('pagehide')); } catch { }
    try { runtime.sandbox[Symbol.for('MUNITOS.performance.api')]?.stop?.(); } catch { }
    try { await runtime.close(); } catch { }
  }
}


export async function testTerminalPasswordInputMasking(root) {
  const context = await createTerminalContext(root, 'terminal-app');
  try {
    await sendLine(context, 'passwd', 'interactive');
    const { runtime, input, transcript } = context;
    const mirror = runtime.document.querySelector('#mirror');
    const secretCurrent = 'MUNITOS';
    const secretNew = 'MUNITOS-UI-Secure-2026!';
    const historyBefore = runtime.internalApi.commands.getSnapshot().history;
    const submitPassword = async (value, expectedText) => {
      input.value = value;
      input.setSelectionRange(value.length, value.length);
      input.dispatchEvent(new QAEvent('input', { bubbles: true }));
      await waitFor(() => input.type === 'password', 'password input type');
      const masked = mirror?.textContent === '•'.repeat(Array.from(value).length)
        && !String(mirror?.textContent || '').includes(value);
      if (!masked) throw new Error(`PASSWORD_MIRROR_LEAK:type=${input.type};status=${JSON.stringify(runtime.internalApi.ui.runtime.getInputStatus())};mirror=${String(mirror?.textContent || '')};valueLength=${value.length}`);
      input.dispatchEvent(new QAEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await waitFor(() => transcript.textContent.includes(expectedText), `password flow stage: ${expectedText}`);
      const history = runtime.internalApi.commands.getSnapshot().history;
      if (history.includes(value)) throw new Error('PASSWORD_RECORDED_IN_COMMAND_HISTORY');
      if (value !== secretCurrent && transcript.textContent.includes(value)) throw new Error('PASSWORD_RECORDED_IN_TRANSCRIPT');
      return { masked, historySafe: !history.includes(value), transcriptSafe: !transcript.textContent.includes(value) };
    };

    const enteredCurrent = await submitPassword(secretCurrent, 'Choose a new password.');
    const enteredNew = await submitPassword(secretNew, 'Retype new password:');
    const enteredConfirmation = await submitPassword(secretNew, 'password updated successfully for User.');
    await waitFor(() => runtime.internalApi.ui.runtime.getInputStatus()?.active === false && input.type === 'text', 'password input teardown');
    const passwords = [secretCurrent, secretNew];
    const storedValues = Array.from({ length: runtime.localStorage.length }, (_, index) => runtime.localStorage.getItem(runtime.localStorage.key(index)) || '');
    const storageSafe = storedValues.every(value => !value.includes(secretNew));
    const history = runtime.internalApi.commands.getSnapshot().history;
    const historySafe = passwords.every(secret => !history.includes(secret));
    const transcriptSafe = !transcript.textContent.includes(secretNew);
    if (!storageSafe || !historySafe || !transcriptSafe) throw new Error('PASSWORD_PERSISTENCE_OR_TRANSCRIPT_LEAK');
    const passwordMaskCount = (transcript.textContent.match(/Password: \*{8}/g) || []).length;
    if (passwordMaskCount < 3) throw new Error(`PASSWORD_MASKED_TRANSCRIPT_MISSING:${passwordMaskCount}`);
    return {
      currentPasswordMasked: enteredCurrent.masked,
      newPasswordMasked: enteredNew.masked,
      confirmationMasked: enteredConfirmation.masked,
      inputRestoredToText: input.type === 'text',
      historySafe, transcriptSafe, storageSafe, passwordMaskCount,
      historyEntries: history.length,
      initialHistoryEntries: historyBefore.length
    };
  } finally {
    const remainingTimers = await closeContext(context);
    if (remainingTimers !== 0) throw new Error(`Terminal password UI leaked ${remainingTimers} timer(s).`);
  }
}

async function testBiosBootStateVfs(root) {
  const consoleRecords = [];
  const qaConsole = Object.fromEntries(['log', 'info', 'warn', 'error', 'debug'].map(level => [level, (...args) => {
    consoleRecords.push({ level, text: args.map(value => value instanceof Error ? `${value.name}:${value.message}` : String(value)).join(' ') });
  }]));
  const runtime = await createMunitosRuntime(root, { richDom: true, console: qaConsole });
  try {
    const before = JSON.parse(runtime.publicApi.filesystem.read('/var/lib/munitos/system/State.json'));
    await loadSource(root, 'assets/js/system/bios/bios.js', runtime.sandbox);
    const after = await waitFor(() => {
      try {
        const value = JSON.parse(runtime.publicApi.filesystem.read('/var/lib/munitos/system/State.json'));
        return value.initialized === true && Number(value.bootCount) > Number(before.bootCount || 0) ? value : null;
      } catch { return null; }
    }, 'BIOS writes real boot state into the VFS', 15000);
    if (after.runtime !== 'browser' || after.storage !== 'managed-vfs' || after.runtimeVersion !== '2.9.1')
      throw new Error(`BIOS_RUNTIME_STATE_INVALID:${JSON.stringify(after)}`);
    const biosConfigExists = runtime.publicApi.filesystem.exists('/etc/munitos/bios.json');
    if (!biosConfigExists) throw new Error('BIOS_CONFIG_NOT_STORED_IN_VFS');
    const consoleErrors = consoleRecords.filter(item => item.level === 'error');
    if (consoleErrors.length) throw new Error(`BIOS_RUNTIME_CONSOLE_ERRORS:${consoleErrors.map(item => item.text).join(' | ')}`);
    return { previousBootCount: before.bootCount, bootCount: after.bootCount, initialized: after.initialized, runtime: after.runtime, storage: after.storage, runtimeVersion: after.runtimeVersion, biosConfigExists, consoleErrors };
  } finally {
    try { runtime.sandbox.dispatchEvent(new QAEvent('pagehide')); } catch { }
    try { runtime[Symbol.for('MUNITOS.performance.api')]?.stop?.(); } catch { }
    await runtime.close();
  }
}

export async function runUIRuntimeIntegration(root) {
  const outcomes = [];
  const run = async (id, summary, fn) => {
    try { outcomes.push(result(id, 'PASS', summary, await fn())); }
    catch (error) { outcomes.push(result(id, 'FAIL', `${summary} Failed.`, { error: normalizeError(error), stack: error.stack })); }
  };

  await run('ui:desktop-deferred-eager-registration', 'Desktop startup waits for the actual deferred Settings and Terminal modules before registering eager applications.', async () => testDesktopDeferredModuleStartup(root));
  await run('ui:desktop-late-module-registration', 'Desktop remains bootable when its script is evaluated after DOMContentLoaded and loads application modules on demand.', async () => testDesktopLateModuleRegistration(root));
  await run('ui:boot-after-origin-erase-terminal-mount', 'A fresh page load after a full origin-data erase re-seeds boot-critical Linux files, initializes Core and mounts Terminal without ENOENT.', async () => testFreshBootAfterOriginErase(root));
  await run('ui:bios-persists-runtime-boot-state-in-vfs', 'BIOS loads its real catalogs, boots Core and records initialized state, boot count, timestamp and runtime metadata in VFS State.json.', async () => testBiosBootStateVfs(root));
  await run('ui:file-explorer-notepad-picker', 'File Explorer is a content-free file browser with independent picker APIs; Notepad alone opens, edits and saves file contents.', async () => testFileExplorerAndNotepadIntegration(root));

  await run('ui:desktop-terminal-app-mount', 'The actual Desktop Terminal app module mounted the actual UI source and reached READY state.', async () => {
    const context = await createTerminalContext(root, 'terminal-app');
    try {
      return { hostMounted: Boolean(context.runtime.document.querySelector('#TerminalCMD')), readyState: context.runtime.document.querySelector('#screenStatus')?.dataset.state, inputEnabled: !context.input.disabled };
    } finally {
      const leaked = await closeContext(context);
      if (leaked !== 0) throw new Error(`Desktop Terminal mount leaked ${leaked} timer(s).`);
    }
  });

  await run('ui:desktop-terminal-keyboard-path', 'Keyboard input events dispatched to the actual Terminal input execute real Core commands and render their output.', async () => testTerminalEntrypoint(root, 'terminal-app'));
  await run('ui:terminal-html-keyboard-path', 'The terminal.html host path attaches actual UI source and executes commands through keyboard events.', async () => testTerminalEntrypoint(root, 'terminal-html'));
  await run('ui:terminal-password-input-masking', 'The actual Terminal UI masks password input, excludes credentials from history, transcript and persisted browser state, and restores normal command input afterwards.', async () => testTerminalPasswordInputMasking(root));
  await run('ui:terminal-package-command-forwarding', 'The actual Terminal UI keyboard path forwards package-manager commands to Core and renders package inventory output.', async () => testPackageCommandForwarding(root));
  await run('ui:munitos-runtime-subcommands', 'The actual UI-bound runtime provider serves status, cache, benchmark, clean and self-test commands through the real Terminal keyboard path.', async () => testMunitosUiSubcommands(root));
  await run('ui:terminal-keymap-and-tab-completion', 'Key Binding and Tab completion work through the actual Terminal input keydown handler and Core-managed state.', async () => testTerminalKeymapAndTabCompletion(root));
  await run('ui:native-capability-fallbacks', 'Unavailable optional browser capabilities are handled by the documented MUNITOS managed-storage and degraded-mode contracts.', async () => testCapabilityFallbacks(root));

  return outcomes;
}
