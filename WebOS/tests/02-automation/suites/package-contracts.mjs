import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { result } from '../../_shared/assertions.mjs';

function loadPackage(source) {
  const sandbox = { module: { exports: {} }, setTimeout, clearTimeout, AbortController, URL, fetch: async () => ({}) };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { timeout: 2000 });
  return { exported: sandbox.module.exports, sandbox };
}
const outputText = entries => entries.map(item => String(item?.text || '')).join('\n');
const deeplyFrozen = value => !value || typeof value !== 'object' || (Object.isFrozen(value) && Reflect.ownKeys(value).every(key => deeplyFrozen(value[key])));
const directApi = Object.freeze({
  execution: 'direct',
  question: async () => 'ok',
  network: Object.freeze({ fetch: async () => ({ ok: true, status: 200, text: async () => 'ok' }) }),
  window: {}, filesystem: {}
});

export async function runPackageContracts(root) {
  const outcomes = [];
  const source = await fs.readFile(path.join(root, 'assets/js/pkg/test/test.js'), 'utf8');
  const pkg = loadPackage(source).exported;
  const manifest = pkg?.manifest;
  const subcommands = Object.keys(manifest?.subcommands || {}).sort();
  const manifestValid = manifest?.name === 'test' && manifest.version === '2.9.1'
    && typeof manifest.description === 'string' && typeof manifest.help === 'string'
    && typeof manifest.usage === 'string' && !Object.hasOwn(manifest, 'permissions')
    && JSON.stringify(subcommands) === JSON.stringify(['paq'])
    && deeplyFrozen(manifest);
  outcomes.push(result('package-test:manifest', manifestValid ? 'PASS' : 'FAIL',
    'The minimal test package exposes only the PAQ command and has no permissions field.',
    { name: manifest?.name, version: manifest?.version, subcommands, hasPermissions: Object.hasOwn(manifest || {}, 'permissions'), frozen: deeplyFrozen(manifest) }));

  const handlers = pkg.activate(directApi);
  outcomes.push(result('package-test:activate', typeof handlers?.test === 'function' ? 'PASS' : 'FAIL', 'test.activate(api) returns the single direct-runtime root command handler.'));
  const paq = await handlers.test({ args: ['paq'] });
  const paqValid = /PAQ: PASS/.test(outputText(paq)) && paq.length >= 1 && paq.every(item => item.cls === 'success');
  outcomes.push(result('package-test:paq', paqValid ? 'PASS' : 'FAIL', 'test paq verifies direct execution and the standard APIs with successful output.', { output: paq }));
  const question = /question: available/.test(outputText(paq));
  outcomes.push(result('package-test:question-always-available', question ? 'PASS' : 'FAIL', 'The standard api.question function is present; no fallback command is required.', { output: paq }));

  const dependentSource = await fs.readFile(path.join(root, 'assets/js/pkg/testdependent/testdependent.js'), 'utf8');
  const dependent = loadPackage(dependentSource);
  dependent.sandbox.__munitos_pkg_test = pkg;
  const depManifest = dependent.exported.manifest;
  const depValid = depManifest?.name === 'testdependent' && depManifest.dependencies?.includes('test')
    && !Object.hasOwn(depManifest, 'permissions') && JSON.stringify(Object.keys(depManifest.subcommands || {}).sort()) === JSON.stringify(['paq'])
    && deeplyFrozen(depManifest);
  outcomes.push(result('package-testdependent:manifest', depValid ? 'PASS' : 'FAIL', 'testdependent keeps only its useful dependency PAQ check and declares no permissions.', { dependencies: depManifest.dependencies, subcommands: Object.keys(depManifest.subcommands || {}), hasPermissions: Object.hasOwn(depManifest, 'permissions') }));
  const depHandler = dependent.exported.activate(directApi).testdependent;
  const depOutput = outputText(await depHandler({ args: ['paq'] }));
  outcomes.push(result('package-testdependent:direct-api', /Dependency test: PASS/.test(depOutput) && /question: available/.test(depOutput) ? 'PASS' : 'FAIL', 'The dependent package can use the direct host APIs and the always-present question API.', { output: depOutput }));

  const wpSource = await fs.readFile(path.join(root, 'assets/js/pkg/wpcrack/wpcrack.js'), 'utf8');
  const wp = loadPackage(wpSource).exported;
  const wpValid = wp.manifest?.name === 'wpcrack' && !Object.hasOwn(wp.manifest, 'permissions')
    && Object.keys(wp.manifest.subcommands || {}).sort().join(',') === 'audit,help,proxy-test'
    && deeplyFrozen(wp.manifest);
  outcomes.push(result('wpcrack:read-only-package-contract', wpValid ? 'PASS' : 'FAIL', 'wpcrack is a read-only public WordPress diagnostic package with no credential or vulnerability-testing commands.', { subcommands: Object.keys(wp.manifest.subcommands || {}), hasPermissions: Object.hasOwn(wp.manifest, 'permissions') }));
  const proxyCalls = [];
  const mockApi = Object.freeze({ network: { fetch: async (url, options) => {
    proxyCalls.push({ url: String(url), options });
    const request = JSON.parse(options.body);
    const isRest = String(request.url).endsWith('/wp-json/');
    return { ok: true, status: 200, url: request.url, text: async () => isRest ? JSON.stringify({ name: 'QA Site', description: 'Public', namespaces: ['wp/v2'] }) : '<html><meta name="generator" content="WordPress 6.0"><div class="wp-content"></div></html>', headers: { get: key => key === 'server' ? 'qa-server' : null } };
  } } });
  const wpHandler = wp.activate(mockApi).wpcrack;
  const wpAudit = outputText(await wpHandler({ args: ['audit', 'https://example.com'] }));
  const correctGateway = proxyCalls.length === 2 && proxyCalls.every(call => call.url.endsWith('/api/proxy') && call.options.method === 'POST');
  const safeReadsOnly = proxyCalls.every(call => JSON.parse(call.options.body).method === 'GET') && proxyCalls.some(call => JSON.parse(call.options.body).url === 'https://example.com/wp-json/');
  outcomes.push(result('wpcrack:uses-cors-envelope', correctGateway && safeReadsOnly && /WordPress indicators: detected/.test(wpAudit) ? 'PASS' : 'FAIL', 'wpcrack uses POST /api/proxy with GET in the JSON envelope for only the public homepage and REST index.', { correctGateway, safeReadsOnly, output: wpAudit, requests: proxyCalls.map(call => JSON.parse(call.options.body).url) }));

  return outcomes;
}
