import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { result } from '../../_shared/assertions.mjs';

export async function runHarnessContracts(root) {
  const outcomes = [];
  const reservedFieldProbe = result('harness:result-reserved-fields', 'PASS', 'Canonical result fields remain stable.', {
    id: 'diagnostic-id-must-not-win', status: 'FAIL', summary: 'diagnostic-summary-must-not-win'
  });
  const resultFieldsProtected = reservedFieldProbe.id === 'harness:result-reserved-fields'
    && reservedFieldProbe.status === 'PASS'
    && reservedFieldProbe.summary === 'Canonical result fields remain stable.';
  outcomes.push(result('harness:result-reserved-fields', resultFieldsProtected ? 'PASS' : 'FAIL',
    resultFieldsProtected ? 'Diagnostic metadata cannot overwrite the canonical result id, status, or summary.' : 'Diagnostic metadata can overwrite canonical result fields.'));
  const casesDoc = JSON.parse(await fs.readFile(path.join(root, 'tests/02-automation/scenarios/command-cases.json'), 'utf8'));
  const caseNames = casesDoc.cases.map(item => item.command);
  const duplicates = caseNames.filter((name, index) => caseNames.indexOf(name) !== index);
  const malformed = casesDoc.cases.filter(item => !item.command || !['behavioural', 'capability-contract'].includes(item.mode) || !item.input || !Array.isArray(item.preconditions) || !item.privilege || !item.expected || !Number.isInteger(item.expectedExitCode) || !item.expectedPattern || !Number.isFinite(item.timeoutMs) || !item.cleanup || item.coverage !== 'behavioural' || !item.classification);
  outcomes.push(result('harness:command-case-schema', duplicates.length || malformed.length ? 'FAIL' : 'PASS', duplicates.length || malformed.length ? 'Command case definitions are duplicated or incomplete.' : `${casesDoc.cases.length} command scenarios satisfy the complete execution schema.`, { duplicates, malformed: malformed.map(item => item.command || '(unnamed)') }));

  const commandSource = await fs.readFile(path.join(root, 'assets/js/system/commands.js'), 'utf8');
  const configModuleExists = await fs.access(path.join(root, 'assets/js/system/config.js')).then(() => true).catch(() => false);
  const definitionNames = [...commandSource.matchAll(/cD\['([^']+)'\]\s*=/g)].map(match => match[1]);
  const forbiddenBlock = commandSource.match(/const FORBIDDEN_PATTERNS = Object\.freeze\(\[([\s\S]*?)\]\);/);
  const forbiddenEntries = [...(forbiddenBlock?.[1] || '').matchAll(/Object\.freeze\(\{\s*command:\s*'([^']+)'\s*,\s*scope:\s*'([^']+)'[\s\S]*?description:\s*'([^']+)'\s*\}\)/g)].map(match => ({ command: match[1], scope: match[2], description: match[3] }));
  const fullForbidden = [...new Set(forbiddenEntries.filter(item => item.scope === 'command').map(item => item.command))].sort();
  const coreNames = [...commandSource.matchAll(/\bR\('([^']+)'/g)].map(match => match[1]);
  const sourceCommandNames = [...new Set([...definitionNames, ...fullForbidden, ...coreNames, 'pkg'])].sort();
  const caseSet = new Set(caseNames.map(name => name.toLowerCase()));
  const normalizedSourceNames = sourceCommandNames.map(name => name.toLowerCase());
  const sourceMissingCases = sourceCommandNames.filter(name => !caseSet.has(name.toLowerCase()));
  const extraCases = caseNames.filter(name => !normalizedSourceNames.includes(name.toLowerCase()));
  const fullForbiddenCases = fullForbidden.map(name => {
    const scenario = casesDoc.cases.find(item => item.command.toLowerCase() === name);
    return { name, classification: scenario?.classification, exitCode: scenario?.expectedExitCode, expectedPattern: scenario?.expectedPattern };
  }).filter(item => item.classification !== 'forbidden' || item.exitCode !== 126 || !/security policy|execution privileges assigned/i.test(item.expectedPattern || ''));
  const partialForbidden = casesDoc.supplementalScenarios?.partialForbidden || [];
  const requiredPartial = ['mknod-character-device', 'mknod-block-device', 'getconf-page-size'];
  const missingPartial = requiredPartial.filter(id => !partialForbidden.some(item => item.id === id && item.expectedExitCode === 126));
  const transferred = ['bind', 'builtin', 'caller', 'compgen', 'complete', 'compopt', 'eval', 'fc', 'trap', 'ulimit', 'wait'];
  const incorrectlyBlockedActive = transferred.filter(name => {
    const scenario = casesDoc.cases.find(item => item.command.toLowerCase() === name);
    return !scenario || scenario.classification !== 'implemented' || scenario.expectedExitCode !== 0 || forbiddenEntries.some(item => item.command === name && item.scope === 'command');
  });
  const partialCommands = new Set(partialForbidden.map(item => String(item.command || item.input?.split(/\s+/)[0] || '').toLowerCase()));
  const registryHasMatcherScopes = ['command', 'all-arguments', 'subcommand', 'arguments', 'combination'].every(scope => commandSource.includes(`pattern.scope === '${scope}'`));
  const blockedCommandDefinitions = fullForbidden.every(name => new RegExp(`cD\\['${name}'\\]\\s*=\\s*\\{[^}]*s: CMD_STATUS\\.BLOCKED[^}]*e: r[a-z]{2}`).test(commandSource));
  const commandPolicyCentralized = commandSource.includes('const FORBIDDEN_PATTERNS = Object.freeze([') && commandSource.includes('const findForbiddenPattern =') && commandSource.includes('const forbiddenResult =');
  const centralPolicyValid = Boolean(forbiddenBlock) && forbiddenEntries.length === 6
    && fullForbidden.join(',') === 'chroot,lsns,unshare'
    && blockedCommandDefinitions
    && commandPolicyCentralized
    && !configModuleExists
    && !/BLOCKED_COMMANDS|shellRegisterBlocked/.test(commandSource)
    && registryHasMatcherScopes
    && missingPartial.length === 0
    && fullForbiddenCases.length === 0
    && incorrectlyBlockedActive.length === 0;
  const complete = sourceMissingCases.length === 0 && extraCases.length === 0 && casesDoc.cases.length === casesDoc.expectedRegistryCount && centralPolicyValid;
  outcomes.push(result('commands:source-catalog-case-coverage', complete ? 'PASS' : 'FAIL', complete ? `All ${sourceCommandNames.length} source commands have behavioural scenarios; the command catalogue owns three blocked parent commands and three restricted argument forms.` : `Command/policy coverage mismatch: ${sourceMissingCases.length} missing, ${extraCases.length} extra, ${fullForbiddenCases.length} invalid full-forbidden cases, ${missingPartial.length} missing partial scenarios, ${incorrectlyBlockedActive.length} active commands misclassified.`, { sourceCommandCount: sourceCommandNames.length, caseCount: casesDoc.cases.length, missingCases: sourceMissingCases, extraCases, fullForbidden, fullForbiddenCases, missingPartial, incorrectlyBlockedActive, registryHasMatcherScopes, centralPolicyValid }));

  const compactCatalog = /const cD = Object\.create\(null\)/.test(commandSource)
    && /const M = false/.test(commandSource)
    && !/cD\[[^\]]+\]\s*=\s*\{[^}]*\bcategory\s*:/.test(commandSource)
    && /entry\.m \?\? M/.test(commandSource)
    && !/registerForbiddenCommands/.test(commandSource)
    && !/category\s*:/.test(commandSource);
  outcomes.push(result('commands:compact-category-free-catalog', compactCatalog ? 'PASS' : 'FAIL',
    compactCatalog ? 'Static command definitions use compact keys, omit default mutation flags and carry no per-command category metadata.' : 'The command catalog still contains verbose category metadata, default mutation flags or config-owned forbidden registration.',
    { definitionCount: definitionNames.length, compactCatalog }));
  const commandHandlers = [...commandSource.matchAll(/\be:\s*(r[a-z]{2})\b/g)].map(match => match[1]);
  const shortHandlerContract = commandHandlers.length > 0 && commandHandlers.every(name => /^r[a-z]{2}$/.test(name))
    && !commandSource.includes('runshellCommand') && /cD\['help'\][\s\S]*?e:\s*rch\b/.test(commandSource)
    && ['false', 'true', 'tty', 'whoami'].every(name => new RegExp(`cD\\['${name}'\\]\\s*=\\s*\\{[^}]*\\bc:\\s*\\(\\)\\s*=>`).test(commandSource));
  outcomes.push(result('commands:three-letter-handlers-and-inline-short-callbacks', shortHandlerContract ? 'PASS' : 'FAIL',
    shortHandlerContract ? 'All command executor references use three-letter names, help uses rch, and simple commands use inline c callbacks.' : 'One or more command callbacks are still long-form or a trivial command still uses a separate executor.',
    { handlerReferenceCount: commandHandlers.length, uniqueHandlerCount: new Set(commandHandlers).size, shortHandlerContract }));

  const capabilities = JSON.parse(await fs.readFile(path.join(root, 'tests/02-automation/contracts/capabilities.json'), 'utf8'));
  const invalidCapabilities = capabilities.capabilities.filter(item => !item.name || !['required', 'optional'].includes(item.class) || !item.probe);
  const duplicateCapabilities = capabilities.capabilities.map(item => item.name).filter((name, index, all) => all.indexOf(name) !== index);
  outcomes.push(result('harness:capability-contract-schema', invalidCapabilities.length || duplicateCapabilities.length ? 'FAIL' : 'PASS', 'Capability matrix has unique names and valid required/optional classifications.', { invalid: invalidCapabilities, duplicates: duplicateCapabilities }));

  const docs = await fs.readdir(path.join(root, 'documents'));
  const helpOutputName = 'help -f output v.2.9.1.txt';
  const helpOutputPath = path.join(root, 'documents', helpOutputName);
  const helpOutput = await fs.readFile(helpOutputPath, 'utf8').catch(() => '');
  const docsValid = docs.length === 1 && docs[0] === helpOutputName
    && /apt <update\|install\|reinstall\|remove\|list\|inspect\|policy>/.test(helpOutput)
    && helpOutput.includes('pkg remove PACKAGE')
    && /Total entries:\s*\d+/.test(helpOutput);
  outcomes.push(result('documents:release-help-output', docsValid ? 'PASS' : 'FAIL', docsValid ? 'The requested complete help -f output is present in documents and contains the restored package-removal commands.' : 'The documents directory must contain exactly the requested help -f output file with apt/pkg remove entries.', { entries: docs, expected: helpOutputName, outputBytes: Buffer.byteLength(helpOutput, 'utf8') }));

  const oldEntrypointsPresent = await Promise.all(['scan.py', 'doctor.py', 'run.py'].map(name => fs.access(path.join(root, 'tests', name)).then(() => true).catch(() => false)));
  outcomes.push(result('harness:legacy-runners-removed', oldEntrypointsPresent.some(Boolean) ? 'FAIL' : 'PASS', oldEntrypointsPresent.some(Boolean) ? 'One or more legacy Python test entrypoints remain in the active tests/ tree.' : 'Legacy test runners are not present in the rebuilt active tests/ tree.'));

  const moduleFiles = [];
  async function collectModules(directory) {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      const target = path.join(directory, entry.name);
      if (entry.isDirectory()) await collectModules(target);
      else if (entry.isFile() && entry.name.endsWith('.mjs')) moduleFiles.push(target);
    }
  }
  await collectModules(path.join(root, 'tests'));
  const syntaxFailures = [];
  for (const modulePath of moduleFiles) {
    const check = spawnSync(process.execPath, ['--check', modulePath], { encoding: 'utf8', timeout: 15000 });
    if (check.status !== 0) syntaxFailures.push({ file: path.relative(root, modulePath), output: (check.stderr || check.stdout || '').trim().slice(-1000) });
  }
  outcomes.push(result('harness:module-syntax', syntaxFailures.length ? 'FAIL' : 'PASS', syntaxFailures.length ? `${syntaxFailures.length} test module(s) failed Node syntax validation.` : `${moduleFiles.length} test modules passed Node syntax validation.`, { failures: syntaxFailures }));

  const qualitySource = await fs.readFile(path.join(root, 'tests/01-code-quality/check.mjs'), 'utf8');
  const styleDiagnosticsRemoved = !/longLines|trailingWhitespace|missingFinalNewline|lineLengthThreshold|formattingWarning/i.test(qualitySource);
  outcomes.push(result('harness:style-warning-scan-absent', styleDiagnosticsRemoved ? 'PASS' : 'FAIL', styleDiagnosticsRemoved ? 'No line-length, whitespace or final-newline warning scanner is present in the code-quality checker.' : 'A removed style-warning scan has reappeared in the code-quality implementation.'));

  return outcomes;
}
