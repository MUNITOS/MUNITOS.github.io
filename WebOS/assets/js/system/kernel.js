(() => {
    'use strict';
    const FILE_VERSION = '2.9.1';
    const PACKAGE_CACHE_KEY_TEMPLATE = 'munitos-terminal-ui:pkg-cache:v1:1';
    const PACKAGE_REGISTRY_KEY = 'munitos-terminal-ui:pkg-registry:v1';
    const LEGACY_PACKAGE_STATE_KEY = 'munitos-terminal-ui:pkg-state:v1';
    const PACKAGE_REGISTRY_VFS_PATH = '/var/lib/munitos/packages/PackageRegistry.json';
    const PACKAGE_INSTALLED_VFS_PATH = '/var/lib/munitos/packages/InstalledPackages.json';
    const PACKAGE_CACHE_VFS_PATH = '/var/cache/munitos/packages/PackageCache.json';
    const PACKAGE_DATA_VFS_DIR = '/var/lib/munitos/packages/data';
    const PACKAGE_NAME_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
    const PACKAGE_CACHE_NAME = 'munitos-package-runtime-v2';
    const PACKAGE_CACHE_VERSION = 2;
    const KERNEL_CONFIG = Object.freeze({ version: FILE_VERSION, packageCacheVersion: 2, packageCacheName: PACKAGE_CACHE_NAME, packageTimeoutMs: 30000, packageLoadRetries: 2, schedulerYieldMs: 0, maxParallelPackages: 12, enableCacheStorage: true, enablePersistentStorage: true, enableBrowserFsAdapters: true });
    const PACKAGE_DEVELOPER_CONTRACT = Object.freeze({
        version: 11,
        manifest: Object.freeze({
            required: Object.freeze(['name', 'version', 'description', 'help', 'usage', 'subcommands']),
            optional: Object.freeze(['dependencies']),
            help: 'canonical package help command: <package-name> help',
            subcommands: 'subcommands describe the command tree and supported command usage',
            dependencies: 'package dependency identifiers only; dependencies control installation order'
        }),
        lifecycle: Object.freeze(['activate(api) receives the direct MUNITOS package API and returns one root command handler', 'deactivate() releases package-owned resources when a package is successfully replaced or the runtime shuts down']),
        runtime: 'packages execute directly in the MUNITOS host page after antivirus scanning and explicit installation approval',
        capabilities: Object.freeze(['window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'fetch', 'MUNITOSCoreAPI', 'MUNITOSKernelAPI', 'MUNITOSFileSystemAPI', 'MUNITOSWorkerAPI', 'MUNITOSAntivirusAPI']),
        prohibited: Object.freeze(['malformed manifest', 'invalid package identity', 'antivirus-dangerous source', 'invalid package command handler']),
        commandOutput: 'handler returns an array of strings or plain line/spacer records; Kernel validates and serializes the result',
        limits: Object.freeze({ sourceCharacters: 1500000, commandCount: 64, inputArguments: 128, outputLines: 500, outputCharacters: 2000 })
    });
    const sha256Fallback = source => {
        const bytes = typeof source === 'string' ? new TextEncoder().encode(source) : new Uint8Array(source);
        const constants = new Uint32Array([
            0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
            0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
            0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
            0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
            0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
            0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
            0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
            0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
        ]);
        const state = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
        const padded = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64);
        padded.set(bytes);
        padded[bytes.length] = 0x80;
        const bitLength = bytes.length * 8;
        const view = new DataView(padded.buffer);
        view.setUint32(padded.length - 8, Math.floor(bitLength / 0x100000000), false);
        view.setUint32(padded.length - 4, bitLength >>> 0, false);
        const words = new Uint32Array(64);
        const rotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
        for (let offset = 0; offset < padded.length; offset += 64) {
            for (let i = 0; i < 16; i++)
                words[i] = view.getUint32(offset + i * 4, false);
            for (let i = 16; i < 64; i++) {
                const x = words[i - 15], y = words[i - 2];
                const sigma0 = rotate(x, 7) ^ rotate(x, 18) ^ (x >>> 3);
                const sigma1 = rotate(y, 17) ^ rotate(y, 19) ^ (y >>> 10);
                words[i] = (words[i - 16] + sigma0 + words[i - 7] + sigma1) >>> 0;
            }
            let [a, b, c, d, e, f, g, h] = state;
            for (let i = 0; i < 64; i++) {
                const upper1 = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25);
                const choose = (e & f) ^ (~e & g);
                const temp1 = (h + upper1 + choose + constants[i] + words[i]) >>> 0;
                const upper0 = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22);
                const majority = (a & b) ^ (a & c) ^ (b & c);
                const temp2 = (upper0 + majority) >>> 0;
                h = g; g = f; f = e; e = (d + temp1) >>> 0;
                d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
            }
            state[0] = (state[0] + a) >>> 0; state[1] = (state[1] + b) >>> 0;
            state[2] = (state[2] + c) >>> 0; state[3] = (state[3] + d) >>> 0;
            state[4] = (state[4] + e) >>> 0; state[5] = (state[5] + f) >>> 0;
            state[6] = (state[6] + g) >>> 0; state[7] = (state[7] + h) >>> 0;
        }
        return Array.from(state, value => value.toString(16).padStart(8, '0')).join('');
    };
    const sha256 = async (source) => {
        const text = String(source ?? '');
        const worker = globalThis.MUNITOSWorkerAPI;
        if (text.length >= 16384 && worker && typeof worker.run === 'function') {
            try {
                const result = await worker.run('hash', { text }, { flag: 'crypto', timeout: 9000, cache: true });
                const hash = String(result?.hash || '').toLowerCase();
                if (/^[a-f0-9]{64}$/.test(hash))
                    return hash;
            }
            catch { }
        }
        if (globalThis.crypto?.subtle && typeof globalThis.TextEncoder === 'function') {
            try {
                const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
                return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('');
            }
            catch { }
        }
        if (typeof TextEncoder === 'function')
            return sha256Fallback(text);
        throw new Error('PACKAGE_HASH_UNAVAILABLE');
    };
    const hashSource = async (source) => {
        const text = String(source ?? '');
        if (!text)
            throw new Error('PACKAGE_HASH_EMPTY');
        return sha256(text);
    };
    const PACKAGE_SOURCE_SNAPSHOT_TTL = 30000;
    const PACKAGE_SOURCE_SNAPSHOT_LIMIT = 24;
    const packageSourceSnapshots = new Map();
    const packageSourceInflight = new Map();
    const packageSourceMetrics = { fetches: 0, networkRequests: 0, cacheStorageHits: 0, cacheHits: 0, joined: 0, failures: 0, lastFetchedAt: 0 };
    const kernelEvents = new Map();
    let packageSecurityBridge = globalThis.MUNITOSAntivirusAPI && typeof globalThis.MUNITOSAntivirusAPI.scanPackage === 'function' ? globalThis.MUNITOSAntivirusAPI : null;
    const nav = globalThis.navigator || {};
    const kernelCapabilities = { phase: 'booting', startedAt: Date.now(), completedAt: 0, score: 0, profile: 'balanced', hardware: { cpuCount: Number(nav.hardwareConcurrency) || 4, memoryGB: Number(nav.deviceMemory) || null, connection: '' }, storage: { quota: 0, usage: 0, usageRatio: 0, persisted: null }, flags: Object.create(null) };
    const onKernelEvent = (event, handler) => { const key = String(event ?? '').trim(); if (!key || typeof handler !== 'function')
        return () => { }; const set = kernelEvents.get(key) || new Set(); set.add(handler); kernelEvents.set(key, set); return () => set.delete(handler); };
    const emitKernelEvent = (event, payload = {}) => { for (const handler of kernelEvents.get(String(event ?? '')) || []) {
        try {
            handler(payload);
        }
        catch { }
    } };
    const capabilitySnapshot = () => Object.freeze({ phase: kernelCapabilities.phase, startedAt: kernelCapabilities.startedAt, completedAt: kernelCapabilities.completedAt, score: kernelCapabilities.score, profile: kernelCapabilities.profile, hardware: Object.freeze({ ...kernelCapabilities.hardware }), storage: Object.freeze({ ...kernelCapabilities.storage }), flags: Object.freeze({ ...kernelCapabilities.flags }) });
    const detectBrowserCapabilities = async (options = {}) => {
        const nav = globalThis.navigator || {};
        const flags = kernelCapabilities.flags;
        const hasWebGL2 = (() => {
            try {
                const canvas = document.createElement('canvas');
                return Boolean(canvas.getContext('webgl2'));
            }
            catch { return false; }
        })();
        const hasWebGPU = Boolean(nav.gpu && typeof nav.gpu.requestAdapter === 'function');
        const map = {
            webWorkers: typeof globalThis.Worker === 'function',
            sharedWorkers: typeof globalThis.SharedWorker === 'function',
            webGPU: hasWebGPU,
            webAssembly: typeof globalThis.WebAssembly === 'object',
            webGL2: hasWebGL2,
            offscreenCanvas: typeof globalThis.OffscreenCanvas === 'function',
            cacheStorage: typeof globalThis.caches?.open === 'function',
            indexedDB: typeof globalThis.indexedDB?.open === 'function',
            serviceWorker: Boolean(nav.serviceWorker),
            storageEstimate: typeof nav.storage?.estimate === 'function',
            storagePersist: typeof nav.storage?.persist === 'function',
            fileSystemAccess: typeof globalThis.showOpenFilePicker === 'function' || typeof globalThis.showDirectoryPicker === 'function',
            opfs: typeof nav.storage?.getDirectory === 'function',
            streams: typeof globalThis.ReadableStream === 'function' && typeof globalThis.TransformStream === 'function',
            compressionStreams: typeof globalThis.CompressionStream === 'function' && typeof globalThis.DecompressionStream === 'function',
            schedulerPostTask: typeof nav.scheduler?.postTask === 'function',
            locks: typeof nav.locks?.run === 'function',
            broadcastChannel: typeof globalThis.BroadcastChannel === 'function',
            sharedArrayBuffer: typeof globalThis.SharedArrayBuffer === 'function',
            crossOriginIsolated: globalThis.crossOriginIsolated === true,
            performance: typeof globalThis.performance?.now === 'function',
            requestIdleCallback: typeof globalThis.requestIdleCallback === 'function',
            intersectionObserver: typeof globalThis.IntersectionObserver === 'function',
            resizeObserver: typeof globalThis.ResizeObserver === 'function'
        };
        for (const key of Object.keys(flags)) flags[key] = Boolean(map[key]);
        flags.workerRuntime = globalThis.MUNITOSWorkerAPI?.status?.() || null;
        kernelCapabilities.hardware.cpuCount = Math.max(1, Number(nav.hardwareConcurrency) || 2);
        kernelCapabilities.hardware.memoryGB = Number.isFinite(Number(nav.deviceMemory)) ? Number(nav.deviceMemory) : null;
        kernelCapabilities.hardware.connection = String(nav.connection?.effectiveType || nav.connection?.type || '');
        if (options.deep === true && typeof nav.storage?.estimate === 'function') {
            try {
                const estimate = await nav.storage.estimate();
                const quota = Number(estimate?.quota) || 0;
                const usage = Number(estimate?.usage) || 0;
                kernelCapabilities.storage = { ...kernelCapabilities.storage, quota, usage, usageRatio: quota > 0 ? usage / quota : 0 };
            }
            catch { }
        }
        if (typeof nav.storage?.persisted === 'function') {
            try { kernelCapabilities.storage.persisted = await nav.storage.persisted(); }
            catch { kernelCapabilities.storage.persisted = null; }
        }
        else kernelCapabilities.storage.persisted = null;
        const supportedCount = Object.values(map).filter(Boolean).length;
        kernelCapabilities.score = Math.round((supportedCount / Math.max(1, Object.keys(map).length)) * 100);
        kernelCapabilities.profile = kernelCapabilities.hardware.cpuCount >= 8 ? 'performance' : kernelCapabilities.hardware.cpuCount >= 4 ? 'balanced' : 'economy';
        kernelCapabilities.phase = 'ready';
        kernelCapabilities.completedAt = Date.now();
        return capabilitySnapshot();
    };
    const scheduleIdle = (callback, timeout = 1500) => {
        if (typeof callback !== 'function') return () => false;
        if (typeof globalThis.requestIdleCallback === 'function') {
            const id = globalThis.requestIdleCallback(() => callback(), { timeout: Math.max(1, Number(timeout) || 1500) });
            return () => { try { globalThis.cancelIdleCallback?.(id); return true; } catch { return false; } };
        }
        const id = setTimeout(callback, Math.max(0, Number(timeout) || 0));
        return () => clearTimeout(id);
    };
    const scheduleCapabilityProbe = () => {
        const run = () => { void detectBrowserCapabilities({ deep: true }).catch(() => { kernelCapabilities.phase = 'degraded'; kernelCapabilities.completedAt = Date.now(); }); };
        scheduleIdle(run, 3200);
    };
    let backgroundRestoreScheduled = false;
    const runtime = {
        state: null,
        coreApi: null,
        fs: null,
        registerCommand: null,
        append: null,
        syncLiveEntries: null,
        refreshStaticRuntimeState: null,
        persist: null,
        requestQuestion: null,
        setActiveFlow: null,
        clearActiveFlow: null,
        unregisterPackageCommands: null,
        makeLine: null,
        makeSpacer: null
    };
    const bind = api => {
        const value = api && typeof api === 'object' ? api : {};
        runtime.state = value.state || null;
        runtime.fs = value.fs || null;
        runtime.coreApi = typeof value.coreApi === 'function' ? value.coreApi : () => value.coreApi || null;
        runtime.registerCommand = typeof value.registerCommand === 'function' ? value.registerCommand : () => false;
        runtime.append = typeof value.append === 'function' ? value.append : () => false;
        runtime.syncLiveEntries = typeof value.syncLiveEntries === 'function' ? value.syncLiveEntries : () => false;
        runtime.refreshStaticRuntimeState = typeof value.refreshStaticRuntimeState === 'function' ? value.refreshStaticRuntimeState : () => false;
        runtime.persist = typeof value.persist === 'function' ? value.persist : () => false;
        runtime.requestQuestion = typeof value.requestQuestion === 'function' ? value.requestQuestion : async () => false;
        runtime.setActiveFlow = typeof value.setActiveFlow === 'function' ? value.setActiveFlow : () => false;
        runtime.clearActiveFlow = typeof value.clearActiveFlow === 'function' ? value.clearActiveFlow : () => false;
        runtime.unregisterPackageCommands = typeof value.unregisterPackageCommands === 'function' ? value.unregisterPackageCommands : () => false;
        runtime.makeLine = typeof value.makeLine === 'function' ? value.makeLine : (text, cls = 'output') => ({ type: 'line', text: String(text ?? ''), cls });
        runtime.makeSpacer = typeof value.makeSpacer === 'function' ? value.makeSpacer : () => ({ type: 'spacer' });
        return true;
    };
    const state = new Proxy({}, { get: (_, key) => runtime.state?.[key], set: (_, key, value) => { if (!runtime.state)
            return false; runtime.state[key] = value; return true; } });
    const apiRef = new Proxy({}, { get: (_, key) => runtime.coreApi()?.[key] });
    const registerCommand = (...args) => runtime.registerCommand(...args);
    const appendTranscript = entries => runtime.append(entries);
    const syncLiveEntries = () => runtime.syncLiveEntries();
    const refreshStaticRuntimeState = () => runtime.refreshStaticRuntimeState();
    const persist = () => runtime.persist();
    const requestQuestion = (...args) => runtime.requestQuestion(...args);
    const setActiveFlow = (...args) => runtime.setActiveFlow(...args);
    const clearActiveFlow = (...args) => runtime.clearActiveFlow(...args);
    const unregisterPackageCommands = (...args) => runtime.unregisterPackageCommands(...args);
    const makeLine = (text, cls = 'output') => runtime.makeLine(text, cls);
    const makeSpacer = () => runtime.makeSpacer();
    const getStorage = () => { try {
        return globalThis.localStorage || null;
    }
    catch {
        return null;
    } };
    const savePersistentMap = (key, map) => { try {
        const storage = getStorage();
        if (!storage)
            return false;
        storage.setItem(key, JSON.stringify(Object.fromEntries(map)));
        return true;
    }
    catch {
        return false;
    } };
    const safeJsonParse = (raw, fallback) => { try {
        return raw ? JSON.parse(raw) : fallback;
    }
    catch {
        return fallback;
    } };
    const loadPersistentMap = key => { try {
        const storage = getStorage();
        const data = safeJsonParse(storage?.getItem(key), {});
        return new Map(Object.entries(data && typeof data === 'object' && !Array.isArray(data) ? data : {}));
    }
    catch {
        return new Map();
    } };
    const safeGlobal = name => { try { return globalThis[name] ?? null; } catch { return null; } };
    const deepFreeze = obj => { if (!obj || typeof obj !== 'object' || Object.isFrozen(obj))
        return obj; Object.freeze(obj); for (const key of Object.keys(obj))
        if (obj[key] && typeof obj[key] === 'object' && !Object.isFrozen(obj[key]))
            deepFreeze(obj[key]); return obj; };
    const extractPackageManifestBlock = source => {
        const text = String(source ?? '');
        const match = /\b(?:const|let|var)\s+MANIFEST\s*=\s*(?:(?:freezeManifest|Object\.freeze)\s*\(\s*)?\{/m.exec(text);
        if (!match)
            throw new Error('PACKAGE_MANIFEST_MISSING');
        const open = match.index + match[0].lastIndexOf('{');
        let depth = 0, quote = '', escaped = false, lineComment = false, blockComment = false;
        for (let i = open; i < text.length; i++) {
            const ch = text[i], next = text[i + 1];
            if (lineComment) {
                if (ch === '\n')
                    lineComment = false;
                continue;
            }
            if (blockComment) {
                if (ch === '*' && next === '/') {
                    blockComment = false;
                    i++;
                }
                continue;
            }
            if (quote) {
                if (escaped) {
                    escaped = false;
                    continue;
                }
                if (ch === '\\') {
                    escaped = true;
                    continue;
                }
                if (ch === quote)
                    quote = '';
                continue;
            }
            if (ch === '/' && next === '/') {
                lineComment = true;
                i++;
                continue;
            }
            if (ch === '/' && next === '*') {
                blockComment = true;
                i++;
                continue;
            }
            if (ch === "'" || ch === '"' || ch === '`') {
                quote = ch;
                continue;
            }
            if (ch === '{')
                depth++;
            else if (ch === '}' && --depth === 0)
                return text.slice(open, i + 1);
        }
        throw new Error('PACKAGE_MANIFEST_UNBALANCED');
    };
    const parsePackageManifestLiteral = block => {
        const source = String(block || '');
        let cursor = 0;
        const skip = () => { while (cursor < source.length && /\s/.test(source[cursor])) cursor++; };
        const readString = () => {
            const quote = source[cursor++];
            if (quote !== "'" && quote !== '"') throw new Error('PACKAGE_MANIFEST_STRING_REQUIRED');
            let value = '';
            while (cursor < source.length) {
                const char = source[cursor++];
                if (char === quote) return value;
                if (char === '\\') {
                    if (cursor >= source.length) throw new Error('PACKAGE_MANIFEST_STRING_UNBALANCED');
                    const escaped = source[cursor++];
                    const map = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '0': '\0' };
                    value += Object.prototype.hasOwnProperty.call(map, escaped) ? map[escaped] : escaped;
                } else value += char;
            }
            throw new Error('PACKAGE_MANIFEST_STRING_UNBALANCED');
        };
        const readKey = () => {
            skip();
            if (source[cursor] === "'" || source[cursor] === '"') return readString();
            const match = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(source.slice(cursor));
            if (!match) throw new Error('PACKAGE_MANIFEST_KEY_INVALID');
            cursor += match[0].length;
            return match[0];
        };
        const readObject = () => {
            if (source[cursor++] !== '{') throw new Error('PACKAGE_MANIFEST_OBJECT_REQUIRED');
            const value = Object.create(null);
            skip();
            while (cursor < source.length && source[cursor] !== '}') {
                const key = readKey();
                if ((key !== '*' && !/^[a-z][a-z0-9_-]{0,63}$/.test(key)) || Object.prototype.hasOwnProperty.call(value, key)) throw new Error('PACKAGE_MANIFEST_KEY_INVALID');
                skip();
                if (source[cursor++] !== ':') throw new Error('PACKAGE_MANIFEST_COLON_REQUIRED');
                skip();
                value[key] = readValue();
                skip();
                if (source[cursor] === ',') { cursor++; skip(); continue; }
                if (source[cursor] !== '}') throw new Error('PACKAGE_MANIFEST_SEPARATOR_REQUIRED');
            }
            if (source[cursor++] !== '}') throw new Error('PACKAGE_MANIFEST_OBJECT_UNBALANCED');
            return value;
        };
        const readArray = () => {
            if (source[cursor++] !== '[') throw new Error('PACKAGE_MANIFEST_ARRAY_REQUIRED');
            const values = [];
            skip();
            while (cursor < source.length && source[cursor] !== ']') {
                values.push(readValue());
                skip();
                if (source[cursor] === ',') { cursor++; skip(); continue; }
                if (source[cursor] !== ']') throw new Error('PACKAGE_MANIFEST_ARRAY_SEPARATOR_REQUIRED');
            }
            if (source[cursor++] !== ']') throw new Error('PACKAGE_MANIFEST_ARRAY_UNBALANCED');
            return values;
        };
        const readValue = () => {
            skip();
            if (source[cursor] === '{') return readObject();
            if (source[cursor] === '[') return readArray();
            if (source[cursor] === "'" || source[cursor] === '"') return readString();
            throw new Error('PACKAGE_MANIFEST_LITERAL_REQUIRED');
        };
        const parsed = readValue();
        skip();
        if (cursor !== source.length || !parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('PACKAGE_MANIFEST_TRAILING_SOURCE');
        return parsed;
    };
    const validatePackageSubcommandTree = (input, depth = 0, path = []) => {
        if (depth > 12 || !input || typeof input !== 'object' || Array.isArray(input)) throw new Error('PACKAGE_MANIFEST_SUBCOMMANDS_INVALID');
        const result = Object.create(null);
        for (const [rawName, rawValue] of Object.entries(input)) {
            const name = String(rawName).trim().toLowerCase();
            if ((name !== '*' && !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(name)) || Object.prototype.hasOwnProperty.call(result, name)) throw new Error('PACKAGE_MANIFEST_SUBCOMMAND_INVALID');
            if (typeof rawValue === 'string') {
                const description = rawValue.trim();
                if (description.length > 240) throw new Error('PACKAGE_MANIFEST_SUBCOMMAND_DESCRIPTION_INVALID');
                result[name] = description;
                continue;
            }
            if (!rawValue || typeof rawValue !== 'object' || Array.isArray(rawValue)) throw new Error('PACKAGE_MANIFEST_SUBCOMMAND_NODE_INVALID');
            const allowed = new Set(['description', 'help', 'usage', 'subcommands']);
            if (Object.keys(rawValue).some(key => !allowed.has(key)) || !Object.prototype.hasOwnProperty.call(rawValue, 'subcommands')) throw new Error('PACKAGE_MANIFEST_SUBCOMMAND_NODE_INVALID');
            const node = Object.create(null);
            for (const field of ['description', 'help', 'usage']) {
                if (Object.prototype.hasOwnProperty.call(rawValue, field)) {
                    const value = String(rawValue[field] ?? '').trim();
                    if (value.length > (field === 'usage' ? 240 : 500)) throw new Error('PACKAGE_MANIFEST_SUBCOMMAND_METADATA_INVALID');
                    node[field] = value;
                }
            }
            node.subcommands = validatePackageSubcommandTree(rawValue.subcommands, depth + 1, [...path, name]);
            result[name] = node;
        }
        return result;
    };
    const readPackageManifest = source => {
        const text = String(source ?? '');
        if (!/\bconst\s+freezeManifest\s*=/.test(text) || !/\bObject\.freeze\s*\(/.test(text) || !/\bconst\s+MANIFEST\s*=\s*freezeManifest\s*\(\s*\{/.test(text)) throw new Error('PACKAGE_MANIFEST_FREEZE_HELPER_REQUIRED');
        const parsed = parsePackageManifestLiteral(extractPackageManifestBlock(text));
        const allowed = new Set(['name', 'version', 'description', 'help', 'usage', 'subcommands', 'dependencies']);
        const unknown = Object.keys(parsed).filter(key => !allowed.has(key));
        if (unknown.length) throw new Error(`PACKAGE_MANIFEST_FIELD_UNKNOWN:${unknown.join(',')}`);
        for (const field of ['name', 'version', 'description', 'help', 'usage', 'subcommands']) {
            if (!Object.prototype.hasOwnProperty.call(parsed, field)) throw new Error(`PACKAGE_MANIFEST_FIELD_REQUIRED:${field}`);
        }
        const name = String(parsed.name ?? '').trim().toLowerCase();
        const version = String(parsed.version ?? '').trim();
        const description = String(parsed.description ?? '').trim();
        const help = String(parsed.help ?? '').trim();
        const usage = String(parsed.usage ?? '').trim();
        if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(name)) throw new Error('PACKAGE_MANIFEST_NAME_INVALID');
        if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(version)) throw new Error('PACKAGE_MANIFEST_VERSION_INVALID');
        if (!description || description.length > 500) throw new Error('PACKAGE_MANIFEST_DESCRIPTION_INVALID');
        if (!help || help.length > 1000) throw new Error('PACKAGE_MANIFEST_HELP_DESCRIPTION_INVALID');
        if (!usage || usage.length > 240) throw new Error('PACKAGE_MANIFEST_USAGE_INVALID');
        const subcommands = validatePackageSubcommandTree(parsed.subcommands);
        const dependencies = parsed.dependencies === undefined ? [] : parsed.dependencies;
        if (!Array.isArray(dependencies) || dependencies.length > 128 || dependencies.some(item => typeof item !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(item))) throw new Error('PACKAGE_MANIFEST_DEPENDENCIES_INVALID');
        return deepFreeze({ name, version, description, help, usage, subcommands, dependencies: dependencies.map(item => item.trim().toLowerCase()) });
    };
    const migrateLegacyInternalPackagePath = value => {
        const raw = String(value ?? '').trim();
        if (!raw) return null;
        let url, base;
        try {
            url = new URL(raw);
            base = new URL(document.baseURI);
        }
        catch { return null; }
        if (url.origin !== base.origin || url.protocol !== 'http:' || url.username || url.password ||
            !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname.toLowerCase())) return null;
        const parts = url.pathname.split('/').filter(Boolean);
        const assetsIndex = parts.lastIndexOf('assets');
        if (assetsIndex < 0 || parts.length !== assetsIndex + 5 ||
            parts[assetsIndex + 1] !== 'js' || parts[assetsIndex + 2] !== 'pkg') return null;
        let name, filename;
        try {
            name = decodeURIComponent(parts[assetsIndex + 3]);
            filename = decodeURIComponent(parts[assetsIndex + 4]);
        }
        catch { return null; }
        const canonicalName = name.toLowerCase();
        if (!PACKAGE_NAME_PATTERN.test(canonicalName) || filename.toLowerCase() !== `${canonicalName}.js`) return null;
        const root = new URL('./assets/js/pkg/', base);
        if (url.pathname.startsWith(root.pathname)) return null;
        return new URL(`./assets/js/pkg/${encodeURIComponent(canonicalName)}/${encodeURIComponent(canonicalName)}.js`, base).href;
    };
    const parseInternalPackagePath = value => {
        const raw = String(value ?? '').trim();
        if (!raw) return null;
        let url, base, root;
        try {
            url = new URL(raw, document.baseURI);
            base = new URL(document.baseURI);
            root = new URL('./assets/js/pkg/', base);
        }
        catch { return null; }
        if (url.origin !== base.origin || url.username || url.password || !url.pathname.startsWith(root.pathname)) return null;
        const segments = url.pathname.slice(root.pathname.length).split('/');
        if (segments.length !== 2 || !segments[0] || !segments[1]) return null;
        let name, filename;
        try {
            name = decodeURIComponent(segments[0]);
            filename = decodeURIComponent(segments[1]);
        }
        catch { return null; }
        const canonicalName = name.toLowerCase();
        if (!PACKAGE_NAME_PATTERN.test(canonicalName) || filename.toLowerCase() !== `${canonicalName}.js`) return null;
        const canonicalUrl = name !== canonicalName || filename !== `${canonicalName}.js`
            ? new URL(`./assets/js/pkg/${encodeURIComponent(canonicalName)}/${encodeURIComponent(canonicalName)}.js`, base).href
            : url.href;
        return Object.freeze({ name: canonicalName, url: canonicalUrl });
    };
    const isInternalPackagePath = value => Boolean(parseInternalPackagePath(value));
    const buildRegistryRecordFromRuntime = (packageKey, packageRuntime) => {
        const key = String(packageKey || '').trim().toLowerCase();
        const manifest = packageRuntime?.manifest;
        const resolved = String(packageRuntime?.resolved || '').trim();
        if (!key || !PACKAGE_NAME_PATTERN.test(key) || !manifest || String(manifest.name || '').trim().toLowerCase() !== key || !resolved)
            return null;
        const internal = isInternalPackagePath(resolved);
        const hash = String(packageRuntime?.hash || '').trim().toLowerCase();
        const now = Date.now();
        return {
            key,
            name: key,
            version: String(manifest.version || 'unknown'),
            manifest: { ...manifest },
            sourceKind: internal ? 'internal' : 'https',
            installMode: internal ? 'internal' : 'external-https',
            resolved,
            transport: String(packageRuntime.transport || 'unknown'),
            exportKey: String(packageRuntime.exportKey || makePackageGlobalKey(key)),
            enabled: true,
            status: 'enabled',
            quarantined: false,
            trust: internal ? 'internal' : 'user-approved',
            approval: internal ? 'internal-trusted' : 'approved',
            execution: 'direct',
            hash: { current: hash, trusted: hash, reference: hash, status: 'recovered', contentChanged: false, updated: false, checkedAt: now },
            antivirus: { status: 'not-recorded', riskPercentage: null, checkedAt: 0 },
            createdAt: now,
            updatedAt: now
        };
    };
    const classifyPackagePath = value => {
        const internal = parseInternalPackagePath(value);
        if (internal)
            return 'internal';
        let url;
        try { url = new URL(String(value ?? ''), document.baseURI); }
        catch { throw new Error('PACKAGE_SOURCE_URL_INVALID'); }
        if (url.protocol !== 'https:' || url.username || url.password)
            throw new Error('PACKAGE_SOURCE_HTTPS_REQUIRED');
        return 'external-https';
    };
    const buildLocalPackagePath = name => {
        const clean = String(name ?? '').trim().toLowerCase();
        if (!PACKAGE_NAME_PATTERN.test(clean))
            return '';
        return new URL(`./assets/js/pkg/${encodeURIComponent(clean)}/${encodeURIComponent(clean)}.js`, document.baseURI).href;
    };
    const resolveLocalPackageUrl = value => {
        const clean = String(value ?? '').trim();
        if (!clean)
            throw new Error('PACKAGE_LOCAL_SOURCE_INVALID');
        if (/^https?:\/\//i.test(clean)) {
            const parsed = parseInternalPackagePath(clean);
            if (!parsed)
                throw new Error('PACKAGE_LOCAL_SOURCE_INVALID');
            return parsed.url;
        }
        const path = clean.replace(/\\/g, '/').replace(/^\.\//, '');
        if (path.startsWith('assets/js/pkg/')) {
            const url = new URL(path, document.baseURI);
            const parsed = parseInternalPackagePath(url.href);
            if (!parsed)
                throw new Error('PACKAGE_LOCAL_SOURCE_INVALID');
            return parsed.url;
        }
        if (path.startsWith('pkg/')) {
            const parts = path.split('/');
            if (parts.length !== 3 || parts[2].toLowerCase() !== `${parts[1].toLowerCase()}.js`)
                throw new Error('PACKAGE_LOCAL_SOURCE_INVALID');
            const url = buildLocalPackagePath(parts[1]);
            if (!url || !parseInternalPackagePath(url))
                throw new Error('PACKAGE_LOCAL_SOURCE_INVALID');
            return url;
        }
        if (!path.includes('/')) {
            const url = buildLocalPackagePath(path);
            if (url)
                return url;
        }
        throw new Error('PACKAGE_LOCAL_SOURCE_INVALID');
    };
    const normalizeInstallSource = input => {
        const raw = String(input ?? '').trim();
        if (!raw)
            throw new Error('PACKAGE_SOURCE_MISSING');
        if (/^www\./i.test(raw)) {
            const url = new URL(`https://${raw}`);
            if (url.username || url.password)
                throw new Error('PACKAGE_SOURCE_CREDENTIALS_NOT_ALLOWED');
            return { kind: 'remote', value: url.href, display: url.href };
        }
        if (/^https?:\/\//i.test(raw)) {
            const url = new URL(raw);
            if (url.username || url.password)
                throw new Error('PACKAGE_SOURCE_CREDENTIALS_NOT_ALLOWED');
            if (url.protocol === 'https:')
                return { kind: 'remote', value: url.href, display: url.href };
            if (url.protocol === 'http:' && isInternalPackagePath(url.href))
                return { kind: 'local', value: url.href, display: url.href };
            throw new Error('MUNITOS accepts only internal package paths or external HTTPS URLs.');
        }
        if (/^[a-z][a-z0-9+.-]*:/i.test(raw))
            throw new Error('MUNITOS accepts only internal package paths or external HTTPS URLs.');
        return { kind: 'local', value: raw, display: raw };
    };
    const resolveInstallMode = ({ target = '', normalized = null } = {}) => {
        try {
            const input = String(target || normalized?.value || '').trim();
            const source = normalizeInstallSource(input);
            const url = source.kind === 'local' ? resolveLocalPackageUrl(source.value) : source.value;
            return classifyPackagePath(url);
        }
        catch { return 'invalid'; }
    };
    const normalizePackageDependencies = (manifest, packageName = '') => {
        const raw = manifest?.dependencies;
        if (raw !== undefined && !Array.isArray(raw)) throw new Error('PACKAGE_DEPENDENCIES_INVALID');
        const normalized = (raw || []).map(value => String(value ?? '').trim().toLowerCase());
        if (normalized.some(value => !PACKAGE_NAME_PATTERN.test(value))) throw new Error('PACKAGE_DEPENDENCY_NAME_INVALID');
        if (new Set(normalized).size !== normalized.length) throw new Error('PACKAGE_DEPENDENCY_DUPLICATE');
        if (packageName && normalized.includes(String(packageName).toLowerCase())) throw new Error('PACKAGE_DEPENDENCY_SELF_REFERENCE');
        return Object.freeze(normalized);
    };
    const summarizePackageDependencies = manifest => {
        const input = Array.isArray(manifest) ? { dependencies: manifest } : manifest;
        const packageName = String(input?.name || '').trim().toLowerCase();
        const dependencies = normalizePackageDependencies(input, packageName);
        const items = dependencies.map(name => {
            const installed = state.installedPackages.has(name) && state.pkgModules.has(name);
            return Object.freeze({ name, approved: true, installed, status: installed ? 'installed' : 'missing' });
        });
        const installed = items.filter(item => item.installed).map(item => item.name);
        const missing = items.filter(item => !item.installed).map(item => item.name);
        const unapproved = [];
        return Object.freeze({
            total: items.length,
            installed: installed.length,
            missing: missing.length,
            unapproved: unapproved.length,
            ready: missing.length === 0 && unapproved.length === 0,
            items: Object.freeze(items),
            installedDependencies: Object.freeze(installed),
            missingDependencies: Object.freeze(missing),
            unapprovedDependencies: Object.freeze(unapproved)
        });
    };
    const bufferConfig = { min: 1, max: Math.max(1, Number(KERNEL_CONFIG.maxParallelPackages) || 12), size: Math.max(1, Math.min(Math.max(1, Number(KERNEL_CONFIG.maxParallelPackages) || 12, 4))) };
    const bufferLoop = Object.freeze({ run: async (items, worker) => { const list = Array.isArray(items) ? items : []; const out = new Array(list.length); let cursor = 0; const count = Math.max(1, Math.min(bufferConfig.size, list.length || 1)); const runner = async () => { while (true) {
            const index = cursor++;
            if (index >= list.length)
                return;
            try {
                out[index] = await worker(list[index], index);
            }
            catch (error) {
                out[index] = { error };
            }
        } }; await Promise.all(Array.from({ length: Math.min(count, list.length || 1) }, () => runner())); return out; }, getSize: () => bufferConfig.size, setSize: value => { const next = Math.max(bufferConfig.min, Math.min(bufferConfig.max, Number(value) || bufferConfig.size)); bufferConfig.size = next; return next; } });
    const tuneKernelExecution = () => {
        const cpuCount = Math.max(1, Number(globalThis.navigator?.hardwareConcurrency) || 4);
        const profile = String(kernelCapabilities?.profile || 'balanced').toLowerCase();
        const targets = {
            economy: 2,
            balanced: Math.min(4, cpuCount),
            'balanced-plus': Math.min(8, Math.max(4, cpuCount)),
            performance: Math.min(bufferConfig.max, Math.max(6, cpuCount))
        };
        const target = Number(targets[profile]) || Math.min(4, cpuCount);
        return bufferLoop.setSize(target);
    };
    const PACKAGE_CACHE_KEY = PACKAGE_CACHE_KEY_TEMPLATE;
    const PACKAGE_TIMEOUT = Math.max(5000, Number(KERNEL_CONFIG.packageTimeoutMs) || 30000);
    const PACKAGE_LOAD_RETRIES = Math.max(1, Number(KERNEL_CONFIG.packageLoadRetries) || 2);
    const isHtmlLike = source => /^\s*(?:<!doctype html|<html[\s>]|<head[\s>]|<body[\s>])/i.test(String(source ?? ''));
    const packageCacheUrl = url => { try {
        const u = new URL(String(url || ''), document.baseURI);
        u.searchParams.set('v', String(PACKAGE_CACHE_VERSION));
        return u.toString();
    }
    catch {
        return String(url || '');
    } };
    const getPackageCache = async () => { if (!KERNEL_CONFIG.enableCacheStorage || typeof globalThis.caches?.open !== 'function')
        return null; try {
        return await globalThis.caches.open(PACKAGE_CACHE_NAME);
    }
    catch {
        return null;
    } };
    const yieldToBrowser = async () => {
        const scheduler = globalThis.scheduler || globalThis.navigator?.scheduler;
        if (typeof scheduler?.yield === 'function') {
            try { await scheduler.yield(); return; } catch { }
        }
        if (typeof scheduler?.postTask === 'function') {
            try { await scheduler.postTask(() => undefined, { priority: 'user-visible' }); return; } catch { }
        }
        if (typeof globalThis.requestIdleCallback === 'function') {
            await new Promise(resolve => globalThis.requestIdleCallback(() => resolve(), { timeout: 50 }));
            return;
        }
        if (typeof globalThis.requestAnimationFrame === 'function') {
            await new Promise(resolve => globalThis.requestAnimationFrame(() => resolve()));
            return;
        }
        await new Promise(resolve => setTimeout(resolve, 0));
    };
    const packageFilesystem = () => globalThis.MUNITOSCoreAPI?.filesystem || null;
    const readPackageVfsMap = path => {
        const filesystem = packageFilesystem();
        if (!filesystem?.read) return null;
        try {
            const record = JSON.parse(String(filesystem.read(path) || '{}'));
            const packages = record?.packages;
            if (packages && typeof packages === 'object' && !Array.isArray(packages)) return new Map(Object.entries(packages));
            if (Array.isArray(packages)) return new Map(packages.filter(item => item && typeof item.key === 'string').map(item => [item.key, item]));
        } catch { }
        return null;
    };
    const writePackageVfsMap = (path, map, extra = {}) => {
        const filesystem = packageFilesystem();
        if (!filesystem?.write) return false;
        const payload = JSON.stringify({ schemaVersion: 1, updatedAt: Date.now(), ...extra, packages: Object.fromEntries(map) }, null, 2) + '\n';
        filesystem.write(path, payload);
        return true;
    };
    const persistPackageRegistry = () => {
        const saved = writePackageVfsMap(PACKAGE_REGISTRY_VFS_PATH, state.pkgRegistry);
        if (saved) {
            const filesystem = packageFilesystem();
            filesystem.write(PACKAGE_INSTALLED_VFS_PATH, JSON.stringify({ schemaVersion: 1, packages: Array.from(state.installedPackages).sort(), updatedAt: Date.now() }, null, 2) + '\n');
        }
        return saved;
    };
    const persistPackageCache = () => writePackageVfsMap(PACKAGE_CACHE_VFS_PATH, state.pkgCache);
    const persistPackageState = () => {
        persistPackageRegistry();
        persistPackageCache();
        return true;
    };
    const restorePackageState = () => {
        const filesystem = packageFilesystem();
        let persistedRegistry = readPackageVfsMap(PACKAGE_REGISTRY_VFS_PATH);
        let persistedCache = readPackageVfsMap(PACKAGE_CACHE_VFS_PATH);
        const legacyRegistry = loadPersistentMap(PACKAGE_REGISTRY_KEY);
        const legacyCache = loadPersistentMap(PACKAGE_CACHE_KEY);
        const migrateLegacyRegistry = (!persistedRegistry || persistedRegistry.size === 0) && legacyRegistry.size > 0;
        const migrateLegacyCache = (!persistedCache || persistedCache.size === 0) && legacyCache.size > 0;
        if (migrateLegacyRegistry) persistedRegistry = legacyRegistry;
        if (migrateLegacyCache) persistedCache = legacyCache;
        persistedRegistry ||= legacyRegistry || new Map();
        persistedCache ||= legacyCache || new Map();
        state.pkgCache = persistedCache;
        const normalizedRegistry = new Map();
        for (const [rawKey, rawRecord] of persistedRegistry) {
            const key = String(rawRecord?.key || rawKey || '').trim();
            if (!key || !rawRecord || typeof rawRecord !== 'object') continue;
            const record = { ...rawRecord, key };
            const migratedPath = migrateLegacyInternalPackagePath(record.resolved);
            if (migratedPath) record.resolved = migratedPath;
            const legacyStatus = String(record.status || '').trim().toLowerCase();
            if (legacyStatus === 'removed') continue;
            if (['disabled', 'hash-changed'].includes(legacyStatus) && record.quarantined !== true) {
                record.status = 'enabled';
                record.enabled = true;
                record.hash = { ...(record.hash || {}), status: record.hash?.status === 'changed' ? 'changed' : (record.hash?.status || 'unchanged') };
                record.migratedDirectLifecycle = true;
            } else if (record.quarantined !== true && record.status && record.enabled === false && !['corrupted', 'quarantined'].includes(legacyStatus)) {
                record.enabled = true;
                if (legacyStatus === 'unknown') record.status = 'enabled';
                record.migratedDirectLifecycle = true;
            }
            normalizedRegistry.set(key, record);
        }
        state.pkgRegistry = normalizedRegistry;
        const installedStatuses = new Set(['installed', 'enabled', 'active', 'verified', 'update-available', 'restore-failed']);
        const excludedStatuses = new Set(['quarantined', 'verification-pending', 'corrupted']);
        const installed = new Set();
        for (const [key, record] of state.pkgRegistry) {
            const status = String(record.status || '').trim().toLowerCase();
            const enabled = record.enabled !== false;
            if (installedStatuses.has(status) && enabled && record.quarantined !== true && !excludedStatuses.has(status)) installed.add(key);
        }
        state.installedPackages = installed;
        const registrySaved = persistPackageRegistry();
        const cacheSaved = persistPackageCache();
        if (registrySaved && cacheSaved) {
            try { getStorage()?.removeItem(LEGACY_PACKAGE_STATE_KEY); getStorage()?.removeItem(PACKAGE_REGISTRY_KEY); getStorage()?.removeItem(PACKAGE_CACHE_KEY); } catch { }
        }
        return { installed: Array.from(state.installedPackages), registry: state.pkgRegistry.size, cache: state.pkgCache.size, migrated: migrateLegacyRegistry || migrateLegacyCache };
    };
    const beginPackageLifecycle = (pkgKey, phase) => { state.packageLifecycle = { pkgKey: String(pkgKey ?? '').trim(), phase: String(phase ?? '').trim().toLowerCase(), startedAt: Date.now() }; };
    const endPackageLifecycle = pkgKey => { if (!state.packageLifecycle)
        return; if (pkgKey && state.packageLifecycle.pkgKey !== String(pkgKey).trim())
        return; state.packageLifecycle = null; };
    const isPackageLifecycleOutputBlocked = () => { const phase = String(state.packageLifecycle?.phase || ''); return phase === 'install' || phase === 'deactivate'; };
    const loadPackageRecord = pkgKey => state.pkgRegistry.get(pkgKey) || null;
    const markPackageStatus = (pkgKey, patch, options = {}) => {
        const key = String(pkgKey ?? '').trim();
        if (!key) return null;
        const current = state.pkgRegistry.get(key) || { key };
        const next = { ...current, ...patch, key, updatedAt: Date.now() };
        state.pkgRegistry.set(key, next);
        const status = String(next.status || 'unknown').trim().toLowerCase();
        const installedStatuses = new Set(['installed', 'enabled', 'active', 'verified', 'update-available', 'restore-failed']);
        if (installedStatuses.has(status) && next.enabled !== false && next.quarantined !== true)
            state.installedPackages.add(key);
        else
            state.installedPackages.delete(key);
        if (options.persist !== false)
            persistPackageRegistry();
        return next;
    };
    const sanitizePackageId = value => String(value ?? '').trim().replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_]/g, '_').replace(/^_+|_+$/g, '') || 'pkg';
    const getUrlFileStem = url => {
        try {
            const u = new URL(url, document.baseURI);
            const parts = u.pathname.split('/').filter(Boolean);
            return sanitizePackageId(parts[parts.length - 1] || '');
        }
        catch {
            return '';
        }
    };
    const getRemotePackageDisplayName = input => {
        const raw = String(input ?? '').trim();
        if (!raw)
            return 'pkg';
        if (/^https?:\/\//i.test(raw))
            return getUrlFileStem(raw) || 'pkg';
        return raw;
    };
    const getCanonicalPackageName = (requestedKey, manifest = null) => {
        const manifestName = String(manifest?.name ?? '').trim();
        if (manifestName)
            return manifestName;
        return String(requestedKey ?? '').trim() || 'pkg';
    };
    const migratePackageIdentity = (fromKey, toKey) => {
        const sourceKey = String(fromKey ?? '').trim();
        const targetKey = String(toKey ?? '').trim();
        if (!sourceKey || !targetKey || sourceKey === targetKey)
            return targetKey;
        const sourceRecord = state.pkgRegistry.get(sourceKey) || null;
        const targetRecord = state.pkgRegistry.get(targetKey) || null;
        const mergedRecord = sourceRecord || targetRecord
            ? {
                ...(sourceRecord || {}),
                ...(targetRecord || {}),
                key: targetKey,
                name: targetRecord?.name || sourceRecord?.name || targetKey,
                manifest: targetRecord?.manifest || sourceRecord?.manifest || null,
                resolved: sourceRecord?.resolved || targetRecord?.resolved || '',
                sourceKind: sourceRecord?.sourceKind || targetRecord?.sourceKind || '',
                transport: sourceRecord?.transport || targetRecord?.transport || '',
                exportKey: targetRecord?.exportKey || sourceRecord?.exportKey || ''
            }
            : null;
        if (sourceRecord)
            state.pkgRegistry.delete(sourceKey);
        if (mergedRecord)
            state.pkgRegistry.set(targetKey, mergedRecord);
        if (state.installedPackages.has(sourceKey)) {
            state.installedPackages.delete(sourceKey);
            state.installedPackages.add(targetKey);
        }
        if (state.pkgModules.has(sourceKey)) {
            const moduleRecord = state.pkgModules.get(sourceKey);
            state.pkgModules.delete(sourceKey);
            state.pkgModules.set(targetKey, moduleRecord);
        }
        return targetKey;
    };
    const normalizePersistedPackageIdentities = () => {
        const candidates = new Set([...Array.from(state.installedPackages), ...Array.from(state.pkgRegistry.keys())]);
        let changed = false;
        for (const key of candidates) {
            const rawKey = String(key ?? '').trim();
            if (!/^https?:\/\//i.test(rawKey))
                continue;
            const record = state.pkgRegistry.get(rawKey);
            const manifestName = String(record?.manifest?.name ?? '').trim();
            const canonicalName = manifestName || getRemotePackageDisplayName(rawKey);
            if (!canonicalName || canonicalName === rawKey)
                continue;
            migratePackageIdentity(rawKey, canonicalName);
            changed = true;
        }
        if (changed) {
            persistPackageRegistry();
            persist();
        }
    };
    const makePackageGlobalKey = id => `__munitos_pkg_${sanitizePackageId(id)}`;
    const fetchPackageSource = async (normalized, pkgKey = '', options = {}) => {
        const baseUrl = normalized?.kind === 'local' ? resolveLocalPackageUrl(normalized.value) : new URL(String(normalized?.value || ''), document.baseURI).href;
        if (!baseUrl)
            throw new Error('PACKAGE_SOURCE_INVALID');
        const requestedInternal = isInternalPackagePath(baseUrl);
        if (normalized?.kind === 'local' && !requestedInternal)
            throw new Error('PACKAGE_LOCAL_SOURCE_INVALID');
        const requestedInternalPath = requestedInternal ? parseInternalPackagePath(baseUrl) : null;
        if (requestedInternal && !requestedInternalPath)
            throw new Error('PACKAGE_LOCAL_SOURCE_INVALID');
        if (!requestedInternal && classifyPackagePath(baseUrl) !== 'external-https')
            throw new Error('PACKAGE_SOURCE_HTTPS_REQUIRED');
        const fresh = options.fresh === true;
        const cacheUrl = packageCacheUrl(baseUrl);
        if (!fresh && !requestedInternal) {
            try {
                const cache = await getPackageCache();
                const cached = cache ? await cache.match(cacheUrl) : null;
                if (cached) {
                    packageSourceMetrics.cacheStorageHits++;
                    const source = await cached.text();
                    const resolved = cached.headers.get('X-MUNITOS-Resolved-URL') || baseUrl;
                    if (classifyPackagePath(resolved) !== 'external-https')
                        throw new Error('PACKAGE_CACHE_SOURCE_INVALID');
                    if (!source.trim())
                        throw new Error('PACKAGE_SOURCE_EMPTY');
                    if (isHtmlLike(source))
                        throw new Error('PACKAGE_SOURCE_HTML');
                    const hash = await hashSource(source);
                    const key = String(pkgKey || getRemotePackageDisplayName(resolved));
                    state.pkgCache.set(key, { key, url: cacheUrl, resolved, version: PACKAGE_CACHE_VERSION, cachedAt: Date.now(), transport: 'cache-storage', size: source.length, hash });
                    persistPackageCache();
                    return { source, sourceName: resolved, resolved, kind: 'remote', sourceKind: 'https', installMode: 'external-https', transport: 'cache-storage', hash };
                }
            }
            catch (error) {
                if (error?.message === 'PACKAGE_HASH_UNAVAILABLE')
                    throw error;
            }
        }
        let lastError = null;
        for (let attempt = 0; attempt < PACKAGE_LOAD_RETRIES; attempt++) {
            try {
                packageSourceMetrics.networkRequests++;
                const response = await fetch(baseUrl, {
                    cache: fresh ? 'no-store' : 'default',
                    credentials: requestedInternal ? 'same-origin' : 'omit',
                    redirect: 'follow'
                });
                if (!response.ok) {
                    if (requestedInternal && response.status === 404)
                        throw new Error('PACKAGE_NOT_FOUND');
                    if (requestedInternal && response.status === 403)
                        throw new Error('PACKAGE_SOURCE_FORBIDDEN');
                    throw new Error('PACKAGE_SOURCE_UNAVAILABLE');
                }
                const responseUrl = response.url || baseUrl;
                const mode = classifyPackagePath(responseUrl);
                let resolved = responseUrl;
                if (mode === 'internal') {
                    const finalPath = parseInternalPackagePath(responseUrl);
                    if (!finalPath)
                        throw new Error('PACKAGE_LOCAL_SOURCE_INVALID');
                    if (requestedInternalPath && finalPath.name !== requestedInternalPath.name)
                        throw new Error('PACKAGE_SOURCE_REDIRECT_MISMATCH');
                    resolved = finalPath.url;
                }
                const source = await response.text();
                if (!source.trim())
                    throw new Error('PACKAGE_SOURCE_EMPTY');
                if (isHtmlLike(source))
                    throw new Error('PACKAGE_SOURCE_HTML');
                const hash = await hashSource(source);
                if (mode === 'external-https' && !fresh) {
                    try {
                        const cache = await getPackageCache();
                        if (cache) {
                            await cache.put(cacheUrl, new Response(source, {
                                headers: {
                                    'Content-Type': 'application/javascript; charset=utf-8',
                                    'Cache-Control': 'public, max-age=300',
                                    'X-MUNITOS-Resolved-URL': resolved
                                }
                            }));
                        }
                    }
                    catch { }
                }
                const key = String(pkgKey || (mode === 'internal' ? parseInternalPackagePath(resolved)?.name : getRemotePackageDisplayName(resolved)) || 'pkg');
                state.pkgCache.set(key, { key, url: cacheUrl, resolved, version: PACKAGE_CACHE_VERSION, cachedAt: Date.now(), transport: 'fetch', size: source.length, hash });
                persistPackageCache();
                return {
                    source,
                    sourceName: resolved,
                    resolved,
                    kind: mode === 'internal' ? 'local' : 'remote',
                    sourceKind: mode === 'internal' ? 'internal' : 'https',
                    installMode: mode,
                    transport: 'fetch',
                    hash
                };
            }
            catch (error) {
                lastError = error;
                if (attempt + 1 < PACKAGE_LOAD_RETRIES)
                    await yieldToBrowser();
            }
        }
        throw lastError || new Error('PACKAGE_SOURCE_UNAVAILABLE');
    };
    const packageSourceRequestKey = normalized => {
        try {
            const url = normalized?.kind === 'local'
                ? resolveLocalPackageUrl(normalized.value)
                : new URL(String(normalized?.value || ''), document.baseURI).href;
            return url || '';
        }
        catch { return ''; }
    };
    const prunePackageSourceSnapshots = (now = Date.now()) => {
        for (const [key, entry] of packageSourceSnapshots) {
            if (!entry || now - Number(entry.cachedAt || 0) > PACKAGE_SOURCE_SNAPSHOT_TTL)
                packageSourceSnapshots.delete(key);
        }
        while (packageSourceSnapshots.size > PACKAGE_SOURCE_SNAPSHOT_LIMIT)
            packageSourceSnapshots.delete(packageSourceSnapshots.keys().next().value);
    };
    const rememberPackageSource = (requestKey, loaded, pkgKey = '') => {
        const cachedAt = Date.now();
        const snapshot = Object.freeze({ ...loaded, packageKey: String(pkgKey || ''), requestUrl: requestKey, acquiredAt: cachedAt });
        packageSourceSnapshots.delete(requestKey);
        packageSourceSnapshots.set(requestKey, { cachedAt, value: snapshot });
        if (snapshot.resolved && snapshot.resolved !== requestKey) {
            packageSourceSnapshots.delete(snapshot.resolved);
            packageSourceSnapshots.set(snapshot.resolved, { cachedAt, value: snapshot });
        }
        prunePackageSourceSnapshots(cachedAt);
        return snapshot;
    };
    const loadPackageSource = async (normalized, pkgKey = '', options = {}) => {
        const requestKey = packageSourceRequestKey(normalized);
        if (!requestKey)
            throw new Error('PACKAGE_SOURCE_INVALID');
        const supplied = options.sourceSnapshot;
        if (supplied && typeof supplied.source === 'string' && supplied.source.length) {
            const suppliedKeys = [supplied.requestUrl, supplied.resolved, supplied.sourceName].filter(Boolean).map(String);
            if (!suppliedKeys.includes(requestKey))
                throw new Error('PACKAGE_SOURCE_SNAPSHOT_MISMATCH');
            return supplied;
        }
        const now = Date.now();
        prunePackageSourceSnapshots(now);
        if (options.forceNetwork !== true) {
            const cached = packageSourceSnapshots.get(requestKey);
            if (cached && now - cached.cachedAt <= PACKAGE_SOURCE_SNAPSHOT_TTL) {
                packageSourceMetrics.cacheHits++;
                return cached.value;
            }
        }
        const pending = packageSourceInflight.get(requestKey);
        if (pending) {
            packageSourceMetrics.joined++;
            return pending;
        }
        const fetchOptions = options.forceNetwork === true ? { ...options, fresh: true } : options;
        packageSourceMetrics.fetches++;
        const task = fetchPackageSource(normalized, pkgKey, fetchOptions)
            .then(loaded => {
                packageSourceMetrics.lastFetchedAt = Date.now();
                return rememberPackageSource(requestKey, loaded, pkgKey);
            })
            .catch(error => {
                packageSourceMetrics.failures++;
                throw error;
            })
            .finally(() => {
                if (packageSourceInflight.get(requestKey) === task)
                    packageSourceInflight.delete(requestKey);
            });
        packageSourceInflight.set(requestKey, task);
        return task;
    };
    const getPackageSourceCacheStatus = () => {
        prunePackageSourceSnapshots();
        const uniqueSnapshots = Array.from(new Set(Array.from(packageSourceSnapshots.values(), entry => entry?.value).filter(Boolean)));
        const sources = Object.freeze(uniqueSnapshots.map(snapshot => Object.freeze({
            packageKey: snapshot.packageKey || '',
            url: snapshot.resolved || snapshot.requestUrl,
            kind: snapshot.kind || 'unknown',
            transport: snapshot.transport || 'unknown',
            hash: snapshot.hash || '',
            acquiredAt: snapshot.acquiredAt || 0
        })));
        return Object.freeze({
            snapshots: uniqueSnapshots.length,
            inFlight: packageSourceInflight.size,
            ttlMs: PACKAGE_SOURCE_SNAPSHOT_TTL,
            maxSnapshots: PACKAGE_SOURCE_SNAPSHOT_LIMIT,
            sources,
            ...packageSourceMetrics
        });
    };
    const clearPackageSourceCache = () => {
        packageSourceSnapshots.clear();
        packageSourceMetrics.fetches = 0;
        packageSourceMetrics.networkRequests = 0;
        packageSourceMetrics.cacheStorageHits = 0;
        packageSourceMetrics.cacheHits = 0;
        packageSourceMetrics.joined = 0;
        packageSourceMetrics.failures = 0;
        packageSourceMetrics.lastFetchedAt = 0;
        return true;
    };
    const getInternalPackageCatalog = async () => {
        const candidates = new Map();
        for (const [key, record] of state.pkgRegistry) {
            const internal = parseInternalPackagePath(record?.resolved);
            if (internal) candidates.set(internal.name, internal.url);
        }
        for (const [key, record] of state.pkgModules) {
            const internal = parseInternalPackagePath(record?.resolved);
            if (internal && !candidates.has(internal.name)) candidates.set(internal.name, internal.url);
        }
        const packages = [];
        const missing = [];
        for (const [name, sourceUrl] of candidates) {
            try {
                const fetched = await loadPackageSource({ kind: 'local', value: sourceUrl }, name, { fresh: true, forceNetwork: true });
                const internal = parseInternalPackagePath(fetched.resolved);
                if (!internal || internal.name !== name || fetched.installMode !== 'internal')
                    throw new Error(`INTERNAL_PACKAGE_PATH_MISMATCH:${name}`);
                const manifest = normalizePackageManifest(name, {}, readPackageManifest(fetched.source, name));
                if (manifest.name.toLowerCase() !== name)
                    throw new Error(`INTERNAL_PACKAGE_MANIFEST_MISMATCH:${name}`);
                packages.push({ ...manifest, source: 'internal', path: fetched.resolved });
            }
            catch (error) {
                if (String(error?.message || '') === 'PACKAGE_NOT_FOUND') {
                    missing.push(name);
                    continue;
                }
                throw error;
            }
        }
        return {
            name: 'munitos-internal-packages',
            version: FILE_VERSION,
            schema: 2,
            description: 'Registered internal package metadata verified against their direct source paths.',
            packages,
            missing
        };
    };
    const registerPackageCommandDefinitions = (packageKey, manifest, definitions) => {
        const key = String(packageKey || '').trim().toLowerCase();
        const rootName = String(manifest?.name || '').trim().toLowerCase();
        if (!key || rootName !== key) throw new Error('PACKAGE_MANIFEST_ROOT_INVALID');
        if (!definitions || typeof definitions !== 'object' || Array.isArray(definitions)) throw new Error('PACKAGE_COMMAND_DEFINITIONS_INVALID');
        const entries = Object.entries(definitions);
        if (entries.length !== 1 || String(entries[0]?.[0] || '').trim().toLowerCase() !== rootName) throw new Error('PACKAGE_COMMAND_DEFINITIONS_MISMATCH');
        const [rawName, definition] = entries[0];
        const name = String(rawName).trim().toLowerCase();
        if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(name) || !definition || typeof definition !== 'object' || Array.isArray(definition)) throw new Error('PACKAGE_COMMAND_DEFINITION_INVALID');
        const unknown = Object.keys(definition).filter(field => !['kind', 'description', 'helpDescription', 'usage', 'subcommands', 'run'].includes(field));
        if (unknown.length || (definition.kind !== undefined && definition.kind !== 'plain') || typeof definition.run !== 'function') throw new Error('PACKAGE_COMMAND_DEFINITION_INVALID');
        const current = state.commands.get(name);
        if (current && current.source !== 'package') throw new Error(`PACKAGE_COMMAND_COLLISION:${name}`);
        const normalized = {
            kind: 'plain',
            description: String(definition.description || manifest.description || '').slice(0, 500),
            helpDescription: String(definition.helpDescription || manifest.help || '').slice(0, 1000),
            usage: String(definition.usage || manifest.usage || name).slice(0, 240),
            subcommands: manifest.subcommands,
            run: definition.run
        };
        const previous = current || null;
        unregisterPackageCommands(key);
        try {
            if (!registerCommand(name, normalized, { source: 'package', packageKey: key })) throw new Error(`PACKAGE_COMMAND_REGISTRATION_FAILED:${name}`);
        } catch (error) {
            unregisterPackageCommands(key);
            if (previous) { try { registerCommand(name, previous, { source: 'package', packageKey: key }); } catch { } }
            throw error;
        }
        return true;
    };
    const createDirectPackageApi = (pkgKey, ctx = null) => {
        const hostFetch = (...args) => {
            if (typeof globalThis.fetch !== 'function') throw new Error('NETWORK_FETCH_UNAVAILABLE');
            return globalThis.fetch(...args);
        };
        const filesystem = globalThis.MUNITOSFileSystemAPI || null;
        const network = Object.freeze({ fetch: hostFetch, request: hostFetch, http: hostFetch });
        const packageDataPath = `${PACKAGE_DATA_VFS_DIR}/${String(pkgKey).replace(/[^a-z0-9_-]/gi, '_')}.json`;
        const readScopedStorage = () => {
            const filesystem = packageFilesystem();
            try { const value = JSON.parse(String(filesystem?.read(packageDataPath) || '{}')); return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; }
            catch { return {}; }
        };
        const writeScopedStorage = value => {
            const filesystem = packageFilesystem();
            if (!filesystem?.write) throw new Error('PACKAGE_VFS_STORAGE_UNAVAILABLE');
            filesystem.write(packageDataPath, JSON.stringify({ schemaVersion: 1, package: pkgKey, values: value }, null, 2) + '\n');
            return true;
        };
        const storage = Object.freeze({
            get: key => { const data = readScopedStorage(); const values = data.values && typeof data.values === 'object' ? data.values : data; return Object.hasOwn(values, String(key)) ? String(values[String(key)]) : null; },
            set: (key, value) => { const data = readScopedStorage(); const values = data.values && typeof data.values === 'object' ? { ...data.values } : { ...data }; values[String(key)] = String(value); return writeScopedStorage(values); },
            remove: key => { const data = readScopedStorage(); const values = data.values && typeof data.values === 'object' ? { ...data.values } : { ...data }; delete values[String(key)]; return writeScopedStorage(values); }
        });
        return Object.freeze({
            packageName: pkgKey,
            version: FILE_VERSION,
            execution: 'direct',
            question: (title, detail = '', options = [], questionContext = ctx) => requestQuestion(title, detail, options, questionContext),
            fetch: hostFetch,
            network,
            storage,
            core: globalThis.MUNITOSCoreAPI || null,
            kernel: globalThis.MUNITOSKernelAPI || null,
            filesystem,
            fs: filesystem,
            worker: globalThis.MUNITOSWorkerAPI || null,
            antivirus: globalThis.MUNITOSAntivirusAPI || null,
            window: globalThis.window || globalThis,
            document: globalThis.document || null,
            navigator: globalThis.navigator || null,
            location: globalThis.location || null,
            localStorage: globalThis.localStorage || null,
            sessionStorage: globalThis.sessionStorage || null,
            fetchAvailable: typeof globalThis.fetch === 'function'
        });
    };
    const installPackageModule = async ({ pkgKey, manifest, source = '', ctx = null }) => {
        const exportKey = makePackageGlobalKey(pkgKey);
        const previousExport = globalThis[exportKey] || null;
        try {
            (0, Function)(String(source))();
            const exported = globalThis[exportKey];
            if (!exported || typeof exported.activate !== 'function') throw new Error('PACKAGE_EXPORT_INVALID');
            const normalized = normalizePackageManifest(pkgKey, exported, manifest);
            if (normalized.name !== manifest.name || normalized.version !== manifest.version) throw new Error('PACKAGE_MANIFEST_RUNTIME_MISMATCH');
            const api = createDirectPackageApi(pkgKey, ctx);
            const activated = await exported.activate(api);
            const rootHandler = activated?.[pkgKey];
            const definitions = typeof rootHandler === 'function'
                ? { [pkgKey]: { description: normalized.description, helpDescription: normalized.help, usage: normalized.usage, subcommands: normalized.subcommands, run: rootHandler } }
                : activated;
            registerPackageCommandDefinitions(pkgKey, normalized, definitions);
            return { direct: true, execution: 'direct', module: exported, api, exportKey, manifest: normalized, handlers: definitions };
        } catch (error) {
            try { if (previousExport) globalThis[exportKey] = previousExport; else delete globalThis[exportKey]; } catch { }
            try { unregisterPackageCommands(pkgKey); } catch { }
            throw error;
        }
    };
    const deactivatePackageModule = async ({ pkgKey, pkgData } = {}) => {
        try {
            if (typeof pkgData?.module?.deactivate === 'function') await pkgData.module.deactivate();
            return true;
        } catch (error) {
            emitKernelEvent('package-deactivate-error', { packageKey: pkgKey, error: String(error?.message || error || 'PACKAGE_DEACTIVATE_FAILED') });
            return false;
        }
    };
    const RETIRED_PACKAGE_MANIFEST_FIELDS = Object.freeze(['official', 'default', 'author', 'entry']);
    const isDeepFrozen = (value, seen = new WeakSet()) => {
        if (!value || typeof value !== 'object') return true;
        if (seen.has(value)) return true;
        if (!Object.isFrozen(value)) return false;
        seen.add(value);
        return Reflect.ownKeys(value).every(key => isDeepFrozen(value[key], seen));
    };
    const normalizeSubcommandTree = (input, depth = 0) => {
        if (depth > 12 || !input || typeof input !== 'object' || Array.isArray(input)) throw new Error('PACKAGE_MANIFEST_SUBCOMMANDS_INVALID');
        const tree = Object.create(null);
        for (const [rawName, rawValue] of Object.entries(input)) {
            const name = String(rawName).trim().toLowerCase();
            if ((name !== '*' && !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(name)) || Object.prototype.hasOwnProperty.call(tree, name)) throw new Error('PACKAGE_MANIFEST_SUBCOMMAND_INVALID');
            if (typeof rawValue === 'string') {
                const description = rawValue.trim();
                if (description.length > 240) throw new Error('PACKAGE_MANIFEST_SUBCOMMAND_DESCRIPTION_INVALID');
                tree[name] = description;
                continue;
            }
            if (!rawValue || typeof rawValue !== 'object' || Array.isArray(rawValue)) throw new Error('PACKAGE_MANIFEST_SUBCOMMAND_NODE_INVALID');
            const allowed = new Set(['description', 'help', 'usage', 'subcommands']);
            if (Object.keys(rawValue).some(key => !allowed.has(key)) || !Object.prototype.hasOwnProperty.call(rawValue, 'subcommands')) throw new Error('PACKAGE_MANIFEST_SUBCOMMAND_NODE_INVALID');
            const node = Object.create(null);
            for (const field of ['description', 'help', 'usage']) {
                if (Object.prototype.hasOwnProperty.call(rawValue, field)) {
                    const value = String(rawValue[field] ?? '').trim();
                    if (value.length > (field === 'usage' ? 240 : 500)) throw new Error('PACKAGE_MANIFEST_SUBCOMMAND_METADATA_INVALID');
                    node[field] = value;
                }
            }
            node.subcommands = normalizeSubcommandTree(rawValue.subcommands, depth + 1);
            tree[name] = node;
        }
        return tree;
    };
    const normalizePackageManifest = (pkgKey, mod, fallback = {}) => {
        const sourceManifest = mod?.manifest && typeof mod.manifest === 'object' && !Array.isArray(mod.manifest) ? mod.manifest : fallback;
        if (!isDeepFrozen(sourceManifest)) throw new Error('PACKAGE_MANIFEST_NOT_DEEPLY_FROZEN');
        const allowedFields = new Set(['name', 'version', 'description', 'help', 'usage', 'subcommands', 'dependencies']);
        const unknownFields = Object.keys(sourceManifest).filter(field => !allowedFields.has(field));
        if (unknownFields.length) throw new Error(`PACKAGE_MANIFEST_FIELD_UNKNOWN:${unknownFields.join(',')}`);
        for (const field of ['name', 'version', 'description', 'help', 'usage', 'subcommands']) if (!Object.prototype.hasOwnProperty.call(sourceManifest, field)) throw new Error(`PACKAGE_MANIFEST_FIELD_REQUIRED:${field}`);
        const normalizedName = String(sourceManifest.name || '').trim().toLowerCase();
        if (!PACKAGE_NAME_PATTERN.test(normalizedName) || normalizedName !== String(pkgKey || '').trim().toLowerCase()) throw new Error('PACKAGE_MANIFEST_NAME_INVALID');
        const version = String(sourceManifest.version || '').trim();
        if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(version)) throw new Error('PACKAGE_MANIFEST_VERSION_INVALID');
        const description = String(sourceManifest.description || '').trim();
        if (!description || description.length > 500) throw new Error('PACKAGE_MANIFEST_DESCRIPTION_INVALID');
        const help = String(sourceManifest.help || '').trim();
        if (!help || help.length > 1000) throw new Error('PACKAGE_MANIFEST_HELP_DESCRIPTION_INVALID');
        const usage = String(sourceManifest.usage || '').trim();
        if (!usage || usage.length > 240) throw new Error('PACKAGE_MANIFEST_USAGE_INVALID');
        if (!sourceManifest.subcommands || typeof sourceManifest.subcommands !== 'object' || Array.isArray(sourceManifest.subcommands)) throw new Error('PACKAGE_MANIFEST_SUBCOMMANDS_INVALID');
        const subcommands = normalizeSubcommandTree(sourceManifest.subcommands);
        const dependencies = normalizePackageDependencies(sourceManifest, normalizedName);
        return deepFreeze({ name: normalizedName, version, description, help, usage, subcommands, dependencies });
    };
    const appendPackageOutput = (target, entries) => {
        if (!Array.isArray(entries)) return target;
        for (const entry of entries) {
            if (entry?.type === 'spacer' && target[target.length - 1]?.type === 'spacer') continue;
            target.push(entry);
        }
        return target;
    };
    const buildPackageInstallSummary = (manifest, role, updated = false) => [
        makeLine(updated ? 'Package update' : 'Package installation', 'accent'),
        makeLine(`Name: ${String(manifest?.name || 'unknown')}`, 'output'),
        makeLine(`Version: ${String(manifest?.version || 'unknown')}`, 'muted'),
        makeLine(`Role: ${role}`, 'muted'),
        makeLine('Execution: Direct MUNITOS runtime', 'success'),
        makeLine(updated ? 'Status: Package updated successfully; new hash registered.' : 'Status: Installed successfully', 'success')
    ];
    const buildPackageReviewLines = (pkgKey, manifest, analysis) => {
        const entries = [
            makeLine(`Package review: ${pkgKey}`, 'accent'),
            makeLine('Execution: Direct access to MUNITOS and browser APIs', 'warning'),
            makeLine('Installation requires explicit approval. Antivirus scanning remains enabled.', 'muted')
        ];
        if (analysis) {
            const risk = Number.isFinite(Number(analysis.riskPercentage)) ? `${Number(analysis.riskPercentage)}%` : 'not calculated';
            const average = Number.isFinite(Number(analysis.averageJavaScriptSecurity)) ? `${Number(analysis.averageJavaScriptSecurity)}/100` : 'not available';
            entries.push(makeLine(`Antivirus risk: ${risk} | ${String(analysis.status || 'unknown').toUpperCase()}`, 'info'));
            entries.push(makeLine(`Average JavaScript security: ${average}`, 'info'));
            entries.push(makeLine(`Structure: ${analysis.installable === true ? 'VALID' : 'REJECTED'}`, analysis.installable === true ? 'success' : 'danger'));
        }
        return entries;
    };
    const ensurePackageDependencies = async (manifest, { ctx = null, dependencyStack = [], restore = false, output = [] } = {}) => {
        const packageName = String(manifest?.name || '').trim().toLowerCase();
        const chain = [...dependencyStack.map(value => String(value).toLowerCase()), packageName];
        for (const dependency of manifest?.dependencies || []) {
            if (!PACKAGE_NAME_PATTERN.test(String(dependency || ''))) throw new Error(`PACKAGE_DEPENDENCY_NAME_INVALID:${dependency}`);
            if (chain.includes(dependency)) throw new Error(`PACKAGE_DEPENDENCY_CYCLE:${[...chain, dependency].join(' -> ')}`);
            if (state.installedPackages.has(dependency) && state.pkgModules.has(dependency)) continue;
            if (restore) throw new Error(`PACKAGE_DEPENDENCY_NOT_INSTALLED:${dependency}`);
            const choice = await requestQuestion(
                `Install prerequisite ${dependency}?`,
                `Package "${packageName}" requires the internal package "${dependency}". Install this prerequisite now?`,
                [{ color: 'success', name: 'Install', actionId: 'install' }], ctx
            );
            if (choice !== 'install') throw new Error(`PACKAGE_DEPENDENCY_DECLINED:${dependency}`);
            const source = buildLocalPackagePath(dependency);
            if (!source) throw new Error(`PACKAGE_DEPENDENCY_NOT_FOUND:${dependency}`);
            let dependencyOutput;
            try {
                dependencyOutput = await installPackageInternal(source, {
                    silent: true,
                    toolKey: 'pkg',
                    dependencyStack: chain,
                    dependencyInstall: true
                }, ctx);
            }
            catch (error) {
                if (Array.isArray(error?.completedDependencySummaries))
                    appendPackageOutput(output, error.completedDependencySummaries);
                throw error;
            }
            if (!state.installedPackages.has(dependency) || !state.pkgModules.has(dependency)) {
                throw new Error(`PACKAGE_DEPENDENCY_INSTALL_FAILED:${dependency}`);
            }
            appendPackageOutput(output, dependencyOutput);
        }
        return output;
    };
    const classifyPackageFailure = (err, meta = {}) => {
        const message = String(err?.message || err || '').toLowerCase();
        if (/package_not_found/i.test(message))
            return 'PACKAGE_NOT_FOUND';
        if (/package_dependency/i.test(message))
            return 'PACKAGE_DEPENDENCY_FAILED';
        if (/package_structure_rejected/i.test(message)) return 'PACKAGE_STRUCTURE_REJECTED';
        if (/package_antivirus_dangerous/i.test(message))
            return 'PACKAGE_ANTIVIRUS_REJECTED';
        if (/entry_invalid|no valid install|valid install|install\(api\)/i.test(message))
            return 'PACKAGE_ENTRY_INVALID';
        if (/syntax|unexpected token|invalid or unexpected token|evaluation/i.test(message))
            return 'PACKAGE_SYNTAX_ERROR';
        if (/html|doctype|<html|source is html/i.test(message))
            return 'PACKAGE_SOURCE_HTML';
        if (/fetch|cors|network|failed to load|source_unavailable/i.test(message))
            return 'PACKAGE_SOURCE_UNAVAILABLE';
        if (/antivirus|analysis|rejected/i.test(message))
            return 'PACKAGE_ANALYSIS_FAILED';
        if (/register command|command registration/i.test(message))
            return 'PACKAGE_COMMAND_REGISTRATION_FAILED';
        if (/manifest|identity/i.test(message))
            return 'PACKAGE_MANIFEST_INVALID';
        if (/https/i.test(message) && meta?.sourceType === 'https')
            return 'PACKAGE_HTTPS_LOAD_FAILED';
        return 'PACKAGE_INSTALL_FAILED';
    };
    const packageFailLines = (toolKey, pkgKey, stage, err, meta = {}) => {
        const code = classifyPackageFailure(err, meta);
        const sourceType = String(meta?.sourceType || 'unknown');
        const installMode = String(meta?.installMode || 'unknown');
        const transport = String(meta?.transport || 'unknown');
        const lines = [
            makeLine(`E: ${toolKey} failed to install ${pkgKey}`, 'danger'),
            makeLine(`Stage: ${stage}`, 'muted'),
            makeLine(`Code: ${code}`, 'danger'),
            makeLine(`Install Mode: ${installMode}`, 'muted'),
            makeLine(`Source Type: ${sourceType}`, 'muted'),
            makeLine(`Transport: ${transport}`, 'muted')
        ];
        if (meta?.resolved)
            lines.push(makeLine(`Resolved: ${String(meta.resolved)}`, 'dim'));
        if (err)
            lines.push(makeLine(`Reason: ${String(err?.message || err).replace(/[\r\n]+/g, ' ').slice(0, 200)}`, 'muted'));
        lines.push(makeLine('Execution: Direct MUNITOS runtime', 'dim'));
        return lines;
    };
    const buildExternalAnalysisLines = (pkgKey, result) => {
        const rawRisk = result?.riskPercentage;
        const hasRisk = rawRisk !== null && rawRisk !== undefined && Number.isFinite(Number(rawRisk));
        const risk = hasRisk ? `${Math.max(0, Math.min(100, Number(rawRisk)))}%` : 'not calculated';
        const status = String(result?.status || 'unknown').toUpperCase();
        const installable = result?.installable === true;
        const out = [makeLine(`Antivirus analysis: ${pkgKey}`, 'accent'), makeLine(`Risk: ${risk} | Security: ${status}`, result?.status === 'dangerous' ? 'danger' : result?.status === 'suspicious' ? 'muted' : 'output'), makeLine(`Structure: ${installable ? 'VALID — INSTALLABLE' : 'REJECTED — NOT INSTALLABLE'}`, installable ? 'success' : 'danger'), makeLine(String(result?.summary || 'External package analysis completed.'), 'muted')];
        for (const finding of (Array.isArray(result?.findings) ? result.findings : []).slice(0, 6))
            out.push(makeLine(`${String(finding?.severity || 'medium').toUpperCase()} ${String(finding?.code || 'FINDING')}: ${String(finding?.message || finding?.reason || '')}`, 'muted'));
        return out;
    };
    const installPackageInternal = async (rawInput, options = {}, ctx = null) => {
        const { force = false, silent = false, toolKey = 'pkg', session = null, skipConfirmation = false, approvedHash = '', restore = false, sourceSnapshot = null, dependencyStack = [], dependencyInstall = false } = options;
        const assertSession = () => {
            if (session && session.active !== true)
                throw new Error('PACKAGE_SESSION_EXPIRED');
            if (session && Date.now() > session.deadlineAt) {
                session.active = false;
                throw new Error('PACKAGE_SESSION_EXPIRED');
            }
        };
        assertSession();
        const raw = String(rawInput ?? '').trim();
        if (!raw)
            return [makeLine(`${toolKey} install: missing package name or URL`, 'danger')];
        let normalized, packageKey = getRemotePackageDisplayName(raw);
        try {
            normalized = normalizeInstallSource(raw);
        }
        catch (error) {
            return packageFailLines(toolKey, packageKey, 'source', error, { sourceType: 'unknown', installMode: 'invalid', transport: 'unknown' });
        }
        let preliminary = '';
        try {
            preliminary = normalized.kind === 'local' ? resolveLocalPackageUrl(normalized.value) : normalized.value;
            const localPath = parseInternalPackagePath(preliminary);
            if (localPath)
                packageKey = localPath.name;
            else
                packageKey = getUrlFileStem(preliminary) || packageKey;
        }
        catch (error) {
            return packageFailLines(toolKey, packageKey, 'source', error, { sourceType: 'invalid', installMode: 'invalid', transport: 'unknown' });
        }
        packageKey = String(packageKey).trim() || 'pkg';
        const appendFn = ctx?.append && typeof ctx.append === 'function' ? ctx.append : appendTranscript;
        const emit = entries => { if (!silent && Array.isArray(entries) && entries.length)
            appendFn(entries); };
        const emitStep = (text, cls = 'muted') => { assertSession(); if (!silent)
            emit([makeLine(text, cls)]); };
        let existing = null;
        let previousModule = null;
        let previousExportKey = '';
        let previousExport = null;
        let wasInstalled = false;
        let installMode = 'unknown';
        let sourceKind = 'unknown';
        let fetched = null, manifest = null, globalKey = makePackageGlobalKey(packageKey), analysis = null;
        let dependencyOutput = [];
        const packageSourceIdentity = value => {
            try {
                const url = new URL(String(value || ''), document.baseURI);
                url.hash = '';
                return `${url.origin}${url.pathname}`;
            }
            catch { return String(value || '').trim(); }
        };
        const resolveExistingIdentity = canonicalName => {
            const requestedKey = String(packageKey || '').trim();
            const canonical = String(canonicalName || requestedKey).trim();
            if (!canonical) throw new Error('PACKAGE_MANIFEST_NAME_INVALID');
            if (canonical !== requestedKey) {
                const targetRecord = loadPackageRecord(canonical);
                const targetModule = state.pkgModules.get(canonical) || null;
                const targetInstalled = state.installedPackages.has(canonical);
                if (targetRecord || targetModule || targetInstalled) {
                    const registeredSource = targetRecord?.resolved || targetModule?.resolved || '';
                    if (!registeredSource || packageSourceIdentity(registeredSource) !== packageSourceIdentity(fetched.resolved))
                        throw new Error('PACKAGE_IDENTITY_COLLISION');
                    const aliasRecord = loadPackageRecord(requestedKey);
                    const aliasModule = state.pkgModules.get(requestedKey) || null;
                    const aliasInstalled = state.installedPackages.has(requestedKey);
                    if (aliasRecord || aliasModule || aliasInstalled) {
                        const aliasSource = aliasRecord?.resolved || aliasModule?.resolved || '';
                        if (aliasSource && packageSourceIdentity(aliasSource) !== packageSourceIdentity(fetched.resolved))
                            throw new Error('PACKAGE_IDENTITY_COLLISION');
                        migratePackageIdentity(requestedKey, canonical);
                    }
                }
                else {
                    migratePackageIdentity(requestedKey, canonical);
                }
                packageKey = canonical;
            }
            globalKey = makePackageGlobalKey(packageKey);
            existing = loadPackageRecord(packageKey);
            previousModule = state.pkgModules.get(packageKey) || null;
            wasInstalled = Boolean(previousModule);
            previousExportKey = String(previousModule?.exportKey || makePackageGlobalKey(packageKey));
            try { previousExport = globalThis[previousExportKey] ?? null; } catch { previousExport = null; }
            if (wasInstalled && !force)
                return [makeLine(`Package ${packageKey} is already installed.`, 'danger')];
            return null;
        };
        try {
            fetched = await loadPackageSource(
                { kind: isInternalPackagePath(preliminary) ? 'local' : 'remote', value: preliminary },
                packageKey,
                sourceSnapshot
                    ? { sourceSnapshot }
                    : { fresh: true, forceNetwork: Boolean(force && !restore) }
            );
            assertSession();
            preliminary = fetched.resolved;
            const finalInternalPath = parseInternalPackagePath(fetched.resolved);
            installMode = finalInternalPath ? 'internal' : classifyPackagePath(fetched.resolved);
            sourceKind = installMode === 'internal' ? 'internal' : 'https';
            if (finalInternalPath)
                packageKey = finalInternalPath.name;
            else
                packageKey = getUrlFileStem(fetched.resolved) || packageKey;
            globalKey = makePackageGlobalKey(packageKey);
            if (installMode === 'internal') {
                emitStep(`Loading internal package ${packageKey}...`);
                const hash = String(fetched.hash || '').toLowerCase();
                if (!/^[a-f0-9]{64}$/.test(hash))
                    throw new Error('PACKAGE_HASH_INVALID');
                manifest = normalizePackageManifest(packageKey, {}, readPackageManifest(fetched.source, packageKey));
                if (String(manifest.name || '').trim().toLowerCase() !== packageKey.toLowerCase())
                    throw new Error('PACKAGE_PATH_MANIFEST_MISMATCH');
                const duplicate = resolveExistingIdentity(getCanonicalPackageName(packageKey, manifest));
                if (duplicate) return duplicate;
                const scanner = packageSecurityBridge || globalThis.MUNITOSAntivirusAPI;
                if (!scanner || typeof scanner.scanPackage !== 'function') throw new Error('ANTIVIRUS_API_UNAVAILABLE');
                analysis = await scanner.scanPackage({ manifest, entryPoint: 'index.js', files: [{ path: 'index.js', content: fetched.source }], allowedDependencies: normalizePackageDependencies(manifest, packageKey) });
                if (!analysis || analysis.available !== true || !['safe', 'suspicious', 'dangerous'].includes(analysis.status) || !Array.isArray(analysis.findings))
                    throw new Error(`ANTIVIRUS_UNAVAILABLE:${analysis?.error || 'ANTIVIRUS_RESULT_INVALID'}`);
                if (analysis.installable !== true) throw new Error(`PACKAGE_STRUCTURE_REJECTED:${analysis?.structure?.findingCount ?? 'unknown'}`);
                if (analysis.status === 'dangerous') throw new Error(`PACKAGE_ANTIVIRUS_DANGEROUS:${analysis.riskPercentage}`);
                if (!skipConfirmation && !restore && !dependencyInstall) {
                    emit(buildPackageReviewLines(packageKey, manifest, analysis));
                    const choice = await requestQuestion(`Install package: ${packageKey}`, 'Review the antivirus report. Install this package with direct MUNITOS access?', [{ color: 'success', name: 'Install', actionId: 'install' }], ctx);
                    if (choice !== 'install') return [makeSpacer(), makeLine(`Package ${packageKey} installation cancelled.`, 'muted')];
                }
                await ensurePackageDependencies(manifest, { ctx, dependencyStack, restore, output: dependencyOutput });
                const lifecycle = { phase: 'install' };
                let installedRuntime;
                beginPackageLifecycle(packageKey, 'install');
                try {
                    installedRuntime = await installPackageModule({ pkgKey: packageKey, manifest, source: fetched.source, ctx });
                }
                finally {
                    lifecycle.phase = 'runtime';
                    endPackageLifecycle(packageKey);
                }
                assertSession();
                state.installedPackages.add(packageKey);
                state.pkgModules.set(packageKey, { ...installedRuntime, manifest, hash, source: fetched.source, sourceKind: 'internal', resolved: fetched.resolved, transport: fetched.transport, status: 'installed' });
                
                markPackageStatus(packageKey, { status: 'enabled', enabled: true, manifest, sourceKind: 'internal', installMode: 'internal', resolved: fetched.resolved, transport: fetched.transport, exportKey: installedRuntime.exportKey || '', quarantined: false, execution: 'direct', trust: 'internal', approval: 'internal-trusted', antivirus: { ...analysis, checkedAt: Date.now() }, hash: { current: hash, trusted: hash, reference: hash, status: existing?.hash?.trusted && existing.hash.trusted !== hash ? 'updated' : (existing?.hash?.current && existing.hash.current !== hash ? 'content-changed' : 'initialized'), contentChanged: Boolean(existing?.hash?.trusted && existing.hash.trusted !== hash), updated: Boolean(existing?.hash?.trusted && existing.hash.trusted !== hash), checkedAt: Date.now() }, error: null });
            }
            else {
                emitStep(`Fetching external package ${packageKey}...`);
                assertSession();
                manifest = normalizePackageManifest(packageKey, {}, readPackageManifest(fetched.source, packageKey));
                const duplicate = resolveExistingIdentity(getCanonicalPackageName(packageKey, manifest));
                if (duplicate) return duplicate;
                const hash = String(fetched.hash || '').toLowerCase();
                if (!/^[a-f0-9]{64}$/.test(hash))
                    throw new Error('PACKAGE_HASH_INVALID');
                const trusted = String(existing?.hash?.trusted || '').toLowerCase();
                const suppliedApproval = String(approvedHash || '').toLowerCase();
                if (restore && trusted && trusted !== hash)
                    throw new Error('PACKAGE_HASH_CHANGED');
                if (suppliedApproval && suppliedApproval !== hash)
                    throw new Error('PACKAGE_HASH_CHANGED');
                const antivirus = packageSecurityBridge || globalThis.MUNITOSAntivirusAPI;
                if (!antivirus || typeof antivirus.scanPackage !== 'function') throw new Error('ANTIVIRUS_API_UNAVAILABLE');
                analysis = await antivirus.scanPackage({ manifest, entryPoint: 'index.js', files: [{ path: 'index.js', content: fetched.source }], allowedDependencies: normalizePackageDependencies(manifest, packageKey) });
                if (analysis?.available !== true || !['safe', 'suspicious', 'dangerous'].includes(analysis?.status))
                    throw new Error(`ANTIVIRUS_UNAVAILABLE:${analysis?.error || 'WORKER_UNAVAILABLE'}`);
                if (analysis.installable !== true) throw new Error(`PACKAGE_STRUCTURE_REJECTED:${analysis?.structure?.findingCount ?? 'unknown'}`);
                if (analysis.status === 'dangerous') throw new Error(`PACKAGE_ANTIVIRUS_DANGEROUS:${analysis.riskPercentage}`);
                if (!skipConfirmation && !restore && !dependencyInstall) {
                    emit(buildPackageReviewLines(packageKey, manifest, analysis));
                    const choice = await requestQuestion(`Install package: ${packageKey}`, 'Review the antivirus report. Install this package with direct MUNITOS access?', [{ color: 'success', name: 'Install', actionId: 'install' }], ctx);
                    if (choice !== 'install') return [makeSpacer(), makeLine(`Package ${packageKey} installation cancelled.`, 'muted')];
                }
                await ensurePackageDependencies(manifest, { ctx, dependencyStack, restore, output: dependencyOutput });
                const lifecycle = { phase: 'install' };
                let installedRuntime;
                beginPackageLifecycle(packageKey, 'install');
                try {
                    installedRuntime = await installPackageModule({ pkgKey: packageKey, manifest, source: fetched.source, ctx });
                }
                finally {
                    lifecycle.phase = 'runtime';
                    endPackageLifecycle(packageKey);
                }
                assertSession();
                const trustedHash = hash;
                state.installedPackages.add(packageKey);
                state.pkgModules.set(packageKey, { ...installedRuntime, manifest, hash, source: fetched.source, sourceKind: 'https', resolved: fetched.resolved, transport: fetched.transport, status: 'installed' });
                
                markPackageStatus(packageKey, { status: 'enabled', enabled: true, manifest, sourceKind: 'https', installMode: 'external-https', resolved: fetched.resolved, transport: fetched.transport, exportKey: installedRuntime.exportKey || '', quarantined: false, execution: 'direct', trust: 'user-approved', approval: 'approved', antivirus: { ...analysis, checkedAt: Date.now() }, hash: { current: hash, trusted: trustedHash, reference: trustedHash, status: trusted && trusted !== hash ? 'updated' : 'unchanged', updated: Boolean(trusted && trusted !== hash), checkedAt: Date.now() }, error: null });
            }
            if (previousModule && previousModule !== state.pkgModules.get(packageKey)) {
                try { await deactivatePackageModule({ pkgKey: packageKey, pkgData: previousModule }); } catch { }
            }
            refreshStaticRuntimeState();
            syncLiveEntries();
            persistPackageRegistry();
            persistPackageCache();
            persist();
            const changedHash = Boolean(existing?.hash?.trusted && String(existing.hash.trusted).toLowerCase() !== String(fetched.hash).toLowerCase());
            const installSummary = buildPackageInstallSummary(manifest, dependencyInstall ? 'Prerequisite' : (changedHash ? 'Updated package' : 'Main package'), changedHash);
            if (silent && !dependencyInstall) return [];
            return appendPackageOutput(appendPackageOutput([], dependencyOutput), installSummary);
        }
        catch (err) {
            const transport = fetched?.transport || 'fetch';
            const resolved = fetched?.resolved || preliminary;
            const failureCode = String(err?.message || '');
            const exportKeys = new Set([
                globalKey,
                makePackageGlobalKey(packageKey),
                makePackageGlobalKey(getUrlFileStem(resolved))
            ].filter(Boolean));
if (wasInstalled && previousModule) {
                let rollbackError = '';
                let rollbackRestored = false;
                try { unregisterPackageCommands(packageKey); } catch { }
                for (const key of exportKeys) { try { delete globalThis[key]; } catch { } }
                try {
                    const oldKey = previousModule.exportKey || makePackageGlobalKey(packageKey);
                    const oldExport = previousExport || previousModule.module || null;
                    if (oldExport) globalThis[oldKey] = oldExport;
                    if (previousModule.handlers) {
                        registerPackageCommandDefinitions(packageKey, previousModule.manifest, previousModule.handlers);
                    } else {
                        const restored = await installPackageModule({ pkgKey: packageKey, manifest: previousModule.manifest, source: previousModule.source, ctx });
                        previousModule = { ...previousModule, ...restored };
                    }
                    const restoredCommand = state.commands.get(packageKey);
                    if (!restoredCommand || restoredCommand.source !== 'package' || restoredCommand.packageKey !== packageKey)
                        throw new Error('PACKAGE_ROLLBACK_COMMAND_MISSING');
                    if (!globalThis[oldKey]) throw new Error('PACKAGE_ROLLBACK_EXPORT_MISSING');
                    rollbackRestored = true;
                } catch (restoreFailure) {
                    rollbackError = String(restoreFailure?.message || restoreFailure || 'PACKAGE_ROLLBACK_FAILED');
                }
                if (rollbackRestored) {
                    state.installedPackages.add(packageKey);
                    state.pkgModules.set(packageKey, previousModule);
                    markPackageStatus(packageKey, { status: 'enabled', enabled: true, lastUpdateError: failureCode || 'PACKAGE_UPDATE_FAILED', lastRestoreError: null }, { persist: false });
                } else {
                    try { unregisterPackageCommands(packageKey); } catch { }
                    for (const key of exportKeys) { try { delete globalThis[key]; } catch { } }
                    state.installedPackages.delete(packageKey);
                    state.pkgModules.delete(packageKey);
                    markPackageStatus(packageKey, {
                        status: 'restore-failed', enabled: false, quarantined: false,
                        lastUpdateError: failureCode || 'PACKAGE_UPDATE_FAILED',
                        lastRestoreError: rollbackError || 'PACKAGE_ROLLBACK_FAILED',
                        error: 'PACKAGE_RUNTIME_NOT_ACTIVE'
                    }, { persist: false });
                }
            }
            else {
                try { unregisterPackageCommands(packageKey); } catch { }
                for (const key of exportKeys) {
                    try { delete window[key]; } catch { }
                    try { delete globalThis[key]; } catch { }
                }
                if (existing) {
                    const quarantined = existing.quarantined === true || String(existing.status || '').toLowerCase() === 'quarantined';
                    markPackageStatus(packageKey, {
                        status: quarantined ? 'quarantined' : 'restore-failed',
                        enabled: false, quarantined,
                        lastUpdateError: failureCode || 'PACKAGE_INSTALL_FAILED',
                        lastRestoreError: quarantined ? existing.lastRestoreError || null : failureCode || 'PACKAGE_INSTALL_FAILED',
                        error: 'PACKAGE_RUNTIME_NOT_ACTIVE'
                    }, { persist: false });
                }
            }
            try {
                refreshStaticRuntimeState();
                syncLiveEntries();
                persistPackageRegistry();
                persistPackageCache();
                persistPackageState();
                persist();
            }
            catch { }
            if (failureCode.startsWith('PACKAGE_DEPENDENCY_DECLINED:')) {
                if (dependencyInstall) {
                    err.completedDependencySummaries = [...dependencyOutput];
                    throw err;
                }
                return appendPackageOutput(
                    appendPackageOutput([], dependencyOutput),
                    [makeLine(`Installation of ${packageKey} was cancelled.`, 'muted')]
                );
            }
            return packageFailLines(toolKey, packageKey, 'install', err, { sourceType: sourceKind, installMode, transport, globalKey, resolved });
        }
    };
    const installPackage = installPackageInternal;
    const quarantinePackage = (packageKey, reason = 'runtime-policy', incident = null) => {
        const key = String(packageKey ?? '').trim();
        if (!key)
            return false;
        const previous = state.pkgRegistry.get(key) || {};
        const pkgData = state.pkgModules.get(key);
        try { if (typeof pkgData?.module?.deactivate === 'function') void pkgData.module.deactivate(); } catch { }
        try {
            unregisterPackageCommands(key);
        }
        catch { }
        const exportKey = String(pkgData?.exportKey || previous.exportKey || makePackageGlobalKey(key));
        try {
            delete window[exportKey];
        }
        catch { }
        try {
            delete globalThis[exportKey];
        }
        catch { }
        state.installedPackages.delete(key);
        state.pkgModules.delete(key);
        markPackageStatus(key, { ...previous, status: 'quarantined', enabled: false, quarantined: true, quarantinedAt: Date.now(), quarantineReason: String(reason), approval: 'required', trust: 'invalidated', error: 'PACKAGE_QUARANTINED', securityIncident: incident || null, execution: 'direct', hash: { ...(previous.hash || {}), status: String(reason).toLowerCase().includes('hash') ? 'changed' : (previous.hash?.status || 'quarantined'), trusted: String(previous.hash?.trusted || ''), current: String(previous.hash?.current || ''), checkedAt: Date.now() } });
        persistPackageRegistry();
        persistPackageState();
        try {
            refreshStaticRuntimeState();
            syncLiveEntries();
            persist();
        }
        catch { }
        emitKernelEvent('package-quarantined', { packageKey: key, reason, incident });
        return true;
    };
    const packageSourceFor = pkg => {
        const rec = loadPackageRecord(pkg);
        const source = String(rec?.resolved || '').trim();
        return { source: source || pkg, options: { force: true, silent: true, toolKey: 'pkg', restore: true, skipConfirmation: true, approvedHash: String(rec?.hash?.trusted || '') } };
    };
    const refreshPackageHashes = async (ctx = null, options = {}) => {
        const applyUpdates = options.applyUpdates !== false;
        const records = Array.from(state.pkgRegistry.values()).filter(rec => rec?.key);
        const results = [];
        let internalUpdated = 0, externalUpdated = 0, updateAvailable = 0, unavailable = 0;
        for (const rec of records) {
            const key = String(rec.key).trim();
            const source = String(rec.resolved || '').trim();
            if (!source) { unavailable++; results.push({ key, status: 'missing' }); continue; }
            try {
                const internalBefore = isInternalPackagePath(source);
                const loaded = await loadPackageSource({ kind: internalBefore ? 'local' : 'remote', value: source }, key, { fresh: true, forceNetwork: true });
                const current = String(loaded.hash || '').toLowerCase();
                if (!/^[a-f0-9]{64}$/.test(current)) throw new Error('PACKAGE_HASH_INVALID');
                const trusted = String(rec.hash?.trusted || rec.hash?.current || '').toLowerCase();
                if (trusted && trusted === current) {
                    markPackageStatus(key, { hash: { ...(rec.hash || {}), current, trusted, reference: trusted, status: 'unchanged', contentChanged: false, updated: false, checkedAt: Date.now() }, hashStatus: 'unchanged', hashError: null, enabled: rec.enabled !== false, status: rec.quarantined ? 'quarantined' : 'enabled', execution: 'direct' }, { persist: false });
                    results.push({ key, status: 'unchanged', kind: internalBefore ? 'internal' : 'external' });
                    continue;
                }
                markPackageStatus(key, { status: 'update-available', enabled: true, execution: 'direct', hash: { ...(rec.hash || {}), current, trusted, reference: trusted, status: 'changed', contentChanged: true, updated: false, checkedAt: Date.now() }, hashStatus: 'changed', updateAvailable: true }, { persist: false });
                updateAvailable++;
                if (!applyUpdates) { results.push({ key, status: 'update-available', kind: internalBefore ? 'internal' : 'external' }); continue; }
                const updateOutput = await installPackage(loaded.resolved, { force: true, silent: false, toolKey: 'pkg', approvedHash: current, sourceSnapshot: loaded, restore: false, skipConfirmation: false }, ctx);
                const after = loadPackageRecord(key) || loadPackageRecord(loaded.manifest?.name);
                const committed = String(after?.hash?.trusted || '').toLowerCase() === current && after?.status === 'enabled';
                const outputLines = Array.isArray(updateOutput) ? updateOutput : [];
                const failureCode = String(outputLines.find(line => /^Code:\s+PACKAGE_/i.test(String(line?.text || '')))?.text || '').replace(/^Code:\s*/i, '').trim();
                const failureReason = String(outputLines.find(line => /^Reason:/i.test(String(line?.text || '')))?.text || '').replace(/^Reason:\s*/i, '').trim().slice(0, 220);
                if (committed) {
                    updateAvailable = Math.max(0, updateAvailable - 1);
                    if (internalBefore) internalUpdated++; else externalUpdated++;
                    results.push({ key, status: 'updated', kind: internalBefore ? 'internal' : 'external', output: updateOutput });
                } else {
                    results.push({ key, status: 'update-pending', kind: internalBefore ? 'internal' : 'external', code: failureCode, error: failureReason, output: updateOutput });
                }
            } catch (error) {
                unavailable++;
                markPackageStatus(key, { hash: { ...(rec.hash || {}), status: 'unavailable', checkedAt: Date.now() }, hashStatus: 'unavailable', hashError: String(error?.message || 'HASH_CHECK_FAILED'), enabled: rec.enabled !== false }, { persist: false });
                results.push({ key, status: 'unavailable', error: String(error?.message || '') });
            }
        }
        persistPackageRegistry(); persistPackageCache(); persistPackageState();
        return { internalUpdated, externalUpdated, updateAvailable, unavailable, results };
    };
    const restoreOptionalPackages = async (ctx = null) => {
        const out = [];
        let loadedCount = 0;
        let skippedCount = 0;
        const records = Array.from(state.pkgRegistry.values())
            .filter(rec => rec?.key)
            .sort((a, b) => Number(!isInternalPackagePath(a.resolved)) - Number(!isInternalPackagePath(b.resolved)));
        for (const rec of records) {
            const key = String(rec.key || '').trim();
            if (!key || rec.quarantined === true || ['quarantined', 'verification-pending', 'corrupted'].includes(String(rec.status || '').toLowerCase()))
                continue;
            if (state.installedPackages.has(key) && state.pkgModules.has(key)) {
                loadedCount++;
                continue;
            }
            if (!isInternalPackagePath(rec.resolved) && !['unchanged', 'updated'].includes(String(rec.hash?.status || ''))) {
                skippedCount++;
                out.push(makeLine(`Package ${key} was skipped because its external source has not passed integrity verification.`, 'muted'));
                continue;
            }
            const src = packageSourceFor(key);
            try {
                const result = await installPackage(src.source, src.options, ctx);
                const installed = state.pkgModules.has(key);
                if (installed) loadedCount++;
                else skippedCount++;
                if (Array.isArray(result) && result.length) {
                    const failed = result.some(x => /^E:\s/i.test(String(x?.text || '')) || /^Code:\s+PACKAGE_/i.test(String(x?.text || '')));
                    if (failed) out.push(...result.slice(0, 8));
                    else if (!installed) out.push(makeLine(`Package ${key} was skipped during restoration.`, 'muted'));
                }
            }
            catch (error) {
                skippedCount++;
                const current = loadPackageRecord(key) || rec;
                const currentStatus = String(current.status || '').toLowerCase();
                const terminal = ['quarantined', 'verification-pending', 'corrupted'].includes(currentStatus);
                markPackageStatus(key, {
                    status: terminal ? current.status : 'restore-failed',
                    enabled: true,
                    lastRestoreAt: Date.now(),
                    lastRestoreError: String(error?.message || error || 'PACKAGE_RESTORE_FAILED').slice(0, 240)
                }, { persist: false });
                out.push(makeLine(`Package ${key} could not be restored; it remains available for retry.`, 'danger'));
                out.push(makeLine(String(error?.message || error || 'PACKAGE_RESTORE_FAILED'), 'muted'));
            }
            await yieldToBrowser();
        }
        Object.defineProperty(out, 'loadedCount', { value: loadedCount, enumerable: false });
        Object.defineProperty(out, 'skippedCount', { value: skippedCount, enumerable: false });
        return out;
    };
    const scheduleBackgroundRestore = ctx => { if (backgroundRestoreScheduled)
        return false; backgroundRestoreScheduled = true; const run = async () => { try {
        await restoreOptionalPackages(ctx);
    }
    catch { }
    finally {
        backgroundRestoreScheduled = false;
    } }; scheduleIdle(() => { void run(); }, 1500); return true; };
    const resolveLazyPackageForCommand = commandName => {
    const name = String(commandName || '').trim().toLowerCase();
    if (!name) return null;
    for (const record of state.pkgRegistry.values()) {
        if (record?.quarantined === true || ['quarantined', 'verification-pending', 'corrupted'].includes(String(record?.status || '').toLowerCase())) continue;
        const rootCommand = String(record?.manifest?.name || '').trim().toLowerCase();
        if (rootCommand === name) return String(record.key || '').trim() || null;
    }
    return null;
};
    const ensureRestorablePackageRecords = async () => {
        if (!state.installedPackages.size)
            return 0;
        let added = 0;
        for (const key of state.installedPackages) {
            if (state.pkgRegistry.has(key) || !PACKAGE_NAME_PATTERN.test(String(key).toLowerCase()))
                continue;
            const activeRuntime = state.pkgModules.get(key);
            const recoveredRecord = buildRegistryRecordFromRuntime(key, activeRuntime);
            if (recoveredRecord) {
                state.pkgRegistry.set(key, recoveredRecord);
                added++;
                continue;
            }
            try {
                const loaded = await loadPackageSource({ kind: 'local', value: key }, key, { fresh: true });
                const path = parseInternalPackagePath(loaded.resolved);
                if (!path || path.name.toLowerCase() !== String(key).toLowerCase())
                    continue;
                const manifest = readPackageManifest(loaded.source, key);
                if (manifest.name.toLowerCase() !== path.name.toLowerCase())
                    continue;
                state.pkgRegistry.set(key, {
                    key,
                    name: manifest.name,
                    version: manifest.version,
                    manifest: { ...manifest },
                    sourceKind: 'internal',
                    installMode: 'internal',
                    resolved: loaded.resolved,
                    enabled: true,
                    status: 'enabled',
                    trust: 'internal',
                    approval: 'internal-trusted',
                    execution: 'direct',
                    hash: { current: loaded.hash, trusted: loaded.hash, reference: loaded.hash, status: 'initialized', updated: false },
                    createdAt: Date.now(),
                    updatedAt: Date.now()
                });
                added++;
            }
            catch { }
        }
        if (added)
            persistPackageRegistry();
        return added;
    };
    const ensurePackageLoaded = async packageKey => {
        const key = String(packageKey || '').trim().toLowerCase();
        if (!key) return false;
        if (state.installedPackages.has(key) && state.pkgModules.has(key)) return true;
        const record = loadPackageRecord(key);
        if (!record || record.quarantined || ['quarantined', 'corrupted'].includes(String(record.status || '').toLowerCase())) return false;
        const source = String(record.resolved || '').trim();
        if (!source) return false;
        try {
            const internal = isInternalPackagePath(source);
            const loaded = await loadPackageSource({ kind: internal ? 'local' : 'remote', value: source }, key, { fresh: true, forceNetwork: !internal });
            const currentHash = String(loaded.hash || '').toLowerCase();
            const trustedHash = String(record.hash?.trusted || record.hash?.current || '').toLowerCase();
            if (trustedHash && currentHash !== trustedHash) {
                markPackageStatus(key, { status: 'update-available', enabled: true, hash: { ...(record.hash || {}), current: currentHash, trusted: trustedHash, status: 'changed', contentChanged: true, checkedAt: Date.now() } }, { persist: true });
                return false;
            }
            const output = await installPackage(loaded.resolved, {
                force: true, silent: true, toolKey: 'pkg', restore: true, skipConfirmation: true,
                approvedHash: currentHash, sourceSnapshot: loaded
            });
            return state.pkgModules.has(key) && !output.some(item => /^E:/i.test(String(item?.text || '')));
        } catch (error) {
            const code = String(error?.message || error || 'PACKAGE_RESTORE_FAILED');
            if (/PACKAGE_STRUCTURE_REJECTED|PACKAGE_MANIFEST|PACKAGE_EXPORT_INVALID|PACKAGE_SYNTAX_ERROR|PACKAGE_ANTIVIRUS_DANGEROUS/.test(code)) {
                quarantinePackage(key, 'invalid-package-code-or-structure', { packageKey: key, error: code });
            } else {
                markPackageStatus(key, { status: 'restore-failed', enabled: true, lastRestoreError: code }, { persist: true });
            }
            return false;
        }
    };
    const reinstallPackage = async (packageKey, ctx = null) => {
        const key = String(packageKey || '').trim();
        const record = loadPackageRecord(key);
        if (!record) return [makeLine(`Package ${key || '(unknown)'} is not registered.`, 'danger')];
        const source = String(record.resolved || key);
        const loaded = await loadPackageSource({ kind: isInternalPackagePath(source) ? 'local' : 'remote', value: source }, key, { fresh: true, forceNetwork: !isInternalPackagePath(source) });
        return installPackage(loaded.resolved, { force: true, silent: false, toolKey: 'pkg', approvedHash: loaded.hash, sourceSnapshot: loaded, restore: false, skipConfirmation: false }, ctx);
    };
    const removePackage = async (packageName, ctx = null) => {
        const key = String(packageName ?? '').trim().toLowerCase();
        if (!key || !PACKAGE_NAME_PATTERN.test(key))
            return [makeLine('pkg remove: invalid package name', 'danger')];
        const record = loadPackageRecord(key);
        const pkgData = state.pkgModules.get(key) || null;
        const installed = state.installedPackages.has(key);
        if (!record && !pkgData && !installed)
            return [makeLine(`Package '${key}' is not installed.`, 'danger')];
        if (state.packageLifecycle)
            return [makeLine(`Cannot remove '${key}': another package operation is in progress.`, 'danger')];

        const dependents = [];
        for (const [otherKey, otherRecord] of state.pkgRegistry.entries()) {
            if (otherKey === key || getPackageStatus(otherKey)?.installed !== true) continue;
            const dependencies = Array.isArray(otherRecord?.manifest?.dependencies)
                ? otherRecord.manifest.dependencies.map(value => String(value ?? '').trim().toLowerCase())
                : [];
            if (dependencies.includes(key)) dependents.push(otherKey);
        }
        if (dependents.length) {
            return [
                makeLine(`Cannot remove '${key}': required by ${dependents.sort().join(', ')}.`, 'danger'),
                makeLine('Remove the dependent package(s) first.', 'muted')
            ];
        }

        beginPackageLifecycle(key, 'deactivate');
        try {
            if (pkgData && !await deactivatePackageModule({ pkgKey: key, pkgData })) {
                return [makeLine(`Cannot remove '${key}': package cleanup failed; the package remains installed.`, 'danger')];
            }

            const exportKey = String(pkgData?.exportKey || record?.exportKey || makePackageGlobalKey(key));
            try { unregisterPackageCommands(key); } catch { }
            try { delete globalThis[exportKey]; } catch { }
            try { if (typeof window !== 'undefined') delete window[exportKey]; } catch { }

            const resolved = String(record?.resolved || pkgData?.resolved || '').trim();
            const cacheUrls = new Set();
            if (resolved) cacheUrls.add(resolved);
            for (const [cacheKey, cacheRecord] of state.pkgCache.entries()) {
                if (cacheKey === key || String(cacheRecord?.key || '') === key) {
                    if (cacheRecord?.url) cacheUrls.add(String(cacheRecord.url));
                    if (cacheRecord?.resolved) cacheUrls.add(String(cacheRecord.resolved));
                    state.pkgCache.delete(cacheKey);
                }
            }

            for (const [snapshotKey, entry] of packageSourceSnapshots.entries()) {
                const snapshot = entry?.value;
                const samePackage = String(snapshot?.packageKey || '').toLowerCase() === key;
                const sameSource = resolved && [snapshotKey, snapshot?.requestUrl, snapshot?.resolved, snapshot?.sourceName]
                    .filter(Boolean).some(value => String(value) === resolved);
                if (samePackage || sameSource) packageSourceSnapshots.delete(snapshotKey);
            }
            if (resolved) packageSourceInflight.delete(resolved);

            if (cacheUrls.size) {
                try {
                    const cache = await getPackageCache();
                    if (cache) {
                        for (const url of cacheUrls) {
                            try { await cache.delete(packageCacheUrl(url)); } catch { }
                            try { await cache.delete(url); } catch { }
                        }
                    }
                } catch { }
            }

            state.installedPackages.delete(key);
            state.pkgModules.delete(key);
            state.pkgRegistry.delete(key);
            persistPackageState();
            refreshStaticRuntimeState();
            syncLiveEntries();
            persist();
            emitKernelEvent('package-removed', { packageKey: key, resolved, timestamp: Date.now() });
            return [
                makeLine(`Package '${key}' removed successfully.`, 'success'),
                makeLine('The package source files and package-specific settings were retained.', 'muted')
            ];
        } catch (error) {
            return [makeLine(`Unable to remove '${key}': ${String(error?.message || error || 'PACKAGE_REMOVE_FAILED')}`, 'danger')];
        } finally {
            endPackageLifecycle(key);
        }
    };
    const reinstallPackages = async (ctx = null, options = {}) => {
        await cleanupRuntime();
        normalizePersistedPackageIdentities();
        try {
            await ensureRestorablePackageRecords();
        }
        catch { }
        let report = { internalUpdated: 0, externalUpdated: 0, updateAvailable: 0, unavailable: 0 };
        try {
            report = await refreshPackageHashes(ctx, { applyUpdates: options.background !== true });
        }
        catch (error) {
            report = { ...report, unavailable: Math.max(1, Number(report.unavailable) || 0), error: String(error?.message || error || '') };
        }
        const output = [];
        if (report.internalUpdated)
            output.push(makeLine(`${report.internalUpdated} internal package integrity fingerprint(s) refreshed; package versions and user data were retained.`, 'accent'));
        if (report.externalUpdated)
            output.push(makeLine(`${report.externalUpdated} external package(s) updated after antivirus scan and approval.`, 'success'));
        if (report.updateAvailable)
            output.push(makeLine(`${report.updateAvailable} package update(s) are available; existing packages remain active until approval.`, 'muted'));
        if (report.unavailable)
            output.push(makeLine(`${report.unavailable} package source/hash check(s) could not be completed; existing trust records were preserved and packages without a successful check were not reactivated.`, 'muted'));
        let loadedCount = 0;
        let skippedCount = 0;
        let backgroundScheduled = false;
        if (options.background === true) {
            try {
                const extra = await restoreOptionalPackages(ctx);
                loadedCount = Number(extra?.loadedCount) || 0;
                skippedCount = Number(extra?.skippedCount) || 0;
                if (extra.length) output.push(...extra);
                const packageLabel = count => count === 1 ? 'package' : 'packages';
                if (loadedCount > 0) output.push(makeLine(`${loadedCount} ${packageLabel(loadedCount)} restored successfully.`, 'accent'));
                if (skippedCount > 0) output.push(makeLine(`${skippedCount} ${packageLabel(skippedCount)} skipped.`, 'muted'));
                if (loadedCount > 0 || skippedCount > 0) output.push(makeLine('Enabled packages are restored independently; a package failure does not block unrelated packages.', 'muted'));
                output.push(makeLine('For package details, use: pkg list', 'muted'));
            }
            catch (error) {
                output.push(makeLine(`Package restoration completed with recoverable errors: ${String(error?.message || error || 'PACKAGE_RESTORE_FAILED')}`, 'danger'));
            }
        }
        else {
            backgroundScheduled = scheduleBackgroundRestore(ctx);
        }
        try {
            refreshStaticRuntimeState();
        }
        catch { }
        try {
            syncLiveEntries();
        }
        catch { }
        try {
            persistPackageState();
        }
        catch { }
        try {
            persist();
        }
        catch { }
        Object.defineProperty(output, 'loadedCount', { value: loadedCount, enumerable: false });
        Object.defineProperty(output, 'backgroundScheduled', { value: options.background !== true && backgroundScheduled, enumerable: false });
        return output;
    };
    let authorizeCoreAction = null;
    const bindKernel = api => { bind(api); authorizeCoreAction = typeof api?.authorize === 'function' ? api.authorize : null; restorePackageState(); refreshStaticRuntimeState(); scheduleCapabilityProbe(); return true; };
    const requireKernelAuthorization = action => { if (authorizeCoreAction && authorizeCoreAction(action) === true) return true; const error = new Error('AUTHORIZATION_DENIED'); error.code = 'AUTHORIZATION_DENIED'; throw error; };
    const reset = async () => {
        const packages = Array.from(new Set([...state.installedPackages, ...state.pkgModules.keys(), ...state.pkgRegistry.keys()]));
        for (const pkg of packages) {
            const pkgData = state.pkgModules.get(pkg);
            try { await deactivatePackageModule({ pkgKey: pkg, pkgData }); } catch { }
            try {
                unregisterPackageCommands(pkg);
            }
            catch { }
            const exportKey = String(pkgData?.exportKey ?? '').trim();
            if (exportKey) {
                try {
                    delete window[exportKey];
                }
                catch { }
                try {
                    delete globalThis[exportKey];
                }
                catch { }
            }
        }
        state.installedPackages.clear();
        state.pkgModules.clear();
        state.pkgRegistry.clear();
        state.pkgCache.clear();
        clearPackageSourceCache();
        state.packageLifecycle = null;
        try {
            const storage = getStorage();
            storage?.removeItem(LEGACY_PACKAGE_STATE_KEY);
            storage?.removeItem(PACKAGE_REGISTRY_KEY);
            storage?.removeItem(PACKAGE_CACHE_KEY);
        }
        catch { }
        refreshStaticRuntimeState();
        return true;
    };
    const repairPackageRegistry = () => {
        let reindexed = 0;
        let repaired = 0;
        let skippedCorrupted = 0;
        const installedStatuses = new Set(['installed', 'enabled', 'active', 'verified', 'update-available', 'restore-failed']);
        const reconciledInstalled = new Set();
        for (const [key, packageRuntime] of state.pkgModules.entries()) {
            if (state.pkgRegistry.has(key)) continue;
            const recoveredRecord = buildRegistryRecordFromRuntime(key, packageRuntime);
            if (!recoveredRecord) continue;
            state.pkgRegistry.set(key, recoveredRecord);
            repaired++;
        }
        for (const [key, record] of state.pkgRegistry.entries()) {
            const next = { ...(record || {}), key };
            let changed = false;
            if (!next.manifest && next.metadata) {
                next.manifest = next.metadata;
                changed = true;
            }
            if (!next.status) {
                next.status = state.installedPackages.has(key) ? 'enabled' : 'known';
                changed = true;
            }
            const status = String(next.status || 'unknown').toLowerCase();
            if (status === 'corrupted' || next.quarantined === true) skippedCorrupted++;
            if (installedStatuses.has(status) && next.enabled !== false && next.quarantined !== true)
                reconciledInstalled.add(key);
            if (changed) repaired++;
            state.pkgRegistry.set(key, next);
            reindexed++;
        }
        const beforeInstalled = new Set(state.installedPackages);
        const addedToInventory = [...reconciledInstalled].filter(key => !beforeInstalled.has(key)).length;
        const removedFromInventory = [...beforeInstalled].filter(key => !reconciledInstalled.has(key)).length;
        state.installedPackages = reconciledInstalled;
        const reconciled = addedToInventory + removedFromInventory;
        persistPackageRegistry();
        return Object.freeze({ reindexed, repaired, skippedCorrupted, reconciled });
    };
    const snapshot = () => ({ installed: Array.from(state.installedPackages), registry: Array.from(state.pkgRegistry.values()), cache: Array.from(state.pkgCache.values()), antivirus: { available: Boolean((packageSecurityBridge || globalThis.MUNITOSAntivirusAPI)?.scanPackage) }, execution: 'direct', timeoutMs: PACKAGE_TIMEOUT, buffer: { size: bufferLoop.getSize(), min: bufferConfig.min, max: bufferConfig.max } });
    const getPackageStatus = packageKey => {
        const key = String(packageKey || '').trim();
        const rec = loadPackageRecord(key);
        if (!key || !rec) return null;
        const status = String(rec.status || 'unknown').trim().toLowerCase();
        const installedStatuses = new Set(['installed', 'enabled', 'active', 'verified', 'update-available', 'restore-failed']);
        const excludedStatuses = new Set(['quarantined', 'verification-pending', 'corrupted']);
        const installed = installedStatuses.has(status) && rec.enabled !== false && rec.quarantined !== true && !excludedStatuses.has(status);
        const resolved = String(rec.resolved || state.pkgModules.get(key)?.resolved || '');
        const internal = isInternalPackagePath(resolved);
        const sourceKind = internal ? 'internal' : 'https';
        const installMode = internal ? 'internal' : 'external-https';
        return Object.freeze({ packageName: key, internal, sourceKind, installMode, installed, enabled: installed && rec.enabled !== false, status: rec.status || 'unknown', execution: 'direct', transport: String(rec.transport || state.pkgModules.get(key)?.transport || 'unknown'), hashStatus: rec.hash?.status || 'unknown', hashCurrent: rec.hash?.current || '', hashTrusted: rec.hash?.trusted || '', trusted: internal ? rec.trust === 'internal' : rec.trust === 'user-approved', quarantined: Boolean(rec.quarantined || status === 'quarantined'), update: Boolean(rec.hash?.contentChanged || rec.hash?.updated || rec.hash?.status === 'updated'), approval: rec.approval || 'unknown', approvalRequired: internal ? false : !['approved'].includes(String(rec.approval || '')), approved: internal || String(rec.approval || '') === 'approved', antivirus: rec.antivirus || { status: 'not-applicable', riskPercentage: null }, version: String(rec.manifest?.version || 'unknown'), description: String(rec.manifest?.description || ''), averageJavaScriptSecurity: Number.isFinite(Number(rec.antivirus?.averageJavaScriptSecurity)) ? Number(rec.antivirus.averageJavaScriptSecurity) : null, resolved });
    };
    const getPackageInventory = () => Array.from(state.pkgRegistry.keys())
        .map(key => getPackageStatus(key))
        .filter(record => record?.installed === true)
        .sort((a, b) => a.packageName.localeCompare(b.packageName, undefined, { sensitivity: 'base', numeric: true }));
    const cleanupRuntime = async () => Object.freeze({
        activePackages: state.pkgModules.size,
        packageFetches: packageSourceInflight.size,
        cachedSources: packageSourceSnapshots.size,
        timestamp: Date.now()
    });
    const shutdownRuntime = async () => {
        const active = Array.from(state.pkgModules.entries());
        const outcomes = await Promise.allSettled(active.map(async ([key, record]) => {
            if (record?.module) await deactivatePackageModule({ pkgKey: key, pkgData: record });
            unregisterPackageCommands(key);
            state.pkgModules.delete(key);
            return key;
        }));
        const failed = outcomes.filter(item => item.status === 'rejected').map(item => String(item.reason?.message || item.reason || 'PACKAGE_DEACTIVATE_FAILED'));
        try { refreshStaticRuntimeState(); } catch { }
        return Object.freeze({ ok: failed.length === 0, terminated: outcomes.length - failed.length, failed: Object.freeze(failed), retainedPackages: state.installedPackages.size, timestamp: Date.now() });
    };
    const optimizeRuntime = async () => {
        const cleanup = await cleanupRuntime();
        let worker = globalThis.MUNITOSWorkerAPI?.status?.() || null;
        try {
            if (typeof globalThis.MUNITOSWorkerAPI?.run === 'function') {
                await globalThis.MUNITOSWorkerAPI.run('ping', {}, { timeout: 2500 });
                worker = globalThis.MUNITOSWorkerAPI.status();
            }
        }
        catch { }
        try { await detectBrowserCapabilities(); } catch { }
        tuneKernelExecution();
        try { runtime.fs?.runtime?.refreshFiles?.(); } catch { }
        return Object.freeze({ cleanup, worker, capabilities: capabilitySnapshot(), buffer: Object.freeze({ ...bufferConfig }) });
    };
    const getPackageRegistrySnapshot = () => {
        const freezeCopy = value => {
            if (!value || typeof value !== 'object') return value;
            if (Array.isArray(value)) return Object.freeze(value.map(freezeCopy));
            const copy = {};
            for (const [key, item] of Object.entries(value)) copy[key] = freezeCopy(item);
            return Object.freeze(copy);
        };
        const records = state?.pkgRegistry instanceof Map ? Array.from(state.pkgRegistry.entries()) : [];
        return Object.freeze(records.map(([key, record]) => {
            let copy;
            try { copy = JSON.parse(JSON.stringify(record ?? {})); }
            catch { copy = {}; }
            return freezeCopy({ key: String(copy.key || key), ...copy });
        }));
    };
    const markPackageStatusPublic = (packageKey, patch, options = {}) => {
        const key = String(packageKey || '').trim();
        if (!key) return null;
        markPackageStatus(key, patch && typeof patch === 'object' ? patch : {}, options);
        return getPackageRegistrySnapshot().find(record => record.key === key) || null;
    };
    const packageSnapshot = () => {
        const value = snapshot();
        return Object.freeze({
            installed: Object.freeze([...value.installed]),
            registry: getPackageRegistrySnapshot(),
            cache: Object.freeze(value.cache.map(item => {
                try { return Object.freeze(JSON.parse(JSON.stringify(item))); }
                catch { return Object.freeze({}); }
            })),
            antivirus: Object.freeze({ ...value.antivirus }),
            timeoutMs: value.timeoutMs,
            buffer: Object.freeze({ ...value.buffer }),
            execution: 'direct'
        });
    };
    const packageApi = Object.freeze({
        version: FILE_VERSION,
        fileVersion: FILE_VERSION,
        flags: Object.freeze({ directPackageExecution: true, workerAntivirus: true, installApprovalRequired: true }),
        developerContract: PACKAGE_DEVELOPER_CONTRACT,
        antivirusAvailable: () => Boolean((packageSecurityBridge || globalThis.MUNITOSAntivirusAPI)?.scanPackage && globalThis.MUNITOSWorkerAPI?.run),
        health: () => Object.freeze({ version: FILE_VERSION, kernelAvailable: true, antivirusAvailable: Boolean((packageSecurityBridge || globalThis.MUNITOSAntivirusAPI)?.scanPackage && globalThis.MUNITOSWorkerAPI?.run) }),
        getInternalPackageCatalog,
        isInternalPackagePath,
        installPackage,
        reinstallPackages,
        reinstallPackage,
        removePackage,
        restorePackageState,
        persistPackageRegistry,
        persistPackageCache,
        persistPackageState,
        resolveLazyPackageForCommand,
        ensurePackageLoaded,
        getRemotePackageDisplayName,
        normalizeInstallSource,
        resolveInstallMode,
        normalizePackageDependencies,
        summarizePackageDependencies,
        packageFailLines,
        markPackageStatus: markPackageStatusPublic,
        getPackageStatus,
        getPackageInventory,
        getRegistrySnapshot: getPackageRegistrySnapshot,
        getPackageRegistry: getPackageRegistrySnapshot,
        repairRegistry: repairPackageRegistry,
        refreshPackageHashes,
        getPackageSourceCacheStatus,
        clearPackageSourceCache,
        isPackageLifecycleOutputBlocked,
        reset,
        snapshot: packageSnapshot,
        timeoutMs: PACKAGE_TIMEOUT
    });
    const kernelServices = Object.freeze({
        config: KERNEL_CONFIG,
        kernel: Object.freeze({
            snapshot: () => Object.freeze({ version: KERNEL_CONFIG.version, config: KERNEL_CONFIG, capabilities: capabilitySnapshot(), packageCount: Number(state?.pkgRegistry?.size) || 0, installedCount: Number(state?.installedPackages?.size) || 0, buffer: Object.freeze({ ...bufferConfig }), worker: globalThis.MUNITOSWorkerAPI?.status?.() || null }),
            scheduler: Object.freeze({ profile: () => kernelCapabilities.profile, concurrency: () => bufferLoop.getSize(), setConcurrency: value => bufferLoop.setSize(value), yield: yieldToBrowser, scheduleIdle }),
            crypto: Object.freeze({ hashSource }),
            on: onKernelEvent
        }),
        packages: packageApi,
        runtime: Object.freeze({ bindCore: bindKernel, reset, optimize: optimizeRuntime, cleanup: cleanupRuntime, shutdown: shutdownRuntime })
    });
    const publicPackages = Object.freeze({
        install: (...args) => { requireKernelAuthorization('package.manage'); return installPackage(...args); },
        update: (...args) => { requireKernelAuthorization('package.manage'); return reinstallPackages(...args); },
        remove: (...args) => { requireKernelAuthorization('package.manage'); return removePackage(...args); },
        execute: async (name, command, input = {}) => { requireKernelAuthorization('package.execute'); const key = String(name || '').trim().toLowerCase(); await ensurePackageLoaded(key); const definition = state.commands.get(String(command || key).toLowerCase()); if (!definition || definition.source !== 'package' || definition.packageKey !== key) throw new Error('PACKAGE_COMMAND_NOT_FOUND'); return definition.run(input); },
        list: () => getPackageInventory(),
        get: name => getPackageStatus(name),
    });
    Object.defineProperty(globalThis, Symbol.for('MUNITOS.kernel.internal'), { value: kernelServices, writable: false, configurable: false, enumerable: false });
    const kernelApi = Object.freeze({
        version: KERNEL_CONFIG.version,
        initialize: () => kernelServices.kernel.snapshot(),
        shutdown: shutdownRuntime,
        status: () => kernelServices.kernel.snapshot(),
        capabilities: capabilitySnapshot,
        probe: detectBrowserCapabilities,
        packages: publicPackages,
        runtime: Object.freeze({ reset: async () => { requireKernelAuthorization('package.manage'); return reset(); }, snapshot: () => packageSnapshot() })
    });
    Object.defineProperty(globalThis, 'MUNITOSKernelAPI', { value: kernelApi, writable: false, configurable: false, enumerable: true });

})();
