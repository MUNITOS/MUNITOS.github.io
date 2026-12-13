import { createMunitosRuntime } from '../../_shared/munitos-vm.mjs';
import { result } from '../../_shared/assertions.mjs';
import nodeFs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const fail = message => { throw new Error(message); };
const ok = (condition, message) => { if (!condition) fail(message); };
const walkFunctions = (value, prefix, depth = 0, output = []) => {
  if (!value || depth > 3) return output;
  for (const key of Object.keys(value)) {
    let child;
    try { child = value[key]; } catch { continue; }
    const path = `${prefix}.${key}`;
    if (typeof child === 'function') output.push(path);
    else if (child && typeof child === 'object' && !ArrayBuffer.isView(child)) walkFunctions(child, path, depth + 1, output);
  }
  return output;
};
const expectError = async (operation, pattern, label) => {
  try { await operation(); } catch (error) {
    if (pattern.test(String(error?.message || error))) return String(error.message || error);
    fail(`${label}:UNEXPECTED_ERROR:${error?.message || error}`);
  }
  fail(`${label}:EXPECTED_ERROR_NOT_THROWN`);
};

const expectedApiPaths = [
  'Core.lifecycle.boot','Core.lifecycle.status','Core.lifecycle.retry','Core.lifecycle.shutdown','Core.lifecycle.reset',
  'Core.session.current','Core.session.login','Core.session.logout','Core.session.switchUser',
  'Core.authorization.can','Core.authorization.require',
  'Core.commands.register','Core.commands.unregister','Core.commands.execute','Core.commands.resolve','Core.commands.list','Core.commands.requestQuestion',
  ...['read','readBytes','write','writeBytes','append','createFile','createDirectory','copy','move','rename','remove','list','stat','size','stats','exists'].map(name => `Core.filesystem.${name}`),
  ...['install','update','remove','execute','list','get'].map(name => `Core.packages.${name}`),
  'Core.state.snapshot','Core.state.subscribe',
  ...['initialize','normalizePath','resolve','read','write','append','createFile','createDirectory','copy','move','rename','remove','list','stat','exists','search','watch','stats','snapshot','restoreSnapshot','dispose'].map(name => `FileSystem.${name}`),
  ...['run','cancel','status','dispose'].map(name => `Worker.${name}`),
  ...['initialize','shutdown','status','capabilities','probe'].map(name => `Kernel.${name}`),
  ...['install','update','remove','execute','list','get'].map(name => `Kernel.packages.${name}`),
  'Kernel.runtime.reset','Kernel.runtime.snapshot','Antivirus.scanPackage',
  'FileExplorer.selectFolder','FileExplorer.selectFile','Notepad.open'
];

export async function runApiDiscoveryTests(root) {
  const outcomes = [];
  let runtime = null;
  try {
    runtime = await createMunitosRuntime(root, { richDom: true });
    const { sandbox, publicApi: core } = runtime;
    let launchCalls = 0;
    const popupOptions = [];
    const appManager = { launch: () => { launchCalls++; return false; } };
    Object.defineProperty(sandbox, 'MUNITOSApplicationsAPI', { configurable: true, value: appManager });
    for (const relative of ['assets/js/apps/fileexplorer/fileexplorer.js', 'assets/js/apps/notepad/notepad.js']) {
      const source = await nodeFs.readFile(path.join(root, relative), 'utf8');
      vm.runInContext(source, sandbox, { filename: relative, timeout: 10000 });
    }
    const surfaces = Object.fromEntries(Object.entries(sandbox)
      .filter(([name, api]) => /^MUNITOS[A-Za-z0-9]+API$/.test(name) && api && (typeof api === 'object' || typeof api === 'function'))
      .map(([name, api]) => [name.slice('MUNITOS'.length, -'API'.length), api]));
    const inventory = Object.entries(surfaces).flatMap(([name, api]) => walkFunctions(api, name));
    const duplicates = inventory.filter((item, index) => inventory.indexOf(item) !== index);
    const missing = expectedApiPaths.filter(item => !inventory.includes(item));
    const unclassified = inventory.filter(item => !expectedApiPaths.includes(item));
    ok(inventory.length >= 75, `API_DISCOVERY_TOO_FEW:${inventory.length}`);
    ok(!duplicates.length && !missing.length && !unclassified.length,
      `API_DISCOVERY_COVERAGE_DRIFT:${JSON.stringify({ duplicates, missing, unclassified })}`);
    ok(JSON.stringify(Object.keys(sandbox.MUNITOSFileExplorerAPI).sort()) === JSON.stringify(['selectFile','selectFolder']), 'FILE_EXPLORER_API_PUBLIC_CONTRACT');
    ok(JSON.stringify(Object.keys(sandbox.MUNITOSNotepadAPI).sort()) === JSON.stringify(['open']), 'NOTEPAD_API_PUBLIC_CONTRACT');
    await expectError(() => sandbox.MUNITOSFileExplorerAPI.selectFolder({}), /FILE_EXPLORER_LAUNCH_FAILED/, 'FILE_EXPLORER_PICKER_LAUNCH_GUARD');
    await expectError(() => sandbox.MUNITOSFileExplorerAPI.selectFile({}), /FILE_EXPLORER_LAUNCH_FAILED/, 'FILE_EXPLORER_FILE_PICKER_LAUNCH_GUARD');
    await expectError(() => sandbox.MUNITOSNotepadAPI.open(''), /NOTEPAD_PATH_REQUIRED/, 'NOTEPAD_OPEN_EMPTY_PATH_GUARD');
    const launchCallsBeforeDocumentOpen = launchCalls;
    appManager.popup = { open: options => { popupOptions.push(options); return Promise.resolve(null); } };
    const standaloneDocument = await sandbox.MUNITOSNotepadAPI.open('/home/munitos/.api-audit.txt');
    ok(standaloneDocument === '/home/munitos/.api-audit.txt', 'NOTEPAD_STANDALONE_DOCUMENT_RESULT');
    ok(launchCalls === launchCallsBeforeDocumentOpen, 'NOTEPAD_DOCUMENT_POPUP_MUST_NOT_LAUNCH_MAIN_APP');
    ok(popupOptions.length === 1 && popupOptions[0].appId === 'notepad' && popupOptions[0].mode === 'optional' && !popupOptions[0].ownerWindowId && !popupOptions[0].parentWindowId, 'NOTEPAD_DOCUMENT_POPUP_IDENTITY_AND_OWNERSHIP');
    outcomes.push(result('api-discovery:inventory', 'PASS', 'تمام توابع API عمومی Core، سیستم و دو برنامهٔ سیستمی به‌صورت بازگشتی کشف شدند؛ قراردادهای عمومی برنامه‌ها و خطاهای ورودی/راه‌اندازی نیز اجرا شدند.', {
      apiFunctionsDiscovered: inventory.length,
      surfaces: Object.fromEntries(Object.entries(surfaces).map(([name, api]) => [name, walkFunctions(api, name).length])),
      inventory,
      appApiContracts: { fileExplorer: Object.keys(sandbox.MUNITOSFileExplorerAPI), notepad: Object.keys(sandbox.MUNITOSNotepadAPI) }, standaloneNotepadDocumentPopup: popupOptions.map(options => ({ appId: options.appId, mode: options.mode, ownerWindowId: options.ownerWindowId || null })), mainAppLaunches: launchCalls
    }));

    const fs = core.filesystem;
    const low = sandbox.MUNITOSFileSystemAPI;
    const worker = sandbox.MUNITOSWorkerAPI;
    const kernel = sandbox.MUNITOSKernelAPI;
    const base = `/home/munitos/Projects/.api-audit-${Date.now().toString(36)}`;
    const nested = `${base}/nested`;
    const src = `${nested}/source.txt`;
    const dst = `${nested}/copied.txt`;
    const moved = `${nested}/moved.txt`;
    const renamed = `${nested}/renamed.txt`;
    fs.createDirectory(base);
    fs.createDirectory(nested);
    fs.createFile(src, 'alpha');
    ok(fs.exists(src), 'CORE_FS_CREATE_EXISTS');
    ok(fs.read(src) === 'alpha', 'CORE_FS_READ');
    ok(new TextDecoder().decode(fs.readBytes(src)) === 'alpha', 'CORE_FS_READ_BYTES');
    fs.write(src, 'beta');
    ok(fs.read(src) === 'beta', 'CORE_FS_WRITE');
    fs.writeBytes(src, new TextEncoder().encode('gamma'));
    ok(fs.read(src) === 'gamma', 'CORE_FS_WRITE_BYTES');
    fs.append(src, '-delta');
    ok(fs.read(src) === 'gamma-delta', 'CORE_FS_APPEND');
    fs.copy(src, dst);
    ok(fs.read(dst) === 'gamma-delta', 'CORE_FS_COPY');
    fs.move(dst, moved);
    ok(fs.exists(moved) && !fs.exists(dst), 'CORE_FS_MOVE');
    const renameResult = fs.rename(moved, 'renamed.txt');
    ok(renameResult?.path === renamed && fs.exists(renamed), 'CORE_FS_RENAME_END_TO_END');
    ok(fs.list(nested).length === 2, 'CORE_FS_LIST');
    ok(fs.stat(renamed)?.kind === 'file', 'CORE_FS_STAT');
    ok(fs.size(renamed) === 11, 'CORE_FS_SIZE');
    ok(fs.stats()?.available === true, 'CORE_FS_STATS');
    fs.createFile(`${nested}/zero-mode.txt`, 'read-write-even-mode-zero', { mode: 0 });
    fs.write(`${nested}/zero-mode.txt`, 'changed');
    ok(fs.read(`${nested}/zero-mode.txt`) === 'changed', 'CORE_FS_CONTENT_ACCESS_MODE_ZERO');
    fs.remove(base, { recursive: true });
    outcomes.push(result('api-e2e:core-filesystem', 'PASS', 'تمام عملیات اصلی فایل‌سیستم Core واقعاً اجرا شدند؛ از جمله Rename که خطای fs.rename را بازتولید می‌کرد.', {
      methodsExecuted: ['exists','createDirectory','createFile','read','readBytes','write','writeBytes','append','copy','move','rename','list','stat','size','stats','remove'],
      renamePath: renamed,
      contentReadWriteWithModeZero: true
    }));

    const anywhereFile = `/etc/.api-anywhere-${Date.now().toString(36)}.txt`;
    const anywhereFolder = `/root/.api-anywhere-${Date.now().toString(36)}`;
    fs.createFile(anywhereFile, 'anywhere');
    fs.createDirectory(anywhereFolder);
    ok(fs.read(anywhereFile) === 'anywhere' && fs.exists(anywhereFolder), 'CORE_FS_CREATE_ANYWHERE');
    outcomes.push(result('api-e2e:filesystem-create-anywhere', 'PASS', 'ساخت فایل و پوشه در مسیرهای سیستمی و خارج از Home برای نشست احراز هویت‌شده نیز انجام شد.', {
      file: anywhereFile, directory: anywhereFolder, createdOutsideHome: true
    }));

    const lowRoot = `/home/munitos/Projects/.api-low-${Date.now().toString(36)}`;
    low.createDirectory(lowRoot);
    const lowFile = `${lowRoot}/entry.txt`;
    low.createFile(lowFile, 'one');
    ok(low.normalizePath(`${lowRoot}/../${lowRoot.split('/').at(-1)}`) === lowRoot, 'FS_NORMALIZE');
    ok(low.resolve(lowRoot) === lowRoot, 'FS_RESOLVE');
    ok(String(low.read(lowFile)) === 'one', 'FS_READ');
    low.write(lowFile, 'two');
    low.append(lowFile, '-three');
    ok(String(low.read(lowFile)) === 'two-three', 'FS_WRITE_APPEND');
    low.copy(lowFile, `${lowRoot}/copy.txt`);
    low.move(`${lowRoot}/copy.txt`, `${lowRoot}/move.txt`);
    low.rename(`${lowRoot}/move.txt`, 'rename.txt');
    ok(low.exists(`${lowRoot}/rename.txt`), 'FS_RENAME');
    ok(low.stat(lowFile)?.kind === 'file', 'FS_STAT');
    ok(low.list(lowRoot).length === 2, 'FS_LIST');
    ok(low.search('entry.txt', { path: lowRoot }).some(item => item.path === lowFile), 'FS_SEARCH');
    let watchEvents = 0;
    const unwatch = low.watch(lowRoot, () => { watchEvents++; });
    low.write(lowFile, 'four');
    unwatch();
    ok(unwatch.active === false && watchEvents > 0, 'FS_WATCH');
    ok(low.stats()?.available === true, 'FS_STATS');
    const snapshot = await low.snapshot();
    ok(typeof snapshot === 'string' && JSON.parse(snapshot)?.schema, 'FS_SNAPSHOT_AVAILABLE_TO_USER');
    await expectError(() => low.restoreSnapshot('{}'), /FS_SNAPSHOT_INVALID/, 'FS_RESTORE_SNAPSHOT_INVALID_GUARD');
    low.remove(lowRoot, { recursive: true });
    await expectError(() => low.initialize(), /FS_ALREADY_INITIALIZED/, 'FS_INITIALIZE_ALREADY_RUNNING_GUARD');
    outcomes.push(result('api-e2e:filesystem-engine', 'PASS', 'توابع Engine فایل‌سیستم کشف و تا انتها اجرا شدند؛ مسیرهای ورودی نامعتبر نیز خطای قراردادی می‌دهند.', {
      methodsExecuted: ['initialize(validation)','normalizePath','resolve','read','write','append','createFile','createDirectory','copy','move','rename','remove','list','stat','exists','search','watch','stats','snapshot','restoreSnapshot(validation)'],
      watchEvents, snapshotBytes: snapshot.length
    }));

    const ping = await worker.run('ping', { version: '2.9.1-api-audit' }, { timeout: 5000, cache: false });
    ok(ping?.worker === true, 'WORKER_PING');
    const json = await worker.run('json', { text: '{"probe":true,"count":3}' }, { timeout: 5000, cache: false });
    ok(json?.valid === true && json.value?.probe === true, 'WORKER_JSON');
    const hash = await worker.run('hash', { data: 'api-audit' }, { timeout: 5000, cache: false });
    ok(hash?.algorithm === 'SHA-256' && hash.hash?.length === 64, 'WORKER_HASH');
    await expectError(() => worker.run('no-such-task', {}), /UNKNOWN_WORKER_TASK|WORKER_TASK_NOT_ALLOWED/, 'WORKER_UNKNOWN_TASK_GUARD');
    const workerStatus = worker.status();
    ok(workerStatus && typeof workerStatus === 'object', 'WORKER_STATUS');
    const cancelResult = await worker.cancel('__api-audit-missing-job__');
    ok(cancelResult === false || cancelResult === true || cancelResult === null, 'WORKER_CANCEL');
    for (const [name, invoke] of [
      ['install', () => kernel.packages.install('__api_probe_missing__')],
      ['update', () => kernel.packages.update('__api_probe_missing__')],
      ['execute', () => kernel.packages.execute('__api_probe_missing__', '__missing__')],
    ]) await expectError(invoke, /AUTHORIZATION_DENIED|PACKAGE_NOT_FOUND|PACKAGE_NOT_INSTALLED|PACKAGE_COMMAND_NOT_FOUND|PACKAGE_NAME_INVALID/i, `KERNEL_PACKAGE_${name.toUpperCase()}_GUARD`);
    await expectError(() => kernel.runtime.reset(), /AUTHORIZATION_DENIED/, 'KERNEL_RUNTIME_RESET_GUARD');
    const kernelStatus = kernel.status();
    ok(kernelStatus?.version === core.version, 'KERNEL_STATUS');
    ok(kernel.capabilities()?.phase === 'ready', 'KERNEL_CAPABILITIES');
    const probed = await kernel.probe();
    ok(probed?.phase === 'ready', 'KERNEL_PROBE');
    ok(kernel.initialize()?.version === core.version, 'KERNEL_INITIALIZE_SNAPSHOT');
    ok(Array.isArray(kernel.runtime.snapshot()?.installed), 'KERNEL_RUNTIME_SNAPSHOT');
    ok(kernel.packages.list()?.length >= 0 && kernel.packages.get('__missing__') === null, 'KERNEL_PACKAGE_READ_APIS');
    const antivirus = await sandbox.MUNITOSAntivirusAPI.scanPackage({});
    ok(antivirus?.available === false && antivirus?.error === 'ANTIVIRUS_PACKAGE_INPUT_INVALID', 'ANTIVIRUS_INVALID_INPUT_RESULT');
    ok(typeof sandbox.MUNITOSIsolationAPI === 'undefined', 'PACKAGE_ISOLATION_MODULE_REMOVED');
    ok(['uninstall','enable','disable','quarantine','restore'].every(key => typeof kernel.packages[key] === 'undefined'), 'KERNEL_PACKAGE_LIFECYCLE_CONTROLS_REMOVED');
    outcomes.push(result('api-e2e:worker-kernel-security', 'PASS', 'Worker، Kernel و Antivirus با فراخوانی واقعی و مسیرهای اعتبارسنجی آزمایش شدند؛ Package Isolation حذف شده است.', {
      workerTasks: ['ping','json','hash','unknown-task guard'],
      kernelMethods: ['initialize','status','capabilities','probe','packages.list','packages.get','runtime.snapshot'],
      antivirus: antivirus.error,
      packageIsolationApi: typeof sandbox.MUNITOSIsolationAPI
    }));

    const sessionBefore = core.session.current();
    ok(sessionBefore?.authenticated === true, 'SESSION_CURRENT');
    const userSnapshot = await sandbox.MUNITOSFileSystemAPI.snapshot();
    ok(typeof userSnapshot === 'string' && JSON.parse(userSnapshot)?.root, 'FS_SNAPSHOT_AVAILABLE_TO_USER');
    ok(await sandbox.MUNITOSFileSystemAPI.restoreSnapshot(userSnapshot) === true, 'FS_RESTORE_AVAILABLE_TO_USER');
    ok(core.session.current()?.authenticated === true, 'FS_SNAPSHOT_PRESERVES_AUTHENTICATED_SESSION');
    ok(await core.session.login('__missing_user__', '') === false, 'SESSION_LOGIN_INVALID');
    ok(await core.session.switchUser('__missing_user__') === false, 'SESSION_SWITCH_INVALID');
    ok(core.authorization.can('filesystem.read', '/etc/hostname') === true, 'AUTHORIZATION_CAN');
    ok(core.authorization.require('filesystem.read', '/etc/hostname') === true, 'AUTHORIZATION_REQUIRE');
    await expectError(() => core.commands.requestQuestion('QA', '', [{ bad: true }]), /QUESTION_OPTION_FIELD_INVALID/, 'COMMAND_QUESTION_VALIDATION');
    const registered = core.commands.register('qa-api-probe', { description: 'API discovery probe', run: () => [{ text: 'api-ok' }] });
    ok(registered === true, 'COMMAND_REGISTER');
    ok(core.commands.resolve('qa-api-probe')?.name === 'qa-api-probe', 'COMMAND_RESOLVE');
    const commandResult = await core.commands.execute('qa-api-probe');
    ok(commandResult !== undefined, 'COMMAND_EXECUTE');
    ok(core.commands.list().some(item => item.name === 'qa-api-probe'), 'COMMAND_LIST');
    ok(core.commands.unregister('qa-api-probe') === true, 'COMMAND_UNREGISTER');
    const stateSnapshot = core.state.snapshot();
    ok(stateSnapshot?.authenticated === true, 'STATE_SNAPSHOT');
    let stateEvents = 0;
    const unsubscribe = core.state.subscribe(() => { stateEvents++; });
    unsubscribe();
    ok(stateEvents >= 1, 'STATE_SUBSCRIBE');
    ok(core.packages.list()?.length >= 0 && core.packages.get('__missing__') === null, 'CORE_PACKAGE_READ_APIS');
    await expectError(() => core.packages.install('__no_package__'), /AUTHORIZATION_DENIED|PACKAGE|INVALID|NOT_FOUND/i, 'CORE_PACKAGE_INSTALL_GUARD');
    await expectError(() => core.packages.update('__no_package__'), /AUTHORIZATION_DENIED|PACKAGE|INVALID|NOT_FOUND/i, 'CORE_PACKAGE_UPDATE_GUARD');
    ok(typeof core.packages.enable === 'undefined' && typeof core.packages.disable === 'undefined' && typeof core.packages.uninstall === 'undefined', 'CORE_PACKAGE_NO_TOGGLE_OR_UNINSTALL');
    await expectError(() => core.packages.execute('__no_package__', '__no_command__'), /AUTHORIZATION_DENIED|PACKAGE|INVALID|NOT_FOUND/i, 'CORE_PACKAGE_EXECUTE_GUARD');
    outcomes.push(result('api-e2e:commands-session-state', 'PASS', 'Session، authorization، command registry، state subscription و Package APIهای Core تا حد قرارداد عمومی اجرا شدند.', {
      sessionAuthenticated: sessionBefore.authenticated, registeredCommand: 'qa-api-probe', stateEvents,
      commandResultType: typeof commandResult
    }));

    const sessionRuntime = await createMunitosRuntime(root, { richDom: true });
    try {
      ok(sessionRuntime.publicApi.session.logout() === true, 'SESSION_LOGOUT');
      ok(sessionRuntime.publicApi.session.current().authenticated === false, 'SESSION_LOGOUT_STATE');
      ok(await sessionRuntime.publicApi.session.login('__missing_user__', '') === false, 'SESSION_LOGIN_AFTER_LOGOUT_INVALID');
    } finally { await sessionRuntime.close(); }
    const resetRuntime = await createMunitosRuntime(root, { richDom: true });
    try {
      const resetResult = await resetRuntime.publicApi.lifecycle.reset({ eraseOriginStorage: false });
      ok(resetResult && resetRuntime.publicApi.lifecycle.status().state === 'ready', 'CORE_LIFECYCLE_RESET');
      await resetRuntime.publicApi.lifecycle.boot();
      ok(resetRuntime.publicApi.lifecycle.status().state === 'ready', 'CORE_LIFECYCLE_BOOT');
      await resetRuntime.publicApi.lifecycle.retry();
      ok(resetRuntime.publicApi.lifecycle.status().state === 'ready', 'CORE_LIFECYCLE_RETRY');
    } finally { await resetRuntime.close(); }
    const shutdownRuntime = await createMunitosRuntime(root, { richDom: true });
    try {
      ok(await shutdownRuntime.publicApi.lifecycle.shutdown() === true, 'CORE_LIFECYCLE_SHUTDOWN');
      ok(await shutdownRuntime.publicApi.lifecycle.boot(), 'CORE_LIFECYCLE_REBOOT');
    } finally { await shutdownRuntime.close(); }
    const disposeRuntime = await createMunitosRuntime(root, { richDom: true });
    try {
      const disposed = await disposeRuntime.sandbox.MUNITOSFileSystemAPI.dispose();
      ok(disposed === true || disposed === 'stopped' || disposed === false, 'FILESYSTEM_DISPOSE');
    } finally { await disposeRuntime.close(); }
    const kernelShutdownRuntime = await createMunitosRuntime(root, { richDom: true });
    try {
      await kernelShutdownRuntime.sandbox.MUNITOSKernelAPI.shutdown();
      ok(kernelShutdownRuntime.sandbox.MUNITOSKernelAPI.status()?.version === kernelShutdownRuntime.publicApi.version, 'KERNEL_SHUTDOWN');
    } finally { await kernelShutdownRuntime.close(); }
    const workerDisposeRuntime = await createMunitosRuntime(root, { richDom: true });
    try {
      const disposed = await workerDisposeRuntime.sandbox.MUNITOSWorkerAPI.dispose();
      ok(disposed === undefined || disposed === true || disposed === false, 'WORKER_DISPOSE');
    } finally { await workerDisposeRuntime.close(); }
    outcomes.push(result('api-e2e:lifecycle-and-disposal', 'PASS', 'Reset، Boot، Retry، Shutdown، FileSystem Dispose و Worker Dispose در Runtimeهای جدا و ایزوله اجرا شدند.', {
      lifecycle: ['reset','boot','retry','shutdown','boot after shutdown'], filesystemDispose: true, workerDispose: true
    }));

  } catch (error) {
    outcomes.push(result('api-discovery:e2e', 'FAIL', 'خودکارسازی کشف و اجرای APIها با خطا مواجه شد.', {
      error: { name: error?.name, message: error?.message, stack: String(error?.stack || '').split('\n').slice(0, 10).join('\n') }
    }));
  } finally {
    try { await runtime?.close?.(); } catch { }
  }
  return outcomes;
}
