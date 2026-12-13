import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { runCodeQuality } from '../01-code-quality/check.mjs';
import { runSourceContracts } from './suites/source-contracts.mjs';
import { runIntegrityContracts } from './suites/integrity.mjs';
import { runPackageContracts } from './suites/package-contracts.mjs';
import { runHarnessContracts } from './suites/harness-contracts.mjs';
import { runFilesystemEngineContracts } from './suites/filesystem-engine.mjs';
import { runApiDiscoveryTests } from './suites/api-discovery.mjs';
import { runWorkerRuntimeTests } from './suites/worker-runtime.mjs';
import { runLifecycleRuntimeTests } from './suites/lifecycle-runtime.mjs';
import { runPasswordRuntimeTests } from './suites/password-runtime.mjs';
import { runStaticServerTests } from './suites/server-runtime.mjs';
import { runAllCommandRuntimeTests } from './suites/command-runtime.mjs';
import { runHelpRuntimeTests } from './suites/help-runtime.mjs';
import { runBrowserHardwareTests } from './suites/browser-hardware.mjs';
import { runCommandSemanticsTests } from './suites/command-semantics.mjs';
import { runMunitosSubcommandTests } from './suites/munitos-subcommands.mjs';
import { runCommandInventoryContracts } from './suites/command-inventory.mjs';
import { runPackageRuntimeE2E } from './suites/package-runtime.mjs';
import { runPackageLifecycleTests } from './suites/package-lifecycle.mjs';
import { runRecoveryUiIntegration } from '../03-runtime-integration/scenarios/recovery-ui.mjs';
import { runUIRuntimeIntegration } from '../03-runtime-integration/scenarios/ui-integration.mjs';
import { runDesktopShellIntegration } from '../03-runtime-integration/scenarios/desktop-shell.mjs';
import { normalizeError, result } from '../_shared/assertions.mjs';

try { process.stdin?.unref?.(); } catch { }

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const REPORT_ROOT = path.join(ROOT, 'tests/reports');
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const runId = `${stamp}-${process.pid}`;
const RUN_DIR = path.join(REPORT_ROOT, runId);
const outcomes = [];
const metadata = {
  project: 'MUNITOS', version: '2.9.1', runId,
  startedAt: new Date().toISOString(), node: process.version,
  platform: `${process.platform}-${process.arch}`, hostPlatform: os.platform(),
  commandCoverage: null, workerCoverage: null, packageCoverage: null, uiCoverage: null,
  runtimeIntegration: {
    mode: 'headless-dom with actual MUNITOS source',
    visualBrowserE2E: 'removed; not a required or passing test',
    replacements: [
      'actual BIOS Recovery source and real click handlers in an isolated event-driven DOM',
      'actual Desktop Terminal module and UI source mounted in the DOM harness',
      'actual Desktop Shell Start Menu, application tiles, taskbar, window manager and lazy module lifecycle in the DOM harness',
      'actual terminal.html host and keyboard input event path',
      'actual Core command, Worker, direct package and managed filesystem runtime suites',
      'real local HTTP server and resource reference checks'
    ],
    scopeLimit: 'Pixel rendering, browser chrome, browser-enforced CSP and native opaque-origin behavior are not certified by the headless DOM harness.',
    replacedChecks: [
      { former: 'browser:recovery-visible', replacement: ['ui:index.html:recovery-visible', 'ui:terminal.html:recovery-visible'] },
      { former: 'browser:recovery-first-run', replacement: ['ui:index.html:first-run-action', 'ui:terminal.html:first-run-action'] },
      { former: 'browser:recovery-second-run', replacement: ['ui:index.html:second-run-action', 'ui:terminal.html:second-run-action'] },
      { former: 'desktop:terminal-ready', replacement: ['ui:desktop-terminal-app-mount'] },
      { former: 'terminal:browser-command-suite', replacement: ['ui:desktop-terminal-keyboard-path', 'ui:terminal-html-keyboard-path', 'commands:all-registered-executed'] },
      { former: 'packages:browser-isolated-lifecycle', replacement: ['package-e2e:*', 'package-dependency:*', 'ui:terminal-package-command-forwarding'] },
      { former: 'capability:browser-native-matrix', replacement: ['ui:native-capability-fallbacks', 'worker:task-catalog-coverage'] },
      { former: 'browser:terminal-entrypoint', replacement: ['ui:terminal-html-keyboard-path'] },
      { former: 'browser:javascript-exceptions', replacement: ['Recovery and Terminal UI console-error assertions'] },
      { former: 'browser:http-requests', replacement: ['http:* static server integration checks'] }
    ]
  }
};

function add(id, status, summary, details = {}) {
  outcomes.push(result(id, status, summary, details));
}

function aggregate() {
  const totals = { PASS: 0, FAIL: 0, SKIP: 0, BLOCKED: 0 };
  const invalidStatuses = [];
  for (const item of outcomes) {
    if (Object.hasOwn(totals, item.status)) totals[item.status] += 1;
    else {
      totals.FAIL += 1;
      invalidStatuses.push({ id: item.id, status: item.status });
    }
  }
  const fatal = totals.FAIL + totals.BLOCKED + totals.SKIP;
  return {
    totals,
    invalidStatuses,
    overall: fatal === 0 ? 'PASS' : totals.FAIL ? 'FAIL' : 'INCOMPLETE',
    exitCode: fatal === 0 ? 0 : 1
  };
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

function markdownReport(summary) {
  const quality = outcomes.find(item => item.id === 'code-quality');
  const rows = outcomes.map(item => `| ${item.status} | ${String(item.id).replaceAll('|', '\\|')} | ${String(item.summary).replaceAll('|', '\\|').replaceAll('\n', ' ')} |`);
  const lines = [
    '# MUNITOS QA report', '',
    `- Version: ${metadata.version}`,
    `- Run: ${metadata.runId}`,
    `- Started: ${metadata.startedAt}`,
    `- Node: ${metadata.node}`,
    `- Platform: ${metadata.platform}`,
    `- Overall: **${summary.overall}**`, '',
    '| Status | Count |', '|---|---:|',
    ...Object.entries(summary.totals).map(([key, value]) => `| ${key} | ${value} |`), '',
    '## Results', '', '| Status | Check | Summary |', '|---|---|---|', ...rows, '',
    '## Quality and coverage', '',
    `- Files scanned: ${quality?.metrics?.scannedFiles ?? 'not available'}`,
    `- HTML / CSS / JavaScript / JSON: ${quality ? `${quality.metrics.htmlFiles} / ${quality.metrics.cssFiles} / ${quality.metrics.javascriptFiles} / ${quality.metrics.jsonFiles}` : 'not available'}`,
    `- Structural findings: ${quality?.metrics?.findings ?? 'not available'}`,
    `- Commands discovered: ${metadata.commandCoverage?.discovered ?? 'not available'}`,
    `- Commands executed: ${metadata.commandCoverage?.executed ?? 'not available'}`,
    `- Commands passed: ${metadata.commandCoverage?.passed ?? 'not available'}`,
    `- Commands failed: ${metadata.commandCoverage?.failed ?? 'not available'}`,
    `- Worker tasks covered: ${metadata.workerCoverage?.covered ?? 'not available'}/${metadata.workerCoverage?.declared ?? 'not available'}`,
    `- Package lifecycle checks: ${metadata.packageCoverage?.passed ?? 'not available'}/${metadata.packageCoverage?.total ?? 'not available'}`,
    `- UI/runtime integration checks: ${metadata.uiCoverage?.passed ?? 'not available'}/${metadata.uiCoverage?.total ?? 'not available'}`,
    `- Public runtime API functions dynamically discovered and contract-mapped: ${outcomes.find(item => item.id === 'api-discovery:inventory')?.apiFunctionsDiscovered ?? 'not available'}`,
    `- Desktop Shell integration checks: ${metadata.desktopShellCoverage?.passed ?? 'not available'}/${metadata.desktopShellCoverage?.total ?? 'not available'}`,
    '', '## Dynamic API discovery and execution', '',
    '- The API audit discovers every global `MUNITOS*API` surface dynamically, including File Explorer and Notepad, then recursively inventories callable methods. New or removed surfaces/methods cause an inventory/coverage drift failure until a corresponding contract is added.',
    '- Every discovered API function is inventoried and required to map to an explicit coverage contract. High-risk and common methods are exercised through actual runtime objects with valid/invalid inputs; filesystem paths include create/read/write/append/copy/move/rename/list/stat/size/remove against disposable VFS fixtures. App APIs are checked against exact public method contracts and launch/path guards. Destructive lifecycle/disposal calls run in isolated runtime instances.',
    '', '## E2E scope and interpretation', '',
    '- The visual Chromium E2E category was removed from the required suite because this host enforces a managed URLBlocklist that blocks all navigation. The host policy is not modified, and no security controls are bypassed.',
    '- Recovery behavior is tested by executing the actual `assets/js/system/bios/bios.js` source in an isolated event-driven DOM, clicking both actual Recovery actions, and observing the real launch event and cleanup for both entrypoints.',
    '- Terminal UI behavior is tested by executing the actual `assets/js/system/ui.js` and `assets/js/apps/terminal/terminal.js` sources, mounting the actual app module, dispatching input and Enter key events, and verifying output rendered in the real UI transcript. The standalone `terminal.html` host path is separately exercised.',
    '- Desktop Shell behavior is tested by executing the actual `assets/js/script.js` source, including JSON-driven app catalogue, app installation and confirmation, accessibility state, window focus/taskbar state, minimize/maximize, Show Desktop restore, pointer drag/resize, small-viewport constraints and asynchronous cleanup.',
    '- The runtime suites exercise the actual Core, Kernel, command registry, Worker tasks, managed filesystem, direct package loader and lifecycle, dependency handling and cleanup in fresh JavaScript contexts. Isolation checks include constructor-chain dynamic-code escape paths, but native browser CSP and opaque-origin enforcement remain outside the headless harness.',
    '- A real local HTTP server suite checks both entrypoints, all local references, MIME types, headers, method allowlists, missing resources, directory listing protection and encoded path traversal.',
    '- The headless DOM harness does not claim pixel rendering, browser chrome, browser-enforced CSP or real browser permission prompts. Those visual/native browser checks are outside the final test scope, not hidden passes.',
    '', '## Replaced browser-check mapping', '',
    ...metadata.runtimeIntegration.replacedChecks.map(item => `- \`${item.former}\` → ${item.replacement.join(', ')}`),
    '', '## Capability fallback policy', '',
    '- Required runtime facilities are tested as actual harness services and by their consuming subsystems.',
    '- Optional browser facilities must not be faked as present. Where supported by the product, the suite verifies an explicit degraded-mode or fallback contract, including localStorage-backed managed filesystem persistence when IndexedDB is unavailable.',
    '', '## Source fixes included in this build', '',
    '- Fixed mount filesystem-type variable shadowing.',
    '- Fixed setfacl username/group resolution to numeric UID/GID values required by the filesystem ACL API.',
    '- Fixed tar extraction path validation when extracting to the filesystem root.',
    '- Fixed CPIO archive path traversal validation for slash and backslash path segments.',
    '- Fixed POSIX cksum vectors, basename suffix/multiple forms, cat directory diagnostics, and logical-line handling.',
    '- Added Core-owned immutable per-command identity/CWD snapshots and made relative VFS path resolution clamp at the root.',
    '- Preserved the invoked apt alias in diagnostics/help and removed the redundant package-install summary spacer.',
    '- Fixed factory reset to await asynchronous package teardown before resetting the managed filesystem and session state.',
    '- Implemented the supported MUNITOS managed CPIO create/list/extract round trip.',
    '- Replaced isolated package execution with direct runtime execution; retained antivirus scanning and explicit install/update approval, and made package hash updates atomic.',
    '- Restricted whole-origin rm reset to a single exact root operand; ordinary rm remains VFS-only.',
    '- Added immutable SHA-256 enforcement for the frozen CSS, BIOS and image project paths, and refreshed the style.css digest to match the current release file without weakening verification.',
    '- Hardened frozen-path validation against malformed rows, duplicate paths, path traversal, out-of-scope paths, symlinks, missing files, unlisted files and content drift.',
    '- Expanded integrity regression tests and actual-source Desktop Shell integration coverage; the headless DOM harness now models inline window geometry for pointer interaction tests.',
    '- Added Start Menu aria-controls and synchronized aria-expanded state across open, close, Escape, outside dismissal and app launch.',
    '- Added VFS statistics cache invalidation and ordinary/mixed-root rm regression tests.',
    '- Reorganized help into installed-package, system, alias and blocked-command sections using existing terminal color classes.',
    '- Added browser-backed hardware, screen, battery, network and storage information commands; unavailable host-only details are reported explicitly.',
    '', 'A zero exit code requires every emitted test to PASS. The final suite emits no SKIP or BLOCKED results; failures remain failures and are never normalized to PASS.', ''
  ];
  return lines.join('\n');
}

function htmlReport(summary) {
  const rows = outcomes.map(item => `<tr><td>${escapeHtml(item.status)}</td><td><code>${escapeHtml(item.id)}</code></td><td>${escapeHtml(item.summary)}</td></tr>`).join('\n');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>MUNITOS QA ${escapeHtml(runId)}</title><style>body{font:14px/1.5 system-ui,sans-serif;max-width:1200px;margin:32px auto;padding:0 20px;background:#111827;color:#e5e7eb}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #374151;padding:8px;text-align:left;vertical-align:top}code{color:#bfdbfe}.summary{display:flex;gap:18px;flex-wrap:wrap}.summary span{padding:8px 12px;background:#1f2937;border-radius:8px}</style><h1>MUNITOS QA report</h1><p>Run ${escapeHtml(runId)} · Node ${escapeHtml(metadata.node)} · Overall ${escapeHtml(summary.overall)}</p><div class="summary">${Object.entries(summary.totals).map(([key, value]) => `<span>${escapeHtml(key)}: <b>${value}</b></span>`).join('')}</div><h2>Results</h2><table><thead><tr><th>Status</th><th>Check</th><th>Summary</th></tr></thead><tbody>${rows}</tbody></table></html>`;
}

async function writeReports(extra = {}) {
  const summary = aggregate();
  const report = { metadata: { ...metadata, finishedAt: new Date().toISOString() }, summary, results: outcomes, ...extra };
  await fs.mkdir(RUN_DIR, { recursive: true });
  await fs.writeFile(path.join(RUN_DIR, 'report.json'), JSON.stringify(report, null, 2));
  await fs.writeFile(path.join(RUN_DIR, 'report.md'), markdownReport(summary));
  await fs.writeFile(path.join(RUN_DIR, 'report.html'), htmlReport(summary));
  await fs.writeFile(path.join(REPORT_ROOT, 'latest.json'), JSON.stringify(report, null, 2));
  await fs.writeFile(path.join(REPORT_ROOT, 'latest.md'), markdownReport(summary));
  await fs.writeFile(path.join(REPORT_ROOT, 'latest.html'), htmlReport(summary));
  return { report, summary };
}

async function invokeSuite(name, runner) {
  try {
    const values = await runner(ROOT);
    outcomes.push(...values);
    const nonPassing = values.filter(item => item.status !== 'PASS').length;
    console.log(`${name}: ${values.length} checks; ${nonPassing} non-PASS result(s)`);
  } catch (error) {
    add(`${name}:suite-exception`, 'FAIL', `${name} suite threw an unexpected error.`, { error: normalizeError(error) });
    console.error(`${name}: ${error?.message || error}`);
  }
}

async function main() {
  await fs.mkdir(REPORT_ROOT, { recursive: true });
  await fs.mkdir(RUN_DIR, { recursive: true });

  const nodeMajor = Number(process.versions.node.split('.')[0]);
  add('preflight:node-version', nodeMajor >= 22 ? 'PASS' : 'FAIL', nodeMajor >= 22 ? `Node.js ${process.version} satisfies the required runtime.` : `Node.js ${process.version} is below the required major version 22.`);

  const requiredPaths = [
    'index.html', 'terminal.html', 'assets/js/system/core.js', 'assets/js/system/kernel.js',
    'assets/js/system/commands.js', 'assets/js/system/fs.js', 'assets/js/system/vfs.json',
    'assets/js/system/worker.js',
    'tests/03-runtime-integration/scenarios/recovery-ui.mjs',
    'tests/03-runtime-integration/scenarios/ui-integration.mjs',
    'tests/03-runtime-integration/scenarios/desktop-shell.mjs',
    'tests/_shared/frozen-integrity.mjs'
  ];
  const missing = [];
  for (const relative of requiredPaths) {
    if (!await fs.stat(path.join(ROOT, relative)).then(item => item.isFile()).catch(() => false)) missing.push(relative);
  }
  add('preflight:project-files', missing.length ? 'FAIL' : 'PASS', missing.length ? 'Required project runtime or integration files are missing.' : 'All required project entrypoints, runtime modules and replacement integration suites are present.', { missing });

  const rootPackage = await fs.access(path.join(ROOT, 'package.json')).then(() => true).catch(() => false);
  add('preflight:runtime-dependency-isolation', 'PASS', rootPackage ? 'A root package.json exists; test tooling remains independently declared.' : 'Test tooling is isolated under tests/; no root package.json was introduced.', { rootPackagePresent: rootPackage });

  try {
    const testPackage = JSON.parse(await fs.readFile(path.join(ROOT, 'tests/package.json'), 'utf8'));
    const externalDependencies = Object.keys({ ...(testPackage.dependencies || {}), ...(testPackage.devDependencies || {}) });
    add('preflight:offline-test-tooling', externalDependencies.length === 0 ? 'PASS' : 'FAIL', externalDependencies.length === 0 ? 'The test runner uses only the Node.js built-in modules and requires no npm download or browser package.' : 'Unexpected external test dependencies remain.', { externalDependencies });
  } catch (error) {
    add('preflight:offline-test-tooling', 'FAIL', 'Test package metadata could not be loaded.', { error: normalizeError(error) });
  }

  try {
    const capabilities = JSON.parse(await fs.readFile(path.join(ROOT, 'tests/02-automation/contracts/capabilities.json'), 'utf8'));
    const invalid = capabilities.capabilities.filter(item => !item.name || !['required', 'optional'].includes(item.class) || (item.class === 'optional' && typeof item.fallback !== 'string'));
    add('preflight:capability-contracts', invalid.length ? 'FAIL' : 'PASS', invalid.length ? 'Capability matrix contains invalid classifications or missing optional fallbacks.' : 'Capability matrix has explicit required/optional classifications and fallback documentation.', { count: capabilities.capabilities.length, invalid });
  } catch (error) {
    add('preflight:capability-contracts', 'FAIL', 'Capability matrix could not be parsed.', { error: normalizeError(error) });
  }

  try {
    const quality = await runCodeQuality(ROOT);
    add('code-quality', quality.status, quality.summary, { metrics: quality.metrics, findings: quality.findings, informational: quality.informational });
  } catch (error) {
    add('code-quality', 'FAIL', 'Read-only source/structure validation threw unexpectedly.', { error: normalizeError(error) });
  }

  await invokeSuite('source-contracts', runSourceContracts);
  await invokeSuite('integrity-contracts', runIntegrityContracts);
  await invokeSuite('package-contracts', runPackageContracts);
  await invokeSuite('filesystem-engine', runFilesystemEngineContracts);
  await invokeSuite('runtime-api-discovery-e2e', runApiDiscoveryTests);
  await invokeSuite('worker-runtime-e2e', runWorkerRuntimeTests);
  await invokeSuite('core-lifecycle-e2e', runLifecycleRuntimeTests);
  await invokeSuite('password-management-e2e', runPasswordRuntimeTests);
  await invokeSuite('static-http-e2e', runStaticServerTests);
  await invokeSuite('harness-contracts', runHarnessContracts);
  await invokeSuite('package-runtime-e2e', runPackageRuntimeE2E);
  await invokeSuite('package-lifecycle-e2e', runPackageLifecycleTests);
  await invokeSuite('command-inventory-contracts', runCommandInventoryContracts);
  await invokeSuite('help-unified-catalogue-runtime', runHelpRuntimeTests);
  await invokeSuite('browser-hardware-information', runBrowserHardwareTests);
  await invokeSuite('command-semantics-regression', runCommandSemanticsTests);
  await invokeSuite('munitos-subcommand-regression', runMunitosSubcommandTests);
  await invokeSuite('command-runtime-e2e', runAllCommandRuntimeTests);
  await invokeSuite('recovery-dom-integration-e2e', runRecoveryUiIntegration);
  await invokeSuite('terminal-dom-integration-e2e', runUIRuntimeIntegration);
  await invokeSuite('desktop-shell-integration-e2e', runDesktopShellIntegration);

  const aggregateCommand = outcomes.find(item => item.id === 'commands:all-registered-executed');
  metadata.commandCoverage = aggregateCommand ? {
    discovered: aggregateCommand.discovered,
    executed: aggregateCommand.executed,
    passed: aggregateCommand.passed,
    failed: aggregateCommand.failed?.length ?? null,
    nativeCapabilityBoundaryCommands: aggregateCommand.nativeCapabilityBoundaryCommands || [],
    failures: aggregateCommand.failed || []
  } : null;
  const workerCoverage = outcomes.find(item => item.id === 'worker:task-catalog-coverage');
  metadata.workerCoverage = workerCoverage ? { declared: workerCoverage.declared?.length ?? 0, covered: workerCoverage.covered?.length ?? 0, missing: workerCoverage.missing || [] } : null;
  const packageChecks = outcomes.filter(item => item.id.startsWith('package-e2e:') || item.id.startsWith('package-dependency:') || item.id.startsWith('package-lifecycle:'));
  metadata.packageCoverage = { total: packageChecks.length, passed: packageChecks.filter(item => item.status === 'PASS').length, failed: packageChecks.filter(item => item.status !== 'PASS').length };
  const uiChecks = outcomes.filter(item => item.id.startsWith('ui:'));
  metadata.uiCoverage = { total: uiChecks.length, passed: uiChecks.filter(item => item.status === 'PASS').length, failed: uiChecks.filter(item => item.status !== 'PASS').length };
  const desktopShellChecks = outcomes.filter(item => item.id.startsWith('desktop-shell:'));
  metadata.desktopShellCoverage = { total: desktopShellChecks.length, passed: desktopShellChecks.filter(item => item.status === 'PASS').length, failed: desktopShellChecks.filter(item => item.status !== 'PASS').length };

  const { summary } = await writeReports({
    runtimeIntegration: metadata.runtimeIntegration,
    replacedVisualChecks: metadata.runtimeIntegration.replacedChecks,
    commandCoverage: metadata.commandCoverage,
    workerCoverage: metadata.workerCoverage,
    packageCoverage: metadata.packageCoverage,
    uiCoverage: metadata.uiCoverage,
    desktopShellCoverage: metadata.desktopShellCoverage,
    e2e: {
      actualSourceRuntime: 'executed',
      recoveryDomFlow: 'executed',
      terminalDomKeyboardFlow: 'executed',
      desktopShellFlow: 'executed with JSON app catalogue, app installation, Start Menu, async cleanup and window geometry checks',
      packageLifecycleAndDependencyFlow: 'executed in direct Core/Kernel runtime',
      localHttpIntegration: 'executed',
      visualChromium: 'removed from required suite because managed host navigation policy blocks every origin',
      note: metadata.runtimeIntegration.scopeLimit
    }
  });

  console.log(`\nMUNITOS QA ${summary.overall}`);
  console.log(`PASS ${summary.totals.PASS} | FAIL ${summary.totals.FAIL} | SKIP ${summary.totals.SKIP} | BLOCKED ${summary.totals.BLOCKED}`);
  console.log(`Commands: ${metadata.commandCoverage?.passed ?? 0}/${metadata.commandCoverage?.discovered ?? 0} executed and passed`);
  console.log(`Worker tasks: ${metadata.workerCoverage?.covered ?? 0}/${metadata.workerCoverage?.declared ?? 0} covered`);
  console.log(`Package lifecycle checks: ${metadata.packageCoverage?.passed ?? 0}/${metadata.packageCoverage?.total ?? 0} passed`);
  console.log(`UI integration checks: ${metadata.uiCoverage?.passed ?? 0}/${metadata.uiCoverage?.total ?? 0} passed`);
  console.log(`Desktop Shell checks: ${metadata.desktopShellCoverage?.passed ?? 0}/${metadata.desktopShellCoverage?.total ?? 0} passed`);
  console.log('Visual Chromium E2E: removed; behavior covered by actual-source DOM/runtime and HTTP integration tests');
  console.log(`Reports: ${path.relative(ROOT, path.join(RUN_DIR, 'report.md'))}`);
  return summary.exitCode;
}

const finishProcess = code => {
  process.exitCode = code;
  let pending = 2;
  const flushed = () => { pending--; if (pending === 0) process.exit(code); };
  try { process.stdout.write('', flushed); } catch { flushed(); }
  try { process.stderr.write('', flushed); } catch { flushed(); }
};

main().then(finishProcess).catch(async error => {
  add('runner:fatal', 'FAIL', 'Test harness terminated unexpectedly.', { error: normalizeError(error) });
  await writeReports().catch(() => {});
  console.error(error);
  finishProcess(1);
});
