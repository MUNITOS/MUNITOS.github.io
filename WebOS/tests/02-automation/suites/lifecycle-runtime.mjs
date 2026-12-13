import { createMunitosRuntime, executeMunitosCommand } from '../../_shared/munitos-vm.mjs';
import { normalizeError, result } from '../../_shared/assertions.mjs';

const strip = value => String(value ?? '').replace(/<[^>]*>/g, '').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');

export async function runLifecycleRuntimeTests(root) {
  const outcomes = [];
  let runtime;
  const add = (id, passed, summary, details = {}) => outcomes.push(result(id, passed ? 'PASS' : 'FAIL', summary, details));
  const tempPath = '/home/munitos/.munitos-qa-reset-fixture.txt';
  const hostIntrinsics = [Object.prototype, Array.prototype, Error.prototype, TypeError.prototype, Promise.prototype, RegExp.prototype]
    .map(value => ({ value, frozenBefore: Object.isFrozen(value) }));
  try {
    runtime = await createMunitosRuntime(root);
    const api = runtime.publicApi;
    const internal = runtime.internalApi.commands;
    const kernelInternal = runtime.sandbox[Symbol.for('MUNITOS.kernel.internal')];
    const fs = runtime.sandbox.MUNITOSFileSystemAPI;

    const initialStatus = api.lifecycle.status();
    add('lifecycle:initial-core-ready', initialStatus.state === 'ready' && initialStatus.initializationCount === 1,
      'Core completed its initial boot once and reports the ready lifecycle state.', { status: initialStatus });

    const initialCommandCount = api.commands.list().length;
    const secondBoot = await api.lifecycle.boot();
    const afterSecondBoot = api.lifecycle.status();
    add('lifecycle:boot-idempotent', afterSecondBoot.state === 'ready' && afterSecondBoot.initializationCount === 1
      && api.commands.list().length === initialCommandCount,
      'Calling boot again reuses the completed initialization and does not duplicate registered commands.',
      { before: initialStatus, after: afterSecondBoot, initialCommandCount, commandCountAfter: api.commands.list().length, returnedSnapshot: Boolean(secondBoot?.snapshot) });

    const retry = await api.lifecycle.retry();
    const afterRetry = api.lifecycle.status();
    add('lifecycle:retry-ready-idempotent', afterRetry.state === 'ready' && afterRetry.initializationCount === 1,
      'Retry on an already-ready Core does not create a second initialization or move the Core out of ready.',
      { status: afterRetry, returnedSnapshot: Boolean(retry?.snapshot) });

    const fixture = await executeMunitosCommand(runtime, `touch ${tempPath}`, { timeoutMs: 10000 });
    add('lifecycle:reset-fixture-created', fixture.exitCode === 0 && fs.exists(tempPath),
      'A disposable managed user file was created through the real terminal command path before factory reset.',
      { exitCode: fixture.exitCode, exists: fs.exists(tempPath), output: strip(fixture.output) });

    const fsSystem = runtime.sandbox[Symbol.for('MUNITOS.fs.internal')]?.system;
    const initialShadowText = fsSystem?.readManagedFile?.('/etc/shadow') || '';
    const initialShadowRow = initialShadowText.split(/\r?\n/).find(line => line.startsWith('munitos:')) || '';
    const initialShadowHash = initialShadowRow.split(':')[1] || '';
    const initialShadowMode = fs.stat('/etc/shadow')?.mode;
    const passwordMutationApiAvailable = typeof internal.setAccountPassword === 'function'
      && typeof internal.validateNewPassword === 'function';
    const legacyPasswordVerified = await internal.verifyAccountPassword('munitos', 'MUNITOS');
    const upgradedShadowText = fsSystem?.readManagedFile?.('/etc/shadow') || '';
    const upgradedShadowRow = upgradedShadowText.split(/\r?\n/).find(line => line.startsWith('munitos:')) || '';
    const upgradedShadowHash = upgradedShadowRow.split(':')[1] || '';
    const shadowMode = fs.stat('/etc/shadow')?.mode;
    const legacyUpgradePassed = passwordMutationApiAvailable
      && /^sha256\$[a-f0-9]{64}$/i.test(initialShadowHash)
      && /^pbkdf2-sha256\$600000\$[a-f0-9]{32}\$[a-f0-9]{64}$/i.test(upgradedShadowHash)
      && Number(shadowMode) === 0o600 && legacyPasswordVerified;
    add('lifecycle:legacy-password-migrates-to-pbkdf2', legacyUpgradePassed,
      'The seeded MUNITOS credential remains usable once, then its successful verification upgrades the account to a unique-salt PBKDF2-SHA256 verifier protected by mode 0600.',
      { passwordMutationApiAvailable, initialHashWasLegacy: /^sha256\$[a-f0-9]{64}$/i.test(initialShadowHash), upgradedHashFormatValid: /^pbkdf2-sha256\$600000\$[a-f0-9]{32}\$[a-f0-9]{64}$/i.test(upgradedShadowHash), initialShadowMode, shadowMode, legacyPasswordVerified });

    const customPassword = 'qa-reset-before';
    const passwordSet = await internal.setAccountPassword('munitos', customPassword);
    const customPasswordVerified = await internal.verifyAccountPassword('munitos', customPassword);
    const fixedPasswordRejected = !(await internal.verifyAccountPassword('munitos', 'MUNITOS'));
    add('lifecycle:per-account-password-update', passwordSet && customPasswordVerified && fixedPasswordRejected,
      'The authenticated User account can replace its own verifier; the old password stops authenticating and the new password is verified from /etc/shadow.',
      { passwordSet, customPasswordVerified, fixedPasswordRejected, hashFormat: (fsSystem?.readManagedFile?.('/etc/shadow') || '').split(/\r?\n/).find(line => line.startsWith('munitos:'))?.split(':')[1]?.split('$')[0] || '' });

    const loggedOut = api.session.logout();
    const authenticatedBefore = customPasswordVerified && loggedOut && await api.session.login('munitos', customPassword);
    add('lifecycle:session-auth-before-reset', authenticatedBefore === true && api.session.current().authenticated === true,
      'The asynchronous session API accepts the updated account password after logout and rejects the previous verifier.',
      { customPasswordVerified, loggedOut, session: api.session.current() });

    const installed = await executeMunitosCommand(runtime, 'pkg install test', { root: true, flowInputs: ['1'], timeoutMs: 30000 });
    const packagePresentBeforeReset = api.packages.list().some(item => item.packageName === 'test') && Boolean(api.commands.resolve('test'));
    add('lifecycle:reset-package-fixture-installed', installed.exitCode === 0 && packagePresentBeforeReset,
      'The real direct-runtime test package was installed as a disposable factory-reset fixture.',
      { exitCode: installed.exitCode, packagePresent: packagePresentBeforeReset, output: strip(installed.output) });

    const reset = await api.lifecycle.reset();
    const packageNamesAfterReset = api.packages.list().map(item => item.packageName);
    const commandAfterReset = api.commands.resolve('test');
    const packageRuntime = kernelInternal?.packages?.snapshot?.() || null;
    const resetSession = api.session.current();
    const fsStats = fs.stats();
    const resetPassed = reset === true
      && !packageNamesAfterReset.includes('test')
      && !commandAfterReset
      && !fs.exists(tempPath)
      && resetSession.authenticated === false
      && fsStats.available === true
      && packageRuntime?.execution === 'direct' && !('isolation' in (packageRuntime || {}));
    add('lifecycle:factory-reset-complete', resetPassed,
      'Factory reset awaits package-runtime teardown, removes package commands and managed user data, returns to an unauthenticated session, and leaves the filesystem ready.',
      { reset, packageNamesAfterReset, commandAfterReset, tempFilePresent: fs.exists(tempPath), session: resetSession, filesystem: fsStats, packageRuntime });

    const stalePasswordLogin = await api.session.login('munitos', 'qa-reset-before');
    add('lifecycle:factory-reset-credential-boundary', stalePasswordLogin === false && api.session.current().authenticated === false,
      'Factory reset restores the default VFS credential and does not retain the pre-reset password/session state.',
      { stalePasswordLogin, session: api.session.current() });

    const passwordChangeApiRetained = typeof internal.setAccountPassword === 'function';
    const loginAfterReset = await api.session.login('munitos', 'MUNITOS');
    const idCommand = await executeMunitosCommand(runtime, 'id', { timeoutMs: 10000 });
    add('lifecycle:reauthenticate-after-reset', passwordChangeApiRetained && loginAfterReset === true && api.session.current().authenticated === true
      && idCommand.exitCode === 0 && /uid=1000/i.test(strip(idCommand.output)),
      'Factory reset retains password-change capability, restores the initial legacy verifier, and allows reauthentication with the default credential.',
      { passwordChangeApiRetained, login: loginAfterReset, session: api.session.current(), idExitCode: idCommand.exitCode, idOutput: strip(idCommand.output) });

    const worker = await runtime.sandbox.MUNITOSWorkerAPI.run('ping', {});
    add('lifecycle:worker-after-reset', worker?.worker === true && worker?.version === '2.9.1',
      'The Worker subsystem remains usable after Core factory reset and account reauthentication.', { worker });

    const cleanPackages = api.packages.list().length === 0 && !api.commands.resolve('test');
    add('lifecycle:no-package-residue', cleanPackages,
      'No temporary package registry records or package command definitions remain after lifecycle testing.',
      { packages: api.packages.list().map(item => item.packageName), testCommand: api.commands.resolve('test') });

                                                                                     
                                                                        
    const ordinaryRmRuntime = await createMunitosRuntime(root);
    try {
      ordinaryRmRuntime.sandbox.localStorage.setItem('qa-ordinary-rm-local', 'must remain');
      ordinaryRmRuntime.sandbox.sessionStorage.setItem('qa-ordinary-rm-session', 'must remain');
      ordinaryRmRuntime.document.cookie = 'qa-ordinary-rm-cookie=keep; Path=/; SameSite=Lax';
      await ordinaryRmRuntime.browserStorage.indexedDB.open('qa-ordinary-rm-db');
      await ordinaryRmRuntime.browserStorage.caches.open('qa-ordinary-rm-cache');
      const fixturePath = '/home/munitos/.qa-ordinary-rm-fixture';
      const created = await executeMunitosCommand(ordinaryRmRuntime, `touch ${fixturePath}`, { root: true, timeoutMs: 10000 });
      const removed = await executeMunitosCommand(ordinaryRmRuntime, `rm -rf ${fixturePath}`, { root: true, timeoutMs: 10000 });
      const fileRemoved = !ordinaryRmRuntime.sandbox.MUNITOSFileSystemAPI.exists(fixturePath);
      const browserDataPreserved = ordinaryRmRuntime.sandbox.localStorage.getItem('qa-ordinary-rm-local') === 'must remain'
        && ordinaryRmRuntime.sandbox.sessionStorage.getItem('qa-ordinary-rm-session') === 'must remain'
        && ordinaryRmRuntime.document.cookie.includes('qa-ordinary-rm-cookie=keep')
        && (await ordinaryRmRuntime.browserStorage.indexedDB.databases()).some(item => item.name === 'qa-ordinary-rm-db')
        && (await ordinaryRmRuntime.browserStorage.caches.keys()).includes('qa-ordinary-rm-cache');
      add('lifecycle:rm-ordinary-path-only-removes-vfs', created.exitCode === 0 && removed.exitCode === 0 && fileRemoved && browserDataPreserved,
        'Ordinary rm -rf removes only the selected managed VFS path; browser-origin storage is not reset.',
        { createExitCode: created.exitCode, removeExitCode: removed.exitCode, fileRemoved, browserDataPreserved });
    } finally {
      try { await ordinaryRmRuntime.close(); } catch { }
    }

    const mixedRootRmRuntime = await createMunitosRuntime(root);
    try {
      mixedRootRmRuntime.sandbox.localStorage.setItem('qa-mixed-root-rm', 'must remain');
      const fixturePath = '/tmp/.qa-mixed-root-rm-fixture';
      const created = await executeMunitosCommand(mixedRootRmRuntime, `touch ${fixturePath}`, { root: true, timeoutMs: 10000 });
      const mixed = await executeMunitosCommand(mixedRootRmRuntime, `rm -rf ${fixturePath} /`, { root: true, timeoutMs: 10000 });
      const vfsPathPreserved = mixedRootRmRuntime.sandbox.MUNITOSFileSystemAPI.exists(fixturePath);
      const originStoragePreserved = mixedRootRmRuntime.sandbox.localStorage.getItem('qa-mixed-root-rm') === 'must remain';
      add('lifecycle:rm-mixed-root-operands-refused', created.exitCode === 0 && mixed.exitCode !== 0 && vfsPathPreserved && originStoragePreserved,
        'A root target mixed with ordinary operands is rejected; it cannot escalate an ordinary removal into a whole-origin reset.',
        { createExitCode: created.exitCode, mixedExitCode: mixed.exitCode, vfsPathPreserved, originStoragePreserved, output: strip(mixed.output) });
    } finally {
      try { await mixedRootRmRuntime.close(); } catch { }
    }

    const wipeRuntime = await createMunitosRuntime(root);
    try {
      wipeRuntime.sandbox.localStorage.setItem('qa-origin-local-storage', 'must disappear');
      wipeRuntime.sandbox.sessionStorage.setItem('qa-origin-session-storage', 'must disappear');
      wipeRuntime.document.cookie = 'qa-cookie=secret; Path=/; SameSite=Lax';
      wipeRuntime.sandbox.indexedDB = wipeRuntime.browserStorage.indexedDB;
      wipeRuntime.sandbox.navigator.storage = wipeRuntime.browserStorage.storage;
      wipeRuntime.sandbox.navigator.serviceWorker = wipeRuntime.browserStorage.serviceWorker;
      await wipeRuntime.sandbox.indexedDB.open('qa-origin-database');
      await wipeRuntime.sandbox.caches.open('qa-origin-cache');
      wipeRuntime.sandbox.navigator.serviceWorker.__qaAddRegistration();
      wipeRuntime.sandbox.navigator.storage.__qaSetEntry('qa-origin-opfs-entry');
      const deniedWipe = await executeMunitosCommand(wipeRuntime, 'rm -rf /*', { timeoutMs: 20000 });
      const ordinaryUserDenied = deniedWipe.exitCode !== 0
        && wipeRuntime.sandbox.localStorage.getItem('qa-origin-local-storage') === 'must disappear'
        && wipeRuntime.sandbox.sessionStorage.getItem('qa-origin-session-storage') === 'must disappear'
        && wipeRuntime.document.cookie.includes('qa-cookie=secret');
      const wipeResult = await executeMunitosCommand(wipeRuntime, 'rm -rf /*', { root: true, timeoutMs: 20000 });
      const localStorageErased = wipeRuntime.sandbox.localStorage.getItem('qa-origin-local-storage') === null;
      const sessionStorageErased = wipeRuntime.sandbox.sessionStorage.length === 0;
      const cookieErased = wipeRuntime.document.cookie === '';
      const idbErased = (await wipeRuntime.browserStorage.indexedDB.databases()).length === 0;
      const cachesErased = (await wipeRuntime.browserStorage.caches.keys()).length === 0;
      const workersErased = (await wipeRuntime.sandbox.navigator.serviceWorker.getRegistrations()).length === 0;
      const opfsErased = wipeRuntime.browserStorage.opfsEntries.size === 0;
      const commandCompleted = wipeResult.exitCode === 0 && String(wipeResult.finalStatus).toLowerCase() === 'completed'
        && !/MUNITOS filesystem and accessible origin storage erased/i.test(strip(wipeResult.output))
        && localStorageErased;
      const noPersistentTombstone = wipeRuntime.sandbox.localStorage.getItem('munitos:origin-storage:erased:v1') === null;
      add('lifecycle:rm-wildcard-erases-origin-storage', ordinaryUserDenied && localStorageErased && sessionStorageErased && cookieErased && idbErased && cachesErased && workersErased && opfsErased && noPersistentTombstone && commandCompleted,
        'Root rm -rf /* clears local/session storage, visible cookies, IndexedDB, CacheStorage, service-worker registrations and OPFS without leaving a persistent tombstone; ordinary users are denied.',
        { ordinaryUserDenied, deniedExitCode: deniedWipe.exitCode, exitCode: wipeResult.exitCode, finalStatus: wipeResult.finalStatus, localStorageErased, sessionStorageErased, cookieErased, idbErased, cachesErased, workersErased, opfsErased, noPersistentTombstone, commandOutput: strip(wipeResult.output) });
    } finally {
      try { await wipeRuntime.close(); } catch { }
    }

    const slashWipeRuntime = await createMunitosRuntime(root);
    try {
      slashWipeRuntime.sandbox.localStorage.setItem('qa-slash-root-wipe', 'must disappear');
      const slashWipe = await executeMunitosCommand(slashWipeRuntime, 'rm -rf /', { root: true, timeoutMs: 20000 });
      const slashWipePassed = slashWipe.exitCode === 0
        && String(slashWipe.finalStatus).toLowerCase() === 'completed'
        && slashWipeRuntime.sandbox.localStorage.getItem('qa-slash-root-wipe') === null
        && !/MUNITOS filesystem and accessible origin storage erased/i.test(strip(slashWipe.output));
      add('lifecycle:rm-root-slash-erases-origin-storage', slashWipePassed,
        'The root-path form rm -rf / uses the same complete origin-storage reset path as rm -rf /*.',
        { exitCode: slashWipe.exitCode, finalStatus: slashWipe.finalStatus, qaKeyPresent: slashWipeRuntime.sandbox.localStorage.getItem('qa-slash-root-wipe') !== null, output: strip(slashWipe.output) });
    } finally {
      try { await slashWipeRuntime.close(); } catch { }
    }
  } catch (error) {
    outcomes.push(result('lifecycle:unexpected-error', 'FAIL', 'Core lifecycle E2E terminated unexpectedly.', { error: normalizeError(error) }));
  } finally {
    try { await runtime?.close(); } catch { }
    const polluted = hostIntrinsics.filter(item => !item.frozenBefore && Object.isFrozen(item.value)).length;
    outcomes.push(result('lifecycle:qa-host-intrinsics', polluted === 0 ? 'PASS' : 'FAIL',
      polluted === 0 ? 'Core lifecycle and factory reset did not mutate host-realm JavaScript intrinsic prototypes.' : 'Core lifecycle mutated one or more host JavaScript intrinsic prototypes.',
      { polluted }));
  }
  return outcomes;
}
