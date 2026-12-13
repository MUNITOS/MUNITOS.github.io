import { createMunitosRuntime, executeMunitosCommand } from '../../_shared/munitos-vm.mjs';
import { result, normalizeError } from '../../_shared/assertions.mjs';

const strip = value => String(value ?? '')
  .replace(/<[^>]*>/g, '')
  .replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/&#39;/g, "'");
const exactOutput = (execution, expected) => execution.exitCode === 0 && strip(execution.output).trim() === expected;

export async function runCommandSemanticsTests(root) {
  const outcomes = [];
  const add = (id, passed, summary, details = {}) => outcomes.push(result(id, passed ? 'PASS' : 'FAIL', summary, details));
  let runtime;
  try {
    runtime = await createMunitosRuntime(root);
    const filesystem = runtime.internalApi.commands.filesystem;
    filesystem.mkdirp('/home/munitos/qa');
    filesystem.mkdirp('/home/munitos/qa/nested');
    filesystem.create('/home/munitos/qa/nested/probe.txt', 'alpha\nbeta\n', { replace: true });
    filesystem.create('/home/munitos/qa/abc.bin', 'abc', { replace: true });
    filesystem.create('/home/munitos/qa/empty.bin', '', { replace: true });

                                                                                     
    runtime.sandbox.navigator.platform = 'Linux x86_64';
    runtime.sandbox.navigator.userAgent = 'QA Linux x86_64';
    runtime.sandbox.navigator.userAgentData = {
      platform: 'Linux',
      async getHighEntropyValues() { return { architecture: 'x86', bitness: '64', model: '' }; }
    };
    const hintedArch = await executeMunitosCommand(runtime, 'arch');
    add('command-semantics:arch-high-entropy', exactOutput(hintedArch, 'x86_64'),
      'arch maps Chromium x86 + 64-bit hints to the conventional x86_64 machine name.',
      { exitCode: hintedArch.exitCode, output: strip(hintedArch.output) });

    runtime.sandbox.navigator.userAgentData = undefined;
    runtime.sandbox.navigator.platform = 'Linux aarch64';
    runtime.sandbox.navigator.userAgent = 'QA Linux arm64';
    const fallbackArch = await executeMunitosCommand(runtime, 'arch');
    add('command-semantics:arch-explicit-fallback', exactOutput(fallbackArch, 'aarch64'),
      'arch falls back to explicit ARM64 platform/User-Agent tokens when UA-CH is unavailable.',
      { exitCode: fallbackArch.exitCode, output: strip(fallbackArch.output) });

    runtime.sandbox.navigator.platform = 'Win32';
    runtime.sandbox.navigator.userAgent = 'Generic privacy-reduced browser';
    const unknownArch = await executeMunitosCommand(runtime, 'arch');
    add('command-semantics:arch-no-fabricated-value', exactOutput(unknownArch, 'Unknown'),
      'arch preserves Unknown when the browser exposes no trustworthy architecture token.',
      { exitCode: unknownArch.exitCode, output: strip(unknownArch.output) });

    runtime.sandbox.navigator.platform = 'Win32';
    runtime.sandbox.navigator.userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) QA Browser';
    const windowsArch = await executeMunitosCommand(runtime, 'arch');
    add('command-semantics:arch-windows-x64-fallback', exactOutput(windowsArch, 'x86_64'),
      'arch recognizes the explicit Win64/x64 token pair without relying on the ambiguous Win32 platform label.',
      { exitCode: windowsArch.exitCode, output: strip(windowsArch.output) });

                                                                                                    
    const bareBasename = await executeMunitosCommand(runtime, 'basename filename');
    const pathBasename = await executeMunitosCommand(runtime, 'basename /home/munitos/qa/nested/probe.txt .txt');
    const multipleBasename = await executeMunitosCommand(runtime, 'basename -a /one/alpha.txt /two/beta.txt');
    const suffixBasename = await executeMunitosCommand(runtime, 'basename -s .txt alpha.txt beta.txt');
    const rootBasename = await executeMunitosCommand(runtime, 'basename /');
    add('command-semantics:basename-bare-name', exactOutput(bareBasename, 'filename'),
      'basename returns an unchanged bare filename when no directory or suffix needs removal.',
      { output: strip(bareBasename.output) });
    add('command-semantics:basename-path-suffix', exactOutput(pathBasename, 'probe'),
      'basename removes the directory prefix and only the explicitly supplied trailing suffix.',
      { output: strip(pathBasename.output) });
    add('command-semantics:basename-multiple', multipleBasename.exitCode === 0 && strip(multipleBasename.output).trim() === 'alpha.txt\nbeta.txt',
      'basename -a processes each operand independently.', { output: strip(multipleBasename.output) });
    add('command-semantics:basename-suffix-option', suffixBasename.exitCode === 0 && strip(suffixBasename.output).trim() === 'alpha\nbeta',
      'basename -s strips the suffix from each supplied operand.', { output: strip(suffixBasename.output) });
    add('command-semantics:basename-root', exactOutput(rootBasename, '/'),
      'basename preserves the filesystem root operand.', { output: strip(rootBasename.output) });

                                                                                                            
    const directoryCat = await executeMunitosCommand(runtime, 'cat /home/munitos/qa/nested');
    const fileCat = await executeMunitosCommand(runtime, 'cat /home/munitos/qa/nested/probe.txt');
    filesystem.create('/home/munitos/qa/nested/intentional-blank-lines.txt', 'alpha\n\nbeta\n', { replace: true });
    const blankLineCat = await executeMunitosCommand(runtime, 'cat /home/munitos/qa/nested/intentional-blank-lines.txt');
    add('command-semantics:cat-directory-diagnostic', directoryCat.exitCode === 1 && /cat: \/home\/munitos\/qa\/nested: Is a directory/.test(strip(directoryCat.output)) && !/command execution failed|EISDIR/.test(strip(directoryCat.output)),
      'cat reports a directory with a standard Is a directory diagnostic and non-zero status.',
      { exitCode: directoryCat.exitCode, output: strip(directoryCat.output) });
    add('command-semantics:cat-no-phantom-trailing-line', fileCat.exitCode === 0 && strip(fileCat.output).trimEnd() === 'alpha\nbeta' && !/alpha\nbeta\n\s*\n/.test(strip(fileCat.output)),
      'cat prints the two logical file lines without a synthetic blank line after the final newline.',
      { exitCode: fileCat.exitCode, output: strip(fileCat.output) });
    add('command-semantics:cat-preserves-intentional-blank-line', blankLineCat.exitCode === 0 && strip(blankLineCat.output).trimEnd() === 'alpha\n\nbeta',
      'The shared VFS line API preserves intentional empty lines while removing only the synthetic terminal split.',
      { exitCode: blankLineCat.exitCode, output: strip(blankLineCat.output) });

                                                                                                                        
    const abcCksum = await executeMunitosCommand(runtime, 'cksum /home/munitos/qa/abc.bin');
    const emptyCksum = await executeMunitosCommand(runtime, 'cksum /home/munitos/qa/empty.bin');
    const directoryCksum = await executeMunitosCommand(runtime, 'cksum /home/munitos/qa');
    const noInputCksum = await executeMunitosCommand(runtime, 'cksum');
    const multiFileCksum = await executeMunitosCommand(runtime, 'cksum /home/munitos/qa/abc.bin /home/munitos/qa/empty.bin');
    const newlineCksum = await executeMunitosCommand(runtime, 'cksum /home/munitos/qa/nested/probe.txt');
    add('command-semantics:cksum-posix-abc-vector', exactOutput(abcCksum, '1219131554 3 /home/munitos/qa/abc.bin'),
      'cksum matches the POSIX reference vector for the three bytes abc.',
      { exitCode: abcCksum.exitCode, output: strip(abcCksum.output) });
    add('command-semantics:cksum-posix-empty-vector', exactOutput(emptyCksum, '4294967295 0 /home/munitos/qa/empty.bin'),
      'cksum handles an empty regular file with the POSIX checksum and zero-byte count.',
      { exitCode: emptyCksum.exitCode, output: strip(emptyCksum.output) });
    add('command-semantics:cksum-directory-diagnostic', directoryCksum.exitCode === 1 && /Is a directory/.test(strip(directoryCksum.output)),
      'cksum rejects a directory with a non-zero exit status.',
      { exitCode: directoryCksum.exitCode, output: strip(directoryCksum.output) });
    add('command-semantics:cksum-no-stdin-ambiguity', noInputCksum.exitCode === 1 && /standard input is unavailable; specify FILE/.test(strip(noInputCksum.output)),
      'cksum explains that stdin is unavailable instead of returning a misleading empty result.',
      { exitCode: noInputCksum.exitCode, output: strip(noInputCksum.output) });
    add('command-semantics:cksum-multiple-files', multiFileCksum.exitCode === 0 && strip(multiFileCksum.output).trim() === '1219131554 3 /home/munitos/qa/abc.bin\n4294967295 0 /home/munitos/qa/empty.bin',
      'cksum emits one POSIX checksum record per input file in operand order.',
      { exitCode: multiFileCksum.exitCode, output: strip(multiFileCksum.output) });
    add('command-semantics:cksum-newline-file-vector', exactOutput(newlineCksum, '1603717150 11 /home/munitos/qa/nested/probe.txt'),
      'cksum handles UTF-8 text files with line-feed bytes and reports the byte count.',
      { exitCode: newlineCksum.exitCode, output: strip(newlineCksum.output) });

                                                                                              
    let uiStateSnapshot = null;
    runtime.sandbox.addEventListener('munitos:core-state', event => { uiStateSnapshot = event?.detail || null; });
    const changeCwd = await executeMunitosCommand(runtime, 'cd /home/munitos/qa/nested');
    const snapshotAfterCd = runtime.internalApi.snapshot();
    const relativeCat = await executeMunitosCommand(runtime, 'cat probe.txt');
    filesystem.create('created-from-cwd.txt', 'relative write confirmed\n', { replace: true });
    const relativeWriteRead = await executeMunitosCommand(runtime, 'cat created-from-cwd.txt');
    const normalizedRelative = filesystem.normalize('probe.txt');
    const normalizedParent = filesystem.normalize('../');
    add('command-semantics:cwd-core-snapshot-and-ui', changeCwd.exitCode === 0 && snapshotAfterCd.cwd === '/home/munitos/qa/nested' && uiStateSnapshot?.cwd === snapshotAfterCd.cwd,
      'Core owns the current directory and publishes the matching CWD snapshot for the UI prompt after command dispatch.',
      { exitCode: changeCwd.exitCode, coreCwd: snapshotAfterCd.cwd, uiStateSnapshot });
    add('command-semantics:cwd-relative-vfs-resolution', relativeCat.exitCode === 0 && strip(relativeCat.output).trimEnd() === 'alpha\nbeta' && normalizedRelative === '/home/munitos/qa/nested/probe.txt',
      'A relative VFS command resolves automatically against the current Core CWD without requiring ../.',
      { exitCode: relativeCat.exitCode, output: strip(relativeCat.output), normalizedRelative });
    add('command-semantics:cwd-relative-vfs-write', relativeWriteRead.exitCode === 0 && strip(relativeWriteRead.output).trim() === 'relative write confirmed',
      'VFS writes and subsequent command reads both resolve relative names against the live Core CWD.',
      { exitCode: relativeWriteRead.exitCode, output: strip(relativeWriteRead.output), normalizedPath: filesystem.normalize('created-from-cwd.txt') });
    add('command-semantics:cwd-parent-resolution', normalizedParent === '/home/munitos/qa',
      'The relative parent path ../ resolves to the actual parent VFS directory.',
      { normalizedParent });

    const parentCd = await executeMunitosCommand(runtime, 'cd ..');
    const parentSnapshot = runtime.internalApi.snapshot();
    const previousCd = await executeMunitosCommand(runtime, 'cd -');
    const previousSnapshot = runtime.internalApi.snapshot();
    add('command-semantics:cd-parent-and-previous', parentCd.exitCode === 0 && parentSnapshot.cwd === '/home/munitos/qa' && previousCd.exitCode === 0 && previousSnapshot.cwd === '/home/munitos/qa/nested',
      'cd .. moves to the parent and cd - returns to the previous directory through Core.setCwd.',
      { parentCd: parentSnapshot.cwd, previousCd: previousSnapshot.cwd, output: strip(previousCd.output) });

    const rootCd = await executeMunitosCommand(runtime, 'cd /');
    const rootParent = await executeMunitosCommand(runtime, 'cd ..');
    const rootSnapshot = runtime.internalApi.snapshot();
    const homeCd = await executeMunitosCommand(runtime, 'cd');
    const homeSnapshot = runtime.internalApi.snapshot();
    add('command-semantics:cwd-root-clamping-and-home', rootCd.exitCode === 0 && rootParent.exitCode === 0 && rootSnapshot.cwd === '/' && homeCd.exitCode === 0 && homeSnapshot.cwd === '/home/munitos',
      'The VFS root clamps .. to / and cd without operands returns to the active user home.',
      { root: rootSnapshot.cwd, home: homeSnapshot.cwd });

                                                                                    
    let capturedContext = null;
    const commands = runtime.internalApi.commands;
    const registered = commands.registerCommand('qacontextprobe', {
      description: 'QA-only command context probe.', usage: 'qacontextprobe', aliases: ['qactx'],
      run: ({ ctx }) => { capturedContext = ctx; return [commands.makeLine('context captured')]; }
    });
    const contextRun = await executeMunitosCommand(runtime, 'qactx');
    const contextValid = registered === true && contextRun.exitCode === 0
      && capturedContext?.invokedAs === 'qactx' && capturedContext?.commandName === 'qacontextprobe'
      && capturedContext?.cwd === '/home/munitos' && capturedContext?.user === 'munitos'
      && capturedContext?.mode === 'user' && capturedContext?.identity?.cwd === capturedContext.cwd
      && Object.isFrozen(capturedContext) && Object.isFrozen(capturedContext.identity);
    add('command-semantics:immutable-command-identity-context', contextValid,
      'Each command receives an immutable Core snapshot of user, mode, CWD and canonical/invoked command names.',
      { registered, exitCode: contextRun.exitCode, captured: capturedContext ? { invokedAs: capturedContext.invokedAs, commandName: capturedContext.commandName, user: capturedContext.user, mode: capturedContext.mode, cwd: capturedContext.cwd, uid: capturedContext.uid, gid: capturedContext.gid, frozen: Object.isFrozen(capturedContext), identityFrozen: Object.isFrozen(capturedContext.identity) } : null });
    commands.unregisterCommand('qacontextprobe');

                                                                                                  
    const badApt = await executeMunitosCommand(runtime, 'apt unknown-subcommand');
    const aptHelp = await executeMunitosCommand(runtime, 'help apt');
    add('command-semantics:apt-alias-diagnostics', badApt.exitCode === 1 && /^apt: unknown subcommand unknown-subcommand$/.test(strip(badApt.output).trim()),
      'The apt alias retains apt in error messages rather than exposing the internal pkg command name.',
      { exitCode: badApt.exitCode, output: strip(badApt.output) });
    add('command-semantics:apt-alias-help', aptHelp.exitCode === 0 && /^apt\nUsage: apt </.test(strip(aptHelp.output).trim()) && /Alias: apt -> pkg/.test(strip(aptHelp.output)) && /Canonical command: pkg/.test(strip(aptHelp.output)) && !/Usage: pkg\b|type pkg\b|run pkg\b/i.test(strip(aptHelp.output)),
      'help apt preserves apt in its usage while transparently identifying pkg as the canonical target; it does not tell users to type pkg.',
      { exitCode: aptHelp.exitCode, output: strip(aptHelp.output) });
    const aptInstallUsage = await executeMunitosCommand(runtime, 'apt install', { root: true });
    add('command-semantics:apt-alias-subcommand-label', aptInstallUsage.exitCode === 1 && /^apt install: missing package name or URL$/.test(strip(aptInstallUsage.output).trim()) && !/\bpkg\b/i.test(strip(aptInstallUsage.output)),
      'The apt install subcommand uses apt in its own usage/error text instead of asking the user to type pkg.',
      { exitCode: aptInstallUsage.exitCode, output: strip(aptInstallUsage.output) });
  } catch (error) {
    outcomes.push(result('command-semantics:unexpected-error', 'FAIL', 'Command semantics regression suite threw unexpectedly.', { error: normalizeError(error) }));
  } finally {
    try { await runtime?.close(); } catch { }
  }
  return outcomes;
}
