import fs from 'node:fs/promises';
import path from 'node:path';
import { createMunitosRuntime, executeMunitosCommand } from '../../_shared/munitos-vm.mjs';
import { normalizeError, result } from '../../_shared/assertions.mjs';

const strip = value => String(value || '').replace(/<[^>]*>/g, ' ').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const packageNames = runtime => runtime.publicApi.packages.list().map(item => item.packageName);
const commandNames = runtime => runtime.publicApi.commands.list().map(item => item.name);

export async function runPackageLifecycleTests(root) {
  const outcomes = [];
  const add = (id, passed, summary, details = {}) => outcomes.push(result(id, passed ? 'PASS' : 'FAIL', summary, details));
  const file = path.join(root, 'assets/js/pkg/test/test.js');
  const original = await fs.readFile(file, 'utf8');
  let runtime;
  try {
    runtime = await createMunitosRuntime(root);
    const internal = runtime.sandbox[Symbol.for('MUNITOS.kernel.internal')];
    internal.packages.clearPackageSourceCache();

    const publicPackageApi = runtime.publicApi.packages;
    const removeApiAvailable = typeof publicPackageApi.remove === 'function'
      && typeof internal.packages?.removePackage === 'function'
      && typeof publicPackageApi.uninstall === 'undefined'
      && typeof publicPackageApi.enable === 'undefined'
      && typeof publicPackageApi.disable === 'undefined';
    add('package-lifecycle:remove-api-available', removeApiAvailable,
      'The public and internal package management surfaces expose the supported remove operation without adding separate uninstall, enable or disable APIs.');

    const oldSource = original.replace('const deactivate = () => true;', "const deactivate = () => { throw new Error('QA_OLD_DEACTIVATE_FAILURE'); };");
    await fs.writeFile(file, oldSource, 'utf8');
    internal.packages.clearPackageSourceCache();
    const first = await executeMunitosCommand(runtime, 'pkg install test', { root: true, flowInputs: ['1'], timeoutMs: 30000 });
    const installedFirst = first.exitCode === 0 && packageNames(runtime).includes('test') && commandNames(runtime).includes('test');
    const cleanupFailure = await executeMunitosCommand(runtime, 'apt remove test', { root: true, timeoutMs: 10000 });
    const retainedAfterCleanupFailure = packageNames(runtime).includes('test') && commandNames(runtime).includes('test')
      && runtime.publicApi.packages.get('test')?.enabled === true;
    add('package-lifecycle:remove-cleanup-failure-preserves-package', installedFirst && cleanupFailure.exitCode !== 0 && retainedAfterCleanupFailure,
      'A failed package deactivate hook aborts removal and preserves its registry record, installed index and command.',
      { exitCode: cleanupFailure.exitCode, output: strip(cleanupFailure.output), retained: retainedAfterCleanupFailure });

    const dependentInstall = await executeMunitosCommand(runtime, 'pkg install testdependent', { root: true, flowInputs: ['1'], timeoutMs: 30000 });
    const blockedByDependency = await executeMunitosCommand(runtime, 'pkg remove test', { root: true, timeoutMs: 10000 });
    const dependencyProtected = dependentInstall.exitCode === 0 && blockedByDependency.exitCode !== 0
      && /required by testdependent/i.test(strip(blockedByDependency.output))
      && packageNames(runtime).includes('test') && packageNames(runtime).includes('testdependent')
      && commandNames(runtime).includes('test');
    add('package-lifecycle:dependency-prevents-removal', dependencyProtected,
      'A required package cannot be removed while an installed dependent still declares it.',
      { installExitCode: dependentInstall.exitCode, removeExitCode: blockedByDependency.exitCode, removeOutput: strip(blockedByDependency.output), installedPackages: packageNames(runtime) });
    const dependentRemove = await executeMunitosCommand(runtime, 'pkg remove testdependent', { root: true, timeoutMs: 10000 });
    add('package-lifecycle:dependent-removal-unblocks-prerequisite', dependentRemove.exitCode === 0
      && !packageNames(runtime).includes('testdependent') && packageNames(runtime).includes('test'),
      'Removing the dependent package releases its prerequisite without removing the prerequisite itself.',
      { exitCode: dependentRemove.exitCode, output: strip(dependentRemove.output), installedPackages: packageNames(runtime) });

    const nextSource = oldSource.replace("version: '2.9.1'", "version: '2.9.2'").replace('Minimal MUNITOS package author smoke test.', 'Updated package source for lifecycle check.').replace("const deactivate = () => { throw new Error('QA_OLD_DEACTIVATE_FAILURE'); };", 'const deactivate = () => true;');
    await fs.writeFile(file, nextSource, 'utf8');
    internal.packages.clearPackageSourceCache();
    const update = await executeMunitosCommand(runtime, 'pkg reinstall test', { root: true, flowInputs: ['1'], timeoutMs: 45000 });
    const record = runtime.publicApi.packages.get('test');
    const command = await executeMunitosCommand(runtime, 'test paq', { timeoutMs: 10000 });
    const committed = installedFirst && update.exitCode === 0 && record?.version === '2.9.2'
      && record?.enabled === true && record?.execution === 'direct'
      && /Package updated successfully; new hash registered/i.test(strip(update.output))
      && command.exitCode === 0 && /PAQ: PASS/.test(strip(command.output));
    add('package-lifecycle:deactivate-error-does-not-block-update', committed,
      'A prior module cleanup failure does not invalidate a successful new version or remove its command registration.',
      { firstInstall: strip(first.output), update: strip(update.output), record, command: strip(command.output) });

    const aptRemove = await executeMunitosCommand(runtime, 'apt remove test', { root: true, timeoutMs: 10000 });
    const removedByApt = aptRemove.exitCode === 0 && !packageNames(runtime).includes('test')
      && !commandNames(runtime).includes('test') && runtime.publicApi.packages.get('test') === null;
    add('package-lifecycle:apt-remove-fully-cleans-runtime', removedByApt,
      'apt remove deactivates the package and removes its command, installed-index entry, registry record and package cache entry.',
      { exitCode: aptRemove.exitCode, output: strip(aptRemove.output), installedPackages: packageNames(runtime), commandStillRegistered: commandNames(runtime).includes('test'), record: runtime.publicApi.packages.get('test') });

    const reinstallAfterRemove = await executeMunitosCommand(runtime, 'pkg install test', { root: true, flowInputs: ['1'], timeoutMs: 30000 });
    const pkgRemove = await executeMunitosCommand(runtime, 'pkg remove test', { root: true, timeoutMs: 10000 });
    const removedByPkg = reinstallAfterRemove.exitCode === 0 && pkgRemove.exitCode === 0
      && !packageNames(runtime).includes('test') && !commandNames(runtime).includes('test');
    add('package-lifecycle:pkg-remove-and-reinstall', removedByPkg,
      'pkg remove works after a clean reinstall, proving both command spellings use the same remove implementation.',
      { installExitCode: reinstallAfterRemove.exitCode, removeExitCode: pkgRemove.exitCode, output: strip(pkgRemove.output), installedPackages: packageNames(runtime) });

    const reinstallForLegacyToggle = await executeMunitosCommand(runtime, 'pkg install test', { root: true, flowInputs: ['1'], timeoutMs: 30000 });
    const legacyToggle = await executeMunitosCommand(runtime, 'munitos test off', { root: true, timeoutMs: 10000 });
    const retainedAfterToggle = reinstallForLegacyToggle.exitCode === 0 && packageNames(runtime).includes('test') && runtime.publicApi.packages.get('test')?.enabled === true;
    add('package-lifecycle:no-munitos-package-toggle', legacyToggle.exitCode !== 0 && retainedAfterToggle,
      'The old munitos PACKAGE on/off fallback is removed; an unsupported toggle does not disable an installed package.',
      { reinstallExitCode: reinstallForLegacyToggle.exitCode, exitCode: legacyToggle.exitCode, output: strip(legacyToggle.output), retained: retainedAfterToggle });

    const directSnapshot = internal.packages.snapshot();
    add('package-lifecycle:runtime-snapshot-direct', directSnapshot?.execution === 'direct' && !('isolation' in directSnapshot),
      'Package runtime snapshots identify direct execution and contain no legacy isolation state.', { execution: directSnapshot?.execution, hasIsolationField: Object.hasOwn(directSnapshot || {}, 'isolation') });
  } catch (error) {
    outcomes.push(result('package-lifecycle:unexpected-error', 'FAIL', 'Direct package lifecycle scenarios threw unexpectedly.', { error: normalizeError(error) }));
  } finally {
    try { await runtime?.close(); } catch { }
    await fs.writeFile(file, original, 'utf8');
  }
  return outcomes;
}
