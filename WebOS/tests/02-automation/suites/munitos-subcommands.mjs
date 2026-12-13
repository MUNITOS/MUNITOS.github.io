import { createMunitosRuntime, executeMunitosCommand } from '../../_shared/munitos-vm.mjs';
import { result, normalizeError } from '../../_shared/assertions.mjs';

const strip = value => String(value ?? '')
  .replace(/<[^>]*>/g, '')
  .replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

export async function runMunitosSubcommandTests(root) {
  const outcomes = [];
  const add = (id, passed, summary, details = {}) => outcomes.push(result(id, passed ? 'PASS' : 'FAIL', summary, details));
  let runtime;
  try {
    runtime = await createMunitosRuntime(root);

    const uiOnlyCommands = [
      'status', 'profile', 'boot', 'probe', 'scan', 'capabilities', 'experimental',
      'gpu', 'memory', 'scheduler', 'network', 'resources', 'isolation', 'cache',
      'optimize', 'tune', 'benchmark', 'clean'
    ];
    for (const command of uiOnlyCommands) {
      const execution = await executeMunitosCommand(runtime, `munitos ${command}`);
      add(`munitos-subcommands:unattached-ui-${command}`,
        execution.exitCode === 1 && /UI runtime diagnostics are not attached/.test(strip(execution.output)),
        `munitos ${command} explicitly reports that its UI diagnostics provider is unavailable instead of returning fabricated metrics or success.`,
        { exitCode: execution.exitCode, output: strip(execution.output) });
    }

    const headlessSelftest = await executeMunitosCommand(runtime, 'munitos selftest');
    const headlessText = strip(headlessSelftest.output);
    add('munitos-subcommands:selftest-headless-skips-ui-checks',
      headlessSelftest.exitCode === 0 && /Self-test: 3 passed, 0 failed, 9 skipped\./.test(headlessText)
        && !/^FAIL /m.test(headlessText) && /PASS worker-sum/.test(headlessText)
        && /PASS central-package-api/.test(headlessText) && /PASS fs-service/.test(headlessText),
      'Self-test skips UI-only probes when that subsystem is not loaded, while still verifying worker, package bridge and VFS services.',
      { exitCode: headlessSelftest.exitCode, output: headlessText });

    const help = await executeMunitosCommand(runtime, 'munitos help');
    const version = await executeMunitosCommand(runtime, 'munitos version');
    add('munitos-subcommands:help-and-version', help.exitCode === 0 && /munitos worker start\|stop\|status\|benchmark\|run/.test(strip(help.output))
      && version.exitCode === 0 && /MUNITOS 2\.9\.1/.test(strip(version.output)),
    'Core-owned help and version commands remain available without UI diagnostics.',
    { help: strip(help.output), version: strip(version.output) });

    const workerStatus = await executeMunitosCommand(runtime, 'munitos worker status');
    const workerSum = await executeMunitosCommand(runtime, `munitos worker run sum '{"values":[19,23]}'`);
    const workerBenchmark = await executeMunitosCommand(runtime, 'munitos worker benchmark', { timeoutMs: 45000 });
    const workerSumText = strip(workerSum.output);
    const workerBenchText = strip(workerBenchmark.output);
    add('munitos-subcommands:worker-status', workerStatus.exitCode === 0
      && /MUNITOS Worker Pool/.test(strip(workerStatus.output)) && !/undefined|null/.test(strip(workerStatus.output)),
    'Worker status reports concrete state and avoids undefined/null fields.',
    { exitCode: workerStatus.exitCode, output: strip(workerStatus.output) });
    add('munitos-subcommands:worker-run-json', workerSum.exitCode === 0 && /"total":42/.test(workerSumText),
    'Worker run forwards structured JSON input and returns the expected sum result.',
    { exitCode: workerSum.exitCode, output: workerSumText });
    add('munitos-subcommands:worker-benchmark', workerBenchmark.exitCode === 0
      && /Worker benchmark: \d+ worker\(s\)/.test(workerBenchText)
      && !/undefined|NaN/.test(workerBenchText),
    'Worker benchmark reports valid per-worker measurements without missing or non-numeric fields.',
    { exitCode: workerBenchmark.exitCode, output: workerBenchText });

                                                                                   
                                                                           
    let cacheState = { entries: 3, limit: 192, bytes: 384, hits: 7, misses: 2, hitRate: 78 };
    const cache = {
      status: () => ({ ...cacheState }),
      clear: () => { cacheState = { entries: 0, limit: 192, bytes: 0, hits: 0, misses: 0, hitRate: 0 }; return true; },
      sweep: () => { cacheState = { ...cacheState, entries: Math.max(0, cacheState.entries - 1), bytes: Math.max(0, cacheState.bytes - 128) }; return { ...cacheState }; }
    };
    const resources = { targetWorkers: 2, activeWorkers: 2, pressure: 'normal', memoryBudget: 8 };
    const capabilities = Object.fromEntries(Array.from({ length: 24 }, (_, index) => [`capability${String(index + 1).padStart(2, '0')}`, { state: 'supported', detail: 'QA provider' }]));
    const uiSnapshot = () => ({
      version: '2.9.1', phase: 'ready', profile: 'desktop',
      browser: { family: 'QA Browser', version: '1' },
      metrics: { fps: 60, frameTime: 16.67, score: 95, responsiveness: 'responsive', longTasks: 0, longTaskTotal: 0, interactionLatency: 5, domNodes: 10, requestBlocks: 2, heapPressure: 'normal', memory: { used: 1048576, limit: 8388608, ratio: 0.125 } },
      capabilities, experimental: {}, gpu: { webgl: { supported: false, webgl2: false }, webgpu: { state: 'unsupported', detail: 'not exposed' } },
      profiler: { running: true, longTaskObserver: false, eventTimingObserver: false },
      render: { enabled: true, optimized: 2, mode: 'active' },
      contentWindowing: { enabled: true, mode: 'auto', mounted: 2, items: 2, detached: 0 },
      network: { enabled: true, origins: 1, preconnects: 1 }, resources: { ...resources }, cache: cache.status(),
      worker: runtime.sandbox.MUNITOSWorkerAPI.status()
    });
    const optimizer = {
      snapshot: uiSnapshot,
      boot: async () => uiSnapshot(),
      bootSnapshot: () => ({ phase: 'ready', startedAt: 1, readyAt: 2, cleanup: {}, migration: {}, actions: [] }),
      scan: async () => ({ capabilities, browser: { family: 'QA Browser', version: '1' }, metrics: { score: 95, responsiveness: 'responsive' } }),
      capabilities: () => capabilities,
      experimental: () => ({}),
      isolation: () => ({ secureContext: false, crossOriginIsolated: false, sharedArrayBuffer: false, serviceWorker: true }),
      windowingEngine: { status: () => uiSnapshot().contentWindowing },
      render: { status: () => uiSnapshot().render },
      cache,
      network: { scan: () => ({ origins: 1, preconnects: 1, connection: { effectiveType: '4g', downlink: 10, rtt: 20, saveData: false } }) },
      resources: { status: () => ({ ...resources }), rebalance: () => ({ cores: 4, ...resources, memoryGB: 8 }) },
      optimize: async () => ({ score: 96, responsiveness: 'responsive', worker: { strategy: 'url-classic' } }),
      tune: async () => ({ after: { action: 'balanced', score: 96, responsiveness: 'responsive' } }),
      benchmark: async () => ({
        baseline: { iterations: 1000, elapsedMs: 2, opsPerSecond: 500000 },
        optimized: { iterations: 1000, elapsedMs: 1.5, opsPerSecond: 666667, yields: 2 },
        worker: { iterations: 1000, elapsed: 3, opsPerSecond: 333333 }
      }),
      cleanup: async () => ({ maintenance: { memoryPressure: 'normal', localStorageKeys: 0, cookieBytes: 0, caches: [], indexedDB: [] } })
    };
    const bound = runtime.internalApi.ui.bindDiagnosticsProvider(() => ({ optimizer, boot: optimizer }));
    add('munitos-subcommands:core-ui-diagnostics-binding', bound === true,
      'The Core accepts one UI diagnostics provider through its explicit binding contract.', { bound });

    const uiCommands = [
      ['status', 'MUNITOS 2.9.1 runtime status'],
      ['profile', 'MUNITOS Runtime Profiler'],
      ['boot', 'MUNITOS 2.9.1 Boot Trace'],
      ['probe', 'MUNITOS Managed Runtime 2.9.1'],
      ['scan', 'Capability scan complete:'],
      ['capabilities', 'MUNITOS Capability Matrix'],
      ['experimental', 'Managed Runtime Experimental Feature Matrix'],
      ['gpu', 'GPU Capability Report'],
      ['memory', 'Memory Telemetry'],
      ['scheduler', 'Scheduler Engine'],
      ['network', 'Network Optimizer'],
      ['resources', 'Adaptive Resource Governor'],
      ['isolation', 'Managed Runtime Isolation'],
      ['cache', 'MUNITOS TTL/LRU Cache'],
      ['optimize', 'Optimization complete. Score 96'],
      ['tune', 'Adaptive tuning: balanced'],
      ['benchmark', 'Main-thread baseline: 1000 operations'],
      ['clean', 'Runtime maintenance complete. No user files or package state were deleted.']
    ];
    for (const [command, expected] of uiCommands) {
      const execution = await executeMunitosCommand(runtime, `munitos ${command}`, { timeoutMs: 45000 });
      const output = strip(execution.output);
      add(`munitos-subcommands:attached-ui-${command}`, execution.exitCode === 0 && output.includes(expected)
        && !/undefined|NaN/.test(output),
      `munitos ${command} uses the attached Core-bound UI diagnostics provider and returns a well-formed report.`,
      { exitCode: execution.exitCode, output });
    }

    const clean = await executeMunitosCommand(runtime, 'munitos clean');
    const cacheText = strip(clean.output);
    add('munitos-subcommands:clean-cache-count', clean.exitCode === 0 && /Cache sweep: 3 active entries/.test(cacheText)
      && !/undefined/.test(cacheText),
    'munitos clean reports the numeric cache entry count and maintenance fields, never undefined.',
    { exitCode: clean.exitCode, output: cacheText });

    const cacheClear = await executeMunitosCommand(runtime, 'munitos cache clear');
    const cacheStatusAfterClear = strip(cacheClear.output);
    const cacheSweep = await executeMunitosCommand(runtime, 'munitos cache sweep');
    add('munitos-subcommands:cache-clear-sweep', cacheClear.exitCode === 0 && /Entries: 0\/192/.test(cacheStatusAfterClear)
      && cacheSweep.exitCode === 0 && /Expired cache entries swept/.test(strip(cacheSweep.output)),
    'Cache clear and sweep report success only when the underlying cache API returns valid results.',
    { clear: cacheStatusAfterClear, sweep: strip(cacheSweep.output) });

    const attachedSelftest = await executeMunitosCommand(runtime, 'munitos selftest');
    const attachedText = strip(attachedSelftest.output);
    add('munitos-subcommands:selftest-attached-ui', attachedSelftest.exitCode === 0
      && /Self-test: 12 passed, 0 failed, 0 skipped\./.test(attachedText)
      && !/^FAIL /m.test(attachedText),
    'Self-test validates the attached UI optimizer, managed services and worker task without false failures.',
    { exitCode: attachedSelftest.exitCode, output: attachedText });

    const originalSnapshot = optimizer.snapshot;
    optimizer.snapshot = () => ({ ...originalSnapshot(), phase: 'starting' });
    const failingSelftest = await executeMunitosCommand(runtime, 'munitos selftest');
    optimizer.snapshot = originalSnapshot;
    const failingText = strip(failingSelftest.output);
    add('munitos-subcommands:selftest-failure-exit-code', failingSelftest.exitCode === 1
      && /^FAIL optimizer-boot/m.test(failingText)
      && /Self-test: \d+ passed, 1 failed, 0 skipped\./.test(failingText),
    'Self-test returns a non-zero command exit code whenever an active diagnostic check fails.',
    { exitCode: failingSelftest.exitCode, output: failingText });
  } catch (error) {
    outcomes.push(result('munitos-subcommands:unexpected-error', 'FAIL', 'MUNITOS subcommand regression suite threw unexpectedly.', { error: normalizeError(error) }));
  } finally {
    try { await runtime?.close(); } catch { }
  }
  return outcomes;
}
