import fs from 'node:fs/promises';
import path from 'node:path';
import { createMunitosRuntime, executeMunitosCommand } from '../../_shared/munitos-vm.mjs';
import { result, normalizeError } from '../../_shared/assertions.mjs';

const strip = value => String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const packageNames = runtime => runtime.publicApi.packages.list().map(item => item.packageName);
const commandNames = runtime => runtime.publicApi.commands.list().map(item => item.name);
const add = (outcomes, id, passed, summary, details = {}) => outcomes.push(result(id, passed ? 'PASS' : 'FAIL', summary, details));

export async function runPackageRuntimeE2E(root) {
  const outcomes = [];
  let runtime;
  const testPath = path.join(root, 'assets/js/pkg/test/test.js');
  const originalTestSource = await fs.readFile(testPath, 'utf8');
  try {
    runtime = await createMunitosRuntime(root);
    runtime.sandbox[Symbol.for('MUNITOS.kernel.internal')].packages.clearPackageSourceCache();

    const install = await executeMunitosCommand(runtime, 'pkg install test', { root: true, flowInputs: ['1'], timeoutMs: 30000 });
    const record = runtime.publicApi.packages.get('test');
    const installed = install.exitCode === 0 && packageNames(runtime).includes('test') && commandNames(runtime).includes('test')
      && record?.installed === true && record?.enabled === true && record?.execution === 'direct'
      && !Object.hasOwn(record || {}, 'permissions') && /Antivirus risk:/.test(strip(install.output))
      && /Installed successfully/i.test(strip(install.output));
    add(outcomes, 'package-e2e:direct-install-antivirus-confirmation', installed,
      'The test package passes antivirus, requires install approval and runs in the direct MUNITOS runtime without a permissions field.',
      { exitCode: install.exitCode, record, output: strip(install.output).slice(-1800) });

    const paq = await executeMunitosCommand(runtime, 'test paq', { timeoutMs: 10000 });
    const paqText = strip(paq.output);
    add(outcomes, 'package-e2e:direct-command-and-question-api', paq.exitCode === 0 && /PAQ: PASS/.test(paqText)
      && /question: available/.test(paqText) && /network: available/.test(paqText) && /filesystem: available/.test(paqText),
      'The package handler receives direct host APIs and api.question is always available.', { exitCode: paq.exitCode, output: paqText });

    const changedSource = originalTestSource.replace("version: '2.9.1'", "version: '2.9.2'").replace('Minimal MUNITOS package author smoke test.', 'Updated MUNITOS package author smoke test.');
    await fs.writeFile(testPath, changedSource, 'utf8');
    runtime.sandbox[Symbol.for('MUNITOS.kernel.internal')].packages.clearPackageSourceCache();
    const beforeHash = runtime.publicApi.packages.get('test')?.hashTrusted;
    const update = await executeMunitosCommand(runtime, 'pkg reinstall test', { root: true, flowInputs: ['1'], timeoutMs: 45000 });
    const updatedRecord = runtime.publicApi.packages.get('test');
    const updateText = strip(update.output);
    const committed = update.exitCode === 0 && updatedRecord?.version === '2.9.2'
      && updatedRecord?.hashTrusted && updatedRecord.hashTrusted !== beforeHash
      && /Package updated successfully; new hash registered\./i.test(updateText)
      && updatedRecord.enabled === true && commandNames(runtime).includes('test');
    add(outcomes, 'package-e2e:update-commits-new-hash', committed,
      'A successful update replaces the active module, registers the new hash and reports Package updated successfully.',
      { exitCode: update.exitCode, beforeHash, afterHash: updatedRecord?.hashTrusted, version: updatedRecord?.version, output: updateText.slice(-1600) });

    const afterUpdatePaq = await executeMunitosCommand(runtime, 'test paq', { timeoutMs: 10000 });
    add(outcomes, 'package-e2e:command-active-after-update', afterUpdatePaq.exitCode === 0 && /PAQ: PASS/.test(strip(afterUpdatePaq.output)),
      'The package command stays registered and usable after a successful hash-changing update.', { exitCode: afterUpdatePaq.exitCode, output: strip(afterUpdatePaq.output) });

    await fs.writeFile(testPath, `${changedSource}\nconst broken = ;\n`, 'utf8');
    runtime.sandbox[Symbol.for('MUNITOS.kernel.internal')].packages.clearPackageSourceCache();
    const trustedBeforeFailure = runtime.publicApi.packages.get('test')?.hashTrusted;
    const failedUpdate = await executeMunitosCommand(runtime, 'pkg reinstall test', { root: true, flowInputs: ['1'], timeoutMs: 45000 });
    const afterFailure = runtime.publicApi.packages.get('test');
    const commandAfterFailure = await executeMunitosCommand(runtime, 'test paq', { timeoutMs: 10000 });
    const rollbackPreserved = failedUpdate.exitCode !== 0 && afterFailure?.enabled === true
      && afterFailure?.hashTrusted === trustedBeforeFailure && commandNames(runtime).includes('test')
      && commandAfterFailure.exitCode === 0 && /PAQ: PASS/.test(strip(commandAfterFailure.output));
    add(outcomes, 'package-e2e:failed-update-preserves-old-package', rollbackPreserved,
      'A malformed update does not replace the trusted hash or remove/disable the current healthy package.',
      { updateExitCode: failedUpdate.exitCode, output: strip(failedUpdate.output).slice(-1200), trustedBeforeFailure, trustedAfterFailure: afterFailure?.hashTrusted, status: afterFailure?.status, commandOutput: strip(commandAfterFailure.output) });
    const removed = await executeMunitosCommand(runtime, 'pkg remove test', { root: true, timeoutMs: 10000 });
    const removedCleanly = removed.exitCode === 0 && !packageNames(runtime).includes('test')
      && !commandNames(runtime).includes('test') && runtime.publicApi.packages.get('test') === null;
    add(outcomes, 'package-e2e:remove-after-update-and-rollback', removedCleanly,
      'A package remains usable after a failed update and can then be removed cleanly through pkg remove.',
      { exitCode: removed.exitCode, output: strip(removed.output), installedPackages: packageNames(runtime), commandStillRegistered: commandNames(runtime).includes('test') });
  } catch (error) {
    outcomes.push(result('package-e2e:unexpected-error', 'FAIL', 'Direct package installation/update scenarios threw unexpectedly.', { error: normalizeError(error) }));
  } finally {
    try { await runtime?.close(); } catch { }
    await fs.writeFile(testPath, originalTestSource, 'utf8');
  }

  const dynamicName = 'dynamicresolverqa';
  const dynamicDir = path.join(root, 'assets/js/pkg', dynamicName);
  let dynamicRuntime;
  const dynamicSource = `(() => {
    'use strict';
    const freezeManifest = value => { const seen = new WeakSet(); const freeze = item => { if (!item || typeof item !== 'object' || seen.has(item)) return item; seen.add(item); for (const key of Reflect.ownKeys(item)) freeze(item[key]); return Object.freeze(item); }; return freeze(value); };
    const MANIFEST = freezeManifest({ name: '${dynamicName}', version: '1.0.0', description: 'Dynamic package resolver QA fixture.', help: 'Verify direct source installation.', usage: '${dynamicName} check', subcommands: { check: 'Run the source resolver test.' } });
    const activate = api => Object.freeze({ '${dynamicName}': ({ args = [] } = {}) => [{ type: 'line', text: api.execution === 'direct' && typeof api.question === 'function' ? '${dynamicName}: PASS' : '${dynamicName}: FAIL', cls: api.execution === 'direct' && typeof api.question === 'function' ? 'success' : 'danger' }] });
    const deactivate = () => true;
    const exported = Object.freeze({ manifest: MANIFEST, activate, deactivate });
    globalThis['__munitos_pkg_${dynamicName}'] = exported;
    if (typeof module === 'object' && module) module.exports = exported;
  })();`;
  try {
    await fs.mkdir(dynamicDir, { recursive: true });
    await fs.writeFile(path.join(dynamicDir, `${dynamicName}.js`), dynamicSource, 'utf8');
    dynamicRuntime = await createMunitosRuntime(root);
    dynamicRuntime.sandbox[Symbol.for('MUNITOS.kernel.internal')].packages.clearPackageSourceCache();
    const installed = await executeMunitosCommand(dynamicRuntime, `apt install ${dynamicName}`, { root: true, flowInputs: ['1'], timeoutMs: 30000 });
    const command = await executeMunitosCommand(dynamicRuntime, `${dynamicName} check`, { timeoutMs: 10000 });
    const pass = installed.exitCode === 0 && command.exitCode === 0 && /dynamicresolverqa: PASS/.test(strip(command.output));
    add(outcomes, 'package-source:dynamic-local-name-and-direct-api', pass,
      'A syntactically valid package name outside a hard-coded list resolves from assets/js/pkg and runs in the direct runtime.',
      { installExitCode: installed.exitCode, installOutput: strip(installed.output), commandOutput: strip(command.output) });
  } catch (error) {
    outcomes.push(result('package-source:dynamic-local-name-and-direct-api', 'FAIL', 'Dynamic package source test threw unexpectedly.', { error: normalizeError(error) }));
  } finally {
    try { await dynamicRuntime?.close(); } catch { }
    await fs.rm(dynamicDir, { recursive: true, force: true });
  }

  let restoreRuntime;
  try {
    restoreRuntime = await createMunitosRuntime(root);
    restoreRuntime.sandbox[Symbol.for('MUNITOS.kernel.internal')].packages.clearPackageSourceCache();
    const firstInstall = await executeMunitosCommand(restoreRuntime, 'pkg install test', { root: true, flowInputs: ['1'], timeoutMs: 30000 });
    await restoreRuntime.sandbox.MUNITOSKernelAPI.shutdown();
    restoreRuntime.sandbox[Symbol.for('MUNITOS.kernel.internal')].packages.markPackageStatus('test', {
      status: 'restore-failed', enabled: true, lastRestoreError: 'QA_SIMULATED_RESTORE_FAILURE'
    });
    const retry = await executeMunitosCommand(restoreRuntime, 'pkg install test', { root: true, flowInputs: ['1'], timeoutMs: 30000 });
    const retryCommand = await executeMunitosCommand(restoreRuntime, 'test paq', { timeoutMs: 10000 });
    const recovered = firstInstall.exitCode === 0 && retry.exitCode === 0
      && restoreRuntime.publicApi.packages.get('test')?.enabled === true
      && commandNames(restoreRuntime).includes('test')
      && retryCommand.exitCode === 0 && /PAQ: PASS/.test(strip(retryCommand.output));
    add(outcomes, 'package-e2e:restore-failed-install-recovery', recovered,
      'An installed registry record with a missing runtime module can be reinstalled after restore failure; successful recovery re-registers its command.',
      { firstInstall: firstInstall.exitCode, retryExitCode: retry.exitCode, retryOutput: strip(retry.output).slice(-1000), status: restoreRuntime.publicApi.packages.get('test')?.status, commandOutput: strip(retryCommand.output) });
  } catch (error) {
    outcomes.push(result('package-e2e:restore-failed-install-recovery', 'FAIL', 'Restore-failed package recovery scenario threw unexpectedly.', { error: normalizeError(error) }));
  } finally { try { await restoreRuntime?.close(); } catch { } }

  let canonicalRuntime;
  try {
    canonicalRuntime = await createMunitosRuntime(root);
    const externalUrl = 'https://cdn.example.com/downloads/CanonicalPkg.js';
    let externalSource = '';
    const makeCanonicalSource = version => `(() => {
      'use strict';
      const freezeManifest = value => { const seen = new WeakSet(); const freeze = item => { if (!item || typeof item !== 'object' || seen.has(item)) return item; seen.add(item); for (const key of Reflect.ownKeys(item)) freeze(item[key]); return Object.freeze(item); }; return freeze(value); };
      const MANIFEST = freezeManifest({ name: 'canonicalpkg', version: '${version}', description: 'QA fixture for case-insensitive package identity.', help: 'Verify URL filename and manifest identity.', usage: 'canonicalpkg check', subcommands: { check: 'Print the active fixture version.' } });
      const activate = () => Object.freeze({ canonicalpkg: () => [{ type: 'line', text: 'CANONICAL_VERSION_${version}', cls: 'success' }] });
      const deactivate = () => true;
      const exported = Object.freeze({ manifest: MANIFEST, activate, deactivate });
      globalThis['__munitos_pkg_canonicalpkg'] = exported;
      if (typeof module === 'object' && module) module.exports = exported;
    })();`;
    externalSource = makeCanonicalSource('1.0.0');
    canonicalRuntime.sandbox.fetch = async input => {
      const url = input instanceof URL ? input.href : String(input?.url || input);
      if (url !== externalUrl) return { ok: false, status: 404, url, text: async () => '' };
      return { ok: true, status: 200, url, text: async () => externalSource, headers: { get: () => null } };
    };
    canonicalRuntime.sandbox[Symbol.for('MUNITOS.kernel.internal')].packages.clearPackageSourceCache();
    const initial = await executeMunitosCommand(canonicalRuntime, `pkg install ${externalUrl}`, { root: true, flowInputs: ['1'], timeoutMs: 45000 });
    const initialRecord = canonicalRuntime.publicApi.packages.get('canonicalpkg');
    externalSource = makeCanonicalSource('1.0.1');
    canonicalRuntime.sandbox[Symbol.for('MUNITOS.kernel.internal')].packages.clearPackageSourceCache();
    const update = await executeMunitosCommand(canonicalRuntime, 'pkg reinstall canonicalpkg', { root: true, flowInputs: ['1'], timeoutMs: 45000 });
    const updatedRecord = canonicalRuntime.publicApi.packages.get('canonicalpkg');
    const command = await executeMunitosCommand(canonicalRuntime, 'canonicalpkg check', { timeoutMs: 10000 });
    let updateAll = { exitCode: 1, output: '' };
    let finalRecord = updatedRecord;
    let finalCommand = command;
    if (update.exitCode === 0 && updatedRecord?.version === '1.0.1') {
      externalSource = makeCanonicalSource('1.0.2');
      canonicalRuntime.sandbox[Symbol.for('MUNITOS.kernel.internal')].packages.clearPackageSourceCache();
      updateAll = await executeMunitosCommand(canonicalRuntime, 'pkg update', { root: true, flowInputs: ['1'], timeoutMs: 45000 });
      finalRecord = canonicalRuntime.publicApi.packages.get('canonicalpkg');
      finalCommand = await executeMunitosCommand(canonicalRuntime, 'canonicalpkg check', { timeoutMs: 10000 });
    }
    const updateAllText = strip(updateAll.output);
    const passed = initial.exitCode === 0 && initialRecord?.version === '1.0.0'
      && update.exitCode === 0 && updatedRecord?.version === '1.0.1'
      && updateAll.exitCode === 0 && finalRecord?.version === '1.0.2'
      && finalRecord?.enabled === true && canonicalRuntime.publicApi.packages.list().some(item => item.packageName === 'canonicalpkg')
      && finalCommand.exitCode === 0 && /CANONICAL_VERSION_1\.0\.2/.test(strip(finalCommand.output))
      && /1 external package updated/i.test(updateAllText) && !/remain pending approval/i.test(updateAllText);
    add(outcomes, 'package-e2e:case-insensitive-manifest-identity-update', passed,
      'A package whose URL filename uses uppercase letters retains its lowercase Manifest identity across reinstall and pkg update; successful updates are counted as updated, not pending approval.',
      { initialExitCode: initial.exitCode, initialOutput: strip(initial.output).slice(-900), updateExitCode: update.exitCode, updateOutput: strip(update.output).slice(-1100), pkgUpdateExitCode: updateAll.exitCode, pkgUpdateOutput: updateAllText.slice(-1200), version: finalRecord?.version, inventory: canonicalRuntime.publicApi.packages.list().map(item => item.packageName), commandOutput: strip(finalCommand.output) });
  } catch (error) {
    outcomes.push(result('package-e2e:case-insensitive-manifest-identity-update', 'FAIL', 'Case-insensitive external package update scenario threw unexpectedly.', { error: normalizeError(error) }));
  } finally { try { await canonicalRuntime?.close(); } catch { } }

  let rollbackRuntime;
  try {
    rollbackRuntime = await createMunitosRuntime(root);
    const externalUrl = 'https://cdn.example.com/downloads/RollbackPkg.js';
    const makeRollbackSource = version => `(() => {
      'use strict';
      const freezeManifest = value => { const seen = new WeakSet(); const freeze = item => { if (!item || typeof item !== 'object' || seen.has(item)) return item; seen.add(item); for (const key of Reflect.ownKeys(item)) freeze(item[key]); return Object.freeze(item); }; return freeze(value); };
      const MANIFEST = freezeManifest({ name: 'rollbackpkg', version: '${version}', description: 'QA fixture for update rollback integrity.', help: 'Verify rollback state stays consistent.', usage: 'rollbackpkg check', subcommands: { check: 'Print the active fixture version.' } });
      const activate = () => Object.freeze({ rollbackpkg: () => [{ type: 'line', text: 'ROLLBACK_VERSION_${version}', cls: 'success' }] });
      const deactivate = () => true;
      const exported = Object.freeze({ manifest: MANIFEST, activate, deactivate });
      globalThis['__munitos_pkg_rollbackpkg'] = exported;
      if (typeof module === 'object' && module) module.exports = exported;
    })();`;
    let externalSource = makeRollbackSource('1.0.0');
    rollbackRuntime.sandbox.fetch = async input => {
      const url = input instanceof URL ? input.href : String(input?.url || input);
      if (url !== externalUrl) return { ok: false, status: 404, url, text: async () => '' };
      return { ok: true, status: 200, url, text: async () => externalSource, headers: { get: () => null } };
    };
    rollbackRuntime.sandbox[Symbol.for('MUNITOS.kernel.internal')].packages.clearPackageSourceCache();
    const initial = await executeMunitosCommand(rollbackRuntime, `pkg install ${externalUrl}`, { root: true, flowInputs: ['1'], timeoutMs: 45000 });
    const initialRecord = rollbackRuntime.publicApi.packages.get('rollbackpkg');
    const removedPackageCommand = rollbackRuntime.publicApi.commands.unregister('rollbackpkg');
    const collisionRegistered = rollbackRuntime.publicApi.commands.register('rollbackpkg', {
      description: 'QA system command collision', usage: 'rollbackpkg',
      run: () => [{ type: 'line', text: 'SYSTEM_COMMAND_COLLISION', cls: 'output' }]
    });
    externalSource = makeRollbackSource('1.0.1');
    rollbackRuntime.sandbox[Symbol.for('MUNITOS.kernel.internal')].packages.clearPackageSourceCache();
    const failedUpdate = await executeMunitosCommand(rollbackRuntime, 'pkg reinstall rollbackpkg', { root: true, flowInputs: ['1'], timeoutMs: 45000 });
    const collisionRemoved = rollbackRuntime.publicApi.commands.unregister('rollbackpkg');
    const failedRecord = rollbackRuntime.publicApi.packages.get('rollbackpkg');
    const packageCommandMissing = !commandNames(rollbackRuntime).includes('rollbackpkg');
    const recoveryInstall = await executeMunitosCommand(rollbackRuntime, `pkg install ${externalUrl}`, { root: true, flowInputs: ['1'], timeoutMs: 45000 });
    const recoveredRecord = rollbackRuntime.publicApi.packages.get('rollbackpkg');
    const recoveredCommand = await executeMunitosCommand(rollbackRuntime, 'rollbackpkg check', { timeoutMs: 10000 });
    const passed = initial.exitCode === 0 && initialRecord?.version === '1.0.0'
      && removedPackageCommand === true && collisionRegistered === true && failedUpdate.exitCode !== 0
      && collisionRemoved === true && failedRecord?.installed === false && failedRecord?.status === 'restore-failed'
      && packageCommandMissing && recoveryInstall.exitCode === 0 && recoveredRecord?.installed === true
      && recoveredRecord?.version === '1.0.1' && recoveredCommand.exitCode === 0
      && /ROLLBACK_VERSION_1\.0\.1/.test(strip(recoveredCommand.output));
    add(outcomes, 'package-e2e:failed-update-rollback-does-not-create-phantom-install', passed,
      'When an update and its command-registration rollback both fail, MUNITOS removes the inactive runtime from the installed inventory and permits a clean reinstall.',
      { initialExitCode: initial.exitCode, failedUpdateExitCode: failedUpdate.exitCode, failedUpdateOutput: strip(failedUpdate.output).slice(-1000), failedRecord, packageCommandMissing, recoveryExitCode: recoveryInstall.exitCode, recoveryOutput: strip(recoveryInstall.output).slice(-1000), recoveredRecord, recoveredCommandOutput: strip(recoveredCommand.output) });
  } catch (error) {
    outcomes.push(result('package-e2e:failed-update-rollback-does-not-create-phantom-install', 'FAIL', 'Failed-update rollback recovery scenario threw unexpectedly.', { error: normalizeError(error) }));
  } finally { try { await rollbackRuntime?.close(); } catch { } }

  let wpRuntime;
  try {
    wpRuntime = await createMunitosRuntime(root);
    wpRuntime.sandbox[Symbol.for('MUNITOS.kernel.internal')].packages.clearPackageSourceCache();
    const install = await executeMunitosCommand(wpRuntime, 'pkg install wpcrack', { root: true, flowInputs: ['1'], timeoutMs: 45000 });
    const record = wpRuntime.publicApi.packages.get('wpcrack');
    const installed = install.exitCode === 0 && record?.installed === true && record?.enabled === true && record?.execution === 'direct';
    add(outcomes, 'wpcrack:installed-through-antivirus-flow', installed,
      'The integrated wpcrack package installs through the standard antivirus and explicit-confirmation flow.',
      { exitCode: install.exitCode, record, output: strip(install.output).slice(-1500) });
    if (installed) {
      const help = await executeMunitosCommand(wpRuntime, 'wpcrack help', { timeoutMs: 10000 });
      add(outcomes, 'wpcrack:help-command', help.exitCode === 0 && /read-only|public WordPress/i.test(strip(help.output)),
        'The installed wpcrack package exposes only the documented read-only diagnostics.', { exitCode: help.exitCode, output: strip(help.output) });
    }
  } catch (error) {
    outcomes.push(result('wpcrack:installed-through-antivirus-flow', 'FAIL', 'wpcrack install verification threw unexpectedly.', { error: normalizeError(error) }));
  } finally { try { await wpRuntime?.close(); } catch { } }

  return outcomes;
}
