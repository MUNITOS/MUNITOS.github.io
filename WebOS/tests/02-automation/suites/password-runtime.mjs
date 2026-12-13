import { createMunitosRuntime, executeMunitosCommand } from '../../_shared/munitos-vm.mjs';
import { normalizeError, result } from '../../_shared/assertions.mjs';

const strip = value => String(value ?? '').replace(/<[^>]*>/g, '').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
const strongUserPassword = 'MUNITOS-User-QA-2026!';
const strongAdminPassword = 'MUNITOS-Admin-QA-2026!';

function shadowRow(runtime, username) {
  const text = runtime.sandbox[Symbol.for('MUNITOS.fs.internal')]?.system?.readManagedFile?.('/etc/shadow') || '';
  return text.split(/\r?\n/).find(line => line.startsWith(`${username}:`)) || '';
}

function add(outcomes, id, passed, summary, details = {}) {
  outcomes.push(result(id, passed ? 'PASS' : 'FAIL', summary, details));
}

export async function runPasswordRuntimeTests(root) {
  const outcomes = [];
  let runtime = null;
  try {
    runtime = await createMunitosRuntime(root);
    const internal = runtime.internalApi.commands;
    const initialHash = shadowRow(runtime, 'munitos').split(':')[1] || '';
    const changed = await executeMunitosCommand(runtime, 'passwd', {
      flowInputs: ['MUNITOS', strongUserPassword, strongUserPassword], timeoutMs: 30000
    });
    const currentHash = shadowRow(runtime, 'munitos').split(':')[1] || '';
    const oldAccepted = await internal.verifyAccountPassword('munitos', 'MUNITOS');
    const newAccepted = await internal.verifyAccountPassword('munitos', strongUserPassword);
    const history = internal.getSnapshot().history;
    const changePassed = changed.exitCode === 0 && /password updated successfully for User/i.test(strip(changed.output))
      && initialHash !== currentHash && /^pbkdf2-sha256\$600000\$[a-f0-9]{32}\$[a-f0-9]{64}$/i.test(currentHash)
      && !oldAccepted && newAccepted && !strip(changed.output).includes(strongUserPassword)
      && !history.includes(strongUserPassword);
    add(outcomes, 'password:interactive-self-change', changePassed,
      'The real passwd command verifies the current User password, requests a new password twice, stores a PBKDF2-SHA256 verifier and never exposes the new credential in output or command history.',
      { exitCode: changed.exitCode, output: strip(changed.output), hashChanged: initialHash !== currentHash, hashFormatValid: /^pbkdf2-sha256\$600000\$[a-f0-9]{32}\$[a-f0-9]{64}$/i.test(currentHash), oldAccepted, newAccepted, historyContainsSecret: history.includes(strongUserPassword) });

    const weak = await executeMunitosCommand(runtime, 'passwd', {
      flowInputs: [strongUserPassword, 'short', 'short', 'short'], timeoutMs: 30000
    });
    const weakPreserved = await internal.verifyAccountPassword('munitos', strongUserPassword);
    const weakRejected = /at least 12 characters/i.test(strip(weak.output)) && /cancelled after three invalid attempts/i.test(strip(weak.output));
    add(outcomes, 'password:minimum-length-enforced', weak.exitCode === 0 && weakRejected && weakPreserved,
      'Passwords shorter than twelve characters are rejected three times and cannot replace the existing credential.',
      { exitCode: weak.exitCode, output: strip(weak.output), weakRejected, existingPasswordStillWorks: weakPreserved });

    const mismatch = await executeMunitosCommand(runtime, 'passwd', {
      flowInputs: [strongUserPassword, 'MUNITOS-New-Value-2026!', 'not-the-same-1', 'MUNITOS-New-Value-2026!', 'not-the-same-2', 'MUNITOS-New-Value-2026!', 'not-the-same-3'],
      timeoutMs: 30000
    });
    const mismatchPreserved = await internal.verifyAccountPassword('munitos', strongUserPassword);
    const mismatchRejected = /passwords did not match; password change cancelled/i.test(strip(mismatch.output));
    add(outcomes, 'password:confirmation-required', mismatch.exitCode === 0 && mismatchRejected && mismatchPreserved,
      'Three new-password confirmation mismatches cancel the operation without changing the existing verifier.',
      { exitCode: mismatch.exitCode, output: strip(mismatch.output), mismatchRejected, existingPasswordStillWorks: mismatchPreserved });

    const wrongCurrent = await executeMunitosCommand(runtime, 'passwd', {
      flowInputs: ['wrong-current-password', 'wrong-current-password', 'wrong-current-password'], timeoutMs: 30000
    });
    const wrongCurrentPreserved = await internal.verifyAccountPassword('munitos', strongUserPassword);
    const wrongCurrentRejected = /Authentication failed: too many attempts/i.test(strip(wrongCurrent.output));
    add(outcomes, 'password:current-password-required', wrongCurrent.exitCode === 0 && wrongCurrentRejected && wrongCurrentPreserved,
      'The current account password is required; three failed authentication attempts terminate the change flow and preserve the original password.',
      { exitCode: wrongCurrent.exitCode, output: strip(wrongCurrent.output), wrongCurrentRejected, existingPasswordStillWorks: wrongCurrentPreserved });

    const rootBefore = shadowRow(runtime, 'root');
    const userBefore = shadowRow(runtime, 'munitos');
    const regularUserDenied = await executeMunitosCommand(runtime, 'passwd Administrator', { timeoutMs: 15000 });
    const elevated = internal.enterRoot({ resetHome: true });
    const sudoResetDenied = await executeMunitosCommand(runtime, 'passwd User', { timeoutMs: 15000 });
    const returned = internal.enterUser({ resetHome: true });
    const resetDenied = regularUserDenied.exitCode === 1 && /directly authenticated Administrator/i.test(strip(regularUserDenied.output))
      && sudoResetDenied.exitCode === 1 && /directly authenticated Administrator/i.test(strip(sudoResetDenied.output))
      && rootBefore === shadowRow(runtime, 'root') && userBefore === shadowRow(runtime, 'munitos');
    add(outcomes, 'password:administrator-reset-access-control', elevated && returned && resetDenied,
      'A normal User and a User temporarily elevated through sudo cannot reset another account password; neither shadow record changes.',
      { elevated, returned, regularUserExitCode: regularUserDenied.exitCode, regularUserOutput: strip(regularUserDenied.output), sudoResetExitCode: sudoResetDenied.exitCode, sudoResetOutput: strip(sudoResetDenied.output), shadowUnchanged: rootBefore === shadowRow(runtime, 'root') && userBefore === shadowRow(runtime, 'munitos') });

    const logout = runtime.publicApi.session.logout();
    const administratorLogin = logout && await runtime.publicApi.session.login('root', 'MUNITOS');
    const administratorReset = await executeMunitosCommand(runtime, 'passwd User', {
      flowInputs: [strongAdminPassword, strongAdminPassword], timeoutMs: 30000
    });
    const adminSetPasswordWorks = await internal.verifyAccountPassword('munitos', strongAdminPassword);
    const previousUserPasswordRejected = !(await internal.verifyAccountPassword('munitos', strongUserPassword));
    const adminResetPassed = administratorLogin === true && administratorReset.exitCode === 0
      && /password updated successfully for User/i.test(strip(administratorReset.output))
      && adminSetPasswordWorks && previousUserPasswordRejected
      && !strip(administratorReset.output).includes(strongAdminPassword);
    add(outcomes, 'password:administrator-resets-other-account', adminResetPassed,
      'A directly authenticated Administrator can reset User without knowing User current password; the new credential works and the previous one no longer authenticates.',
      { administratorLogin, exitCode: administratorReset.exitCode, output: strip(administratorReset.output), newPasswordWorks: adminSetPasswordWorks, previousPasswordRejected: previousUserPasswordRejected });

    const sharedPassword = 'MUNITOS-Shared-Test-2026!';
    const rootSet = await internal.setAccountPassword('root', sharedPassword);
    const userSet = await internal.setAccountPassword('munitos', sharedPassword);
    const rootHash = shadowRow(runtime, 'root').split(':')[1] || '';
    const userHash = shadowRow(runtime, 'munitos').split(':')[1] || '';
    const rootSalt = rootHash.split('$')[2] || '';
    const userSalt = userHash.split('$')[2] || '';
    const uniqueSaltPassed = rootSet && userSet && rootSalt.length === 32 && userSalt.length === 32 && rootSalt !== userSalt
      && await internal.verifyAccountPassword('root', sharedPassword) && await internal.verifyAccountPassword('munitos', sharedPassword);
    add(outcomes, 'password:per-account-unique-salts', uniqueSaltPassed,
      'Two accounts using the same password receive independently generated salts and separately verifiable PBKDF2-SHA256 hashes.',
      { rootSet, userSet, rootHashScheme: rootHash.split('$')[0], userHashScheme: userHash.split('$')[0], distinctSalts: rootSalt !== userSalt });
  } catch (error) {
    outcomes.push(result('password:runtime-unexpected-error', 'FAIL', 'Password-management runtime validation terminated unexpectedly.', { error: normalizeError(error) }));
  } finally {
    try { await runtime?.close(); } catch { }
  }
  return outcomes;
}
