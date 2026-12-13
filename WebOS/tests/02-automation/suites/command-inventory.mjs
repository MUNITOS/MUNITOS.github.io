import fs from 'node:fs/promises';
import path from 'node:path';
import { createMunitosRuntime } from '../../_shared/munitos-vm.mjs';
import { result } from '../../_shared/assertions.mjs';

const sorted = values => [...values].sort((a, b) => String(a).localeCompare(String(b)));
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export async function runCommandInventoryContracts(root) {
  const outcomes = [];
  let runtime;
  try {
    const baseline = JSON.parse(await fs.readFile(path.join(root, 'tests/02-automation/contracts/command-inventory-2.9.1.json'), 'utf8'));
    const cases = JSON.parse(await fs.readFile(path.join(root, 'tests/02-automation/scenarios/command-cases.json'), 'utf8'));
    const source = await fs.readFile(path.join(root, 'assets/js/system/commands.js'), 'utf8');
    runtime = await createMunitosRuntime(root);

    const publicEntries = runtime.publicApi.commands.list();
    const publicNames = sorted(publicEntries.map(item => item.name));
    const registry = [...runtime.internalApi.commands.shellRegistry.values()];
    const canonical = registry.filter(item => !item.isAlias);
    const shellAliases = sorted(registry.filter(item => item.isAlias).map(item => `${item.name} -> ${item.target}`));
    const coreAliasEntries = [...runtime.internalApi.commands.session.aliases].map(([name, target]) => `${name} -> ${target}`);
    const mergedAliasMap = new Map();
    const aliasConflicts = [];
    for (const mapping of [...shellAliases, ...coreAliasEntries]) {
      const split = mapping.indexOf(' -> ');
      const name = mapping.slice(0, split);
      const target = mapping.slice(split + 4);
      const existing = mergedAliasMap.get(name);
      if (existing && existing !== target) aliasConflicts.push({ name, existing, target });
      else mergedAliasMap.set(name, target);
    }
    const mergedAliases = sorted([...mergedAliasMap].map(([name, target]) => `${name} -> ${target}`));
    const expectedShellAliases = sorted(baseline.aliases.map(item => `${item.name} -> ${item.target}`));
    const expectedCoreAliases = sorted((baseline.coreCommandAliases || []).map(item => `${item.name} -> ${item.target}`));
    const shellExecutable = sorted(canonical.filter(item => item.status !== 'BLOCKED').map(item => item.name));
    const blocked = sorted(canonical.filter(item => item.status === 'BLOCKED').map(item => item.name));
    const publicOnly = sorted(publicNames.filter(name => !canonical.some(item => item.name === name)));
    const shellCanonicalNames = sorted(canonical.map(item => item.name));

    const pkgStart = source.indexOf('const makePackageCommandRunner');
    const pkgEnd = source.indexOf('const R =', pkgStart);
    const packageSubcommands = sorted([...source.slice(pkgStart, pkgEnd).matchAll(/case '([^']+)'\s*:/g)].map(match => match[1]));
    const munitosEntry = source.match(/cD\['munitos'\]\s*=\s*\{[\s\S]*?\be:\s*(r[a-z]{2})/);
    const munitosStart = munitosEntry ? source.indexOf(`const ${munitosEntry[1]} =`) : -1;
    const munitosEnd = source.indexOf('\nconst ', munitosStart + 10);
    const munitosSubcommands = sorted([...source.slice(munitosStart, munitosEnd).matchAll(/case '([^']+)'\s*:/g)].map(match => match[1]));

    const checks = [
      ['command-inventory:public-command-count', publicNames.length === baseline.counts.publicCommands,
        'The public Core command registry retains its fixed baseline count.', { expected: baseline.counts.publicCommands, actual: publicNames.length }],
      ['command-inventory:public-command-identities', same(publicNames, sorted(baseline.publicCommands)),
        'Every public command identity is preserved; additions or removals require an explicit inventory update.', { missing: baseline.publicCommands.filter(name => !publicNames.includes(name)), added: publicNames.filter(name => !baseline.publicCommands.includes(name)) }],
      ['command-inventory:shell-command-counts', shellCanonicalNames.length === baseline.counts.shellCanonicalCommands && shellExecutable.length === baseline.counts.shellExecutableCommands && blocked.length === baseline.counts.blockedCommands,
        'Executable and fully forbidden canonical shell commands are counted from the live Core-owned registry.', { expected: baseline.counts, actual: { shellCanonicalCommands: shellCanonicalNames.length, shellExecutableCommands: shellExecutable.length, blockedCommands: blocked.length } }],
      ['command-inventory:executable-shell-identities', same(shellExecutable, sorted(baseline.shellExecutableCommands)),
        'Every executable canonical shell command is classified from the actual registered executor.', { missing: baseline.shellExecutableCommands.filter(name => !shellExecutable.includes(name)), added: shellExecutable.filter(name => !baseline.shellExecutableCommands.includes(name)) }],
      ['command-inventory:blocked-identities', same(blocked, sorted(baseline.blockedCommands)),
        'Only the three complete Forbidden commands are classified as BLOCKED.', { expected: baseline.blockedCommands, actual: blocked }],
      ['command-inventory:core-command-identities', same(publicOnly, sorted(baseline.publicCoreCommands)) && publicOnly.length === baseline.counts.publicCoreCommands,
        'The seven Core/session command handlers remain owned by Core.', { expected: baseline.publicCoreCommands, actual: publicOnly }],
      ['command-inventory:shell-aliases', shellAliases.length === expectedShellAliases.length && shellAliases.length === baseline.counts.aliases && same(shellAliases, expectedShellAliases),
        'All Shell Registry aliases are present in the 2.9.1 contract.', { expected: expectedShellAliases, actual: shellAliases }],
      ['command-inventory:core-alias-inventory', mergedAliases.length === baseline.counts.uniqueAliasInventory && same(mergedAliases, expectedCoreAliases) && aliasConflicts.length === 0,
        'Alias inventory merges Shell Registry and Core aliases by name and canonical destination without double-counting shared aliases.', { expected: expectedCoreAliases, actual: mergedAliases, conflicts: aliasConflicts }],
      ['command-inventory:apt-alias-target', runtime.internalApi.commands.resolveCommand('apt')?.name === 'pkg' && mergedAliasMap.get('apt') === 'pkg',
        'apt resolves to the same Core-owned pkg command rather than a second Package Manager.', { resolvedName: runtime.internalApi.commands.resolveCommand('apt')?.name, aliasTarget: mergedAliasMap.get('apt') }],
      ['command-inventory:pkg-subcommands', packageSubcommands.length === baseline.counts.packageSubcommands && same(packageSubcommands, sorted(baseline.packageSubcommands)),
        'The pkg command retains every original subcommand identity.', { expected: baseline.packageSubcommands, actual: packageSubcommands }],
      ['command-inventory:munitos-subcommands', munitosSubcommands.length === baseline.counts.munitosSubcommands && same(munitosSubcommands, sorted(baseline.munitosSubcommands)),
        'The mun itos runtime command retains every original subcommand identity.', { expected: baseline.munitosSubcommands, actual: munitosSubcommands }],
      ['command-inventory:all-command-scenarios', cases.expectedRegistryCount === baseline.counts.publicCommands && cases.cases.length === baseline.counts.publicCommands && same(sorted(cases.cases.map(item => item.command)), sorted(baseline.publicCommands)),
        'Each public canonical command has exactly one primary behavioural QA scenario; supplemental policy and alias cases are separate.', { expected: baseline.counts.publicCommands, declared: cases.expectedRegistryCount, scenarios: cases.cases.length }],
      ['command-inventory:command-help-metadata', publicEntries.every(item => typeof item.description === 'string' && item.description.trim() && typeof item.usage === 'string' && item.usage.trim()),
        'Every public command retains non-empty description and usage metadata.', { missing: publicEntries.filter(item => !item.description?.trim() || !item.usage?.trim()).map(item => item.name) }]
    ];
    for (const [id, passed, summary, details] of checks) outcomes.push(result(id, passed ? 'PASS' : 'FAIL', summary, details));
  } catch (error) {
    outcomes.push(result('command-inventory:unexpected-error', 'FAIL', 'Command inventory contract could not complete.', { error: String(error?.stack || error) }));
  } finally {
    try { await runtime?.close(); } catch { }
  }
  return outcomes;
}
