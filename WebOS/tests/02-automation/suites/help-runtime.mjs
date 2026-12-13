import fs from 'node:fs/promises';
import path from 'node:path';
import { createMunitosRuntime, executeMunitosCommand } from '../../_shared/munitos-vm.mjs';
import { result, normalizeError } from '../../_shared/assertions.mjs';

const strip = value => String(value ?? '')
  .replace(/<[^>]*>/g, '')
  .replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const spanRows = (raw, className) => [...String(raw ?? '').matchAll(new RegExp(`<span class="${className}">([^<]*)<\\/span>`, 'g'))].map(match => match[1]);

export async function runHelpRuntimeTests(root) {
  const outcomes = [];
  const add = (id, passed, summary, details = {}) => outcomes.push(result(id, passed ? 'PASS' : 'FAIL', summary, details));
  let runtime;
  try {
    runtime = await createMunitosRuntime(root);

    const help = await executeMunitosCommand(runtime, 'help', { timeoutMs: 20000 });
    const raw = String(help.output || '');
    const text = strip(raw);
    const outputRows = spanRows(raw, 'output');
    const blueRows = spanRows(raw, 'blue');
    const total = Number(text.match(/Total commands:\s*(\d+)/)?.[1] || 0);
    const aliases = ['apt', 'll', 'la', 'l', 'egrep', 'fgrep', '?', '..', '...'];
    const forbidden = ['chroot', 'lsns', 'unshare'];
    const allAliasesVisible = aliases.every(name => outputRows.some(row => row.trim().split(/\s+/, 1)[0] === name));
    const allForbiddenVisible = forbidden.every(name => outputRows.some(row => row.trim().split(/\s+/, 1)[0] === name));
    const noSubcommandRows = blueRows.length === 0 && !outputRows.some(row => /^\s+munitos\s+worker\s+start(?:\s|$)/.test(row));
    add('help:all-parent-alias-and-forbidden-records', help.exitCode === 0 && total > 196 && total === outputRows.length && allAliasesVisible && allForbiddenVisible && noSubcommandRows,
      'Plain help lists every parent command, each alias as its own entry, and fully forbidden commands; it excludes subcommands.',
      { exitCode: help.exitCode, total, outputRowCount: outputRows.length, canonicalCount: runtime.publicApi.commands.list().length, allAliasesVisible, allForbiddenVisible, noSubcommandRows, sample: text.slice(0, 1000) });

    const globalLineLimits = outputRows.every(row => Array.from(strip(row)).length <= 86)
      && [...raw.matchAll(/<span class="muted">([^<]*)<\/span>/g)].every(match => {
        const value = strip(match[1]).trim();
        return !value || Array.from(value).length <= 76;
      });
    add('help:global-line-limits', globalLineLimits,
      'Global command and description rows obey their respective bounded display lengths.',
      { maxCommandLength: Math.max(0, ...outputRows.map(row => Array.from(strip(row)).length)), maxDescriptionLength: Math.max(0, ...[...raw.matchAll(/<span class="muted">([^<]*)<\/span>/g)].map(match => Array.from(strip(match[1]).trim()).length)) });

    const aptInfo = await executeMunitosCommand(runtime, 'help -i apt');
    const aptInfoText = strip(aptInfo.output);
    const aptInfoSmart = aptInfo.exitCode === 0 && /apt/.test(aptInfoText) && /Alias:\s*apt\s*->\s*pkg/.test(aptInfoText)
      && /Canonical command:\s*pkg/.test(aptInfoText) && /Usage:\s*apt\b/.test(aptInfoText);
    add('help:smart-alias-details', aptInfoSmart,
      'help -i resolves aliases, preserves the invoked name and exposes canonical target, usage and metadata.',
      { output: aptInfoText });

    const plainInfo = await executeMunitosCommand(runtime, 'help apt');
    const chrootInfo = await executeMunitosCommand(runtime, 'help -i chroot');
    const singleCommandDetails = /Alias:\s*apt\s*->\s*pkg/.test(strip(plainInfo.output))
      && /Availability:\s*restricted/.test(strip(chrootInfo.output))
      && /Capability:\s*blocked/.test(strip(chrootInfo.output));
    add('help:single-command-and-forbidden-details', singleCommandDetails,
      'help COMMAND and help -i COMMAND show untruncated detail for aliases and fully forbidden commands.',
      { apt: strip(plainInfo.output), chroot: strip(chrootInfo.output) });

    const full = await executeMunitosCommand(runtime, 'help -f', { timeoutMs: 20000 });
    const fullRaw = String(full.output || '');
    const fullText = strip(fullRaw);
    const fullOutputRows = spanRows(fullRaw, 'output');
    const fullBlueRows = spanRows(fullRaw, 'blue');
    const fullCount = Number(fullText.match(/Total entries:\s*(\d+)/)?.[1] || 0);
    const fullRowCount = fullOutputRows.length + fullBlueRows.length;
    const fullContainsNested = fullBlueRows.some(row => /^\s+/.test(row)) && /munitos\s+worker\s+start/.test(fullText)
      && /pkg remove PACKAGE/.test(fullText) && /apt <update\|install\|reinstall\|remove\|list\|inspect\|policy>/.test(fullText);
    const parentsWhite = fullOutputRows.length >= total && fullBlueRows.length > 0;
    const descriptionsMuted = /<span class="muted">\s+/.test(fullRaw);
    add('help:full-tree-and-count', full.exitCode === 0 && fullCount === fullRowCount && fullCount > total && fullContainsNested && parentsWhite && descriptionsMuted,
      'help -f counts parent commands, aliases and subcommands; parent rows are white, child rows blue, descriptions muted.',
      { fullCount, fullRowCount, parentCount: fullOutputRows.length, subcommandCount: fullBlueRows.length, fullContainsNested, parentsWhite, descriptionsMuted });

    const branch = await executeMunitosCommand(runtime, 'help -f munitos worker');
    const branchRaw = String(branch.output || '');
    const branchText = strip(branchRaw);
    const branchRows = spanRows(branchRaw, 'blue');
    const branchCount = Number(branchText.match(/Total entries:\s*(\d+)/)?.[1] || 0);
    const branchValid = branch.exitCode === 0 && branchCount === branchRows.length + spanRows(branchRaw, 'output').length
      && /munitos worker start/.test(branchText) && /munitos worker stop/.test(branchText)
      && /munitos worker status/.test(branchText) && /munitos worker benchmark/.test(branchText)
      && /munitos worker run TASK \[JSON\]/.test(branchText)
      && /<span class="blue">\s+/.test(branchRaw);
    add('help:selected-branch-tree', branchValid,
      'help -f COMMAND SUBCOMMAND renders the selected branch with its full descendants and a locally correct entry count.',
      { branchCount, output: branchText });

    const registered = runtime.internalApi.commands.shellRegister('qa-help-long', {
      usage: `qa-help-long ${'ARGUMENT '.repeat(16)}`,
      description: 'This is a deliberately long command description used to verify that single-command help never truncates the registered metadata or usage information.',
      executor: () => ['qa-help-long']
    });
    const globalLong = await executeMunitosCommand(runtime, 'help');
    const globalLongRaw = String(globalLong.output || '');
    const singleLong = await executeMunitosCommand(runtime, 'help qa-help-long');
    const singleLongInfo = await executeMunitosCommand(runtime, 'help -i qa-help-long');
    const longRow = spanRows(globalLongRaw, 'output').find(row => row.startsWith('qa-help-long ')) || '';
    const singleLongText = strip(singleLong.output);
    const singleInfoText = strip(singleLongInfo.output);
    const longMetadataPreserved = registered && Array.from(longRow).length <= 86 && longRow.endsWith('...')
      && singleLongText.includes(`qa-help-long ${'ARGUMENT '.repeat(16).trim()}`)
      && singleLongText.includes('without truncates') === false
      && singleInfoText.includes('never truncates the registered metadata');
    add('help:bounded-global-unbounded-single-command', longMetadataPreserved,
      'Global help truncates long rows, while help COMMAND and help -i COMMAND preserve full usage and descriptions.',
      { registered, globalRow: longRow, singleCommand: singleLongText, singleInfo: singleInfoText });
    runtime.internalApi.commands.shellRegistry.delete('qa-help-long');

    const installed = await executeMunitosCommand(runtime, 'pkg install test', { root: true, flowInputs: ['1'], timeoutMs: 30000 });
    const packageHelp = await executeMunitosCommand(runtime, 'help', { timeoutMs: 20000 });
    const packageVisible = spanRows(String(packageHelp.output || ''), 'output').some(row => /^test(?:\s|$)/.test(row.trim()));
    add('help:installed-package-parent-visible', installed.exitCode === 0 && packageVisible,
      'Installed package commands are included in the unified parent-command list.',
      { installExitCode: installed.exitCode, packageVisible });
    const removeResult = await executeMunitosCommand(runtime, 'pkg remove test', { root: true, timeoutMs: 20000 });
    const afterRemove = await executeMunitosCommand(runtime, 'help', { timeoutMs: 20000 });
    const stillVisible = spanRows(String(afterRemove.output || ''), 'output').some(row => /^test(?:\s|$)/.test(row.trim()));
    add('help:removed-package-disappears', removeResult.exitCode === 0 && !stillVisible,
      'After pkg remove, the package command disappears from the unified help catalogue.',
      { removeExitCode: removeResult.exitCode, stillVisible, removeOutput: strip(removeResult.output) });

    const boundary = await executeMunitosCommand(runtime, 'echo QA-OUTPUT-BOUNDARY');
    const boundarySpacers = (boundary.entries || []).filter(entry => entry?.type === 'spacer').length;
    const boundaryEndsWithSpacer = boundary.entries?.at(-1)?.type === 'spacer';
    add('core:one-output-boundary-spacer', boundary.exitCode === 0 && boundaryEndsWithSpacer && boundarySpacers === 1,
      'Core appends exactly one spacer after command output and does not duplicate an existing final spacer.',
      { exitCode: boundary.exitCode, boundaryEndsWithSpacer, boundarySpacers, entryTypes: (boundary.entries || []).map(entry => entry?.type) });

    const inlineHelpersRuntime = await createMunitosRuntime(root);
    const inlineHelpersShell = inlineHelpersRuntime.internalApi.commands.shellRegistry;
    const inlineHelpersHelp = inlineHelpersShell.has('help');
    const inlineHelpersReady = inlineHelpersRuntime.sandbox.MUNITOSCommandsReady === true;
    const inlineHelpersPass = inlineHelpersHelp && inlineHelpersReady;
    add('commands:inline-helpers-runtime-ready', inlineHelpersPass,
      'commands.js initializes its built-in shared helpers without a separate config.js module and registers the standard command catalogue.',
      { helpRegistered: inlineHelpersHelp, ready: inlineHelpersReady });
    await inlineHelpersRuntime.close();

  } catch (error) {
    outcomes.push(result('help:unexpected-error', 'FAIL', 'The help runtime suite terminated unexpectedly.', { error: normalizeError(error) }));
  } finally {
    try { await runtime?.close(); } catch { }
  }
  return outcomes;
}
