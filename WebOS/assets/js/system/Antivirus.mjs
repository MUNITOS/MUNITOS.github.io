(() => {
    'use strict';
    const VERSION = '3.0.0';
    const MAX_SOURCE_CHARS = 750000;
    const MAX_PACKAGE_FILES = 128;
    const MAX_PACKAGE_BYTES = 4 * 1024 * 1024;
    const isRecord = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const isDeepFrozen = (value, seen = new WeakSet()) => { if (!value || typeof value !== 'object') return true; if (seen.has(value)) return true; if (!Object.isFrozen(value)) return false; seen.add(value); return Reflect.ownKeys(value).every(key => isDeepFrozen(value[key], seen)); };
    const validateTree = (tree, depth = 0) => { if (!isRecord(tree) || depth > 12) return false; return Object.entries(tree).every(([key, node]) => (key === '*' || /^[a-z0-9][a-z0-9_-]{0,63}$/.test(key)) && (typeof node === 'string' ? node.length <= 240 : isRecord(node) && Object.keys(node).every(field => ['description', 'help', 'usage', 'subcommands'].includes(field)) && isRecord(node.subcommands) && ['description', 'help', 'usage'].every(field => node[field] === undefined || (typeof node[field] === 'string' && node[field].length <= (field === 'usage' ? 240 : 500))) && validateTree(node.subcommands, depth + 1))); };
    const byteLength = value => new TextEncoder().encode(String(value ?? '')).byteLength;
    const safeName = value => String(value ?? '').trim().toLowerCase();
    const unavailable = (error, mode = 'package', packageName = '') => Object.freeze({
        version: VERSION, available: false, mode, packageName,
        riskPercentage: null, status: 'unavailable', installable: false, structure: Object.freeze({ valid: false, installable: false, findingCount: 0, findings: Object.freeze([]) }), summary: `Static analysis unavailable: ${String(error || 'UNKNOWN').slice(0, 120)}`,
        error: String(error || 'ANTIVIRUS_UNAVAILABLE').slice(0, 120), findings: Object.freeze([]),
        metrics: Object.freeze({ bytes: 0, files: 0, findings: 0, high: 0, medium: 0, analysisMs: 0 })
    });
    const validateWorkerResult = (value, mode, packageName) => isRecord(value) && value.version === '3.0.0' && value.available === true && value.mode === mode &&
        value.packageName === (mode === 'package' ? packageName : '') && Array.isArray(value.findings) &&
        typeof value.riskPercentage === 'number' && Number.isFinite(value.riskPercentage) && value.riskPercentage >= 0 && value.riskPercentage <= 100;
    const scanWorker = async (source, mode, packageName = '', dependencies = []) => {
        if (typeof source !== 'string' || !source.trim()) return unavailable('ANTIVIRUS_SOURCE_INVALID', mode, packageName);
        if (source.length > MAX_SOURCE_CHARS || byteLength(source) > MAX_PACKAGE_BYTES) return unavailable('ANTIVIRUS_SOURCE_LIMIT', mode, packageName);
        const worker = globalThis.MUNITOSWorkerAPI;
        if (typeof worker?.run !== 'function') return unavailable('WORKER_UNAVAILABLE', mode, packageName);
        try {
            const result = await worker.run('antivirus-scan', {
                source, mode, packageName,
                allowedDependencies: dependencies.filter(item => typeof item === 'string').slice(0, 128)
            }, { timeout: 30000, cache: false, flag: 'analysis' });
            if (!validateWorkerResult(result, mode, packageName)) return unavailable('ANTIVIRUS_WORKER_RESULT_INVALID', mode, packageName);
            return result;
        } catch (error) {
            return unavailable(error?.message || 'ANTIVIRUS_WORKER_FAILED', mode, packageName);
        }
    };
    const scanPackage = async (artifact, options = {}) => {
        const input = artifact;
        if (!isRecord(input) || !isRecord(input.manifest) || !Array.isArray(input.files)) return unavailable('ANTIVIRUS_PACKAGE_INPUT_INVALID', 'package');
        const manifest = input.manifest;
        const name = safeName(manifest.name);
        const schemaKeys = ['name', 'version', 'description', 'help', 'usage', 'subcommands', 'dependencies'];
        const requiredKeys = ['name', 'version', 'description', 'help', 'usage', 'subcommands'];
        const schemaValid = isDeepFrozen(manifest)
            && Object.keys(manifest).every(key => schemaKeys.includes(key))
            && requiredKeys.every(key => Object.prototype.hasOwnProperty.call(manifest, key))
            && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(name)
            && /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(String(manifest.version || ''))
            && typeof manifest.description === 'string' && Boolean(manifest.description.trim())
            && typeof manifest.help === 'string' && Boolean(manifest.help.trim())
            && typeof manifest.usage === 'string' && Boolean(manifest.usage.trim())
            && validateTree(manifest.subcommands)
            && (manifest.dependencies === undefined || (Array.isArray(manifest.dependencies) && manifest.dependencies.length <= 128 && manifest.dependencies.every(item => typeof item === 'string' && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(item))));
        if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(name)) return unavailable('ANTIVIRUS_PACKAGE_NAME_INVALID', 'package', name);
        if (input.files.length < 1 || input.files.length > MAX_PACKAGE_FILES) return unavailable('ANTIVIRUS_PACKAGE_FILE_COUNT_LIMIT', 'package', name);
        if (!schemaValid) return Object.freeze({ ...unavailable('ANTIVIRUS_MANIFEST_STRUCTURE_INVALID', 'package', name), installable: false, structure: Object.freeze({ valid: false, installable: false, findingCount: 1, findings: Object.freeze([Object.freeze({ severity: 'high', code: 'MANIFEST_STRUCTURE_INVALID', reason: 'Manifest is invalid or is not deeply frozen.' })]) }) });
        const paths = new Set();
        let totalBytes = 0;
        const sources = [];
        const scriptFiles = [];
        const structureFindings = [];
        for (const file of input.files) {
            if (!isRecord(file) || typeof file.path !== 'string' || typeof file.content !== 'string') return unavailable('ANTIVIRUS_PACKAGE_FILE_INVALID', 'package', name);
            const path = file.path.replaceAll('\\', '/').normalize('NFC');
            if (!path || path.startsWith('/') || path.split('/').some(part => !part || part === '.' || part === '..')) {
                structureFindings.push({ severity: 'high', code: 'PACKAGE_PATH_INVALID', reason: `Invalid package path: ${path.slice(0, 120)}` });
                continue;
            }
            const key = path.toLocaleLowerCase();
            if (paths.has(key)) structureFindings.push({ severity: 'high', code: 'PACKAGE_PATH_COLLISION', reason: `Duplicate package path: ${path.slice(0, 120)}` });
            paths.add(key);
            totalBytes += byteLength(file.content);
            if (totalBytes > MAX_PACKAGE_BYTES) return unavailable('ANTIVIRUS_PACKAGE_SIZE_LIMIT', 'package', name);
            if (/\.(?:wasm|dll|so|dylib|exe)$/i.test(path)) structureFindings.push({ severity: 'medium', code: 'PACKAGE_BINARY_RESOURCE', reason: `Uninspectable binary resource: ${path.slice(0, 120)}` });
            if (/\.js$/i.test(path)) structureFindings.push({ severity: 'high', code: 'PACKAGE_LEGACY_JS_EXTENSION', reason: `Legacy .js package files are not accepted; rename the module to .mjs: ${path.slice(0, 120)}` });
            if (/\.(?:mjs|cjs|js|json|html|css|txt)$/i.test(path)) sources.push(`\n/* PACKAGE FILE: ${path} */\n${file.content}`);
            if (/\.(?:mjs|cjs|js)$/i.test(path)) scriptFiles.push({ path, content: file.content });
        }
        const entry = String(input.entryPoint || 'index.mjs');
        if (!entry.toLowerCase().endsWith('.mjs')) structureFindings.push({ severity: 'high', code: 'PACKAGE_ENTRY_EXTENSION_INVALID', reason: `Package entry point must be an MJS module: ${entry}` });
        if (!paths.has(entry.normalize('NFC').toLocaleLowerCase())) structureFindings.push({ severity: 'high', code: 'PACKAGE_ENTRY_MISSING', reason: `Entry point is absent: ${entry}` });
        const dependencyList = manifest.dependencies === undefined ? [] : manifest.dependencies;
        for (const dependency of dependencyList) {
            if (typeof dependency !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(dependency) || dependency.toLowerCase() === name)
                structureFindings.push({ severity: 'high', code: 'PACKAGE_DEPENDENCY_INVALID', reason: `Invalid dependency: ${String(dependency).slice(0, 100)}` });
        }
        const manifestFields = [
            `name: ${JSON.stringify(name)}`,
            `version: ${JSON.stringify(manifest.version)}`,
            `description: ${JSON.stringify(manifest.description)}`,
            `help: ${JSON.stringify(manifest.help)}`,
            `usage: ${JSON.stringify(manifest.usage)}`,
            `subcommands: ${JSON.stringify(manifest.subcommands)}`,
            ...(manifest.dependencies === undefined ? [] : [`dependencies: ${JSON.stringify(dependencyList)}`])
        ];
        const manifestSource = `const freezeManifest = value => { const seen = new WeakSet(); const freeze = item => { if (!item || typeof item !== 'object' || seen.has(item)) return item; seen.add(item); for (const key of Reflect.ownKeys(item)) freeze(item[key]); return Object.freeze(item); }; return freeze(value); };\nconst MANIFEST = freezeManifest({ ${manifestFields.join(', ')} });`;
        const originalSource = sources.join('\n');
        if (!/\bconst\s+freezeManifest\s*=/.test(originalSource) || !/\bconst\s+MANIFEST\s*=\s*freezeManifest\s*\(\s*\{/.test(originalSource)) structureFindings.push({ severity: 'high', code: 'PACKAGE_MANIFEST_NOT_FROZEN', reason: 'Package source must recursively freeze its complete MANIFEST in one declaration.' });
        const source = `${manifestSource}\n${originalSource}`;
        const configuredDependencies = Array.isArray(options?.allowedDependencies) ? options.allowedDependencies : input.allowedDependencies;
        const allowedDependencies = Array.isArray(configuredDependencies) ? configuredDependencies : [];
        const result = await scanWorker(source, 'package', name, allowedDependencies);
        if (!result.available) return result;
        const perFileResults = await Promise.all(scriptFiles.map(file => scanWorker(file.content, 'package', name, allowedDependencies)));
        const perFileScores = perFileResults.filter(item => item.available === true && Number.isFinite(Number(item.riskPercentage))).map(item => Math.max(0, Math.min(100, Math.round(100 - Number(item.riskPercentage)))));
        const averageJavaScriptSecurity = perFileScores.length ? Math.round(perFileScores.reduce((sum, score) => sum + score, 0) / perFileScores.length) : null;
        const findings = [...result.findings, ...structureFindings].slice(0, 128);
        const high = findings.filter(item => item.severity === 'high').length;
        const medium = findings.filter(item => item.severity === 'medium').length;
        const risk = Math.max(result.riskPercentage, Math.min(100, findings.reduce((sum, item) => sum + (item.severity === 'high' ? 20 : item.severity === 'medium' ? 8 : 3), 0)));
        const status = risk >= 65 || high >= 2 ? 'dangerous' : risk >= 12 || high || medium ? 'suspicious' : 'safe';
        const structuralFailures = findings.filter(item => item.severity === 'high' && /^(?:MANIFEST_|PACKAGE_(?:PATH_|ENTRY_|DEPENDENC|ACTIVATE|DEACTIVATE|EXPORT|GLOBAL_EXPORT))/.test(item.code));
        const installable = structuralFailures.length === 0;
        const publicFindings = findings.map(item => Object.freeze({ severity: item.severity, code: item.code, reason: String(item.reason || '').slice(0, 600) }));
        const publicStructureFindings = structuralFailures.map(item => Object.freeze({ severity: item.severity, code: item.code, reason: String(item.reason || '').slice(0, 600) }));
        return Object.freeze({
            ...result, version: VERSION, mode: 'package', packageName: name, riskPercentage: risk, status, installable,
            averageJavaScriptSecurity,
            javascriptFiles: scriptFiles.length,
            structure: Object.freeze({ valid: installable, installable, findingCount: publicStructureFindings.length, findings: Object.freeze(publicStructureFindings) }),
            summary: `${status}: ${findings.length} security finding(s); structure ${installable ? 'valid' : 'rejected'}; JavaScript average ${averageJavaScriptSecurity === null ? 'unavailable' : averageJavaScriptSecurity + '/100'}`,
            findings: Object.freeze(publicFindings),
            metrics: Object.freeze({ ...result.metrics, bytes: totalBytes, files: input.files.length, javascriptFiles: scriptFiles.length, findings: findings.length, high, medium, structuralFailures: publicStructureFindings.length })
        });
    };
    const api = Object.freeze({ scanPackage });
    Object.defineProperty(globalThis, 'MUNITOSAntivirusAPI', { value: api, writable: false, configurable: false, enumerable: true });
})();
