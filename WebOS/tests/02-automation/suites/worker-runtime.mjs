import fs from 'node:fs/promises';
import path from 'node:path';
import { createMunitosRuntime } from '../../_shared/munitos-vm.mjs';
import { normalizeError, result } from '../../_shared/assertions.mjs';

const EXPECTED_SHA256_ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

function assertTask(assertion, value, extra = {}) {
  switch (assertion) {
    case 'ping': return value?.worker === true && value?.version === '2.9.1';
    case 'sha256-abc': return value?.algorithm === 'SHA-256' && value?.hash === EXPECTED_SHA256_ABC && value?.bytes === 3;
    case 'json-object': return value?.valid === true && value?.type === 'object' && value?.value?.a === 1;
    case 'json-roundtrip': return value?.value?.a === 1 && value?.serialized === '{"a":1}';
    case 'serialize': return value?.serialized === '{"x":1}' && value?.bytes === 7;
    case 'parse-array': return value?.valid === true && value?.type === 'array' && value?.value?.length === 3;
    case 'sum': return value?.total === 6 && value?.count === 3;
    case 'sort': return JSON.stringify(value?.values) === '[1,2,3]' && value?.count === 3;
    case 'sort-by': return value?.items?.[0]?.name === 'a' && value?.items?.[1]?.name === 'b' && value?.direction === 'asc';
    case 'byte-count': return value?.bytes === 6 && value?.characters === 5;
    case 'source-metrics': return value?.lines === 2 && value?.functions === 2 && value?.characters > 0;
    case 'text-search': return value?.count === 2 && JSON.stringify(value?.matches) === '[0,11]';
    case 'antivirus-scan': return value?.available === true && value?.mode === 'normal' && typeof value?.status === 'string' && Array.isArray(value?.findings);
    case 'compress-roundtrip': return value?.format === 'gzip' && value?.data instanceof ArrayBuffer && value?.outputBytes > 0;
    case 'decompress-roundtrip': return value?.data instanceof ArrayBuffer && value?.format === 'gzip' && Buffer.from(value.data).toString('utf8') === 'MUNITOS worker compression round trip';
    case 'benchmark':
    case 'bench': return value?.worker === true && value?.iterations === 1000 && Number.isFinite(value?.checksum) && value?.opsPerSecond > 0;
    case 'stats': return value?.version === '2.9.1' && value?.tasks >= 15 && value?.failures === 0;
    case 'batch': return value?.[0]?.total === 5 && JSON.stringify(value?.[1]?.values) === '[1,2]';
    default: return false;
  }
}

async function expectReject(operation, pattern) {
  try { await operation; return { passed: false, error: 'Operation unexpectedly resolved.' }; }
  catch (error) {
    const message = String(error?.message || error);
    return { passed: pattern.test(message), message, error: normalizeError(error) };
  }
}

export async function runWorkerRuntimeTests(root) {
  const outcomes = [];
  let runtime;
  try {
    const cases = JSON.parse(await fs.readFile(path.join(root, 'tests/02-automation/scenarios/worker-cases.json'), 'utf8'));
    const source = await fs.readFile(path.join(root, 'assets/js/system/worker.js'), 'utf8');
    const declaration = source.match(/const TASK_DEFINITIONS = Object\.freeze\(\{([\s\S]*?)\n\s*\}\);/);
    const declared = declaration ? [...declaration[1].matchAll(/^\s*['"]?([a-z][a-z0-9-]*)['"]?\s*:\s*Object\.freeze\(/gm)].map(match => match[1]).sort() : [];
    const covered = cases.tasks.map(item => item.name).sort();
    const missing = declared.filter(name => !covered.includes(name));
    const extra = covered.filter(name => !declared.includes(name));
    outcomes.push(result('worker:task-catalog-coverage', missing.length === 0 && extra.length === 0 && covered.length === new Set(covered).size ? 'PASS' : 'FAIL',
      `${covered.length}/${declared.length} source-declared Worker tasks have executable runtime cases.`, { declared, covered, missing, extra }));

    runtime = await createMunitosRuntime(root);
    const worker = runtime.sandbox.MUNITOSWorkerAPI;
    outcomes.push(result('worker:public-api', worker && typeof worker.run === 'function' && typeof worker.status === 'function' && typeof worker.dispose === 'function' ? 'PASS' : 'FAIL',
      'The actual Worker runtime exposes run/status/dispose.', { available: Boolean(worker), apiKeys: worker ? Object.keys(worker) : [] }));
    if (!worker) return outcomes;

    const values = new Map();
    for (const item of cases.tasks) {
      try {
        const taskPayload = item.name === 'decompress'
          ? { data: values.get('compress')?.data, format: values.get('compress')?.format || 'gzip' }
          : item.payload;
        const value = await worker.run(item.name, taskPayload, { timeout: item.timeoutMs });
        values.set(item.name, value);
        let passed = assertTask(item.assert, value, { cases });
        let details = { task: item.name, assertion: item.assert, elapsedData: value && typeof value === 'object' ? Object.keys(value) : typeof value };
        if (item.name === 'compress' && passed) {
          const restored = await worker.run('decompress', { data: value.data, format: value.format }, { timeout: item.timeoutMs });
          const text = Buffer.from(restored.data).toString('utf8');
          passed = text === 'MUNITOS worker compression round trip';
          details.roundTripText = text;
          details.restoredBytes = restored.outputBytes;
        }
        outcomes.push(result(`worker:task:${item.name}`, passed ? 'PASS' : 'FAIL', passed ? `Worker task ${item.name} produced its expected result.` : `Worker task ${item.name} violated its result contract.`, details));
      } catch (error) {
        outcomes.push(result(`worker:task:${item.name}`, 'FAIL', `Worker task ${item.name} threw unexpectedly.`, { task: item.name, error: normalizeError(error) }));
      }
    }

    const expectedErrors = [
      ['unknown-task', () => worker.run('not-a-real-task', {}), /WORKER_TASK_NOT_ALLOWED/],
      ['invalid-hash-algorithm', () => worker.run('hash', { data: 'x', algorithm: 'MD5' }), /WORKER_HASH_ALGORITHM_UNSUPPORTED/],
      ['invalid-json', () => worker.run('json', '{bad json'), /JSON|Unexpected token/],
      ['invalid-flag', () => worker.run('sum', { values: [1] }, { flag: 'not-a-flag' }), /WORKER_FLAG_INVALID/],
      ['batch-limit', () => worker.run('batch', { items: Array.from({ length: 65 }, () => ({ type: 'ping', payload: {} })) }), /WORKER_BATCH_LIMIT/]
    ];
    for (const [name, execute, pattern] of expectedErrors) {
      const observed = await expectReject(execute(), pattern);
      outcomes.push(result(`worker:contract:${name}`, observed.passed ? 'PASS' : 'FAIL', observed.passed ? `Worker rejected ${name} with the expected contract error.` : `Worker did not reject ${name} as expected.`, observed));
    }

    const started = Date.now();
    let status = worker.status();
    while ((status.pending > 0 || status.busy > 0 || status.queued > 0) && Date.now() - started < 5000) {
      await new Promise(resolve => setTimeout(resolve, 10));
      status = worker.status();
    }
    outcomes.push(result('worker:pool-drained', status.status === 'ready' && status.pending === 0 && status.queued === 0 && status.busy === 0 ? 'PASS' : 'FAIL',
      status.pending === 0 && status.queued === 0 && status.busy === 0 ? 'Worker queue drained with no pending, queued or busy job.' : 'Worker pool retained pending work after all task contracts completed.', { workerStatus: status }));
    outcomes.push(result('worker:no-unexpected-task-failures', status.failures === 3 && status.completed === cases.tasks.length + 1 ? 'PASS' : 'FAIL', status.failures === 3 && status.completed === cases.tasks.length + 1 ? 'Worker success/error counters match the three deliberately exercised invalid-task contracts.' : 'Worker counters differ from the expected successful tasks and explicit negative-contract tests.', { tasks: status.tasks, completed: status.completed, expectedCompleted: cases.tasks.length + 1, failures: status.failures, expectedFailures: 3, cancelled: status.cancelled }));
  } catch (error) {
    outcomes.push(result('worker:suite-exception', 'FAIL', 'Worker runtime test suite terminated unexpectedly.', { error: normalizeError(error) }));
  } finally {
    try { await runtime?.close(); } catch { }
  }
  return outcomes;
}
