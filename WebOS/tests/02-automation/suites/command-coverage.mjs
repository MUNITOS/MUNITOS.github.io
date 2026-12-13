import fs from 'node:fs/promises';
import path from 'node:path';
import { result } from '../../_shared/assertions.mjs';

export async function evaluateCommandCoverage(root, discoveredCommands, helpText) {
  const casesPath = path.join(root, 'tests/02-automation/scenarios/command-cases.json');
  const casesDoc = JSON.parse(await fs.readFile(casesPath, 'utf8'));
  const cases = new Map(casesDoc.cases.map(entry => [String(entry.command).toLowerCase(), entry]));
  const discovered = [...new Set((discoveredCommands || []).map(item => String(item.name || item).toLowerCase()).filter(Boolean))].sort();
  const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const helpMissing = discovered.filter(name => !new RegExp(`(?:^|[^a-z0-9_-])${escapeRegExp(name)}(?:$|[^a-z0-9_-])`, 'im').test(helpText || ''));
  const behaviouralCases = new Map(casesDoc.cases.filter(entry => entry.coverage === 'behavioural' && entry.input && entry.expected && entry.cleanup).map(entry => [String(entry.command).toLowerCase(), entry]));
  const uncovered = discovered.filter(name => !behaviouralCases.has(name));
  const covered = discovered.filter(name => behaviouralCases.has(name));
  return [
    result('commands:help-registry-parity', helpMissing.length ? 'FAIL' : 'PASS', helpMissing.length ? `${helpMissing.length} registered command(s) were not visible in the real help output.` : 'All dynamically registered commands appeared in the real help output.', { discovered: discovered.length, missingFromHelp: helpMissing }),
    result('commands:behavioural-case-coverage', uncovered.length ? 'BLOCKED' : 'PASS', uncovered.length ? `${uncovered.length} registered command(s) have no reviewed behavioural test case; help-only discovery does not count as coverage.` : 'Every registered command has a reviewed behavioural case.', { discovered: discovered.length, covered: covered.length, uncovered })
  ];
}
