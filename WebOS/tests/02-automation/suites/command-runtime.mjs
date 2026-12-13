import fs from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { createMunitosRuntime, executeMunitosCommand } from '../../_shared/munitos-vm.mjs';
import { result, normalizeError } from '../../_shared/assertions.mjs';

const BLOCKED_FULL_COMMANDS = new Set(['chroot', 'lsns', 'unshare']);
const ROOT_COMMANDS = new Set(['chfn', 'chgrp', 'chmod', 'chown', 'chpasswd', 'passwd', 'mount', 'umount', 'setpriv', 'pkg', 'setfacl']);
const JOB_COMMANDS = new Set(['bg', 'fg', 'jobs', 'disown', 'kill', 'killall', 'pidof', 'renice']);

async function createFixtures(filesystem) {
  filesystem.mkdirp('/home/munitos/qa');
  for (const [target, content] of Object.entries({
    '/home/munitos/qa/a.txt': 'alpha\nbeta\nbeta\ngamma\n',
    '/home/munitos/qa/b.txt': 'alpha\nbeta\ndelta\n',
    '/home/munitos/qa/c.txt': 'alpha\nbeta\nbeta\ngamma\n',
    '/home/munitos/qa/sort-a.txt': 'a\nb\nc\n',
    '/home/munitos/qa/sort-b.txt': 'b\nc\nd\n',
    '/home/munitos/qa/data.csv': 'name,age\nAda,20\nBob,30\n',
    '/home/munitos/qa/long.txt': 'alpha beta gamma delta epsilon zeta eta theta\n',
    '/home/munitos/qa/gzip.txt': 'gzip sample\n',
    '/home/munitos/qa/mv.txt': 'move me\n',
    '/home/munitos/qa/rm.txt': 'remove me\n',
    '/home/munitos/qa/shred.txt': 'secret test bytes\n',
    '/home/munitos/qa/unlink.txt': 'unlink me\n',
    '/home/munitos/qa/tee.txt': 'old\n',
    '/home/munitos/qa/words.txt': 'alpha beta\n',
    '/home/munitos/qa/unsorted.txt': 'gamma\nalpha\nbeta\n',
    '/home/munitos/qa/script.sh': 'echo script-run\n',
    '/home/munitos/qa/scripts/01-qa.sh': 'echo run-parts-ok\n'
  })) {
    const parent = target.slice(0, target.lastIndexOf('/'));
    filesystem.mkdirp(parent);
    filesystem.create(target, content, { replace: true });
  }
  filesystem.create('/home/munitos/qa/sample.gz', new Uint8Array(gzipSync(Buffer.from('alpha\nbeta\n'))), { replace: true });
  filesystem.mkdirp('/home/munitos/qa/emptydir');
}

function outputText(value) {
  return String(value ?? '')
    .replace(/<span\b[^>]*>/gi, '')
    .replace(/<\/span>/gi, '')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function regexFor(source) {
  try { return new RegExp(String(source), 'i'); }
  catch { return null; }
}

export async function runAllCommandRuntimeTests(root) {
  const outcomes = [];
  const caseDocument = JSON.parse(await fs.readFile(path.join(root, 'tests/02-automation/scenarios/command-cases.json'), 'utf8'));
  const cases = new Map(caseDocument.cases.map(item => [item.command, item]));
  let runtime;
  try {
    runtime = await createMunitosRuntime(root);
    const internal = runtime.internalApi.commands;
    const filesystem = internal.filesystem;
    const fullHelpBaseline = JSON.parse(await fs.readFile(path.join(root, 'tests/02-automation/contracts/help-f-baseline.json'), 'utf8'));
    const fullHelpCurrent = await executeMunitosCommand(runtime, 'help -f', { timeoutMs: 60000 });
    const fullHelpBytes = Buffer.byteLength(String(fullHelpCurrent.output ?? ''), 'utf8');
    const fullHelpHash = (await import('node:crypto')).createHash('sha256').update(String(fullHelpCurrent.output ?? ''), 'utf8').digest('hex');
    const fullHelpIdentical = fullHelpCurrent.exitCode === fullHelpBaseline.exitCode
      && String(fullHelpCurrent.output ?? '') === fullHelpBaseline.output
      && fullHelpBytes === fullHelpBaseline.outputBytes
      && fullHelpHash === fullHelpBaseline.sha256;
    outcomes.push(result('commands:help-f-output-byte-identical', fullHelpIdentical ? 'PASS' : 'FAIL',
      fullHelpIdentical ? 'help -f exactly matches the checked-in MUNITOS 2.9.1 command-catalogue baseline.' : 'The live help -f output differs from the checked-in MUNITOS 2.9.1 command-catalogue baseline.',
      { expectedExitCode: fullHelpBaseline.exitCode, actualExitCode: fullHelpCurrent.exitCode, expectedBytes: fullHelpBaseline.outputBytes, actualBytes: fullHelpBytes, expectedSha256: fullHelpBaseline.sha256, actualSha256: fullHelpHash }));
    const registered = runtime.publicApi.commands.list().map(item => item.name).sort();
    const specified = [...cases.keys()].sort();
    const missingCases = registered.filter(name => !cases.has(name));
    const extraCases = specified.filter(name => !registered.includes(name));
    try {
      const protectedPath = '/home/munitos/qa-content-access.bin';
      runtime.publicApi.filesystem.createFile(protectedPath, new Uint8Array([0, 255, 12, 128]), { mode: 0 });
      const flagResult = await executeMunitosCommand(runtime, `chattr +i ${protectedPath}`, { root: true, timeoutMs: 15000 });
      const firstRead = Array.from(runtime.publicApi.filesystem.readBytes(protectedPath));
      runtime.publicApi.filesystem.writeBytes(protectedPath, new Uint8Array([1, 2, 254, 255]));
      const secondRead = Array.from(runtime.publicApi.filesystem.readBytes(protectedPath));
      const stat = runtime.publicApi.filesystem.stat(protectedPath);
      const contentFlagsAbsent = !Object.hasOwn(stat.permissions || {}, 'read') && !Object.hasOwn(stat.permissions || {}, 'write');
      const unrestrictedContent = flagResult.exitCode === 0 && firstRead.join(',') === '0,255,12,128'
        && secondRead.join(',') === '1,2,254,255' && contentFlagsAbsent;
      outcomes.push(result('filesystem:all-user-file-content-readable-and-editable', unrestrictedContent ? 'PASS' : 'FAIL',
        unrestrictedContent ? 'A zero-mode immutable binary file remains readable and writable through VFS operations without Read/Write permission flags.' : 'File operations or the no-content-flag contract failed.',
        { flagExitCode: flagResult.exitCode, firstRead, secondRead, contentFlagsAbsent, permissions: stat.permissions }));
    } catch (error) {
      outcomes.push(result('filesystem:all-user-file-content-readable-and-editable', 'FAIL', 'Universal file-content access regression could not complete.', { error: String(error?.stack || error) }));
    }

    outcomes.push(result(
      'commands:live-registry-complete',
      registered.length === specified.length && missingCases.length === 0 && extraCases.length === 0 ? 'PASS' : 'FAIL',
      `${registered.length} command(s) were discovered from MUNITOSCoreAPI.commands.list(); ${missingCases.length} missing case(s), ${extraCases.length} stale case(s).`,
      { registeredCount: registered.length, caseCount: specified.length, missingCases, extraCases }
    ));

    const helpResult = await executeMunitosCommand(runtime, 'help', { timeoutMs: 15000 });
    const help = outputText(helpResult.output);
    const missingFromHelp = registered.filter(name => !new RegExp(`(?:^|[^a-z0-9_-])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|[^a-z0-9_-])`, 'im').test(help));
    outcomes.push(result(
      'commands:help-live-parity',
      missingFromHelp.length === 0 ? 'PASS' : 'FAIL',
      missingFromHelp.length ? `${missingFromHelp.length} live commands are missing from help.` : `help lists all ${registered.length} commands discovered from the live registry.`,
      { missingFromHelp, helpExitCode: helpResult.exitCode }
    ));

    const perCommand = [];
    for (const name of registered) {
      const scenario = cases.get(name);
      if (!scenario) continue;
      try {
        await runtime.reset();
        await createFixtures(filesystem);

        let job = null;
        if (JOB_COMMANDS.has(name)) {
          job = internal.createJob('qa-demo-job');
          if (['bg', 'fg'].includes(name)) internal.setJobState(job, 'STOPPED');
        }
        if (name === 'history') await executeMunitosCommand(runtime, 'echo QA_HISTORY_ENTRY');
        if (name === 'popd') await executeMunitosCommand(runtime, 'pushd /home/munitos/qa');
        if (name === 'unalias') await executeMunitosCommand(runtime, 'alias qa_alias=echo');
        if (name === 'getopts') internal.session.positional = ['-a', '-b', 'QA'];
        if (name === 'shift') internal.session.positional = ['one', 'two'];
        if (name === 'umount') await executeMunitosCommand(runtime, 'mount /dev/qa /mnt/qa qa-fs rw', { root: true });
        if (name === 'login') {
          await executeMunitosCommand(runtime, 'logout');
        }
        if (name === 'readlink') await executeMunitosCommand(runtime, 'ln -s /home/munitos/qa/a.txt /home/munitos/qa/link.txt');
        if (name === 'xargs') internal.session.variables.set('__XARGS_INPUT', ['alpha', 'beta']);

        const input = scenario.input.replaceAll('{{pid}}', String(job?.pid ?? 0));
        const flowInputs = name === 'passwd'
          ? ['MUNITOS', 'MUNITOS-QA-Admin-2026!', 'MUNITOS-QA-Admin-2026!']
          : ['sudo', 'login'].includes(name) ? ['MUNITOS'] : [];
        const execution = await executeMunitosCommand(runtime, input, {
          root: scenario.privilege === 'root' || ROOT_COMMANDS.has(name),
          dispatch: name === 'killall' ? 'registry' : undefined,
          flowInputs,
          timeoutMs: scenario.timeoutMs
        });
        const text = outputText(execution.output).trim();
        const pattern = regexFor(scenario.expectedPattern);
        const reasons = [];
        if (execution.exitCode !== scenario.expectedExitCode) reasons.push(`exit=${execution.exitCode}; expected=${scenario.expectedExitCode}`);
        const intentionalSilence = scenario.allowEmptyOutput === true && text.length === 0;
        if ((!pattern || !pattern.test(text)) && !intentionalSilence) reasons.push(`output did not match /${scenario.expectedPattern}/i`);
        if (!text && !intentionalSilence) reasons.push('command returned no observable output');
                                                                                 
                                                                                       
        if (name !== 'tree' && /[┌└│㉿]/u.test(text)) reasons.push('non-standard box-drawing prompt or decorative frame detected');
        if (/[A-Za-z]:\\/.test(text)) reasons.push('Windows drive-letter path leaked into POSIX command output');
        if (name === 'pwd' && !/^\/[^\r\n]*/.test(text.trim())) reasons.push('pwd did not print a POSIX absolute path');
        if (/command execution failed|Error executing command\.|QA_(?:COMMAND|TERMINAL|ROOT)_/i.test(text)) reasons.push('unexpected harness/runtime failure text detected');
        if (BLOCKED_FULL_COMMANDS.has(name) && (execution.exitCode !== 126
          || !text.includes(`${name}: operation is restricted by the MUNITOS security policy.`)
          || !text.includes('The requested operation is outside the execution privileges assigned to MUNITOS-managed commands.')))
          reasons.push('shared MUNITOS security-policy response or exit code 126 did not match');
        if (name === 'mknod') {
          const node = filesystem.inspect('/home/munitos/qa/managed.pipe', { follow: false });
          if (!node || !['fifo', 'pipe'].includes(String(node.kind || node.type || '').toLowerCase())) reasons.push(`mknod did not create a FIFO VFS node: ${JSON.stringify(node?.kind || node?.type || null)}`);
        }
        if (name === 'bind' && internal.terminalKeymap.resolve('F2') !== 'clear') reasons.push('bind did not update the Core-owned Terminal keymap');
        if (name === 'getopts' && internal.session.variables.get('QA') !== 'a') reasons.push(`getopts did not set the requested option variable: ${String(internal.session.variables.get('QA'))}`);
        if (name === 'shopt' && internal.session.shellOptions.get('dotglob') !== true) reasons.push('shopt -s dotglob did not update the shell option state');
        if (name === 'cmp' && text) reasons.push('cmp printed output for identical files; POSIX cmp should be silent when files match');
        if (name === 'complete') {
          const completed = runtime.internalApi.ui.runtime.autocompleteInput('pkg ins');
          if (completed !== 'pkg install ') reasons.push(`Tab completion did not resolve the registered pkg candidate: ${String(completed)}`);
        }
        if (name === 'mount' && !internal.session.mounts.has('/mnt/qa')) reasons.push('mount registry was not updated');
        if (name === 'umount' && internal.session.mounts.has('/mnt/qa')) reasons.push('mount registry still contains the unmounted target');
        if (name === 'cpio') {
          const list = await executeMunitosCommand(runtime, 'cpio -t /home/munitos/qa/archive.cpio');
          if (!outputText(list.output).includes('home/munitos/qa/a.txt')) reasons.push('cpio archive listing did not contain the source member');
          await executeMunitosCommand(runtime, 'rm -f /home/munitos/qa/a.txt');
          const extracted = await executeMunitosCommand(runtime, 'cpio -i /home/munitos/qa/archive.cpio');
          if (extracted.exitCode !== 0 || filesystem.fromBytes(filesystem.content('/home/munitos/qa/a.txt')) !== 'alpha\nbeta\nbeta\ngamma\n') reasons.push('cpio create/list/extract round-trip failed');
          filesystem.create('/home/munitos/qa/traversal.cpio', JSON.stringify({ format: 'MUNITOS-CPIO-1', entries: [{ name: '../../etc/munitos-qa-traversal', content: 'must-not-escape' }] }), { replace: true });
          const traversal = await executeMunitosCommand(runtime, 'cpio -i /home/munitos/qa/traversal.cpio');
          if (traversal.exitCode === 0 || filesystem.existsExact('/etc/munitos-qa-traversal')) reasons.push('cpio accepted an archive path traversal member');
        }
        if (name === 'tar') {
          const list = await executeMunitosCommand(runtime, 'tar -t -f /home/munitos/qa/archive.tar');
          if (!outputText(list.output).includes('a.txt')) reasons.push('tar archive listing did not contain the source member');
          await executeMunitosCommand(runtime, 'rm -f /home/munitos/qa/a.txt');
          const extracted = await executeMunitosCommand(runtime, 'tar -x -f /home/munitos/qa/archive.tar');
          if (extracted.exitCode !== 0 || filesystem.fromBytes(filesystem.content('/home/munitos/qa/a.txt')) !== 'alpha\nbeta\nbeta\ngamma\n') reasons.push('tar create/list/extract round-trip failed');
        }
        if (name === 'setfacl') {
          const priorUser = runtime.publicApi.session.current()?.user || 'munitos';
          const elevated = await runtime.publicApi.session.switchUser('root', { password: 'MUNITOS' });
          let snapshot = null;
          try { if (elevated) snapshot = JSON.parse(await runtime.sandbox.MUNITOSFileSystemAPI.snapshot()); }
          finally { if (elevated) await runtime.publicApi.session.switchUser(priorUser, { password: 'MUNITOS' }); }
          let aclNode = snapshot?.root;
          for (const segment of ['home', 'munitos', 'qa', 'a.txt']) aclNode = aclNode?.children?.[segment];
          const acl = aclNode?.acl || {};
          if (!aclNode || !Object.entries(acl).some(([key, value]) => /^user:\d+$/.test(key) && Number(value) === 7)) reasons.push(`setfacl did not persist the expected UID-based rwx ACL entry: ${JSON.stringify(acl)}`);
        }
        perCommand.push({
          id: `command:${name}`,
          status: reasons.length ? 'FAIL' : 'PASS',
          summary: reasons.length ? `${name} failed its execution contract.` : `${name} executed with exit ${execution.exitCode}; ${scenario.classification}.`,
          command: name,
          input,
          exitCode: execution.exitCode,
          expectedExitCode: scenario.expectedExitCode,
          classification: scenario.classification,
          output: text.slice(0, 1400),
          reasons
        });
      } catch (error) {
        perCommand.push({
          id: `command:${name}`, status: 'FAIL', summary: `${name} threw during its test scenario.`,
          command: name, input: scenario.input, reasons: [normalizeError(error).message], error: normalizeError(error)
        });
      }
    }
    outcomes.push(...perCommand.map(item => result(item.id, item.status, item.summary, { command: item.command, input: item.input, exitCode: item.exitCode, expectedExitCode: item.expectedExitCode, classification: item.classification, output: item.output, reasons: item.reasons, error: item.error })));

    const passed = perCommand.filter(item => item.status === 'PASS').length;
    const failed = perCommand.filter(item => item.status !== 'PASS');
    const testedCapabilityBoundaries = perCommand.filter(item => BLOCKED_FULL_COMMANDS.has(item.command) && item.status === 'PASS').map(item => item.command);
    outcomes.push(result(
      'commands:all-registered-executed',
      perCommand.length === registered.length && failed.length === 0 ? 'PASS' : 'FAIL',
      `${passed}/${registered.length} dynamically registered commands executed and matched their contracts; ${testedCapabilityBoundaries.length} fully Forbidden commands were invoked and verified through the common policy handler.`,
      { discovered: registered.length, executed: perCommand.length, passed, failed: failed.map(item => ({ command: item.command, reasons: item.reasons })), fullyForbiddenCommands: testedCapabilityBoundaries }
    ));

                                                                                                 
    const policyCases = [
      ['chroot', []], ['lsns', []], ['unshare', ['--user']],
      ['mknod', ['/home/munitos/qa/char', 'c', '1', '1']],
      ['mknod', ['/home/munitos/qa/block', 'b', '1', '1']],
      ['getconf', ['PAGE_SIZE']]
    ];
    const policyFailures = [];
    for (const [command, args] of policyCases) {
      const denied = await internal.shellExecute(command, args, internal);
      const expectedLines = [
        `${command}: operation is restricted by the MUNITOS security policy.`,
        'The requested operation is outside the execution privileges assigned to MUNITOS-managed commands.'
      ];
      const actualLines = (denied.stdout || []).map(line => ({ text: line.text, cls: line.cls }));
      if (denied.exitCode !== 126 || actualLines.length !== 2
        || actualLines[0]?.text !== expectedLines[0] || actualLines[0]?.cls !== 'yellow-dark'
        || actualLines[1]?.text !== expectedLines[1] || actualLines[1]?.cls !== 'muted'
        || /Unavailable|not exposed by browser|Stack Trace/i.test(actualLines.map(line => line.text).join('\n')))
        policyFailures.push({ command, args, exitCode: denied.exitCode, lines: actualLines });
    }
    outcomes.push(result('commands:central-forbidden-policy', policyFailures.length ? 'FAIL' : 'PASS',
      policyFailures.length ? 'One or more fully or partially Forbidden patterns did not use the exact common two-line policy response.' : 'All three fully Forbidden commands and all three partial patterns return exit 126, exact text, and the required yellow-dark/muted classes.',
      { checked: policyCases.map(([command, args]) => ({ command, args })), failures: policyFailures }));

                                                                                                         
    await runtime.reset();
    const builtinPwd = await executeMunitosCommand(runtime, 'builtin pwd');
    const builtinRecursive = await executeMunitosCommand(runtime, 'builtin builtin pwd');
    const builtinPass = builtinPwd.exitCode === 0 && outputText(builtinPwd.output).trim() === '/home/munitos'
      && builtinRecursive.exitCode !== 0 && /recursive dispatch is not permitted/i.test(outputText(builtinRecursive.output));
    outcomes.push(result('commands:builtin-managed-execution', builtinPass ? 'PASS' : 'FAIL',
      'builtin executes the registered shell command through the Core dispatcher and rejects recursive builtin invocation.',
      { pwdExitCode: builtinPwd.exitCode, pwdOutput: outputText(builtinPwd.output), recursiveExitCode: builtinRecursive.exitCode, recursiveOutput: outputText(builtinRecursive.output) }));

                                                                                   
    await runtime.reset();
    const builtinQuoted = await executeMunitosCommand(runtime, `builtin echo "O'Brien"`);
    const builtinQuotedOutput = outputText(builtinQuoted.output).replace(/&#39;/g, "'");
    const directBuiltinArgs = ["O'Brien", 'say "hello"', `both 'single' and "double"`, 'semi;colon', 'two words', 'back\\slash', ''];
    const directBuiltin = await runtime.internalApi.commands.executeBuiltinCommand('echo', directBuiltinArgs, runtime.internalApi.commands, null);
    const directBuiltinOutput = directBuiltin?.stdout?.map(line => line.text).join('\n') ?? '';
    const builtinQuotingPass = builtinQuoted.exitCode === 0
      && builtinQuotedOutput.trim() === "O'Brien"
      && directBuiltin?.exitCode === 0
      && directBuiltinOutput === directBuiltinArgs.join(' ');
    outcomes.push(result('commands:builtin-argv-preserves-quotes-and-metacharacters', builtinQuotingPass ? 'PASS' : 'FAIL',
      'builtin preserves apostrophes, double quotes, mixed quotes, whitespace, semicolons, backslashes and empty arguments without re-parsing argv as shell text.',
      { quotedExitCode: builtinQuoted.exitCode, quotedOutput: builtinQuotedOutput, directExitCode: directBuiltin?.exitCode ?? null, directOutput: directBuiltinOutput, expectedDirectOutput: directBuiltinArgs.join(' ') }));

                                                                       
    await runtime.reset();
    const evalExecution = await executeMunitosCommand(runtime, 'eval "pwd; echo EVAL_CHAIN_OK"');
    const recursiveInput = 'eval eval eval eval eval eval eval eval eval echo DEPTH';
    const evalRecursion = await executeMunitosCommand(runtime, recursiveInput);
    const evalPass = evalExecution.exitCode === 0 && /\/home\/munitos[\s\S]*EVAL_CHAIN_OK/.test(outputText(evalExecution.output))
      && evalRecursion.exitCode !== 0 && /depth limit/i.test(outputText(evalRecursion.output));
    outcomes.push(result('commands:eval-managed-parser', evalPass ? 'PASS' : 'FAIL',
      'eval executes parser command chains and enforces the Core-managed recursion depth limit.',
      { exitCode: evalExecution.exitCode, output: outputText(evalExecution.output), recursionExitCode: evalRecursion.exitCode, recursionOutput: outputText(evalRecursion.output) }));

                                                                                        
    await runtime.reset();
    for (let index = 1; index <= 12; index++) await executeMunitosCommand(runtime, `echo FC_ENTRY_${String(index).padStart(2, '0')}`);
    const historyReplay = await executeMunitosCommand(runtime, 'fc -s 12');
    const fcLoop = await executeMunitosCommand(runtime, 'fc -s 13');
    const fcPass = historyReplay.exitCode === 0 && /FC_ENTRY_12/.test(outputText(historyReplay.output))
      && fcLoop.exitCode !== 0 && /recursive history re-execution is not permitted/i.test(outputText(fcLoop.output));
    outcomes.push(result('commands:history-reexecution', fcPass ? 'PASS' : 'FAIL',
      'fc -s 12 replays the selected Core history entry; recursive fc history targets are rejected.',
      { replayExitCode: historyReplay.exitCode, replayOutput: outputText(historyReplay.output), loopExitCode: fcLoop.exitCode, loopOutput: outputText(fcLoop.output) }));

                                                                                            
    await runtime.reset();
    const internalJobApi = runtime.internalApi.commands;
    const waitJob = internalJobApi.createJob('qa-wait-target');
    const waitPromise = executeMunitosCommand(runtime, `wait ${waitJob.id}`, { timeoutMs: 10000 });
    setTimeout(() => internalJobApi.setJobState(waitJob, 'DONE', 7), 30);
    const waited = await waitPromise;
    const waitFirstA = internalJobApi.createJob('qa-wait-first-a');
    const waitFirstB = internalJobApi.createJob('qa-wait-first-b');
    const waitFirstPromise = executeMunitosCommand(runtime, 'wait -n', { timeoutMs: 10000 });
    setTimeout(() => internalJobApi.setJobState(waitFirstB, 'DONE', 8), 20);
    setTimeout(() => internalJobApi.setJobState(waitFirstA, 'DONE', 0), 50);
    const waitedFirst = await waitFirstPromise;
    const waitPass = waited.exitCode === 7 && /exit 7/.test(outputText(waited.output))
      && waitedFirst.exitCode === 8 && outputText(waitedFirst.output).includes(String(waitFirstB.id));
    outcomes.push(result('commands:managed-job-wait', waitPass ? 'PASS' : 'FAIL',
      'wait JOB_ID and wait -n await Core-managed Jobs without blocking the Event Loop and return the actual selected status.',
      { waitExitCode: waited.exitCode, waitOutput: outputText(waited.output), waitNExitCode: waitedFirst.exitCode, waitNOutput: outputText(waitedFirst.output), expectedWaitNJob: waitFirstB.id }));

                                                                                             
    await runtime.reset();
    const eventFs = runtime.internalApi.commands.filesystem;
    await createFixtures(eventFs);
    const eventChecks = [];
    const eventCommands = [
      ['ERR', "trap 'touch /home/munitos/qa/event-err' ERR", async () => { await executeMunitosCommand(runtime, 'false'); }],
      ['INT', "trap 'touch /home/munitos/qa/event-int' INT", async () => { await runtime.internalApi.commands.managedEvents.dispatch('INT'); }],
      ['TERM', "trap 'touch /home/munitos/qa/event-term' TERM", async () => { const job = runtime.internalApi.commands.createJob('qa-term'); runtime.internalApi.commands.terminateJob(job); await new Promise(resolve => setTimeout(resolve, 25)); }],
      ['HUP', "trap 'touch /home/munitos/qa/event-hup' HUP", async () => { runtime.sandbox.dispatchEvent({ type: 'beforeunload' }); await new Promise(resolve => setTimeout(resolve, 25)); }]
    ];
    for (const [event, registration, dispatch] of eventCommands) {
      await executeMunitosCommand(runtime, registration);
      await dispatch();
      const exists = Boolean(eventFs.inspect(`/home/munitos/qa/event-${event.toLowerCase()}`));
      eventChecks.push({ event, exists });
    }
    const eventList = await executeMunitosCommand(runtime, 'trap -p');
    const eventPass = eventChecks.every(item => item.exists) && ['ERR', 'INT', 'TERM', 'HUP'].every(event => outputText(eventList.output).includes(event));
    outcomes.push(result('commands:managed-event-dispatch', eventPass ? 'PASS' : 'FAIL',
      'ERR, INT, TERM and HUP handlers are registered and dispatched by Core parser, cancellation, job termination and page lifecycle hooks.',
      { events: eventChecks, handlerList: outputText(eventList.output) }));

                                                                     
    const exitRuntime = await createMunitosRuntime(root);
    try {
      const exitFile = '/home/munitos/exit-trap-ran';
      await executeMunitosCommand(exitRuntime, `trap 'touch ${exitFile}' EXIT`);
      await exitRuntime.publicApi.lifecycle.shutdown();
      const exitTrapRan = Boolean(exitRuntime.internalApi.commands.filesystem.inspect(exitFile));
      outcomes.push(result('commands:managed-exit-event', exitTrapRan ? 'PASS' : 'FAIL',
        'EXIT handler executes during the actual Core lifecycle shutdown.', { exitTrapRan, path: exitFile }));
    } finally { try { await exitRuntime.close(); } catch { } }

                                                                                                                           
    await runtime.reset();
    const keyApi = runtime.internalApi.commands;
                                                                                                     
    for (const command of keyApi.commandList())
      for (const alias of command.aliases || []) if (!keyApi.session.aliases.has(alias)) keyApi.session.aliases.set(alias, command.name);
    const uiRuntime = runtime.internalApi.ui.runtime;
    await createFixtures(runtime.internalApi.commands.filesystem);
    await executeMunitosCommand(runtime, 'bind F2 clear');
    const f2Action = uiRuntime.getKeyAction({ key: 'F2' });
    await executeMunitosCommand(runtime, 'complete -W "install remove list" pkg');
    const tabAction = uiRuntime.getKeyAction({ key: 'Tab' });
    const tabCompletion = uiRuntime.autocompleteInput('apt ins');
    await executeMunitosCommand(runtime, 'compopt -o nospace pkg');
    const nospaceCompletion = uiRuntime.autocompleteInput('pkg ins');
    await executeMunitosCommand(runtime, 'compopt -o filenames pkg');
    const fileCompletion = uiRuntime.autocompleteInput('pkg /home/munitos/qa/a');
    const keymapPass = f2Action === 'clear' && tabAction === 'autocomplete'
      && tabCompletion === 'apt install ' && nospaceCompletion === 'pkg install'
      && fileCompletion === 'pkg /home/munitos/qa/a.txt';
    const uiSource = await fs.readFile(path.join(root, 'assets/js/system/ui.js'), 'utf8');
    const terminalDelegatesToCore = /runtime\.getKeyAction\(event\)/.test(uiSource) && /case 'autocomplete':[\s\S]*?safeCall\(autocomplete\)/.test(uiSource);
    outcomes.push(result('commands:terminal-keymap-and-tab-completion', keymapPass && terminalDelegatesToCore ? 'PASS' : 'FAIL',
      'The bound F2 action and Tab action are resolved by Core; registered subcommands, alias apt and VFS filenames are completed by the live autocomplete engine.',
      { f2Action, tabAction, tabCompletion, nospaceCompletion, fileCompletion, terminalDelegatesToCore }));

                                                                              
    const aliasScenarios = caseDocument.supplementalScenarios?.aliasParity || [];
    const aliasParityFailures = [];
    for (const scenario of aliasScenarios) {
      const args = scenario.args || [];
      const suffix = [scenario.subcommand, ...args].join(' ').trim();
                                                                                         
                                                                                 
      const apt = await executeMunitosCommand(runtime, `apt ${suffix}`, { root: scenario.root === true, timeoutMs: 30000 });
      const pkg = await executeMunitosCommand(runtime, `pkg ${suffix}`, { root: scenario.root === true, timeoutMs: 30000 });
      const normalize = (value, invokedName) => outputText(value)
        .replace(/Last update: .*/g, 'Last update: <timestamp>')
        .replace(invokedName === 'apt' ? /\bapt(?=[: ])/g : /\bpkg(?=[: ])/g, '<package-command>');
      const aptOutput = normalize(apt.output, 'apt');
      const pkgOutput = normalize(pkg.output, 'pkg');
      if (apt.exitCode !== pkg.exitCode || aptOutput !== pkgOutput)
        aliasParityFailures.push({ subcommand: scenario.subcommand, args, aptExitCode: apt.exitCode, pkgExitCode: pkg.exitCode, apt: aptOutput, pkg: pkgOutput });
    }
    const aptResolved = keyApi.resolveCommand('apt')?.name === 'pkg';
    outcomes.push(result('commands:apt-pkg-subcommand-parity', aliasParityFailures.length || !aptResolved ? 'FAIL' : 'PASS',
      aliasParityFailures.length || !aptResolved ? 'apt did not preserve the exact Core pkg command contract for every tested subcommand.' : 'apt and pkg resolve to the same Core command and match exit status and output across all seven Package Manager subcommands.',
      { aptResolved, checkedSubcommands: aliasScenarios.map(item => item.subcommand), failures: aliasParityFailures }));

                                                                                             
    await runtime.reset();
    const killAllSentinel = await executeMunitosCommand(runtime, 'killall');
    const sentinelText = outputText(killAllSentinel.output);
    outcomes.push(result('commands:killall-terminal-cancel-sentinel', /All managed operations stopped/i.test(sentinelText) ? 'PASS' : 'FAIL', 'The real terminal submission path retains its killall operation-cancellation behavior.', { output: sentinelText }));

                                                                                                       
    return outcomes;
  } catch (error) {
    outcomes.push(result('commands:runtime-suite-unexpected-error', 'FAIL', 'The live command execution suite terminated unexpectedly.', { error: normalizeError(error) }));
    return outcomes;
  } finally {
    try { await runtime?.close(); } catch { }
  }
}
