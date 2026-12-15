(() => {
    'use strict';
    const FILE_VERSION = '2.9.1';
    const isManifestRecord = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const isManifestExpression = value => isManifestRecord(value) && (
        (Object.keys(value).length === 1 && typeof value.$ref === 'string') ||
        (Object.keys(value).length === 1 && typeof value.$template === 'string')
    );
    const compileFSManifest = input => {
        if (!isManifestRecord(input) || Number(input.schema) !== 9 || input.format !== 'MUNITOS.FS.Tree' || input.version !== FILE_VERSION || !isManifestRecord(input.root) || input.root.type !== 'directory' || input.root.name !== '/' || input.root.url !== '/')
            throw new TypeError('FS_TREE_MANIFEST_INVALID');
        if (!isManifestRecord(input.variables)) throw new TypeError('FS_TREE_VARIABLES_INVALID');
        const allowedProviders = new Set(['runtime.hostname', 'runtime.username', 'runtime.primary-username', 'runtime.home', 'runtime.locale', 'runtime.version', 'runtime.uid']);
        const variables = Object.create(null);
        for (const [name, definition] of Object.entries(input.variables)) {
            if (!/^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/i.test(name) || !isManifestRecord(definition) || !allowedProviders.has(String(definition.provider || '')))
                throw new TypeError(`FS_TREE_VARIABLE_INVALID:${name}`);
            variables[name] = Object.freeze({ provider: String(definition.provider) });
        }
        const allowedCommon = new Set(['id', 'url', 'type', 'name', 'mimeType', 'size', 'createdAt', 'modifiedAt', 'origin', 'protected', 'immutable', 'secret', 'description', 'permissions', 'ownership', 'acl', 'attributes', 'content', 'provider', 'target', 'children']);
        const allowedDirectory = new Set(allowedCommon);
        const allowedFile = new Set([...allowedCommon, 'contentType', 'contentEncoding', 'executable', 'dynamic']);
        const allowedSymlink = new Set([...allowedCommon, 'target']);
        const allowedFifo = new Set(allowedCommon);
        const count = { nodes: 1 };
        const manifestIds = new Set();
        const validateExpression = (expression, fieldPath) => {
            if (!isManifestExpression(expression)) return;
            if (typeof expression.$ref === 'string' && !Object.hasOwn(variables, expression.$ref)) throw new TypeError(`FS_TREE_VARIABLE_UNDEFINED:${fieldPath}:${expression.$ref}`);
            if (typeof expression.$template === 'string') {
                const refs = [...expression.$template.matchAll(/\{\{([a-z][a-z0-9]*(?:[.-][a-z0-9]+)*)\}\}/gi)].map(match => match[1]);
                for (const ref of refs) if (!Object.hasOwn(variables, ref)) throw new TypeError(`FS_TREE_VARIABLE_UNDEFINED:${fieldPath}:${ref}`);
            }
        };
        const validateNode = (node, parentPath, root = false) => {
            if (!isManifestRecord(node) || typeof node.type !== 'string') throw new TypeError(`FS_TREE_NODE_INVALID:${parentPath}`);
            count.nodes++;
            if (count.nodes > 100000) throw new TypeError('FS_TREE_NODE_LIMIT');
            if (root) {
                if (Object.keys(node).some(key => !allowedDirectory.has(key))) throw new TypeError('FS_TREE_ROOT_FIELD_INVALID');
            } else {
                const allowed = node.type === 'directory' ? allowedDirectory : node.type === 'file' || node.type === 'dynamic' ? allowedFile : node.type === 'symlink' ? allowedSymlink : node.type === 'fifo' ? allowedFifo : null;
                if (!allowed || Object.keys(node).some(key => !allowed.has(key))) throw new TypeError(`FS_TREE_FIELD_INVALID:${parentPath}`);
                if (!(typeof node.name === 'string' || isManifestExpression(node.name))) throw new TypeError(`FS_TREE_NAME_INVALID:${parentPath}`);
                validateExpression(node.name, `${parentPath}:name`);
            }
            const resolvedName = root ? '/' : (typeof node.name === 'string' ? node.name : null);
            const expectedUrl = root ? '/' : parentPath;
            if (typeof node.id !== 'string' || !/^[a-z0-9][a-z0-9._:-]{0,127}$/i.test(node.id) || manifestIds.has(node.id)) throw new TypeError(`FS_TREE_ID_INVALID:${expectedUrl}`);
            manifestIds.add(node.id);
            if (node.url !== expectedUrl) throw new TypeError(`FS_TREE_URL_INVALID:${expectedUrl}`);
            if (node.immutable !== undefined && typeof node.immutable !== 'boolean') throw new TypeError(`FS_TREE_IMMUTABLE_INVALID:${expectedUrl}`);
            if (node.secret !== undefined && typeof node.secret !== 'boolean') throw new TypeError(`FS_TREE_SECRET_INVALID:${expectedUrl}`);
            if (node.secret === true && node.immutable !== true) throw new TypeError(`FS_TREE_SECRET_MUST_BE_IMMUTABLE:${expectedUrl}`);
            if (node.mimeType !== undefined && node.mimeType !== null && typeof node.mimeType !== 'string') throw new TypeError(`FS_TREE_MIME_INVALID:${expectedUrl}`);
            if (node.size !== undefined && node.size !== null && (!Number.isSafeInteger(Number(node.size)) || Number(node.size) < 0)) throw new TypeError(`FS_TREE_SIZE_INVALID:${expectedUrl}`);
            const ownership = node.ownership;
            if (ownership !== undefined && (!isManifestRecord(ownership) || Object.keys(ownership).some(key => !['uid', 'gid'].includes(key)))) throw new TypeError(`FS_TREE_OWNERSHIP_INVALID:${parentPath}`);
            if (node.acl !== undefined && !isManifestRecord(node.acl)) throw new TypeError(`FS_TREE_ACL_INVALID:${parentPath}`);
            if (node.attributes !== undefined && !Array.isArray(node.attributes)) throw new TypeError(`FS_TREE_ATTRIBUTES_INVALID:${parentPath}`);
            if (node.permissions !== undefined && (!Number.isSafeInteger(Number(node.permissions)) || Number(node.permissions) < 0 || Number(node.permissions) > 0o7777)) throw new TypeError(`FS_TREE_PERMISSIONS_INVALID:${parentPath}`);
            if (node.type !== 'directory' && node.children !== undefined && node.children !== null) throw new TypeError(`FS_TREE_CHILDREN_NOT_ALLOWED:${parentPath}`);
            if (node.type === 'directory') {
                if (!Array.isArray(node.children)) throw new TypeError(`FS_TREE_CHILDREN_INVALID:${parentPath}`);
                const staticNames = new Set();
                for (const child of node.children) {
                    const childName = typeof child?.name === 'string' ? child.name : null;
                    if (childName !== null) {
                        if (!childName || childName === '.' || childName === '..' || childName.includes('/') || /[\0\x00-\x1f\x7f]/.test(childName)) throw new TypeError(`FS_TREE_NAME_INVALID:${parentPath}/${childName}`);
                        if (staticNames.has(childName)) throw new TypeError(`FS_TREE_DUPLICATE_NAME:${parentPath}/${childName}`);
                        staticNames.add(childName);
                    }
                    validateNode(child, `${parentPath === '/' ? '' : parentPath}/${childName || '<dynamic>'}` || '/', false);
                }
            } else if (node.type === 'file' || node.type === 'dynamic') {
                const hasContent = typeof node.content === 'string' || isManifestExpression(node.content);
                const hasProvider = typeof node.provider === 'string' && node.provider.length > 0;
                if (hasContent === hasProvider || (hasProvider && !['browser.localStorage', 'browser.sessionStorage', 'browser.cookies', 'browser.serviceWorkers', 'browser.capabilities', 'browser.storage', 'runtime.hostname', 'runtime.os-release', 'runtime.meminfo', 'runtime.cpuinfo', 'runtime.boot', 'runtime.worker', 'runtime.version', 'runtime.cmdline', 'runtime.uptime', 'runtime.commands', 'runtime.boot-log'].includes(node.provider)))
                    throw new TypeError(`FS_TREE_FILE_SOURCE_INVALID:${parentPath}`);
                if ((node.type === 'dynamic') !== hasProvider) throw new TypeError(`FS_TREE_FILE_TYPE_INVALID:${parentPath}`);
                if (hasContent) validateExpression(node.content, `${parentPath}:content`);
                if (node.contentEncoding !== undefined && node.contentEncoding !== 'base64') throw new TypeError(`FS_TREE_FILE_ENCODING_INVALID:${parentPath}`);
                if (node.executable !== undefined && node.executable !== true) throw new TypeError(`FS_TREE_EXECUTABLE_INVALID:${parentPath}`);
                if (node.dynamic !== undefined && !isManifestRecord(node.dynamic)) throw new TypeError(`FS_TREE_DYNAMIC_INVALID:${parentPath}`);
            } else if (node.type === 'symlink') {
                if (!(typeof node.target === 'string' || isManifestExpression(node.target))) throw new TypeError(`FS_TREE_LINK_INVALID:${parentPath}`);
                validateExpression(node.target, `${parentPath}:target`);
            }
            if (node.origin !== undefined && !['system', 'builtin-app', 'package', 'user', 'runtime'].includes(String(node.origin))) throw new TypeError(`FS_TREE_ORIGIN_INVALID:${parentPath}`);
            if (node.protected !== undefined && typeof node.protected !== 'boolean') throw new TypeError(`FS_TREE_PROTECTED_INVALID:${parentPath}`);
        };
        validateNode(input.root, '/', true);
        return Object.freeze({ schema: 9, tree: input.root, variables: Object.freeze(variables) });
    };
    let compiledFSManifest = null;
    let fsManifestPromise = null;
    const FS_SCRIPT_URL = globalThis.document?.currentScript?.src || new URL('assets/js/system/fs.js', globalThis.document?.baseURI || globalThis.location?.href || 'http://localhost/').href;
    const loadFSManifest = () => {
        if (compiledFSManifest)
            return Promise.resolve(compiledFSManifest);
        if (!fsManifestPromise) {
            if (typeof globalThis.fetch !== 'function')
                return Promise.reject(new Error('FS_MANIFEST_FETCH_UNAVAILABLE'));
            const resolvedScriptUrl = new URL(FS_SCRIPT_URL, globalThis.document?.baseURI || globalThis.location?.href || 'http://localhost/');
            const manifestUrl = new URL('vfs.json', resolvedScriptUrl);
            const version = resolvedScriptUrl.searchParams.get('v');
            if (version)
                manifestUrl.searchParams.set('v', version);
            fsManifestPromise = globalThis.fetch(manifestUrl.href, { credentials: 'same-origin', cache: 'force-cache' })
                .then(response => {
                    if (!response || !response.ok)
                        throw new Error(`FS_MANIFEST_HTTP_${Number(response?.status) || 0}`);
                    if (typeof response.text === 'function') return response.text().then(raw => JSON.parse(raw));
                    return response.json();
                })
                .then(compileFSManifest)
                .then(manifest => {
                    compiledFSManifest = manifest;
                    return manifest;
                })
                .catch(error => {
                    fsManifestPromise = null;
                    throw error;
                });
        }
        return fsManifestPromise;
    };
    const createDefaultState = () => {
        const nav = globalThis.navigator || {};
        return { host: 'MUNITOS', user: 'munitos', language: nav.language || 'en-US', cwd: '/home/munitos', cpu: { architecture: 'browser', model: 'Browser-reported runtime', cpuCount: Number(nav.hardwareConcurrency) || null }, memory: { totalMB: Number(nav.deviceMemory) ? Number(nav.deviceMemory) * 1024 : null }, bootAt: Date.now(), processes: new Map(), nextPid: 1, mounts: new Map(), blockDevices: [], usbDevices: [], namespaces: [] };
    };
    const createFS = (inputState = null) => {
        const state = inputState && typeof inputState === 'object' ? inputState : createDefaultState();
        let accessContextProvider = null;
        state.host ||= 'MUNITOS'; state.user ||= 'munitos'; state.language ||= globalThis.navigator?.language || 'en-US'; state.vfsVariables = state.vfsVariables instanceof Map ? state.vfsVariables : new Map(Object.entries(state.vfsVariables && typeof state.vfsVariables === 'object' ? state.vfsVariables : {})); state.cwd ||= '/home/munitos'; state.cpu ||= createDefaultState().cpu; state.memory ||= createDefaultState().memory; state.mounts ||= new Map(); state.blockDevices ||= []; state.usbDevices ||= []; state.namespaces ||= []; state.processes ||= new Map();
        const resolvePath = (inputPath, cwd = state.cwd) => {
            const raw = String(inputPath ?? '');
            const base = raw.startsWith('/') ? [] : String(cwd).split('/').filter(Boolean);
            for (const seg of raw.split('/')) {
                if (!seg || seg === '.')
                    continue;
                if (seg === '..') {
                    if (base.length)
                        base.pop();
                    continue;
                }
                base.push(seg);
            }
            return `/${base.join('/')}`;
        };
        const VERSION = FILE_VERSION;
        const FS_KEY = 'munitos:fs:v4';
        const FS_SCHEMA = 9;
        const ERASED_STORAGE_KEY = 'munitos:origin-storage:erased:v1';
        const SYSTEM_IDENTITY_FILES = Object.freeze({ credentials: '/etc/shadow' });
        const LEGACY_CREDENTIAL_STORAGE_KEY = 'munitos.core.credentials.v1';
        const SYSTEM_MANAGED_FILE_PATHS = Object.freeze(Object.values(SYSTEM_IDENTITY_FILES));
                let REQUIRED_PATHS = [];
        let REQUIRED_FILES = [];
        let DEFAULT_MANIFEST_FILES = [];
        let DEFAULT_SYMLINKS = Object.create(null);
        let DEFAULT_FIFOS = [];
                let DEFAULT_DIRECTORY_METADATA = new Map();
                const FS_DB_NAME = 'munitos-fs-v4';
        const FS_DB_STORE = 'snapshots';
        const FS_DB_VERSION = 1;
        let DEFAULT_FILE_CONTENTS = Object.create(null);
        const now = () => Date.now();
        let manifestVariableDefinitions = Object.create(null);
        const runtimeVariableValue = provider => {
            const username = String(state.user || 'munitos').trim() || 'munitos';
            const home = String(state.home || (username === 'root' ? '/root' : `/home/${username}`));
            switch (provider) {
                case 'runtime.hostname': return String(state.host || 'MUNITOS');
                case 'runtime.username': return username;
                case 'runtime.primary-username': return String(state.primaryUser || 'munitos');
                case 'runtime.home': return home;
                case 'runtime.locale': return String(state.language || globalThis.navigator?.language || 'en-US');
                case 'runtime.version': return VERSION;
                case 'runtime.uid': return String(Number(state.security?.uid ?? (username === 'root' ? 0 : 1000)));
                default: throw new Error(`FS_TREE_PROVIDER_UNKNOWN:${provider}`);
            }
        };
        const readManifestVariable = name => {
            if (state.vfsVariables.has(name)) return String(state.vfsVariables.get(name));
            const definition = manifestVariableDefinitions[name];
            if (!definition) throw new Error(`FS_TREE_VARIABLE_UNDEFINED:${name}`);
            return runtimeVariableValue(definition.provider);
        };
        const resolveManifestExpression = value => {
            if (isManifestRecord(value) && typeof value.$ref === 'string') return readManifestVariable(value.$ref);
            if (isManifestRecord(value) && typeof value.$template === 'string') return value.$template.replace(/\{\{([a-z][a-z0-9]*(?:[.-][a-z0-9]+)*)\}\}/gi, (_match, name) => readManifestVariable(name));
            return value;
        };
        const validateManifestName = (value, path) => {
            const name = String(resolveManifestExpression(value) ?? '').normalize('NFC');
            if (!name || name === '.' || name === '..' || name.includes('/') || name.length > 255 || /[\0\x00-\x1f\x7f]/.test(name)) throw new TypeError(`FS_TREE_RESOLVED_NAME_INVALID:${path}`);
            return name;
        };
        const decodeManifestContent = file => {
            const value = resolveManifestExpression(file.content);
            if (file.contentEncoding !== 'base64') return String(value ?? '').replaceAll('{{VERSION}}', VERSION);
            const binary = globalThis.atob ? globalThis.atob(String(value || '')) : '';
            const bytes = new Uint8Array(binary.length);
            for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
            return bytes;
        };
        const applyManifest = manifest => {
            manifestVariableDefinitions = manifest.variables || Object.create(null);
            const directories = ['/'];
            const directoryMetadata = [];
            const files = [];
            const symlinks = [];
            const fifos = [];
            const visit = (node, parentPath) => {
                const name = validateManifestName(node.name, parentPath);
                const path = parentPath === '/' ? `/${name}` : `${parentPath}/${name}`;
                const ownership = isManifestRecord(node.ownership) ? node.ownership : {};
                const acl = isManifestRecord(node.acl) ? node.acl : {};
                const permissions = node.permissions === undefined ? (node.type === 'directory' ? 0o755 : 0o644) : Number(node.permissions);
                const metadata = {
                    id: node.id, url: node.url,
                    uid: Number.isSafeInteger(Number(ownership.uid)) ? Number(ownership.uid) : 0,
                    gid: Number.isSafeInteger(Number(ownership.gid)) ? Number(ownership.gid) : 0,
                    permissions,
                    acl: Object.freeze({ ...acl }),
                    attributes: Object.freeze(Array.isArray(node.attributes) ? node.attributes.map(String) : []),
                    origin: String(node.origin || 'system'),
                    protected: node.protected === undefined ? true : node.protected === true,
                    immutable: node.immutable === true, secret: node.secret === true,
                    mimeType: node.mimeType || null,
                    manifestNameExpression: isManifestExpression(node.name) ? node.name : null
                };
                if (node.type === 'directory') {
                    directories.push(path);
                    directoryMetadata.push(Object.freeze([path, Object.freeze(metadata)]));
                    for (const child of node.children || []) visit(child, path);
                    return;
                }
                if (node.type === 'file' || node.type === 'dynamic') {
                    const contentExpression = isManifestExpression(node.content) ? node.content : null;
                    const content = node.type === 'dynamic' ? '' : decodeManifestContent(node);
                    files.push(Object.freeze({
                        name, path, type: node.type, content,
                        contentExpression,
                        provider: node.provider || null,
                        contentType: String(node.contentType || 'text/plain'),
                        contentEncoding: node.contentEncoding || null,
                        mode: permissions,
                        description: String(node.description || ''),
                        uid: metadata.uid, gid: metadata.gid, acl: metadata.acl, attributes: metadata.attributes,
                        origin: metadata.origin, protected: metadata.protected, immutable: metadata.immutable, secret: metadata.secret, id: metadata.id, url: metadata.url, mimeType: metadata.mimeType,
                        manifestNameExpression: isManifestExpression(node.name) ? node.name : null,
                        dynamic: isManifestRecord(node.dynamic) ? Object.freeze({ ...node.dynamic }) : null
                    }));
                    return;
                }
                if (node.type === 'symlink') {
                    const targetExpression = isManifestExpression(node.target) ? node.target : null;
                    const target = String(resolveManifestExpression(node.target) || '');
                    if (!target || target.includes('\0')) throw new TypeError(`FS_TREE_LINK_INVALID:${path}`);
                    symlinks.push(Object.freeze({ name, path, target, targetExpression, origin: metadata.origin, protected: metadata.protected, immutable: metadata.immutable, secret: metadata.secret, id: metadata.id, url: metadata.url, manifestNameExpression: metadata.manifestNameExpression }));
                    return;
                }
                if (node.type === 'fifo') {
                    fifos.push(Object.freeze({ path, name, origin: metadata.origin, protected: metadata.protected }));
                    return;
                }
                throw new TypeError(`FS_TREE_NODE_TYPE_UNSUPPORTED:${path}:${node.type}`);
            };
            if (manifest.tree.name !== '/') throw new TypeError('FS_TREE_ROOT_NAME_INVALID');
            const rootOwnership = isManifestRecord(manifest.tree.ownership) ? manifest.tree.ownership : {};
            directoryMetadata.push(Object.freeze(['/', Object.freeze({ id: String(manifest.tree.id), url: '/', uid: Number(rootOwnership.uid) || 0, gid: Number(rootOwnership.gid) || 0, permissions: Number(manifest.tree.permissions) || 0o755, acl: Object.freeze({ ...(manifest.tree.acl || {}) }), attributes: Object.freeze(manifest.tree.attributes || []), origin: String(manifest.tree.origin || 'system'), protected: true, immutable: manifest.tree.immutable === true, secret: manifest.tree.secret === true, mimeType: manifest.tree.mimeType || 'inode/directory' })]));
            const siblings = new Set();
            for (const child of manifest.tree.children || []) {
                const childName = validateManifestName(child.name, '/');
                if (siblings.has(childName)) throw new TypeError(`FS_TREE_DUPLICATE_RESOLVED_NAME:/${childName}`);
                siblings.add(childName);
                visit(child, '/');
            }
            REQUIRED_PATHS = directories;
            REQUIRED_FILES = files.map(file => file.path);
            DEFAULT_DIRECTORY_METADATA = new Map(directoryMetadata);
            DEFAULT_MANIFEST_FILES = files.map(file => Object.freeze({ ...file }));
            DEFAULT_SYMLINKS = Object.fromEntries(symlinks.map(link => [link.path, link.target]));
            DEFAULT_FIFOS = fifos.map(item => item.path);
            DEFAULT_FILE_CONTENTS = Object.fromEntries(DEFAULT_MANIFEST_FILES.map(file => [file.path, file.content]));
            manifestNodeMetadata = new Map();
            for (const [path, meta] of directoryMetadata) manifestNodeMetadata.set(path, meta);
            for (const file of files) manifestNodeMetadata.set(file.path, file);
            for (const link of symlinks) manifestNodeMetadata.set(link.path, link);
            for (const fifo of fifos) manifestNodeMetadata.set(fifo.path, { origin: fifo.origin, protected: fifo.protected });
        };
        let manifestNodeMetadata = new Map();
        const applyManifestMetadata = () => {
            for (const [path, meta] of manifestNodeMetadata) {
                const node = readNodeNoFollow(path);
                if (!node) continue;
                if (meta.id !== undefined) node.id = String(meta.id);
                if (meta.url !== undefined) node.url = String(meta.url);
                if (meta.uid !== undefined) node.uid = meta.uid;
                if (meta.gid !== undefined) node.gid = meta.gid;
                if (meta.permissions !== undefined) node.mode = meta.permissions;
                if (meta.acl !== undefined) node.acl = new Map(Object.entries(meta.acl || {}));
                if (meta.attributes !== undefined) node.attributes = new Set(meta.attributes || []);
                node.origin = String(meta.origin || 'system');
                node.protected = meta.protected === true;
                node.immutable = meta.immutable === true;
                node.secret = meta.secret === true;
                if (meta.manifestNameExpression) node.manifestNameExpression = meta.manifestNameExpression;
                if (meta.contentExpression) node.manifestContentExpression = meta.contentExpression;
                if (meta.targetExpression) node.manifestTargetExpression = meta.targetExpression;
                if (meta.contentType || meta.provider) node.browserMeta = { ...(node.browserMeta || {}), source: 'vfs.json', contentType: meta.contentType || 'text/plain', provider: meta.provider || null, encoding: meta.contentEncoding || null };
            }
            for (const file of DEFAULT_MANIFEST_FILES) {
                const node = readNodeNoFollow(file.path);
                if (!node || node.kind !== 'file') continue;
                if (file.contentExpression) node.manifestContentExpression = file.contentExpression;
                if (file.manifestNameExpression) node.manifestNameExpression = file.manifestNameExpression;
                if (file.contentType || file.provider) node.browserMeta = { ...(node.browserMeta || {}), source: 'vfs.json', contentType: file.contentType || 'text/plain', provider: file.provider || null, encoding: file.contentEncoding || null };
            }
        };
        const updateManifestExpressions = (options = {}) => {
            const moves = [];
            const contentUpdates = [];
            const targetUpdates = [];
            const stack = [rootNode];
            const visited = new Set();
            while (stack.length) {
                const node = stack.pop();
                if (!node || visited.has(node)) continue;
                visited.add(node);
                if (node !== rootNode && node.manifestNameExpression) {
                    const nextName = validateManifestName(node.manifestNameExpression, nodePath(node.parent));
                    if (nextName !== node.name) moves.push({ node, parent: node.parent, previousName: node.name, nextName });
                }
                if (node.kind === 'file' && node.manifestContentExpression) {
                    const nextBytes = toBytes(resolveManifestExpression(node.manifestContentExpression));
                    if (nextBytes.length > FS_MAX_FILE_BYTES) throw new Error('EFBIG');
                    if (fromBytes(nextBytes) !== fromBytes(node.data)) contentUpdates.push({ node, nextBytes });
                }
                if (node.kind === 'symlink' && node.manifestTargetExpression) {
                    const nextTarget = String(resolveManifestExpression(node.manifestTargetExpression) || '');
                    if (!nextTarget || nextTarget.includes('\0')) throw new Error('FS_DYNAMIC_LINK_TARGET_INVALID');
                    if (nextTarget !== node.target) targetUpdates.push({ node, previousTarget: node.target, nextTarget });
                }
                if (node.kind === 'dir') for (const child of node.children.values()) stack.push(child);
            }
            const movingNodes = new Set(moves.map(move => move.node));
            for (const move of moves) {
                const collision = move.parent.children.get(move.nextName);
                if (collision && collision !== move.node && !movingNodes.has(collision)) throw new Error(`FS_DYNAMIC_NAME_COLLISION:${nodePath(move.parent)}/${move.nextName}`);
            }
            for (const move of moves) move.parent.children.delete(move.previousName);
            for (const move of moves) {
                move.node.name = move.nextName;
                move.parent.children.set(move.nextName, move.node);
                move.node.modifiedAt = now();
            }
            for (const update of targetUpdates) {
                update.node.target = update.nextTarget;
                update.node.size = byteLength(update.nextTarget);
                update.node.modifiedAt = now();
            }
            for (const update of contentUpdates) {
                update.node.data = update.nextBytes;
                update.node.size = update.nextBytes.length;
                update.node.modifiedAt = now();
            }
            if (moves.length || contentUpdates.length || targetUpdates.length) {
                if (options.persist !== false) persistFS({ immediate: options.immediate === true });
                for (const move of moves) emitChange('rename', nodePath(move.node), { previousPath: `${nodePath(move.parent)}/${move.previousName}` });
                for (const update of contentUpdates) emitChange('update', nodePath(update.node), { node: update.node });
                for (const update of targetUpdates) emitChange('update', nodePath(update.node), { node: update.node });
            }
            return Object.freeze({ renamed: moves.length, updated: contentUpdates.length });
        };
        const getVariable = name => {
            const key = String(name || '').trim();
            if (!Object.hasOwn(manifestVariableDefinitions, key)) throw new Error(`FS_TREE_VARIABLE_UNDEFINED:${key}`);
            return readManifestVariable(key);
        };
        const setVariable = (name, value, options = {}) => {
            const key = String(name || '').trim();
            if (!Object.hasOwn(manifestVariableDefinitions, key)) throw new Error(`FS_TREE_VARIABLE_UNDEFINED:${key}`);
            if (!['string', 'number', 'boolean'].includes(typeof value)) throw new TypeError('FS_TREE_VARIABLE_VALUE_INVALID');
            const normalized = String(value);
            if (!normalized || normalized.length > 1024 || /[\0\x00-\x1f\x7f]/.test(normalized)) throw new TypeError('FS_TREE_VARIABLE_VALUE_INVALID');
            const previous = state.vfsVariables.get(key);
            state.vfsVariables.set(key, normalized);
            try {
                const result = updateManifestExpressions({ persist: false });
                persistFS({ immediate: options.immediate === true });
                return Object.freeze({ name: key, value: normalized, previous: previous === undefined ? null : String(previous), ...result });
            } catch (error) {
                if (previous === undefined) state.vfsVariables.delete(key);
                else state.vfsVariables.set(key, previous);
                throw error;
            }
        };
        const restoreManifestVariables = values => {
            if (!isManifestRecord(values)) return false;
            for (const [key, value] of Object.entries(values)) {
                if (Object.hasOwn(manifestVariableDefinitions, key) && ['string', 'number', 'boolean'].includes(typeof value)) state.vfsVariables.set(key, String(value));
            }
            return true;
        };
        const rootNode = { kind: 'dir', id: 'filesystem-root', url: '/', name: '', parent: null, mode: 0o755, uid: 0, gid: 0, size: 0, createdAt: now(), modifiedAt: now(), accessedAt: now(), attributes: new Set(), acl: new Map(), origin: 'system', protected: true, immutable: false, secret: false, children: new Map() };
        const encoder = new TextEncoder();
        const decoder = new TextDecoder();
        const byteLength = value => value instanceof Uint8Array ? value.length : encoder.encode(String(value ?? '')).length;
        const toBytes = value => value instanceof Uint8Array ? new Uint8Array(value) : value instanceof ArrayBuffer ? new Uint8Array(value.slice(0)) : encoder.encode(String(value ?? ''));
        const fromBytes = value => {
            try {
                if (typeof value === 'string') return value;
                if (ArrayBuffer.isView(value) || Object.prototype.toString.call(value) === '[object ArrayBuffer]')
                    return decoder.decode(value);
                return decoder.decode(toBytes(value));
            }
            catch {
                return '';
            }
        };
        const bytesToHex = bytes => Array.from(bytes).map(value => value.toString(16).padStart(2, '0')).join('');
        const normalizePath = path => {
            let input = String(path ?? '');
            if (input.includes('\0')) throw new TypeError('FS_PATH_NULL_BYTE');
            if (input.length > 4096) throw new RangeError('FS_PATH_TOO_LONG');
            if (!input) input = state.cwd;
            let windowsVolumeAccess = false;
            const windowsDrive = input.match(/^([a-z]):(?:[\\/](.*))?$/i);
            if (windowsDrive) {
                const drive = windowsDrive[1].toLowerCase();
                const remainder = windowsDrive[2] ? `/${windowsDrive[2].replaceAll('\\', '/')}` : '';
                windowsVolumeAccess = drive === 'c';
                input = drive === 'c' ? (remainder || '/') : `/mnt/${drive}${remainder}`;
            } else {
                const legacyWindowsDrive = input.match(/^\/mnt\/c(?:[\\/](.*))?$/i);
                if (legacyWindowsDrive) {
                    windowsVolumeAccess = true;
                    input = legacyWindowsDrive[1] ? `/${legacyWindowsDrive[1].replaceAll('\\', '/')}` : '/';
                }
            }
            const absolute = input.startsWith('/') ? input : `${state.cwd}/${input}`;
            const parts = [];
            for (const rawPiece of absolute.split('/')) {
                if (!rawPiece || rawPiece === '.') continue;
                const piece = rawPiece.normalize('NFC');
                if (piece === '..') {
                                                                                               
                    if (parts.length) parts.pop();
                    continue;
                }
                if (piece.length > 255 || /[\0\x00-\x1f\x7f]/.test(piece)) throw new TypeError('FS_PATH_SEGMENT_INVALID');
                if (windowsVolumeAccess) {
                    const reservedWindowsName = /^(?:CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|COM[1-9¹²³]|LPT[1-9¹²³])(?:\..*)?$/iu.test(piece);
                    if (/[<>:"|?*\\]/u.test(piece) || /[. ]$/u.test(piece) || reservedWindowsName) throw new TypeError(`FS_WINDOWS_NAME_INVALID:${piece}`);
                }
                parts.push(piece);
            }
            const normalized = `/${parts.join('/')}`;
            if (normalized.length > 4096) throw new RangeError('FS_PATH_TOO_LONG');
            return normalized;
        };
        const splitParent = path => {
            const normalized = normalizePath(path);
            if (normalized === '/')
                return { parentPath: '/', name: '' };
            const index = normalized.lastIndexOf('/');
            return { parentPath: index <= 0 ? '/' : normalized.slice(0, index), name: normalized.slice(index + 1) };
        };
        const makeNodeId = () => `vfs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        const makeDir = (name, parent = null, mode = 0o755, uid = 1000, gid = 1000) => ({ id: makeNodeId(), kind: 'dir', name, parent, mode, uid, gid, size: 0, createdAt: Date.now(), modifiedAt: Date.now(), accessedAt: Date.now(), attributes: new Set(), acl: new Map(), origin: 'user', protected: false, immutable: false, secret: false, children: new Map() });
        const makeFile = (name, parent = null, data = '', mode = 0o644, uid = 1000, gid = 1000) => ({ id: makeNodeId(), kind: 'file', name, parent, mode, uid, gid, data: new Uint8Array(toBytes(data)), size: byteLength(data), createdAt: Date.now(), modifiedAt: Date.now(), accessedAt: Date.now(), attributes: new Set(), acl: new Map(), origin: 'user', protected: false, immutable: false, secret: false });
        const makeSymlink = (name, parent, target) => ({ id: makeNodeId(), kind: 'symlink', name, parent, target, mode: 0o777, uid: 1000, gid: 1000, size: byteLength(target), createdAt: Date.now(), modifiedAt: Date.now(), accessedAt: Date.now(), attributes: new Set(), acl: new Map(), origin: 'user', protected: false, immutable: false, secret: false });
        const makeFifo = (name, parent) => ({ id: makeNodeId(), kind: 'fifo', name, parent, mode: 0o644, uid: 1000, gid: 1000, size: 0, createdAt: Date.now(), modifiedAt: Date.now(), accessedAt: Date.now(), attributes: new Set(), acl: new Map(), origin: 'runtime', protected: false, immutable: false, secret: false, queue: [] });
        const createSerializedNode = (node, includeSecrets = false) => {
            const obj = { id: String(node.id || makeNodeId()), url: nodePath(node), mimeType: node.kind === 'dir' ? 'inode/directory' : node.kind === 'symlink' ? 'inode/symlink' : 'text/plain', kind: node.kind, name: String(node.name ?? ''), mode: Number(node.mode) || 0, uid: Number(node.uid) || 0, gid: Number(node.gid) || 0, size: Number(node.size) || 0, createdAt: Number(node.createdAt) || Date.now(), modifiedAt: Number(node.modifiedAt) || Date.now(), accessedAt: Number(node.accessedAt) || Date.now(), attributes: Array.from(node.attributes || []), acl: Object.fromEntries((node.acl || new Map()).entries()), origin: String(node.origin || 'user'), protected: node.protected === true, immutable: node.immutable === true, secret: node.secret === true };
            if (node.manifestNameExpression) obj.manifestNameExpression = node.manifestNameExpression;
            if (node.manifestContentExpression) obj.manifestContentExpression = node.manifestContentExpression;
            if (node.manifestTargetExpression) obj.manifestTargetExpression = node.manifestTargetExpression;
            if (node.kind === 'file')
                obj.data = node.secret === true && includeSecrets !== true ? [] : Array.from(toBytes(node.data));
            if (node.browserMeta)
                obj.browserMeta = { ...node.browserMeta };
            if (node.kind === 'symlink')
                obj.target = String(node.target ?? '');
            if (node.kind === 'dir')
                obj.children = {};
            if (node.kind === 'fifo')
                obj.queue = Array.isArray(node.queue) ? node.queue.map(value => String(value ?? '')) : [];
            return obj;
        };
        const serializeNode = (node, includeSecrets = false) => {
            const root = createSerializedNode(node, includeSecrets);
            const stack = [{ node, output: root }];
            while (stack.length) {
                const { node: current, output } = stack.pop();
                if (current.kind !== 'dir' || !(current.children instanceof Map))
                    continue;
                for (const [key, child] of current.children.entries()) {
                    const safeKey = String(key);
                    const childOutput = createSerializedNode(child, includeSecrets);
                    output.children[safeKey] = childOutput;
                    stack.push({ node: child, output: childOutput });
                }
            }
            return root;
        };
        const createDeserializedNode = (obj, parent = null) => {
            if (!obj || !['dir', 'file', 'symlink', 'fifo'].includes(obj.kind))
                return null;
            const now = Date.now();
            const node = { id: typeof obj.id === 'string' ? obj.id : makeNodeId(), url: typeof obj.url === 'string' ? obj.url : '', kind: obj.kind, name: String(obj.name ?? ''), parent, mode: Number.isFinite(Number(obj.mode)) ? Number(obj.mode) : 0o644, uid: Number.isFinite(Number(obj.uid)) ? Number(obj.uid) : 1000, gid: Number.isFinite(Number(obj.gid)) ? Number(obj.gid) : 1000, size: Number.isFinite(Number(obj.size)) ? Number(obj.size) : 0, createdAt: Number(obj.createdAt) || now, modifiedAt: Number(obj.modifiedAt) || now, accessedAt: Number(obj.accessedAt) || now, attributes: new Set(Array.isArray(obj.attributes) ? obj.attributes.map(String) : []), acl: new Map(Object.entries(obj.acl && typeof obj.acl === 'object' ? obj.acl : {})), origin: ['system','builtin-app','package','user','runtime'].includes(obj.origin) ? obj.origin : 'user', protected: obj.protected === true, immutable: obj.immutable === true, secret: obj.secret === true };
            if (isManifestExpression(obj.manifestNameExpression)) node.manifestNameExpression = obj.manifestNameExpression;
            if (isManifestExpression(obj.manifestContentExpression)) node.manifestContentExpression = obj.manifestContentExpression;
            if (isManifestExpression(obj.manifestTargetExpression)) node.manifestTargetExpression = obj.manifestTargetExpression;
            if (obj.kind === 'file')
                node.data = new Uint8Array(Array.isArray(obj.data) ? obj.data.map(value => Number(value) & 255) : []);
            if (obj.browserMeta && typeof obj.browserMeta === 'object')
                node.browserMeta = { ...obj.browserMeta };
            if (obj.kind === 'symlink')
                node.target = String(obj.target ?? '');
            if (obj.kind === 'fifo')
                node.queue = Array.isArray(obj.queue) ? obj.queue.map(value => String(value ?? '')) : [];
            if (obj.kind === 'dir')
                node.children = new Map();
            return node;
        };
        const deserializeNode = (obj, parent = null) => {
            const root = createDeserializedNode(obj, parent);
            if (!root)
                return null;
            let count = 1;
            const stack = [{ source: obj, output: root }];
            while (stack.length) {
                const { source, output } = stack.pop();
                if (output.kind !== 'dir')
                    continue;
                const children = source.children && typeof source.children === 'object' && !Array.isArray(source.children) ? source.children : {};
                for (const [key, value] of Object.entries(children)) {
                    if (++count > FS_MAX_NODES)
                        throw new Error('FS_NODE_LIMIT');
                    const child = createDeserializedNode(value, output);
                    if (child && key && child.name === key) {
                        output.children.set(key, child);
                        stack.push({ source: value, output: child });
                    }
                }
            }
            return root;
        };
        const FS_MAX_FILE_BYTES = 8 * 1024 * 1024;
        const FS_MAX_TOTAL_BYTES = 64 * 1024 * 1024;
        const FS_MAX_NODES = 100000;
        const persistence = {
            localLoaded: false,
            idbHydrating: false,
            idbHydrated: false,
            writeTimer: null,
            ready: Promise.resolve(false),
            batchDepth: 0,
            dirty: false,
            flushing: false,
            flushScheduled: false,
            localWrites: 0,
            idbWrites: 0,
            lastSnapshotBytes: 0,
            revision: 0,
            nodeEstimate: 1,
        };
        let changeSuppressionDepth = 0;
        let treeStatsCache = null;
        const withChangesSuppressed = callback => {
            changeSuppressionDepth += 1;
            try { return callback(); }
            finally { changeSuppressionDepth = Math.max(0, changeSuppressionDepth - 1); }
        };
        const replaceRoot = loaded => {
            if (!loaded || loaded.kind !== 'dir')
                return false;
            rootNode.children = loaded.children;
            rootNode.mode = loaded.mode;
            rootNode.uid = loaded.uid;
            rootNode.gid = loaded.gid;
            rootNode.size = loaded.size;
            rootNode.createdAt = loaded.createdAt;
            rootNode.modifiedAt = loaded.modifiedAt;
            rootNode.accessedAt = loaded.accessedAt;
            rootNode.attributes = loaded.attributes;
            rootNode.acl = loaded.acl;
            for (const child of rootNode.children.values())
                child.parent = rootNode;
            let count = 1;
            const stack = [rootNode];
            while (stack.length) {
                const node = stack.pop();
                if (!node)
                    continue;
                if (node !== rootNode)
                    count++;
                if (node.kind === 'dir' && node.children instanceof Map)
                    for (const child of node.children.values())
                        stack.push(child);
            }
            persistence.nodeEstimate = count;
            return true;
        };
        const estimateCurrentBytes = () => {
            try {
                return Math.max(0, recursiveSize(rootNode));
            }
            catch {
                return Number(rootNode.size) || 0;
            }
        };
        const validateBudget = () => {
            if (persistence.nodeEstimate > FS_MAX_NODES)
                throw new Error('FS_NODE_LIMIT');
            const bytes = estimateCurrentBytes();
            if (bytes > FS_MAX_TOTAL_BYTES)
                throw new Error('FS_STORAGE_LIMIT');
            return { nodes: persistence.nodeEstimate, bytes };
        };
        const serializeSnapshot = async (options = {}) => {
            const budget = validateBudget();
            const snapshot = { schema: FS_SCHEMA, root: serializeNode(rootNode, options.includeSecrets === true), variables: {}, savedAt: Date.now(), version: VERSION, budget };
            const raw = JSON.stringify(snapshot);
            persistence.lastSnapshotBytes = raw.length;
            return raw;
        };
        const openVfsDb = () => new Promise((resolve, reject) => {
            if (!('indexedDB' in globalThis))
                return resolve(null);
            try {
                const request = indexedDB.open(FS_DB_NAME, FS_DB_VERSION);
                request.onupgradeneeded = () => {
                    const db = request.result;
                    if (!db.objectStoreNames.contains(FS_DB_STORE))
                        db.createObjectStore(FS_DB_STORE);
                };
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error || new Error('FS_IDB_OPEN_FAILED'));
            }
            catch (error) {
                reject(error);
            }
        });
        const saveIdbSnapshot = data => openVfsDb().then(db => {
            if (!db)
                return false;
            return new Promise(resolve => {
                try {
                    const tx = db.transaction(FS_DB_STORE, 'readwrite');
                    tx.objectStore(FS_DB_STORE).put(data, 'current');
                    tx.oncomplete = () => { db.close(); persistence.idbWrites++; resolve(true); };
                    tx.onerror = tx.onabort = () => { db.close(); resolve(false); };
                }
                catch {
                    db.close();
                    resolve(false);
                }
            });
        }).catch(() => false);
        const readIdbSnapshot = () => openVfsDb().then(db => {
            if (!db)
                return null;
            return new Promise(resolve => {
                try {
                    const tx = db.transaction(FS_DB_STORE, 'readonly');
                    const request = tx.objectStore(FS_DB_STORE).get('current');
                    request.onsuccess = () => { db.close(); resolve(request.result || null); };
                    request.onerror = () => { db.close(); resolve(null); };
                }
                catch {
                    db.close();
                    resolve(null);
                }
            });
        }).catch(() => null);
        const flushPersistence = async () => {
            if (persistence.flushing || !persistence.dirty || persistence.idbHydrating)
                return false;
            persistence.flushing = true;
            persistence.flushScheduled = false;
            const revision = persistence.revision;
            try {
                const pressure = 'unknown';
                if (pressure === 'critical') {
                    persistence.writeTimer = setTimeout(() => { void flushPersistence(); }, 750);
                    persistence.flushScheduled = true;
                    return false;
                }
                const payload = await serializeSnapshot({ includeSecrets: true });
                let localSaved = false;
                try {
                    if (globalThis.localStorage) {
                        globalThis.localStorage.setItem(FS_KEY, payload);
                        persistence.localWrites++;
                        localSaved = true;
                    }
                }
                catch { }
                let idbSaved = false;
                if (persistence.idbHydrated || !persistence.localLoaded) {
                    idbSaved = await saveIdbSnapshot(payload);
                }
                const saved = localSaved || idbSaved;
                const stale = saved && revision !== persistence.revision;
                persistence.dirty = saved ? stale : true;
                if (stale && !persistence.idbHydrating)
                    schedulePersistence(160);
                return saved;
            }
            catch {
                return false;
            }
            finally {
                persistence.flushing = false;
            }
        };
        const schedulePersistence = (delay = 160) => {
            persistence.dirty = true;
            if (persistence.batchDepth > 0 || persistence.flushScheduled)
                return true;
            persistence.flushScheduled = true;
            persistence.writeTimer = setTimeout(() => { void flushPersistence(); }, delay);
            return true;
        };
        const persistFS = (options = {}) => {
            const immediate = options === true || options?.immediate === true;
            persistence.revision++;
            persistence.dirty = true;
            if (persistence.batchDepth > 0)
                return true;
            if (immediate) {
                if (persistence.flushing) {
                    schedulePersistence(0);
                    return true;
                }
                void flushPersistence();
                return true;
            }
            return schedulePersistence(Number(options?.delay) || 160);
        };
        const beginBatch = () => { persistence.batchDepth++; return persistence.batchDepth; };
        const endBatch = async ({ flush = true } = {}) => {
            persistence.batchDepth = Math.max(0, persistence.batchDepth - 1);
            if (persistence.batchDepth === 0 && flush && persistence.dirty)
                await flushPersistence();
            return persistence.batchDepth;
        };
        let legacyShadowContent = null;
        let pendingUserSnapshot = null;
        const extractLegacyShadow = data => {
            try {
                let node = data?.root;
                for (const part of ['etc', 'shadow']) node = node?.children?.[part];
                if (node?.kind !== 'file' || !Array.isArray(node.data)) return null;
                const bytes = Uint8Array.from(node.data, value => Number(value) & 255);
                const text = new TextDecoder().decode(bytes);
                const lines = text.split(/\r?\n/).filter(Boolean);
                const valid = lines.length === 2 && lines.every(line => {
                    const fields = line.split(':');
                    return ['root', 'munitos'].includes(fields[0]) && fields.length >= 2 && fields.length <= 9 && /^(?:sha256\$[a-f0-9]{64}|pbkdf2-sha256\$\d+\$[a-f0-9]{32}\$[a-f0-9]{64})$/i.test(fields[1]);
                });
                return valid && new Set(lines.map(line => line.split(':')[0])).size === 2 ? `${lines.join('\n')}\n` : null;
            } catch { return null; }
        };
        const applyLegacyShadowContent = content => {
            const value = typeof content === 'string' ? content : legacyShadowContent;
            if (!value || value.length > 32768 || !readNodeNoFollow('/etc/shadow')) return false;
            try {
                const lines = value.split(/\r?\n/).filter(Boolean);
                const names = new Set(lines.map(line => line.split(':')[0]));
                if (lines.length !== 2 || !names.has('root') || !names.has('munitos') || lines.some(line => !/^(root|munitos):[^\r\n]*:[^\r\n]*$/.test(line))) return false;
                const node = createFile('/etc/shadow', value.endsWith('\n') ? value : `${value}\n`, { replace: true, mode: 0o600, uid: 0, gid: 0 }, { systemManaged: true });
                node.attributes = new Set(['i']);
                node.immutable = true;
                node.secret = true;
                node.browserMeta = { source: 'vfs-private-node', contentType: 'text/plain', provider: null };
                persistFS();
                removeLegacyCredentialStore();
                legacyShadowContent = null;
                return true;
            } catch { return false; }
        };
        const isPersistableUserPath = path => {
            const value = String(path || '');
            if (value === '/root/ReadMe.txt' || value.includes('/.config/') || value.includes('/.local/share/munitos/')) return false;
            return ['/home/', '/root/', '/mnt/data/'].some(prefix => value.startsWith(prefix));
        };
        const mergeUserDataSnapshot = data => {
            if (!data?.root || !['dir', 'directory'].includes(String(data.root.kind || data.root.type || ''))) return false;
            const loaded = deserializeNode(data.root);
            if (!loaded || loaded.kind !== 'dir') return false;
            const stack = [];
            for (const [name, child] of loaded.children || []) stack.push({ node: child, path: `/${name}` });
            let merged = 0;
            beginBatch();
            try {
                while (stack.length) {
                    const { node, path } = stack.pop();
                    if (!isPersistableUserPath(path) || node.secret === true || node.immutable === true) continue;
                    if (node.kind === 'dir') {
                        if (node.origin === 'user' && !readNodeNoFollow(path)) {
                            const parentPath = path.slice(0, path.lastIndexOf('/')) || '/';
                            if (!readNodeNoFollow(parentPath)) recursiveDirectory(parentPath);
                            const created = createDirectory(path, { mode: node.mode, uid: node.uid, gid: node.gid });
                            created.id = String(node.id || created.id);
                            created.url = path;
                            created.createdAt = Number(node.createdAt) || created.createdAt;
                            created.modifiedAt = Number(node.modifiedAt) || created.modifiedAt;
                            created.attributes = new Set(node.attributes || []);
                            created.acl = new Map(node.acl || []);
                            merged++;
                        }
                        for (const [name, child] of node.children || []) stack.push({ node: child, path: `${path.replace(/\/$/, '')}/${name}` });
                        continue;
                    }
                    if (node.origin !== 'user' || readNodeNoFollow(path)) continue;
                    const parentPath = path.slice(0, path.lastIndexOf('/')) || '/';
                    if (!readNodeNoFollow(parentPath)) recursiveDirectory(parentPath);
                    try {
                        let created;
                        if (node.kind === 'file') created = createFile(path, new Uint8Array(node.data || []), { mode: node.mode, uid: node.uid, gid: node.gid }, { systemManaged: false });
                        else if (node.kind === 'symlink' && typeof node.target === 'string' && node.target.trim()) created = link(node.target, path, true);
                        else continue;
                        const actual = readNodeNoFollow(path);
                        if (!actual) continue;
                        if (typeof node.id === 'string' && node.id && !['filesystem-root'].includes(node.id)) actual.id = node.id;
                        actual.url = path;
                        actual.mode = Number(node.mode) || actual.mode;
                        actual.uid = Number(node.uid) || 0;
                        actual.gid = Number(node.gid) || 0;
                        actual.origin = 'user';
                        actual.protected = false;
                        actual.immutable = false;
                        actual.secret = false;
                        actual.createdAt = Number(node.createdAt) || actual.createdAt;
                        actual.modifiedAt = Number(node.modifiedAt) || actual.modifiedAt;
                        actual.attributes = new Set(node.attributes || []);
                        actual.acl = new Map(node.acl || []);
                        if (node.kind === 'symlink') actual.target = node.target;
                        merged++;
                    } catch { }
                }
                validateBudget();
                persistence.dirty = persistence.dirty || merged > 0;
            } finally {
                void endBatch({ flush: false });
            }
            return merged >= 0;
        };
        const loadFS = () => {
            try {
                if (!globalThis.localStorage)
                    return false;
                const raw = globalThis.localStorage.getItem(FS_KEY);
                if (!raw || raw.length > FS_MAX_TOTAL_BYTES * 2)
                    return false;
                const data = JSON.parse(raw);
                if (!data?.root) return false;
                if (Number(data.schema) !== FS_SCHEMA) {
                    if (Number(data.schema) >= 4 && Number(data.schema) <= 8) legacyShadowContent = extractLegacyShadow(data) || readLegacyCredentialStore() || legacyShadowContent;
                    return false;
                }
                legacyShadowContent = extractLegacyShadow(data) || readLegacyCredentialStore() || legacyShadowContent;
                pendingUserSnapshot = data;
                persistence.localLoaded = true;
                return false;
            }
            catch {
                return false;
            }
        };
        const hydrateFromIndexedDB = async () => {
            persistence.idbHydrating = true;
            try {
                if (!persistence.localLoaded) {
                    const raw = await readIdbSnapshot();
                    if (raw) {
                        const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
                        if (data?.root && Number(data.schema) !== FS_SCHEMA) {
                            if (Number(data.schema) >= 4 && Number(data.schema) <= 8) {
                                legacyShadowContent = extractLegacyShadow(data) || readLegacyCredentialStore() || legacyShadowContent;
                                applyLegacyShadowContent();
                            }
                        }
                        else if (data?.root && Number(data.schema) === FS_SCHEMA) {
                            legacyShadowContent = extractLegacyShadow(data) || readLegacyCredentialStore() || legacyShadowContent;
                            if (legacyShadowContent) applyLegacyShadowContent();
                            if (mergeUserDataSnapshot(data)) {
                                persistence.localLoaded = true;
                                persistence.dirty = true;
                            }
                        }
                    }
                }
            }
            catch { }
            persistence.idbHydrating = false;
            persistence.idbHydrated = true;
            if (persistence.dirty)
                schedulePersistence(250);
            return persistence.idbHydrated;
        };
        const canAccessGlobal = name => {
            try { return globalThis[name] !== undefined && globalThis[name] !== null; }
            catch { return false; }
        };
        const canReadCookies = () => {
            try { void globalThis.document?.cookie; return Boolean(globalThis.document); }
            catch { return false; }
        };
        const browserCapabilities = () => {
            const nav = globalThis.navigator || {};
            const storage = nav.storage || null;
            return Object.freeze({
                localStorage: canAccessGlobal('localStorage'),
                sessionStorage: canAccessGlobal('sessionStorage'),
                cookies: canReadCookies(),
                serviceWorkers: Boolean(nav.serviceWorker && typeof nav.serviceWorker.register === 'function'),
                fileSystemAccess: typeof globalThis.showOpenFilePicker === 'function' || typeof globalThis.showDirectoryPicker === 'function' || typeof globalThis.showSaveFilePicker === 'function',
                openFilePicker: typeof globalThis.showOpenFilePicker === 'function',
                directoryPicker: typeof globalThis.showDirectoryPicker === 'function',
                saveFilePicker: typeof globalThis.showSaveFilePicker === 'function',
                opfs: Boolean(storage && typeof storage.getDirectory === 'function'),
                indexedDB: Boolean(globalThis.indexedDB && typeof globalThis.indexedDB.open === 'function'),
                cacheStorage: Boolean(globalThis.caches && typeof globalThis.caches.open === 'function'),
                streams: typeof ReadableStream === 'function' && typeof WritableStream === 'function',
                blob: typeof Blob === 'function',
                file: typeof File === 'function',
                origin: globalThis.location?.origin || '',
                crossOriginIsolated: Boolean(globalThis.crossOriginIsolated),
                secureContext: Boolean(globalThis.isSecureContext)
            });
        };
        const readLegacyCredentialStore = () => {
            try {
                const value = String(globalThis.localStorage?.getItem(LEGACY_CREDENTIAL_STORAGE_KEY) || '');
                if (value && value.length <= 32768) return value.endsWith('\n') ? value : `${value}\n`;
            } catch { }
            return '';
        };
        const removeLegacyCredentialStore = () => {
            try { globalThis.localStorage?.removeItem(LEGACY_CREDENTIAL_STORAGE_KEY); } catch { }
        };
        const dynamicProviderContents = () => {
            const nowMs = Date.now();
            const uptimeSeconds = Math.max(0, (nowMs - Number(state.bootAt || nowMs)) / 1000);
            const cpuCount = Number(globalThis.navigator?.hardwareConcurrency) || null;
            const deviceMemoryGB = Number(globalThis.navigator?.deviceMemory) || null;
            const caps = browserCapabilities();
            const readLocalStorage = () => {
                try {
                    const storage = globalThis.localStorage;
                    if (!storage) return 'unavailable\n';
                    const entries = Object.create(null);
                    for (let index = 0; index < storage.length; index++) {
                        const key = storage.key(index);
                        if (key !== null) entries[key] = storage.getItem(key) ?? '';
                    }
                    return JSON.stringify({ schema: 1, provider: 'browser.localStorage', entries }, null, 2) + '\n';
                } catch { return 'unavailable\n'; }
            };
            const readSessionStorage = () => {
                try {
                    const storage = globalThis.sessionStorage;
                    if (!storage) return JSON.stringify({ schema: 1, provider: 'browser.sessionStorage', entries: {} }, null, 2) + '\n';
                    const entries = Object.create(null);
                    for (let index = 0; index < storage.length; index++) {
                        const key = storage.key(index);
                        if (key !== null) entries[key] = storage.getItem(key) ?? '';
                    }
                    return JSON.stringify({ schema: 1, provider: 'browser.sessionStorage', entries }, null, 2) + '\n';
                } catch { return 'unavailable\n'; }
            };
            const readCookies = () => {
                try {
                    const entries = Object.create(null);
                    for (const pair of String(globalThis.document?.cookie || '').split(';')) {
                        const index = pair.indexOf('=');
                        if (index > 0) entries[pair.slice(0, index).trim()] = pair.slice(index + 1).trim();
                    }
                    return JSON.stringify({ schema: 1, provider: 'browser.cookies', entries, limitation: 'Only script-readable cookies are visible; HttpOnly cookies are not exposed.' }, null, 2) + '\n';
                } catch { return 'unavailable\n'; }
            };
            const readServiceWorkers = () => {
                try {
                    const sw = globalThis.navigator?.serviceWorker;
                    return sw ? `Supported: yes\nController: ${sw.controller ? 'active' : 'none'}\n` : 'Supported: no\n';
                } catch { return 'unavailable\n'; }
            };
            const commandNames = Array.from(state.commands?.keys?.() || []).sort();
            return Object.freeze({
                'browser.localStorage': readLocalStorage(),
                'browser.sessionStorage': readSessionStorage(),
                'browser.cookies': readCookies(),
                'browser.serviceWorkers': readServiceWorkers(),
                'browser.capabilities': JSON.stringify({ schema: 1, generatedAt: new Date(nowMs).toISOString(), ...caps }, null, 2) + '\n',
                'browser.storage': JSON.stringify({ schema: 1, generatedAt: new Date(nowMs).toISOString(), origin: globalThis.location?.origin || '', localStorage: caps.localStorage, cookies: caps.cookies, serviceWorkers: caps.serviceWorkers, indexedDB: caps.indexedDB, cacheStorage: caps.cacheStorage, opfs: caps.opfs, secureContext: caps.secureContext }, null, 2) + '\n',
                'runtime.hostname': `${String(state.host || 'MUNITOS').trim() || 'MUNITOS'}\n`,
                'runtime.os-release': `NAME=\"MUNITOS WebOS\"\nID=munitos\nVERSION_ID=\"${VERSION}\"\nPRETTY_NAME=\"MUNITOS WebOS ${VERSION}\"\nVARIANT=Browser-Native\n`,
                'runtime.meminfo': `MemTotal:       ${deviceMemoryGB ? Math.round(deviceMemoryGB * 1024 * 1024) : 'unknown'} kB\nMemAvailable:   unknown\n# Browser deviceMemory is an approximate device class, not an OS memory inventory.\n`,
                'runtime.cpuinfo': Array.from({ length: Math.max(1, Math.min(64, cpuCount)) }, (_, index) => `processor\t: ${index}\nmodel name\t: Browser-reported logical processor\n`).join('\n'),
                'runtime.boot': JSON.stringify({ name: 'munitos-browser-runtime', version: VERSION, phase: 'ready', startedAt: new Date(Number(state.bootAt || nowMs)).toISOString() }, null, 2) + '\n',
                'runtime.worker': JSON.stringify({ supported: typeof globalThis.Worker === 'function' }, null, 2) + '\n',
                'runtime.version': `MUNITOS WebOS ${VERSION}\nBrowser-native runtime\n`,
                'runtime.cmdline': 'browser-origin=1 entrypoint=terminal.html isolation=same-origin\n',
                'runtime.uptime': `${uptimeSeconds.toFixed(2)} seconds\n`,
                'runtime.commands': JSON.stringify({ schema: 1, generatedAt: new Date(nowMs).toISOString(), runtime: 'MUNITOS command registry', count: commandNames.length, commands: commandNames }, null, 2) + '\n',
                'runtime.boot-log': [
                    `[boot] MUNITOS ${VERSION} browser runtime initialized`,
                    `[boot] started ${new Date(Number(state.bootAt || nowMs)).toISOString()}`,
                    '[boot] VFS schema 9 mounted at /',
                    '[boot] host operating-system devices are not exposed by the browser runtime',
                    `[boot] ${commandNames.length} commands registered`
                ].join('\n') + '\n'
            });
        };
        const applyManifestFileMetadata = () => {
            for (const file of DEFAULT_MANIFEST_FILES) {
                const node = readNodeNoFollow(file.path);
                if (!node || node.kind !== 'file') continue;
                node.id = String(file.id || node.id || makeNodeId());
                node.url = String(file.url || nodePath(node));
                node.immutable = file.immutable === true;
                node.secret = file.secret === true;
                node.uid = Number.isSafeInteger(file.uid) ? file.uid : node.uid;
                node.gid = Number.isSafeInteger(file.gid) ? file.gid : node.gid;
                if (file.acl && typeof file.acl === 'object') node.acl = new Map(Object.entries(file.acl));
                node.attributes = new Set(file.attributes || []);
                node.id = String(file.id || node.id || makeNodeId());
                node.url = String(file.url || nodePath(node));
                node.immutable = file.immutable === true;
                node.secret = file.secret === true;
                node.browserMeta = { ...(node.browserMeta || {}), source: 'fs-manifest', contentType: file.contentType, provider: file.provider || null, dynamic: file.dynamic || null };
            }
        };
        const writeDynamicProviderFiles = (providerContents, onlyProviders = null) => {
            const selected = onlyProviders ? new Set(onlyProviders) : null;
            let written = 0;
            for (const file of DEFAULT_MANIFEST_FILES) {
                if (!file.provider || !Object.hasOwn(providerContents, file.provider) || (selected && !selected.has(file.provider))) continue;
                try {
                    const nodeMode = file.mode ?? 0o644;
                    const node = createFile(file.path, providerContents[file.provider], { replace: true, mode: nodeMode, uid: file.uid, gid: file.gid }, { systemManaged: true });
                    node.browserMeta = { source: 'fs-manifest', contentType: file.contentType, provider: file.provider };
                    node.id = String(file.id || node.id || makeNodeId());
                    node.url = String(file.url || nodePath(node));
                    node.immutable = file.immutable === true;
                    node.secret = file.secret === true;
                    written++;
                }
                catch { }
            }
            return written;
        };
        const updateBrowserRuntimeFiles = () => {
            const contents = dynamicProviderContents();
            writeDynamicProviderFiles(contents, ['browser.capabilities', 'browser.storage']);
            return browserCapabilities();
        };
        const ensureBrowserRoots = () => {
            try { updateBrowserRuntimeFiles(); } catch { }
        };
        const refreshRuntimeFiles = () => {
            const uptimeSeconds = Math.max(0, (Date.now() - Number(state.bootAt || Date.now())) / 1000);
            const cpuCount = Number(state.cpu?.cpuCount) || Number(globalThis.navigator?.hardwareConcurrency) || null;
            const memoryTotal = Number(state.memory?.totalMB) || (Number(globalThis.navigator?.deviceMemory) ? Number(globalThis.navigator.deviceMemory) * 1024 : null);
            const processCount = Math.max(0, Number(state.processes?.size) || 0);
            const runtimeVersion = String(VERSION);
            writeDynamicProviderFiles(dynamicProviderContents());
            return Object.freeze({ runtimeVersion, uptimeSeconds, cpuCount, memoryTotal, processCount });
        };
        const fileName = value => {
            const raw = String(value ?? '').normalize('NFC');
            return raw.replace(/[\0-\x1f\x7f/]/g, '_') || `file-${Date.now()}`;
        };
        const importBlob = async (path, blob, options = {}) => {
            if (!blob || typeof blob.arrayBuffer !== 'function')
                throw new Error('EINVAL');
            const bytes = new Uint8Array(await blob.arrayBuffer());
            recursiveDirectory(splitParent(toPublicPath(path)).parentPath);
            write(toPublicPath(path), bytes, { create: true, replace: true, mode: options.mode ?? 0o644 });
            const node = internalNodeNoFollow(toPublicPath(path));
            if (node) {
                node.browserMeta = { name: fileName(options.name || node.name), type: String(blob.type || 'application/octet-stream'), size: bytes.byteLength, lastModified: Number(options.lastModified || 0) };
                emitChange('metadata', toPublicPath(path), { node });
            }
            persistFS();
            return snapshot(node, toPublicPath(path), false, false);
        };
        const importFiles = async (files, destination = '/mnt/browser') => {
            const list = Array.from(files || []);
            const out = [];
            for (const file of list) {
                const name = fileName(file.name);
                out.push(await importBlob(normalizePath(`${destination}/${name}`), file, { name: file.name, lastModified: file.lastModified }));
            }
            return Object.freeze(out);
        };
        const pickFiles = async (options = {}) => {
            if (typeof globalThis.showOpenFilePicker === 'function') {
                const handles = await globalThis.showOpenFilePicker({ multiple: options.multiple !== false, types: options.types });
                const out = [];
                for (const handle of handles) {
                    const file = await handle.getFile();
                    out.push(...await importFiles([file], options.destination || '/mnt/browser'));
                }
                return Object.freeze(out);
            }
            const files = await new Promise((resolve, reject) => {
                const input = document.createElement('input');
                input.type = 'file';
                input.multiple = options.multiple !== false;
                input.accept = options.accept || '';
                input.onchange = () => resolve(Array.from(input.files || []));
                input.onerror = () => reject(new Error('EIO'));
                input.click();
            });
            return importFiles(files, options.destination || '/mnt/browser');
        };
        const importDirectoryHandle = async (handle, destination = '/mnt/browser') => {
            if (!handle || typeof handle.entries !== 'function')
                throw new Error('EINVAL');
            const imported = [];
            const visit = async (dirHandle, base) => {
                for await (const [name, entry] of dirHandle.entries()) {
                    const clean = fileName(name);
                    if (entry.kind === 'file') {
                        const file = await entry.getFile();
                        imported.push(await importBlob(normalizePath(`${base}/${clean}`), file, { name: file.name, lastModified: file.lastModified }));
                    }
                    else if (entry.kind === 'directory') {
                        const next = normalizePath(`${base}/${clean}`);
                        recursiveDirectory(next);
                        await visit(entry, next);
                    }
                }
            };
            recursiveDirectory(destination);
            await visit(handle, toPublicPath(destination));
            persistFS();
            return Object.freeze(imported);
        };
        const pickDirectory = async (options = {}) => {
            if (typeof globalThis.showDirectoryPicker === 'function') {
                const handle = await globalThis.showDirectoryPicker({ mode: options.mode || 'read' });
                return importDirectoryHandle(handle, options.destination || '/mnt/browser');
            }
            throw new Error('BROWSER_DIRECTORY_PICKER_UNAVAILABLE');
        };
        const exportBlob = (path, options = {}) => {
            const bytes = readBytes(path);
            if (!bytes)
                throw new Error('ENOENT');
            return new Blob([bytes], { type: options.type || 'application/octet-stream' });
        };
        const saveFile = async (path, options = {}) => {
            const blob = exportBlob(path, options);
            if (typeof globalThis.showSaveFilePicker !== 'function')
                return blob;
            const suggestedName = options.suggestedName || fileName(path);
            const handle = await globalThis.showSaveFilePicker({ suggestedName, types: options.types });
            const writable = await handle.createWritable();
            try {
                await writable.write(blob);
            }
            finally {
                await writable.close();
            }
            return Object.freeze({ saved: true, name: suggestedName });
        };
        const opfsRoot = async () => {
            const storage = globalThis.navigator?.storage;
            if (!storage || typeof storage.getDirectory !== 'function')
                throw new Error('OPFS_UNAVAILABLE');
            return storage.getDirectory();
        };
        const opfs = Object.freeze({
            available: () => Boolean(globalThis.navigator?.storage && typeof globalThis.navigator.storage.getDirectory === 'function'),
            write: async (path, data) => {
                const root = await opfsRoot();
                const clean = String(path || '').replace(/^\/+/, '');
                const pieces = clean.split('/').filter(Boolean);
                if (!pieces.length)
                    throw new Error('EINVAL');
                let dir = root;
                for (const piece of pieces.slice(0, -1))
                    dir = await dir.getDirectoryHandle(piece, { create: true });
                const handle = await dir.getFileHandle(pieces.at(-1), { create: true });
                const writable = await handle.createWritable();
                try {
                    await writable.write(data instanceof Blob ? data : new Blob([toBytes(data)]));
                }
                finally {
                    await writable.close();
                }
                return true;
            },
            read: async (path) => {
                const root = await opfsRoot();
                const clean = String(path || '').replace(/^\/+/, '');
                const pieces = clean.split('/').filter(Boolean);
                let dir = root;
                for (const piece of pieces.slice(0, -1))
                    dir = await dir.getDirectoryHandle(piece);
                const handle = await dir.getFileHandle(pieces.at(-1));
                return new Uint8Array(await (await handle.getFile()).arrayBuffer());
            },
            list: async (path = '') => {
                const root = await opfsRoot();
                const pieces = String(path || '').replace(/^\/+/, '').split('/').filter(Boolean);
                let dir = root;
                for (const piece of pieces)
                    dir = await dir.getDirectoryHandle(piece);
                const out = [];
                for await (const [name, entry] of dir.entries())
                    out.push({ name, kind: entry.kind });
                return Object.freeze(out);
            }
        });
        const browser = Object.freeze({ capabilities: browserCapabilities, updateRuntimeFiles: updateBrowserRuntimeFiles, importBlob, importFiles, pickFiles, importDirectoryHandle, pickDirectory, exportBlob, saveFile, opfs });
        const checkIntegrity = () => {
            const issues = [];
            for (const path of REQUIRED_PATHS)
                if (!readNodeNoFollow(path))
                    issues.push(`missing directory: ${path}`);
            for (const path of REQUIRED_FILES)
                if (!readNodeNoFollow(path))
                    issues.push(`missing file: ${path}`);
            const seen = new Set();
            const stack = [{ node: rootNode, path: '', expectedParent: null, expectedName: '' }];
            while (stack.length) {
                const current = stack.pop();
                const node = current.node;
                const path = current.path;
                if (!node) {
                    issues.push(`missing node: ${path || '/'}`);
                    continue;
                }
                if (seen.has(node)) {
                    issues.push(`cycle detected: ${path || '/'}`);
                    continue;
                }
                seen.add(node);
                if (!['dir', 'file', 'symlink', 'fifo'].includes(node.kind)) {
                    issues.push(`invalid node kind: ${path || '/'}`);
                    continue;
                }
                if (current.expectedParent && node.parent !== current.expectedParent)
                    issues.push(`broken parent pointer: ${path || '/'}`);
                if (current.expectedParent && node.name !== current.expectedName)
                    issues.push(`broken child name: ${path || '/'}`);
                if (node.kind === 'dir') {
                    if (!(node.children instanceof Map))
                        issues.push(`invalid children map: ${path || '/'}`);
                    else {
                        for (const [name, child] of node.children) {
                            const childPath = path ? `${path}/${name}` : `/${name}`;
                            stack.push({ node: child, path: childPath, expectedParent: node, expectedName: name });
                        }
                    }
                }
                if (node.kind === 'file' && !(node.data instanceof Uint8Array))
                    issues.push(`invalid file data: ${path || '/'}`);
                if (node.kind === 'fifo' && !Array.isArray(node.queue))
                    issues.push(`invalid fifo queue: ${path || '/'}`);
                if (node.kind === 'symlink' && typeof node.target !== 'string')
                    issues.push(`invalid symlink target: ${path || '/'}`);
            }
            return Array.from(new Set(issues));
        };
        const mergeLegacyTree = (sourcePath, destinationPath) => {
            const source = readNodeNoFollow(sourcePath);
            if (!source || source.kind !== 'dir') return false;
            recursiveDirectory(destinationPath);
            const destination = readNodeNoFollow(destinationPath);
            if (!destination || destination.kind !== 'dir') return false;
            const merge = (from, into) => {
                for (const child of Array.from(from.children.values())) {
                    const existing = into.children.get(child.name);
                    if (child.kind === 'dir' && existing?.kind === 'dir') {
                        merge(child, existing);
                        from.children.delete(child.name);
                        continue;
                    }
                    let name = child.name;
                    if (existing) name = availableRecoveredName(into, child.name);
                    from.children.delete(child.name);
                    child.name = name;
                    child.parent = into;
                    into.children.set(name, child);
                }
            };
            merge(source, destination);
            source.parent?.children?.delete(source.name);
            return true;
        };
        const LEGACY_GHOST_DEFAULT_FILES = Object.freeze({
            '/Users/Ghost/Desktop/Welcome.txt': 'Welcome to the Ghost workspace.\nThis is a separate MUNITOS user profile.\n',
            '/Users/Ghost/Documents/README.txt': 'Guest profile documents.\n',
            '/Users/Ghost/Downloads/README.txt': 'Guest profile downloads.\n'
        });
        const LEGACY_GHOST_DEFAULT_DIRECTORIES = new Set([
            '/home/ghost', '/Users/Ghost/Desktop', '/Users/Ghost/Documents', '/Users/Ghost/Downloads'
        ]);
        const isLegacyGhostDefaultFile = (path, node) => Object.hasOwn(LEGACY_GHOST_DEFAULT_FILES, path) &&
            node?.kind === 'file' && fromBytes(contentOf(node)) === LEGACY_GHOST_DEFAULT_FILES[path];
        const buildLegacyGhostRecoveryPlan = (node, path, includeManifestDefaults = false) => {
            if (!node) return null;
            if (node.kind !== 'dir') {
                if (!includeManifestDefaults && isLegacyGhostDefaultFile(path, node)) return null;
                return { node, sourcePath: path, children: null };
            }
            const children = [];
            for (const child of node.children?.values?.() || []) {
                const childPath = `${path}/${child.name}`;
                const plan = buildLegacyGhostRecoveryPlan(child, childPath, includeManifestDefaults);
                if (plan) children.push(plan);
            }
            const hasDirectoryMetadata = node.mode !== 0o755 || (node.acl?.size || 0) > 0 || (node.attributes?.size || 0) > 0;
            if (!includeManifestDefaults && LEGACY_GHOST_DEFAULT_DIRECTORIES.has(path) && !children.length && !hasDirectoryMetadata)
                return null;
            return { node, sourcePath: path, children };
        };
        const findRecoveryDirectory = () => {
            const base = '/home/munitos/Recovered-Profile-2000';
            let candidate = base;
            let suffix = 2;
            while (true) {
                const existing = readNodeNoFollow(candidate);
                if (!existing || existing.kind === 'dir') return existing || recursiveDirectory(candidate);
                candidate = `${base}-${suffix++}`;
            }
        };
        const availableRecoveredName = (parent, originalName) => {
            if (!parent.children.has(originalName)) return originalName;
            const dot = originalName.lastIndexOf('.');
            const hasExtension = dot > 0;
            const stem = hasExtension ? originalName.slice(0, dot) : originalName;
            const extension = hasExtension ? originalName.slice(dot) : '';
            let suffix = 2;
            let candidate = `${stem} (Recovered ${suffix})${extension}`;
            while (parent.children.has(candidate)) candidate = `${stem} (Recovered ${++suffix})${extension}`;
            return candidate;
        };
        const remapRecoveredOwnership = node => {
            if (Number(node.uid) === 2000) node.uid = 1000;
            if (Number(node.gid) === 2000) node.gid = 1000;
            const acl = node.acl instanceof Map ? node.acl : new Map(Object.entries(node.acl && typeof node.acl === 'object' ? node.acl : {}));
            if (acl.size) {
                const remapped = new Map();
                for (const [rawKey, value] of acl) {
                    const key = String(rawKey).replace(/^user:2000$/, 'user:1000').replace(/^group:2000$/, 'group:1000');
                    if (remapped.has(key)) remapped.set(key, Math.min(Number(remapped.get(key)) & 7, Number(value) & 7));
                    else remapped.set(key, value);
                }
                node.acl = remapped;
            }
            if (node.kind === 'dir' && node.children instanceof Map)
                for (const child of node.children.values()) remapRecoveredOwnership(child);
        };
        const moveRecoveredNode = (plan, destinationParent) => {
            const sourceNode = plan.node;
            const name = availableRecoveredName(destinationParent, String(sourceNode.name || 'Recovered Item'));
            if (sourceNode.parent?.children instanceof Map) sourceNode.parent.children.delete(sourceNode.name);
            sourceNode.name = name;
            sourceNode.parent = destinationParent;
            remapRecoveredOwnership(sourceNode);
            destinationParent.children.set(name, sourceNode);
            return name;
        };
        const migrateLegacyGhostProfiles = () => {
            const sources = ['/Users/Ghost', '/home/ghost'];
            let destination = null;
            let migratedCount = 0;
            for (const sourcePath of sources) {
                const source = readNodeNoFollow(sourcePath);
                if (!source) continue;
                if (source.kind !== 'dir') throw new Error(`FS_LEGACY_GHOST_PROFILE_INVALID:${sourcePath}`);
                const includeManifestDefaults = sourcePath !== '/Users/Ghost';
                const plans = [];
                for (const child of source.children.values()) {
                    const childPath = `${sourcePath}/${child.name}`;
                    const plan = buildLegacyGhostRecoveryPlan(child, childPath, includeManifestDefaults);
                    if (plan) plans.push(plan);
                }
                if (plans.length) {
                    if (!destination) destination = findRecoveryDirectory();
                    for (const plan of plans) {
                        moveRecoveredNode(plan, destination);
                        migratedCount++;
                    }
                }
                source.parent?.children?.delete(source.name);
            }
            return { migratedCount, destination: destination ? nodePath(destination) : null };
        };
        const rewriteSystemJson = (path, transform) => {
            const node = readNodeNoFollow(path);
            if (!node || node.kind !== 'file') return false;
            let current;
            try { current = JSON.parse(fromBytes(contentOf(node))); }
            catch { return false; }
            const next = transform(current);
            if (!next || JSON.stringify(next) === JSON.stringify(current)) return false;
            node.data = new Uint8Array(toBytes(`${JSON.stringify(next, null, 2)}\n`));
            node.size = node.data.byteLength;
            node.modifiedAt = Date.now();
            return true;
        };
        const removeTreeNoFollow = path => {
            const node = readNodeNoFollow(path);
            if (!node) return false;
            node.parent?.children?.delete(node.name);
            return true;
        };
        const mergeLegacyWindowsDrive = () => {
            const mountDirectory = rootNode.children.get('mnt');
            if (mountDirectory?.kind !== 'dir') return false;
            const source = mountDirectory.children.get('c');
            let merged = false;
            if (source?.kind === 'dir') {
                const merge = (from, into) => {
                    for (const child of Array.from(from.children.values())) {
                        const existing = into.children.get(child.name);
                        if (child.kind === 'dir' && existing?.kind === 'dir') {
                            merge(child, existing);
                            from.children.delete(child.name);
                            continue;
                        }
                        const name = existing ? availableRecoveredName(into, child.name) : child.name;
                        from.children.delete(child.name);
                        child.name = name;
                        child.parent = into;
                        into.children.set(name, child);
                    }
                };
                merge(source, rootNode);
                mountDirectory.children.delete('c');
                merged = true;
            }
            const legacyVolumeAlias = mountDirectory.children.get('C:');
            if (legacyVolumeAlias?.kind === 'symlink') {
                const target = String(legacyVolumeAlias.target || '').replaceAll('\\', '/').replace(/^\.\//, '').toLowerCase();
                if (target === 'c' || target.startsWith('c/') || target === '/mnt/c' || target.startsWith('/mnt/c/'))
                    legacyVolumeAlias.target = '..';
            }
            return merged;
        };
        const migrateLegacyFilesystem = () => false;
        const repairFS = () => {
            migrateLegacyFilesystem();
            for (const path of REQUIRED_PATHS) {
                if (!readNode(path)) recursiveDirectory(path);
            }
            for (const file of DEFAULT_MANIFEST_FILES) {
                if (!readNode(file.path)) {
                    const node = createFile(file.path, file.content, { replace: false, mode: file.mode ?? 0o644, uid: file.uid, gid: file.gid }, { systemManaged: true });
                    node.attributes = new Set(file.attributes || []);
                    node.id = String(file.id || node.id || makeNodeId()); node.url = String(file.url || nodePath(node));
                    node.immutable = file.immutable === true; node.secret = file.secret === true;
                    node.browserMeta = { source: 'vfs.json', contentType: file.contentType, provider: file.provider || null, encoding: file.contentEncoding || null };
                    node.origin = file.origin || 'system'; node.protected = file.protected !== false;
                    if (file.contentExpression) node.manifestContentExpression = file.contentExpression;
                    if (file.manifestNameExpression) node.manifestNameExpression = file.manifestNameExpression;
                }
            }
            ensureDefaultSpecialNodes();
            applyManifestMetadata();
            const stack = [];
            const seen = new Set();
            for (const child of rootNode.children.values())
                stack.push([child, rootNode]);
            while (stack.length) {
                const [node, parent] = stack.pop();
                if (!node || seen.has(node))
                    continue;
                seen.add(node);
                node.parent = parent;
                if (node.kind === 'dir' && node.children instanceof Map) {
                    for (const child of node.children.values())
                        stack.push([child, node]);
                }
            }
            persistence.nodeEstimate = seen.size;
            persistFS();
        };
        const ensureDefaultRuntimeDevices = () => {
            state.blockDevices = Array.isArray(state.blockDevices) ? state.blockDevices : [];
            state.usbDevices = Array.isArray(state.usbDevices) ? state.usbDevices : [];
            state.namespaces = Array.isArray(state.namespaces) ? state.namespaces : [];
            if (!(state.mounts instanceof Map)) state.mounts = new Map();
            if (!state.mounts.has('/'))
                state.mounts.set('/', { source: globalThis.location?.origin || 'browser-origin', target: '/', filesystem: 'posix', options: ['browser-origin', 'simulated'] });
        };
        const ensureDefaultSpecialNodes = () => {
            for (const [linkPath, target] of Object.entries(DEFAULT_SYMLINKS)) {
                if (readNodeNoFollow(linkPath))
                    continue;
                const { parent, name } = ensureParent(linkPath);
                if (!parent || parent.kind !== 'dir')
                    continue;
                const link = makeSymlink(name, parent, target);
                link.origin = 'system'; link.protected = true;
                parent.children.set(name, link);
                persistence.nodeEstimate++;
            }
            for (const fifoPath of DEFAULT_FIFOS) {
                if (readNodeNoFollow(fifoPath))
                    continue;
                const { parent, name } = ensureParent(fifoPath);
                if (!parent || parent.kind !== 'dir')
                    continue;
                const fifo = makeFifo(name, parent);
                fifo.origin = 'system'; fifo.protected = true;
                parent.children.set(name, fifo);
                persistence.nodeEstimate++;
            }
        };
        const nodePath = node => {
            if (!node || node === rootNode)
                return '/';
            const parts = [];
            const seen = new Set();
            let current = node;
            while (current && current !== rootNode) {
                if (seen.has(current))
                    return '/';
                seen.add(current);
                if (current.name)
                    parts.push(current.name);
                current = current.parent;
            }
            return current === rootNode ? `/${parts.reverse().join('/')}` || '/' : '/';
        };
        const readNode = (path, { followSymlinks = true, _depth = 0 } = {}) => {
            const normalized = normalizePath(path);
            if (normalized === '/')
                return rootNode;
            if (_depth > 40)
                throw new Error('ELOOP');
            const parts = normalized.split('/').filter(Boolean);
            let current = rootNode;
            for (let index = 0; index < parts.length; index++) {
                if (current.kind !== 'dir')
                    return null;
                const child = current.children.get(parts[index]);
                if (!child)
                    return null;
                current = child;
                if (followSymlinks && current.kind === 'symlink') {
                    const target = String(current.target || '');
                    const base = nodePath(current.parent);
                    const targetPath = target.startsWith('/') ? normalizePath(target) : normalizePath(`${base}/${target}`);
                    const resolved = readNode(targetPath, { followSymlinks: true, _depth: _depth + 1 });
                    if (!resolved)
                        return null;
                    current = resolved;
                }
            }
            return current;
        };
        const readNodeNoFollow = path => readNode(path, { followSymlinks: false });
        const isWithinPath = (path, base) => path === base || path.startsWith(base === '/' ? '/' : `${base}/`);
        const getAccessContext = () => {
            if (typeof accessContextProvider !== 'function') return null;
            let value;
            try { value = accessContextProvider(); }
            catch { throw new Error('FS_IDENTITY_CONTEXT_UNAVAILABLE'); }
            if (!value || !Number.isSafeInteger(Number(value.uid)) || !Number.isSafeInteger(Number(value.euid)) || !Number.isSafeInteger(Number(value.gid)) || !Number.isSafeInteger(Number(value.egid)))
                throw new Error('FS_IDENTITY_CONTEXT_INVALID');
            const groups = new Set([Number(value.egid), ...(Array.isArray(value.groups) ? value.groups.map(Number).filter(Number.isSafeInteger) : [])]);
            return Object.freeze({
                uid: Number(value.uid), euid: Number(value.euid), gid: Number(value.gid), egid: Number(value.egid),
                groups, root: Number(value.euid) === 0,
                username: String(value.username || '')
            });
        };
        const currentOwner = () => {
            const context = getAccessContext();
            return Object.freeze({ uid: context ? context.euid : 1000, gid: context ? context.egid : 1000 });
        };
        const resolveCreationOwner = (options = {}, parent = null, allowSystemOwnership = false) => {
            const context = getAccessContext();
            const fallback = currentOwner();
            const parse = value => {
                const parsed = Number(value);
                if (!Number.isSafeInteger(parsed) || parsed < 0) throw new Error('EINVAL');
                return parsed;
            };
            const uid = options.uid === undefined ? fallback.uid : parse(options.uid);
            const inheritedGroup = parent && (Number(parent.mode) & 0o2000) ? Number(parent.gid) : fallback.gid;
            const gid = options.gid === undefined ? inheritedGroup : parse(options.gid);
            return Object.freeze({ uid, gid });
        };
        const permissionBits = value => {
            if (Number.isSafeInteger(value) && value >= 0 && value <= 7) return value;
            const raw = String(value ?? '').trim().toLowerCase();
            if (/^[0-7]$/.test(raw)) return Number.parseInt(raw, 8);
            if (/^[r-][w-][x-]$/.test(raw)) return (raw[0] === 'r' ? 4 : 0) | (raw[1] === 'w' ? 2 : 0) | (raw[2] === 'x' ? 1 : 0);
            return 0;
        };
        const aclEntries = node => node?.acl instanceof Map ? node.acl : new Map(Object.entries(node?.acl && typeof node.acl === 'object' ? node.acl : {}));
        const nodePermissionBits = (node, context) => {
            const mode = Number(node?.mode) || 0;
            if (!context) return mode & 0o777;
            const acl = aclEntries(node);
            const mask = acl.has('mask') ? permissionBits(acl.get('mask')) : 7;
            if (context.euid === Number(node?.uid))
                return acl.has('user::') ? permissionBits(acl.get('user::')) : ((mode >> 6) & 7);
            const namedUser = acl.get(`user:${context.euid}`);
            if (namedUser !== undefined) return permissionBits(namedUser) & mask;
            let groupMatched = false;
            let groupBits = 0;
            if (context.groups.has(Number(node?.gid))) {
                groupMatched = true;
                groupBits |= acl.has('group::') ? permissionBits(acl.get('group::')) : ((mode >> 3) & 7);
            }
            for (const [key, value] of acl.entries()) {
                const match = /^group:(\d+)$/.exec(String(key));
                if (match && context.groups.has(Number(match[1]))) {
                    groupMatched = true;
                    groupBits |= permissionBits(value);
                }
            }
            if (groupMatched) return groupBits & mask;
            return acl.has('other') ? permissionBits(acl.get('other')) : (mode & 7);
        };
        const aclHasNamedEntries = acl => Array.from(acl.keys()).some(key => /^user:\d+$/.test(String(key)) || /^group:\d+$/.test(String(key)));
        const aclGroupUnion = (acl, mode) => {
            let bits = acl.has('group::') ? permissionBits(acl.get('group::')) : ((mode >> 3) & 7);
            for (const [key, value] of acl.entries()) {
                if (/^(?:user|group):\d+$/.test(String(key))) bits |= permissionBits(value);
            }
            return bits & 7;
        };
        const syncAclMode = (node, acl, changedKey = '') => {
            let mode = Number(node.mode) || 0;
            const ownerBits = acl.has('user::') ? permissionBits(acl.get('user::')) : ((mode >> 6) & 7);
            const otherBits = acl.has('other') ? permissionBits(acl.get('other')) : (mode & 7);
            let groupClass = (mode >> 3) & 7;
            if (acl.has('mask')) groupClass = permissionBits(acl.get('mask'));
            else if (acl.has('group::')) groupClass = permissionBits(acl.get('group::'));
            mode = (mode & ~0o777) | (ownerBits << 6) | (groupClass << 3) | otherBits;
            node.mode = mode;
            if ((changedKey === 'group::' || /^(?:user|group):\d+$/.test(changedKey)) && aclHasNamedEntries(acl)) {
                const mask = aclGroupUnion(acl, mode);
                acl.set('mask', mask);
                node.mode = (node.mode & ~0o070) | (mask << 3);
            }
        };
        const hasBits = (node, required, context) => Boolean(context?.root || (nodePermissionBits(node, context) & required) === required);
        const assertTraversal = path => {
            const normalized = normalizePath(path);
            const parent = splitParent(normalized).parentPath;
            const parts = parent.split('/').filter(Boolean);
            let currentPath = '';
            for (const part of parts) {
                currentPath += `/${part}`;
                const directory = readNode(currentPath);
                if (!directory || directory.kind !== 'dir') throw new Error(`ENOTDIR:${currentPath}`);
            }
            return true;
        };
        const ACCESS_ACTIONS = Object.freeze(['create', 'delete', 'move', 'rename', 'copy', 'metadata', 'ownership', 'list']);
        const treeContainsProtectedNode = node => {
            if (!node) return false;
            const stack = [node];
            const seen = new Set();
            while (stack.length) {
                const current = stack.pop();
                if (!current || seen.has(current)) continue;
                seen.add(current);
                if (current.protected === true) return true;
                if (current.kind === 'dir' && current.children instanceof Map) for (const child of current.children.values()) stack.push(child);
            }
            return false;
        };
        const dacAllowed = (_input, action, node) => {
            if (['delete', 'move', 'rename'].includes(action)) return !treeContainsProtectedNode(node);
            return true;
        };
        const accessFor = (input, suppliedNode = null) => {
            const target = normalizePath(input);
            const node = suppliedNode || readNodeNoFollow(target);
            if (!node) return null;
            const permissions = Object.create(null);
            for (const action of ACCESS_ACTIONS) {
                const immutableMutation = node.immutable === true && ['delete', 'move', 'rename', 'copy', 'metadata', 'ownership'].includes(action);
                permissions[action] = node.secret === true ? false : (!immutableMutation && dacAllowed(target, action, node));
            }
            return Object.freeze({
                path: target,
                uid: Number(node.uid) || 0,
                gid: Number(node.gid) || 0,
                mode: Number(node.mode) || 0,
                modeString: modeString(node),
                origin: String(node.origin || 'user'),
                protected: node.protected === true,
                permissions: Object.freeze(permissions),
                effectiveUid: getAccessContext()?.euid ?? null,
                effectiveGid: getAccessContext()?.egid ?? null
            });
        };
        const assertPermission = (input, action, suppliedNode = null) => {
            const target = normalizePath(input);
            const node = suppliedNode || readNodeNoFollow(target);
            if (!node) throw new Error(`ENOENT:${target}`);
            if (node.secret === true) throw new Error(`EACCES:FS_SECRET_NODE:${target}`);
            if (node.immutable === true && ['write', 'metadata', 'delete', 'move', 'rename', 'copy'].includes(action)) throw new Error(`EPERM:FS_IMMUTABLE_NODE:${target}`);
            if (['delete', 'move', 'rename'].includes(action)) assertDeleteTreeAllowed(node);
            return accessFor(target, node);
        };
        const assertCreateAllowed = input => {
            const target = normalizePath(input);
            const parentPath = splitParent(target).parentPath;
            const parent = readNode(parentPath);
            if (!parent || parent.kind !== 'dir') throw new Error('ENOENT');
            return true;
        };
        const bindAccessContextProvider = provider => {
            if (typeof provider !== 'function') throw new TypeError('FS_IDENTITY_PROVIDER_REQUIRED');
            if (accessContextProvider && accessContextProvider !== provider) throw new Error('FS_IDENTITY_PROVIDER_ALREADY_BOUND');
            accessContextProvider = provider;
            getAccessContext();
            return true;
        };
        const assertDeleteTreeAllowed = node => {
            if (!node || node === rootNode) throw new Error('EPERM');
            const stack = [node];
            const seen = new Set();
            while (stack.length) {
                const current = stack.pop();
                if (!current || seen.has(current)) continue;
                seen.add(current);
                if (current.secret === true) throw new Error(`EACCES:FS_SECRET_NODE:${nodePath(current)}`);
                if (current.immutable === true) throw new Error(`EPERM:FS_IMMUTABLE_NODE:${nodePath(current)}`);
                if (current.protected === true) throw new Error(`FS_PROTECTED_NODE:${nodePath(current)}`);
                if (current.kind === 'dir' && current.children instanceof Map) for (const child of current.children.values()) stack.push(child);
            }
            return true;
        };
        const ensureParent = path => {
            const { parentPath, name } = splitParent(path);
            return { parent: readNode(parentPath), name, parentPath };
        };
        const createFile = (path, data = '', options = {}, internal = {}) => {
            const { parent, name } = ensureParent(path);
            if (!parent || parent.kind !== 'dir' || !name)
                throw new Error('ENOENT');
            const inputBytes = byteLength(data);
            if (inputBytes > FS_MAX_FILE_BYTES)
                throw new Error('EFBIG');
            const existing = parent.children.get(name);
            if (existing && (existing.immutable === true || existing.secret === true) && internal.systemManaged !== true) throw new Error(`EPERM:FS_IMMUTABLE_NODE:${nodePath(existing)}`);
            if (existing?.kind === 'dir')
                throw new Error('EISDIR');
            const replacing = Boolean(existing);
            if (replacing && options.replace !== true)
                throw new Error('EEXIST');
            if (!replacing && persistence.nodeEstimate + 1 > FS_MAX_NODES)
                throw new Error('FS_NODE_LIMIT');
            const owner = resolveCreationOwner(options, parent, internal.systemManaged === true);
            const node = makeFile(name, parent, data, options.mode ?? 0o644, owner.uid, owner.gid);
            node.origin = internal.systemManaged === true ? 'system' : 'user';
            node.protected = internal.systemManaged === true;
            node.id = existing?.id || node.id;
            node.immutable = internal.systemManaged === true ? (existing?.immutable === true) : false;
            node.secret = internal.systemManaged === true ? (existing?.secret === true) : false;
            node.parent = parent;
            parent.children.set(name, node);
            if (!replacing)
                persistence.nodeEstimate++;
            persistFS();
            emitChange(replacing ? 'update' : 'create', nodePath(node), { node });
            return node;
        };
        const readManagedSystemFile = inputPath => {
            const target = toPublicPath(inputPath);
            if (!SYSTEM_MANAGED_FILE_PATHS.includes(target)) throw new Error(`FS_SYSTEM_FILE_NOT_MANAGED:${target}`);
            const node = readNodeNoFollow(target);
            if (!node || node.kind !== 'file') throw new Error(`FS_SYSTEM_FILE_MISSING:${target}`);
            return fromBytes(contentOf(node));
        };
        const updateManagedSystemFile = (inputPath, data, options = {}) => {
            const target = toPublicPath(inputPath);
            if (!SYSTEM_MANAGED_FILE_PATHS.includes(target))
                throw new Error(`FS_SYSTEM_FILE_NOT_MANAGED:${target}`);
            const existing = readNodeNoFollow(target);
            if (existing && existing.kind !== 'file')
                throw new Error(`FS_SYSTEM_FILE_TYPE_INVALID:${target}`);
            const requestedMode = options.mode;
            let mode;
            if (requestedMode === undefined) {
                mode = target === SYSTEM_IDENTITY_FILES.credentials ? 0o600 : 0o644;
            } else if (typeof requestedMode === 'number') {
                if (!Number.isSafeInteger(requestedMode) || requestedMode < 0 || requestedMode > 0o7777)
                    throw new Error('EINVAL');
                mode = requestedMode;
            } else {
                mode = parseMode(requestedMode);
            }
            const node = createFile(target, data, {
                replace: Boolean(existing),
                mode,
                uid: 0,
                gid: 0
            }, { systemManaged: true });
            if (target === SYSTEM_IDENTITY_FILES.credentials) {
                node.attributes = new Set(['i']); node.immutable = true; node.secret = true;
                node.browserMeta = { source: 'vfs-private-node', provider: null, contentType: 'text/plain' };
                persistFS();
            }
            return snapshot(node, target, false, false);
        };
        const createDirectory = (path, options = {}) => {
            const normalized = normalizePath(path);
            const existing = readNodeNoFollow(normalized);
            if (existing) {
                if (options.existOk && existing.kind === 'dir')
                    return existing;
                throw new Error('EEXIST');
            }
            const { parent, name } = ensureParent(normalized);
            if (!parent || parent.kind !== 'dir')
                throw new Error('ENOENT');
            if (persistence.nodeEstimate + 1 > FS_MAX_NODES)
                throw new Error('FS_NODE_LIMIT');
            const owner = resolveCreationOwner(options, parent);
            const inheritedMode = (Number(parent.mode) & 0o2000) ? ((options.mode ?? 0o755) | 0o2000) : (options.mode ?? 0o755);
            const node = makeDir(name, parent, inheritedMode, owner.uid, owner.gid);
            node.origin = 'user';
            node.protected = false;
            parent.children.set(name, node);
            persistence.nodeEstimate++;
            persistFS();
            emitChange('create', nodePath(node), { node });
            return node;
        };
        const recursiveDirectory = path => {
            const normalized = normalizePath(path);
            if (normalized === '/')
                return rootNode;
            let current = rootNode;
            let changed = false;
            for (const piece of normalized.split('/').filter(Boolean)) {
                let child = current.children.get(piece);
                if (!child) {
                    if (persistence.nodeEstimate + 1 > FS_MAX_NODES)
                        throw new Error('FS_NODE_LIMIT');
                    const owner = currentOwner();
                    child = makeDir(piece, current, 0o755, owner.uid, owner.gid);
                    current.children.set(piece, child);
                    persistence.nodeEstimate++;
                    changed = true;
                    emitChange('create', nodePath(child), { node: child });
                }
                if (child.kind !== 'dir')
                    throw new Error('ENOTDIR');
                current = child;
            }
            if (changed)
                persistFS();
            return current;
        };
        const removeNode = (path, { recursive = false } = {}) => {
            const node = readNodeNoFollow(path);
            if (!node || node === rootNode)
                throw new Error('ENOENT');
            if (node.kind === 'dir' && node.children.size && !recursive)
                throw new Error('ENOTEMPTY');
            let removedCount = 0;
            const stack = [node];
            const seen = new Set();
            while (stack.length) {
                const current = stack.pop();
                if (!current || seen.has(current))
                    continue;
                seen.add(current);
                removedCount++;
                if (current.kind === 'dir' && current.children instanceof Map)
                    for (const child of current.children.values())
                        stack.push(child);
            }
            const removedPath = nodePath(node);
            const removedSnapshot = snapshot(node, removedPath, false, false);
            node.parent.children.delete(node.name);
            persistence.nodeEstimate = Math.max(1, persistence.nodeEstimate - removedCount);
            persistFS();
            emitChange('delete', removedPath, { snapshot: removedSnapshot });
            return node;
        };
        const followNode = node => {
            if (!node)
                return null;
            if (node.kind !== 'symlink')
                return node;
            const target = String(node.target || '');
            const targetPath = target.startsWith('/') ? target : normalizePath(`${nodePath(node.parent)}/${target}`);
            return readNode(targetPath);
        };
        const contentOf = node => {
            const target = followNode(node);
            if (!target)
                throw new Error('ENOENT');
            if (target.kind === 'dir')
                throw new Error('EISDIR');
            if (target.kind === 'fifo')
                return target.queue.join('\n');
            if (target.manifestContentExpression) return toBytes(resolveManifestExpression(target.manifestContentExpression));
            return target.data instanceof Uint8Array ? new Uint8Array(target.data) : String(target.data ?? '');
        };
        const writeContent = (node, value, requestedPath = null) => {
            const target = followNode(node);
            if (!target)
                throw new Error('ENOENT');
            if (target.kind === 'dir')
                throw new Error('EISDIR');
            if (target.kind === 'fifo') {
                target.queue.push(String(value ?? ''));
                target.accessedAt = Date.now();
                persistFS();
                emitChange('update', nodePath(target), { node: target });
                if (requestedPath && normalizePath(requestedPath) !== nodePath(target)) emitChange('update', requestedPath, { node: target });
                return target;
            }
            const valueBytes = byteLength(value);
            if (valueBytes > FS_MAX_FILE_BYTES)
                throw new Error('EFBIG');
            target.manifestContentExpression = null;
            target.data = new Uint8Array(toBytes(value));
            target.size = valueBytes;
            target.modifiedAt = Date.now();
            persistFS();
            emitChange('update', nodePath(target), { node: target });
            if (requestedPath && normalizePath(requestedPath) !== nodePath(target)) emitChange('update', requestedPath, { node: target });
            return target;
        };
        const listDirectory = node => {
            if (!node || node.kind !== 'dir')
                throw new Error('ENOTDIR');
            return Array.from(node.children.values()).sort((a, b) => a.name.localeCompare(b.name, 'en'));
        };
        const textLines = node => {
            const text = fromBytes(contentOf(node)).replace(/\r\n/g, '\n');
            if (!text) return [];
            const lines = text.split('\n');
                                                                                            
            if (text.endsWith('\n')) lines.pop();
            return lines;
        };
        const recursiveSize = node => {
            if (!node)
                return 0;
            if (node.kind !== 'dir')
                return Number(node.size) || 0;
            let total = 0;
            const stack = [node];
            const seen = new Set();
            while (stack.length) {
                const current = stack.pop();
                if (!current || seen.has(current))
                    continue;
                seen.add(current);
                if (current.kind === 'dir') {
                    if (current.children instanceof Map)
                        for (const child of current.children.values())
                            stack.push(child);
                }
                else
                    total += Number(current.size) || 0;
            }
            return total;
        };
        const modeString = node => {
            if (!node)
                return '??????????';
            const prefix = node.kind === 'dir' ? 'd' : node.kind === 'symlink' ? 'l' : node.kind === 'fifo' ? 'p' : '-';
            const bits = [0o400, 0o200, 0o100, 0o040, 0o020, 0o010, 0o004, 0o002, 0o001];
            const chars = ['r', 'w', 'x', 'r', 'w', 'x', 'r', 'w', 'x'];
            return prefix + bits.map((bit, i) => (node.mode & bit ? chars[i] : '-')).join('');
        };
        const parseMode = (value, base = 0o644) => {
            const text = String(value ?? '').trim();
            if (/^[0-7]{3,4}$/.test(text))
                return parseInt(text, 8);
            let mode = base;
            for (const expression of text.split(',')) {
                const match = expression.match(/^([ugoa]*)([+=-])([rwxXst]*)$/);
                if (!match)
                    throw new Error('EINVAL');
                const who = match[1] || 'a';
                const operator = match[2];
                const symbols = match[3];
                let selected = 0;
                for (const symbol of symbols) {
                    if (symbol === 'r')
                        selected |= (who.includes('u') || who.includes('a') ? 0o400 : 0) | (who.includes('g') || who.includes('a') ? 0o040 : 0) | (who.includes('o') || who.includes('a') ? 0o004 : 0);
                    if (symbol === 'w')
                        selected |= (who.includes('u') || who.includes('a') ? 0o200 : 0) | (who.includes('g') || who.includes('a') ? 0o020 : 0) | (who.includes('o') || who.includes('a') ? 0o002 : 0);
                    if (symbol === 'x' || (symbol === 'X' && (base & 0o111)))
                        selected |= (who.includes('u') || who.includes('a') ? 0o100 : 0) | (who.includes('g') || who.includes('a') ? 0o010 : 0) | (who.includes('o') || who.includes('a') ? 0o001 : 0);
                }
                const mask = (who.includes('u') || who.includes('a') ? 0o700 : 0) | (who.includes('g') || who.includes('a') ? 0o070 : 0) | (who.includes('o') || who.includes('a') ? 0o007 : 0);
                if (operator === '+')
                    mode |= selected;
                else if (operator === '-')
                    mode &= ~selected;
                else
                    mode = (mode & ~mask) | selected;
            }
            return mode;
        };
        const humanSize = bytes => {
            const n = Number(bytes) || 0;
            if (n < 1024)
                return `${n}B`;
            if (n < 1048576)
                return `${(n / 1024).toFixed(1)}K`;
            if (n < 1073741824)
                return `${(n / 1048576).toFixed(1)}M`;
            return `${(n / 1073741824).toFixed(1)}G`;
        };
        const parseDuration = value => {
            const m = String(value ?? '').match(/^(\d+(?:\.\d+)?)(ms|s|m|h|d)?$/i);
            if (!m)
                return NaN;
            const unit = (m[2] || 's').toLowerCase();
            return Number(m[1]) * ({ ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000 }[unit]);
        };
        const sleep = (ms, api) => new Promise((resolve, reject) => {
            let done = false;
            const finish = () => {
                if (done)
                    return;
                done = true;
                clearTimeout(timer);
                api?.getSignal?.()?.removeEventListener('abort', abort);
                resolve();
            };
            const abort = () => {
                if (done)
                    return;
                done = true;
                clearTimeout(timer);
                reject(new Error('CANCELLED'));
            };
            const timer = setTimeout(finish, Math.max(0, Math.min(ms, 86400000)));
            api?.getSignal?.()?.addEventListener('abort', abort, { once: true });
        });
        const md5 = input => {
            const bytes = toBytes(input);
            const bitLength = bytes.length * 8;
            const totalLength = (((bytes.length + 8) >> 6) + 1) * 64;
            const padded = new Uint8Array(totalLength);
            padded.set(bytes);
            padded[bytes.length] = 0x80;
            const view = new DataView(padded.buffer);
            view.setUint32(padded.length - 8, bitLength >>> 0, true);
            view.setUint32(padded.length - 4, Math.floor(bitLength / 4294967296), true);
            let a0 = 0x67452301;
            let b0 = 0xefcdab89;
            let c0 = 0x98badcfe;
            let d0 = 0x10325476;
            const s = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
            const k = [0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501, 0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821, 0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8, 0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a, 0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70, 0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665, 0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1, 0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391];
            const rol = (v, n) => (v << n) | (v >>> (32 - n));
            const add = (x, y) => (x + y) | 0;
            for (let o = 0; o < padded.length; o += 64) {
                const m = new Array(16);
                for (let i = 0; i < 16; i++)
                    m[i] = view.getUint32(o + i * 4, true);
                let a = a0;
                let b = b0;
                let c = c0;
                let d = d0;
                for (let i = 0; i < 64; i++) {
                    let f;
                    let g;
                    if (i < 16) {
                        f = (b & c) | (~b & d);
                        g = i;
                    }
                    else if (i < 32) {
                        f = (d & b) | (~d & c);
                        g = (5 * i + 1) % 16;
                    }
                    else if (i < 48) {
                        f = b ^ c ^ d;
                        g = (3 * i + 5) % 16;
                    }
                    else {
                        f = c ^ (b | ~d);
                        g = (7 * i) % 16;
                    }
                    const temp = d;
                    d = c;
                    c = b;
                    b = add(b, rol(add(add(a, f), add(k[i], m[g])), s[i]));
                    a = temp;
                }
                a0 = add(a0, a);
                b0 = add(b0, b);
                c0 = add(c0, c);
                d0 = add(d0, d);
            }
            const out = new Uint8Array(16);
            const outView = new DataView(out.buffer);
            outView.setUint32(0, a0 >>> 0, true);
            outView.setUint32(4, b0 >>> 0, true);
            outView.setUint32(8, c0 >>> 0, true);
            outView.setUint32(12, d0 >>> 0, true);
            return bytesToHex(out);
        };
        const crc32 = bytes => {
            let crc = 0xffffffff;
            for (const byte of toBytes(bytes)) {
                crc ^= byte;
                for (let i = 0; i < 8; i++)
                    crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
            }
            return String((crc ^ 0xffffffff) >>> 0);
        };
        const replaceSpecialNode = (destination, node) => {
            const { parent, name } = ensureParent(destination);
            if (!parent || parent.kind !== 'dir' || !name)
                throw new Error('ENOENT');
            const existing = parent.children.get(name);
            if (existing?.kind === 'dir')
                throw new Error('EISDIR');
            if (!existing && persistence.nodeEstimate + 1 > FS_MAX_NODES)
                throw new Error('FS_NODE_LIMIT');
            node.name = name;
            node.parent = parent;
            parent.children.set(name, node);
            if (!existing)
                persistence.nodeEstimate++;
            persistFS();
            emitChange(existing ? 'update' : 'create', nodePath(node), { node });
            return node;
        };
        const copyTree = (source, targetPath) => {
            if (!source || !['dir', 'file', 'symlink', 'fifo'].includes(source.kind))
                throw new Error('EINVAL');
            const destination = normalizePath(targetPath);
            const sourcePath = normalizePath(nodePath(source));
            if (destination === sourcePath || (source.kind === 'dir' && destination.startsWith(`${sourcePath}/`)))
                throw new Error('EINVAL');
            if (source.kind === 'file') {
                const existing = readNodeNoFollow(destination);
                if (!existing)
                    return createFile(destination, source.data instanceof Uint8Array ? new Uint8Array(source.data) : source.data, { replace: false, mode: source.mode });
                if (existing.kind !== 'file') throw new Error(existing.kind === 'dir' ? 'EISDIR' : 'EINVAL');
                assertPermission(destination, 'write', existing);
                writeContent(existing, source.data instanceof Uint8Array ? new Uint8Array(source.data) : source.data, destination);
                persistFS();
                return existing;
            }
            if (source.kind === 'fifo') {
                const node = makeFifo('', null);
                node.mode = source.mode;
                const owner = currentOwner();
                node.uid = owner.uid;
                node.gid = owner.gid;
                node.queue = Array.isArray(source.queue) ? source.queue.map(item => new Uint8Array(toBytes(item))) : [];
                return replaceSpecialNode(destination, node);
            }
            if (source.kind === 'symlink') {
                const node = makeSymlink('', null, source.target);
                node.mode = source.mode;
                const owner = currentOwner();
                node.uid = owner.uid;
                node.gid = owner.gid;
                return replaceSpecialNode(destination, node);
            }
            const existing = readNodeNoFollow(destination);
            if (existing && existing.kind !== 'dir')
                throw new Error('ENOTDIR');
            const dir = existing || createDirectory(destination, { mode: source.mode });
            const children = Array.from(source.children.values());
            for (const child of children)
                copyTree(child, normalizePath(`${destination}/${child.name}`));
            persistFS();
            return dir;
        };
        const writeOctal = (buffer, offset, length, value) => {
            const text = Math.max(0, Number(value) || 0).toString(8).padStart(length - 1, '0') + '\0';
            for (let i = 0; i < length; i++)
                buffer[offset + i] = i < text.length ? text.charCodeAt(i) : 0;
        };
        const readOctal = (buffer, offset, length) => {
            const text = fromBytes(buffer.slice(offset, offset + length)).replace(/\0.*$/, '').trim();
            return parseInt(text || '0', 8);
        };
        const tarHeader = record => {
            const h = new Uint8Array(512);
            h.set(toBytes(record.name.slice(0, 100).padEnd(100, '\0')), 0);
            writeOctal(h, 100, 8, record.mode);
            writeOctal(h, 108, 8, record.uid);
            writeOctal(h, 116, 8, record.gid);
            writeOctal(h, 124, 12, record.size);
            writeOctal(h, 136, 12, Math.floor(Date.now() / 1000));
            h.fill(32, 148, 156);
            h[156] = (record.type || '0').charCodeAt(0);
            if (record.linkname)
                h.set(toBytes(record.linkname.slice(0, 100).padEnd(100, '\0')), 157);
            h.set(toBytes('ustar'.padEnd(6, '\0')), 257);
            let sum = 0;
            for (const byte of h)
                sum += byte;
            writeOctal(h, 148, 8, sum);
            return h;
        };
        const collectTar = (node, path, records) => {
            const stack = [{ node, path }];
            while (stack.length) {
                const current = stack.pop();
                const item = current.node;
                const currentPath = current.path;
                if (item.kind === 'dir') {
                    records.push({ name: currentPath.endsWith('/') ? currentPath : `${currentPath}/`, mode: item.mode, uid: item.uid, gid: item.gid, size: 0, type: '5', data: new Uint8Array() });
                    const children = Array.from(item.children.values()).reverse();
                    for (const child of children)
                        stack.push({ node: child, path: currentPath === '/' ? `/${child.name}` : `${currentPath}/${child.name}` });
                    continue;
                }
                if (item.kind === 'symlink') {
                    records.push({ name: currentPath, mode: item.mode, uid: item.uid, gid: item.gid, size: 0, type: '2', linkname: item.target, data: new Uint8Array() });
                    continue;
                }
                if (item.kind === 'fifo') {
                    records.push({ name: currentPath, mode: item.mode, uid: item.uid, gid: item.gid, size: 0, type: '6', linkname: '', data: new Uint8Array() });
                    continue;
                }
                const data = toBytes(contentOf(item));
                records.push({ name: currentPath, mode: item.mode, uid: item.uid, gid: item.gid, size: data.length, type: '0', linkname: '', data });
            }
        };
        const buildTar = records => {
            const chunks = [];
            for (const record of records) {
                chunks.push(tarHeader(record));
                const data = toBytes(record.data);
                if (data.length) {
                    chunks.push(data);
                    const pad = (512 - data.length % 512) % 512;
                    if (pad)
                        chunks.push(new Uint8Array(pad));
                }
            }
            chunks.push(new Uint8Array(1024));
            const total = chunks.reduce((a, c) => a + c.length, 0);
            const out = new Uint8Array(total);
            let offset = 0;
            for (const chunk of chunks) {
                out.set(chunk, offset);
                offset += chunk.length;
            }
            return out;
        };
        const parseTar = bytes => {
            const data = toBytes(bytes);
            const records = [];
            let offset = 0;
            while (offset + 512 <= data.length) {
                const h = data.slice(offset, offset + 512);
                if (h.every(byte => byte === 0))
                    break;
                const name = fromBytes(h.slice(0, 100)).replace(/\0.*$/, '');
                const prefix = fromBytes(h.slice(345, 500)).replace(/\0.*$/, '');
                const size = readOctal(h, 124, 12);
                if (!Number.isFinite(size) || size < 0 || !Number.isSafeInteger(size))
                    throw new Error('EBADMSG');
                const dataStart = offset + 512;
                const paddedSize = Math.ceil(size / 512) * 512;
                if (dataStart > data.length || size > data.length - dataStart || paddedSize > data.length - dataStart)
                    throw new Error('EBADMSG');
                const type = String.fromCharCode(h[156] || 48);
                const linkname = fromBytes(h.slice(157, 257)).replace(/\0.*$/, '');
                const fullName = prefix ? `${prefix}/${name}` : name;
                const body = data.slice(dataStart, dataStart + size);
                records.push({ name: fullName, size, type, linkname, data: body });
                offset = dataStart + paddedSize;
            }
            return records;
        };
        const toPublicPath = input => typeof input === 'string' ? normalizePath(input) : normalizePath(input?.path || '/');
        const internalNode = (input, follow = true) => {
            if (!input)
                return null;
            if (typeof input === 'object' && input.kind && input.path)
                return readNode(input.path, { followSymlinks: follow });
            return readNode(String(input), { followSymlinks: follow });
        };
        const internalNodeNoFollow = input => {
            if (!input)
                return null;
            if (typeof input === 'object' && input.kind && input.path)
                return readNodeNoFollow(input.path);
            return readNodeNoFollow(String(input));
        };
        const snapshot = (node, path = null, follow = false, includeChildren = true) => {
            const resolved = follow && node?.kind === 'symlink' ? followNode(node) : node;
            if (!resolved)
                return null;
            const resolvedPath = path || nodePath(resolved);
            const result = Object.freeze({
                id: String(resolved.id || makeNodeId()),
                url: resolvedPath,
                mimeType: resolved.kind === 'dir' ? 'inode/directory' : resolved.kind === 'symlink' ? 'inode/symlink' : String(resolved.browserMeta?.contentType || 'text/plain'),
                path: resolvedPath,
                kind: resolved.kind,
                name: String(resolved.name ?? ''),
                target: resolved.kind === 'symlink' ? String(resolved.target || '') : undefined,
                mode: Number(resolved.mode) || 0,
                uid: Number(resolved.uid) || 0,
                gid: Number(resolved.gid) || 0,
                size: Number(resolved.size) || 0,
                createdAt: Number(resolved.createdAt) || 0,
                modifiedAt: Number(resolved.modifiedAt) || 0,
                accessedAt: Number(resolved.accessedAt) || 0,
                browserMeta: resolved.browserMeta ? Object.freeze({ ...resolved.browserMeta }) : undefined,
                origin: String(resolved.origin || 'user'),
                protected: resolved.protected === true,
                immutable: resolved.immutable === true,
                secret: resolved.secret === true,
                attributes: Object.freeze(Array.from(resolved.attributes || [])),
                permissions: accessFor(resolvedPath, resolved).permissions,
                children: includeChildren && resolved.kind === 'dir' ? Object.freeze(Array.from(resolved.children.values()).filter(child => {
                    try { assertPermission(nodePath(child), child.kind === 'dir' ? 'list' : 'read', child); return true; }
                    catch { return false; }
                }).map(child => snapshot(child, nodePath(child), false, false))) : undefined
            });
            return result;
        };
        const changeWatchers = new Set();
        let changeRevision = 0;
        const watchPathMatches = (watchPath, changedPath, recursive) => {
            if (!changedPath) return false;
            const target = normalizePath(changedPath);
            if (target === watchPath) return true;
            if (!isWithinPath(target, watchPath)) return false;
            return recursive || target.slice(watchPath === '/' ? 1 : watchPath.length + 1).split('/').length === 1;
        };
        const emitChange = (type, inputPath, options = {}) => {
            treeStatsCache = null;
            if (changeSuppressionDepth > 0) return null;
            const path = normalizePath(inputPath);
            const previousPath = options.previousPath ? normalizePath(options.previousPath) : null;
            const node = options.node || null;
            const nodeSnapshot = options.snapshot || (node ? snapshot(node, path, false, false) : null);
            const event = Object.freeze({
                type: String(type),
                path,
                previousPath,
                revision: ++changeRevision,
                timestamp: Date.now(),
                node: nodeSnapshot,
            });
            for (const watcher of Array.from(changeWatchers)) {
                if (!watcher.active) continue;
                if (!watchPathMatches(watcher.path, path, watcher.recursive) && !watchPathMatches(watcher.path, previousPath, watcher.recursive)) continue;
                try {
                    const result = watcher.handler(event);
                    if (result && typeof result.then === 'function') result.catch(() => {});
                }
                catch { }
            }
            return event;
        };
        const watch = (inputPath, handler, options = {}) => {
            if (typeof handler !== 'function') throw new TypeError('FS_WATCH_HANDLER_REQUIRED');
            const config = options && typeof options === 'object' ? options : {};
            const watcher = { path: normalizePath(inputPath), handler, recursive: config.recursive !== false, active: true };
            changeWatchers.add(watcher);
            const unsubscribe = () => {
                if (!watcher.active) return false;
                watcher.active = false;
                changeWatchers.delete(watcher);
                return true;
            };
            Object.defineProperties(unsubscribe, {
                active: { get: () => watcher.active },
                path: { value: watcher.path, enumerable: true }
            });
            return unsubscribe;
        };
        const inspect = (path, options = {}) => {
            const follow = options.follow !== false;
            const target = toPublicPath(path);
            const node = follow ? readNode(target) : readNodeNoFollow(target);
                                                                                                 
            if (node) {
                assertTraversal(target, getAccessContext());
                assertPermission(target, 'read', node);
            }
            return snapshot(node, target, false, true);
        };
        const list = input => {
            const target = toPublicPath(input);
            const node = internalNode(input);
            if (!node || node.kind !== 'dir') return Object.freeze([]);
                                                                                            
            assertPermission(target, 'list', node);
            return Object.freeze(Array.from(node.children.values()).filter(child => child.secret !== true).map(child => snapshot(child, nodePath(child), false, false)));
        };
        const readBytes = input => {
            const target = toPublicPath(input);
            const node = internalNode(input);
            if (!node) return null;
            assertPermission(target, 'read', node);
            return new Uint8Array(toBytes(contentOf(node)));
        };
        const parseProviderDocument = (provider, value) => {
            let payload;
            try { payload = JSON.parse(fromBytes(toBytes(value))); }
            catch { throw new Error(`FS_DYNAMIC_PROVIDER_DOCUMENT_INVALID:${provider}`); }
            if (!payload || typeof payload !== 'object' || Array.isArray(payload) || Number(payload.schema) !== 1 || payload.provider !== provider)
                throw new Error(`FS_DYNAMIC_PROVIDER_DOCUMENT_INVALID:${provider}`);
            return payload;
        };
        const applyStorageProviderWrite = (provider, storage, payload) => {
            if (!storage) throw new Error(`FS_DYNAMIC_PROVIDER_UNAVAILABLE:${provider}`);
            const entries = payload.entries;
            if (!entries || typeof entries !== 'object' || Array.isArray(entries)) throw new Error(`FS_DYNAMIC_PROVIDER_ENTRIES_INVALID:${provider}`);
            const before = new Map();
            for (let index = 0; index < storage.length; index++) {
                const key = storage.key(index);
                if (key !== null) before.set(key, storage.getItem(key));
            }
            try {
                for (const key of Object.keys(entries)) {
                    if (!key || key.length > 4096) throw new Error(`FS_DYNAMIC_PROVIDER_KEY_INVALID:${provider}`);
                    const value = entries[key];
                    if (value === null) storage.removeItem(key);
                    else if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') storage.setItem(key, String(value));
                    else throw new Error(`FS_DYNAMIC_PROVIDER_VALUE_INVALID:${provider}:${key}`);
                }
                if (payload.replace === true) {
                    const keep = new Set(Object.keys(entries));
                    for (const key of Array.from(before.keys())) if (!keep.has(key)) storage.removeItem(key);
                }
            } catch (error) {
                try {
                    for (let index = storage.length - 1; index >= 0; index--) {
                        const key = storage.key(index);
                        if (key !== null) storage.removeItem(key);
                    }
                    for (const [key, oldValue] of before) storage.setItem(key, oldValue ?? '');
                } catch { }
                throw error;
            }
        };
        const applyCookieProviderWrite = payload => {
            const doc = globalThis.document;
            if (!doc) throw new Error('FS_DYNAMIC_PROVIDER_UNAVAILABLE:browser.cookies');
            const set = payload.set === undefined ? {} : payload.set;
            const remove = payload.delete === undefined ? [] : payload.delete;
            if (!set || typeof set !== 'object' || Array.isArray(set) || !Array.isArray(remove))
                throw new Error('FS_DYNAMIC_PROVIDER_DOCUMENT_INVALID:browser.cookies');
            const secure = globalThis.location?.protocol === 'https:' ? '; Secure' : '';
            for (const [name, rawValue] of Object.entries(set)) {
                if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name) || typeof rawValue !== 'string')
                    throw new Error(`FS_DYNAMIC_COOKIE_INVALID:${name}`);
                doc.cookie = `${name}=${encodeURIComponent(rawValue)}; Path=/; SameSite=Lax${secure}`;
            }
            for (const rawName of remove) {
                const name = String(rawName);
                if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name)) throw new Error(`FS_DYNAMIC_COOKIE_INVALID:${name}`);
                doc.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${secure}`;
            }
        };
        const writeDynamicProvider = (provider, value) => {
            const payload = parseProviderDocument(provider, value);
            if (provider === 'browser.localStorage') applyStorageProviderWrite(provider, globalThis.localStorage, payload);
            else if (provider === 'browser.sessionStorage') applyStorageProviderWrite(provider, globalThis.sessionStorage, payload);
            else if (provider === 'browser.cookies') applyCookieProviderWrite(payload);
            else throw new Error(`FS_DYNAMIC_PROVIDER_READONLY:${provider}`);
            const next = dynamicProviderContents()[provider];
            if (typeof next !== 'string' || next === 'unavailable\n') throw new Error(`FS_DYNAMIC_PROVIDER_REFRESH_FAILED:${provider}`);
            return next;
        };
        const write = (path, data = '', options = {}) => {
            const target = toPublicPath(path);
            const node = internalNodeNoFollow(target);
            if (!node) {
                if (options.create === false) throw new Error('ENOENT');
                assertCreateAllowed(target);
                return snapshot(createFile(target, data, { replace: options.replace !== false, mode: options.mode, uid: options.uid, gid: options.gid }), target, false, false);
            }
            assertPermission(target, 'write', node);
            if (node.kind === 'symlink') {
                const resolved = readNode(target);
                if (resolved) assertPermission(nodePath(resolved), 'write', resolved);
            }
            const provider = node.browserMeta?.provider;
            let value = data;
            if (provider) {
                try {
                    value = writeDynamicProvider(provider, data);
                } catch (error) {
                    node.browserMeta = {
                        ...(node.browserMeta || {}),
                        source: 'vfs-local-override',
                        originalProvider: provider,
                        provider: null,
                        dynamicOverride: true,
                        overrideReason: String(error?.message || error)
                    };
                    value = data;
                }
            }
            writeContent(node, value, target);
            persistFS();
            return snapshot(node, nodePath(node), false, false);
        };
        const append = (path, data = '') => {
            const target = toPublicPath(path);
            const existing = internalNodeNoFollow(target);
            if (!existing) {
                assertCreateAllowed(target);
                return snapshot(createFile(target, data, { replace: false }), target, false, false);
            }
            if (existing.kind !== 'file') throw new Error('EISDIR');
            assertPermission(target, 'write', existing);
            return write(target, `${fromBytes(contentOf(existing))}${fromBytes(toBytes(data))}`);
        };
        const create = (path, data = '', options = {}) => {
            const target = toPublicPath(path);
            const existing = readNodeNoFollow(target);
            if (!existing) {
                assertCreateAllowed(target);
                return snapshot(createFile(target, data, { replace: false, mode: options.mode, uid: options.uid, gid: options.gid }), target, false, false);
            }
            if (options.replace !== true) throw new Error('EEXIST');
            assertPermission(target, 'write', existing);
            const resolved = followNode(existing);
            if (!resolved) throw new Error('ENOENT');
            if (resolved.kind === 'dir') throw new Error('EISDIR');
            if (existing.kind === 'symlink' && (options.mode !== undefined || options.uid !== undefined || options.gid !== undefined))
                throw new Error('FS_METADATA_SYMLINK_UNSUPPORTED');
            const nextMode = options.mode === undefined ? resolved.mode : parseMode(options.mode, resolved.mode);
            const normalizeOwner = value => {
                const parsed = Number(value);
                if (!Number.isSafeInteger(parsed) || parsed < 0) throw new Error('EINVAL');
                return parsed;
            };
            const nextUid = options.uid === undefined ? resolved.uid : normalizeOwner(options.uid);
            const nextGid = options.gid === undefined ? resolved.gid : normalizeOwner(options.gid);
            const ownerChanges = nextUid !== resolved.uid || nextGid !== resolved.gid;
            const metadataChanges = nextMode !== resolved.mode || ownerChanges;
            if (metadataChanges) assertPermission(nodePath(resolved), 'metadata', resolved);
            writeContent(existing, data, target);
            if (metadataChanges) {
                resolved.mode = nextMode;
                resolved.uid = nextUid;
                resolved.gid = nextGid;
                resolved.modifiedAt = Date.now();
                persistFS();
                emitChange('metadata', nodePath(resolved), { node: resolved });
            }
            return snapshot(existing, target, false, false);
        };
        const mkdir = (path, options = {}) => {
            const target = toPublicPath(path);
            assertCreateAllowed(target);
            return snapshot(createDirectory(target, options), target, false, false);
        };
        const mkdirp = path => {
            const target = toPublicPath(path);
            const existing = readNodeNoFollow(target);
            if (existing) {
                if (existing.kind !== 'dir') throw new Error('ENOTDIR');
                assertPermission(target, 'list', existing);
            }
            else assertCreateAllowed(target);
            return snapshot(recursiveDirectory(target), target, false, false);
        };
        const remove = (path, options = {}) => {
            const target = toPublicPath(path);
            const node = readNodeNoFollow(target);
            if (!node) throw new Error('ENOENT');
            assertDeleteTreeAllowed(node);
            if (node.kind === 'file' && node.browserMeta?.provider) {
                const provider = node.browserMeta.provider;
                if (provider === 'browser.localStorage' || provider === 'browser.sessionStorage') {
                    const emptyDocument = JSON.stringify({ schema: 1, provider, entries: {}, replace: true });
                    writeDynamicProvider(provider, emptyDocument);
                } else if (provider === 'browser.cookies') {
                    let names = [];
                    try { names = Object.keys(JSON.parse(fromBytes(contentOf(node))).entries || {}); } catch { }
                    writeDynamicProvider(provider, JSON.stringify({ schema: 1, provider, set: {}, delete: names }));
                } else if (provider === 'browser.serviceWorkers') {
                    const serviceWorker = globalThis.navigator?.serviceWorker;
                    if (serviceWorker?.getRegistrations) void serviceWorker.getRegistrations().then(items => Promise.allSettled(items.map(item => item.unregister()))).catch(() => {});
                }
            }
            return removeNode(target, options);
        };
        const exists = path => {
            const target = toPublicPath(path);
            const node = readNode(target);
            if (!node) return false;
            try { assertTraversal(target, getAccessContext()); return true; }
            catch { return false; }
        };
        const existsExact = path => {
            const target = toPublicPath(path);
            const node = readNodeNoFollow(target);
            if (!node) return false;
            try { assertTraversal(target, getAccessContext()); return true; }
            catch { return false; }
        };
        const stat = (path, options = {}) => inspect(path, { follow: options?.follow === true });
        const chmod = (path, mode) => {
            const node = internalNodeNoFollow(path);
            if (!node) throw new Error('ENOENT');
            assertPermission(path, 'metadata', node);
            const nextMode = parseMode(mode, node.mode);
            const acl = aclEntries(node);
            if (acl.size) {
                acl.set('user::', (nextMode >> 6) & 7);
                if (acl.has('mask')) acl.set('mask', (nextMode >> 3) & 7);
                else if (acl.has('group::')) acl.set('group::', (nextMode >> 3) & 7);
                acl.set('other', nextMode & 7);
                node.acl = acl;
            }
            node.mode = nextMode;
            node.modifiedAt = Date.now();
            persistFS();
            emitChange('metadata', nodePath(node), { node });
            return snapshot(node, nodePath(node), false, false);
        };
        const chown = (path, uid = undefined, gid = undefined) => {
            const node = internalNodeNoFollow(path);
            if (!node) throw new Error('ENOENT');
            assertPermission(path, 'metadata', node);
            const normalizeId = value => {
                const parsed = Number(value);
                if (!Number.isSafeInteger(parsed) || parsed < 0)
                    throw new Error('EINVAL');
                return parsed;
            };
            if (uid !== undefined && uid !== null)
                node.uid = normalizeId(uid);
            if (gid !== undefined && gid !== null)
                node.gid = normalizeId(gid);
            node.modifiedAt = Date.now();
            persistFS();
            emitChange('metadata', nodePath(node), { node });
            return snapshot(node, nodePath(node), false, false);
        };
        const countTreeNodes = node => {
            if (!node) return 0;
            let count = 0;
            const stack = [node];
            const seen = new Set();
            while (stack.length) {
                const current = stack.pop();
                if (!current || seen.has(current)) throw new Error('FS_TREE_INVALID');
                seen.add(current);
                count++;
                if (current.kind === 'dir') for (const child of current.children.values()) stack.push(child);
            }
            return count;
        };
        const cloneTreeAsOwnedByCurrentUser = (source, name, parent, owner) => {
            const stamp = Date.now();
            let node;
            if (source.kind === 'dir') {
                node = makeDir(name, parent, source.mode, owner.uid, owner.gid);
                for (const child of source.children.values()) {
                    const cloned = cloneTreeAsOwnedByCurrentUser(child, child.name, node, owner);
                    if (node.children.has(cloned.name)) throw new Error('EEXIST');
                    node.children.set(cloned.name, cloned);
                }
            } else if (source.kind === 'file') {
                node = makeFile(name, parent, source.data instanceof Uint8Array ? new Uint8Array(source.data) : source.data, source.mode, owner.uid, owner.gid);
            } else if (source.kind === 'symlink') {
                node = makeSymlink(name, parent, source.target);
                node.mode = source.mode;
                node.uid = owner.uid;
                node.gid = owner.gid;
            } else if (source.kind === 'fifo') {
                node = makeFifo(name, parent);
                node.mode = source.mode;
                node.uid = owner.uid;
                node.gid = owner.gid;
                node.queue = Array.isArray(source.queue) ? source.queue.map(value => new Uint8Array(toBytes(value))) : [];
            } else throw new Error('EINVAL');
            node.createdAt = stamp;
            node.modifiedAt = stamp;
            node.accessedAt = stamp;
            return node;
        };
        const assertTreeCopyable = node => {
            const stack = [node];
            const seen = new Set();
            while (stack.length) {
                const current = stack.pop();
                if (!current || seen.has(current)) throw new Error('FS_TREE_INVALID');
                seen.add(current);
                if (current.kind === 'dir') {
                    assertPermission(nodePath(current), 'list', current);
                    for (const child of current.children.values()) stack.push(child);
                } else if (current.kind === 'file') {
                    assertPermission(nodePath(current), 'read', current);
                } else if (current.kind === 'symlink') {
                    const target = readNode(current.target, { followSymlinks: true });
                    if (target?.kind === 'dir') assertPermission(nodePath(target), 'list', target);
                    else if (target?.kind === 'file') assertPermission(nodePath(target), 'read', target);
                }
            }
            return true;
        };
        const validateCopyTarget = (sourceNode, targetPath, parentWillBeCreated = false) => {
            const target = normalizePath(targetPath);
            const existing = readNodeNoFollow(target);
            if (existing) assertPermission(target, existing.kind === 'dir' ? 'list' : 'write', existing);
            else if (!parentWillBeCreated) assertCreateAllowed(target);
            if (sourceNode.kind === 'dir') {
                for (const child of sourceNode.children.values())
                    validateCopyTarget(child, normalizePath(`${target}/${child.name}`), true);
            }
            return true;
        };
        const copy = (source, destination, options = {}) => {
            const sourceNode = internalNodeNoFollow(source);
            if (!sourceNode) throw new Error('ENOENT');
            const sourcePath = normalizePath(nodePath(sourceNode));
            assertTreeCopyable(sourceNode);
            assertPermission(sourcePath, 'copy', sourceNode);
            const dest = toPublicPath(destination);
            const targetNode = internalNodeNoFollow(dest);
            const target = normalizePath(targetNode?.kind === 'dir' ? `${dest}/${sourceNode.name}` : dest);
            if (target === sourcePath || (sourceNode.kind === 'dir' && target.startsWith(`${sourcePath}/`))) throw new Error('EINVAL');
            const { parentPath, name } = splitParent(target);
            const parent = readNodeNoFollow(parentPath);
            if (!parent || parent.kind !== 'dir') throw new Error('ENOENT');
            assertCreateAllowed(target);
            const collision = parent.children.get(name) || null;
            if (collision && options.replace !== true) throw new Error('EEXIST');
            if (collision) assertDeleteTreeAllowed(collision);
            const owner = currentOwner();
            const clone = cloneTreeAsOwnedByCurrentUser(sourceNode, name, parent, owner);
            const originalEstimate = persistence.nodeEstimate;
            const removedCount = collision ? countTreeNodes(collision) : 0;
            const clonedCount = countTreeNodes(clone);
            try {
                parent.children.set(name, clone);
                persistence.nodeEstimate = originalEstimate - removedCount + clonedCount;
                validateBudget();
                persistFS();
                emitChange('copy', target, { previousPath: sourcePath, node: clone });
                return snapshot(clone, target, false, false);
            } catch (error) {
                if (collision) parent.children.set(name, collision);
                else parent.children.delete(name);
                persistence.nodeEstimate = originalEstimate;
                throw error;
            }
        };
        const move = (source, destination, options = {}) => {
            const sourceNode = internalNodeNoFollow(source);
            if (!sourceNode || sourceNode === rootNode) throw new Error('ENOENT');
            const sourcePath = normalizePath(nodePath(sourceNode));
            assertPermission(sourcePath, 'move', sourceNode);
            assertDeleteTreeAllowed(sourceNode);
            const dest = toPublicPath(destination);
            const targetNode = internalNodeNoFollow(dest);
            const target = normalizePath(targetNode?.kind === 'dir' ? `${dest}/${sourceNode.name}` : dest);
            if (target === sourcePath || (sourceNode.kind === 'dir' && target.startsWith(`${sourcePath}/`))) throw new Error('EINVAL');
            const { parentPath, name } = splitParent(target);
            const targetParent = readNodeNoFollow(parentPath);
            if (!targetParent || targetParent.kind !== 'dir') throw new Error('ENOENT');
            if (sourceNode.kind === 'dir') {
                let cursor = targetParent;
                while (cursor) {
                    if (cursor === sourceNode) throw new Error('EINVAL');
                    cursor = cursor.parent;
                }
            }
            assertCreateAllowed(target);
            const collision = targetParent.children.get(name) || null;
            if (collision && options.replace !== true) throw new Error('EEXIST');
            if (collision) assertDeleteTreeAllowed(collision);
            const sourceParent = sourceNode.parent;
            const sourceName = sourceNode.name;
            if (!sourceParent || sourceParent.kind !== 'dir') throw new Error('FS_PARENT_INVALID');
            const originalEstimate = persistence.nodeEstimate;
            const removedCount = collision ? countTreeNodes(collision) : 0;
            try {
                sourceParent.children.delete(sourceName);
                sourceNode.parent = targetParent;
                sourceNode.name = name;
                targetParent.children.set(name, sourceNode);
                persistence.nodeEstimate = originalEstimate - removedCount;
                validateBudget();
                persistFS();
                emitChange('move', target, { previousPath: sourcePath, node: sourceNode });
                return snapshot(sourceNode, target, false, false);
            } catch (error) {
                targetParent.children.delete(name);
                sourceNode.parent = sourceParent;
                sourceNode.name = sourceName;
                sourceParent.children.set(sourceName, sourceNode);
                if (collision) targetParent.children.set(name, collision);
                persistence.nodeEstimate = originalEstimate;
                throw error;
            }
        };
        const link = (source, destination, symbolic = false) => {
            const sourceNode = symbolic ? null : internalNodeNoFollow(source);
            if (!symbolic && !sourceNode) throw new Error('ENOENT');
            if (sourceNode) assertPermission(nodePath(sourceNode), 'read', sourceNode);
            const targetPath = toPublicPath(destination);
            assertCreateAllowed(targetPath);
            if (existsExact(targetPath))
                throw new Error('EEXIST');
            const { parent, name } = ensureParent(targetPath);
            if (!parent || parent.kind !== 'dir' || !name)
                throw new Error('ENOENT');
            if (persistence.nodeEstimate + 1 > FS_MAX_NODES)
                throw new Error('FS_NODE_LIMIT');
            const rawTarget = typeof source === 'string' ? source : source?.path;
            if (symbolic) {
                const target = String(rawTarget ?? '').trim();
                if (!target)
                    throw new Error('EINVAL');
                const owner = currentOwner();
                const node = makeSymlink(name, parent, target);
                node.uid = owner.uid; node.gid = owner.gid;
                parent.children.set(name, node);
                persistence.nodeEstimate++;
                persistFS();
                emitChange('create', targetPath, { node });
                return snapshot(node, targetPath, false, false);
            }
            const node = cloneLinkNode(sourceNode, name, parent);
            parent.children.set(name, node);
            persistence.nodeEstimate++;
            persistFS();
            emitChange('create', targetPath, { node });
            return snapshot(node, targetPath, false, false);
        };
        const cloneLinkNode = (source, name, parent) => {
            const nowValue = Date.now();
            const owner = currentOwner();
            if (source.kind === 'file')
                return { ...makeFile(name, parent, source.data instanceof Uint8Array ? new Uint8Array(source.data) : source.data, source.mode, owner.uid, owner.gid, null), createdAt: nowValue, modifiedAt: nowValue, accessedAt: nowValue };
            if (source.kind === 'fifo')
                return { ...makeFifo(name, parent), mode: source.mode, uid: owner.uid, gid: owner.gid, queue: Array.isArray(source.queue) ? source.queue.map(value => String(value ?? '')) : [] };
            if (source.kind === 'symlink')
                return { ...makeSymlink(name, parent, source.target), mode: source.mode, uid: owner.uid, gid: owner.gid };
            throw new Error('EPERM');
        };
        const mkfifo = path => {
            const target = toPublicPath(path);
            assertCreateAllowed(target);
            if (existsExact(target))
                throw new Error('EEXIST');
            const { parent, name } = ensureParent(target);
            if (!parent || parent.kind !== 'dir' || !name)
                throw new Error('ENOENT');
            if (persistence.nodeEstimate + 1 > FS_MAX_NODES)
                throw new Error('FS_NODE_LIMIT');
            const owner = currentOwner();
            const node = makeFifo(name, parent);
            node.uid = owner.uid; node.gid = owner.gid;
            parent.children.set(name, node);
            persistence.nodeEstimate++;
            persistFS();
            emitChange('create', target, { node });
            return snapshot(node, target, false);
        };
        const getAttributes = input => {
            const target = toPublicPath(input);
            const node = internalNodeNoFollow(target);
            if (!node) return Object.freeze([]);
            assertPermission(target, node.kind === 'dir' ? 'list' : 'read', node);
            return Object.freeze(Array.from(node.attributes || []).sort());
        };
        const setAttributes = (path, expression) => {
            const node = internalNodeNoFollow(path);
            if (!node) throw new Error('ENOENT');
            assertPermission(path, 'metadata', node);
            const value = String(expression ?? '');
            const match = value.match(/^([+-])([a-zA-Z]+)$/);
            if (!match)
                throw new Error('EINVAL');
            const attrs = node.attributes instanceof Set ? node.attributes : new Set(node.attributes || []);
            for (const ch of match[2])
                match[1] === '+' ? attrs.add(ch) : attrs.delete(ch);
            node.attributes = attrs;
            node.modifiedAt = Date.now();
            persistFS();
            emitChange('metadata', nodePath(node), { node });
            return snapshot(node, nodePath(node), false, false);
        };
        const getAcl = input => {
            const target = toPublicPath(input);
            const node = internalNodeNoFollow(input);
            if (!node) return Object.freeze([]);
            assertPermission(target, 'metadata', node);
            return Object.freeze(Array.from(node.acl instanceof Map ? node.acl.entries() : Object.entries(node.acl || {})).map(([key, value]) => Object.freeze({ key, value })));
        };
        const setAcl = (path, key, permission) => {
            const node = internalNodeNoFollow(path);
            if (!node) throw new Error('ENOENT');
            assertPermission(path, 'metadata', node);
            const normalizedKey = String(key ?? '').trim();
            if (!/^(?:user::|group::|other|mask|user:\d+|group:\d+)$/.test(normalizedKey)) throw new Error('FS_ACL_ENTRY_INVALID');
            const named = /^(?:user|group):(\d+)$/.exec(normalizedKey);
            if (named && (!Number.isSafeInteger(Number(named[1])) || Number(named[1]) < 0)) throw new Error('FS_ACL_ENTRY_INVALID');
            const rawPermission = String(permission ?? '');
            const bits = permissionBits(permission);
            if (!/^[r-][w-][x-]$/.test(rawPermission) && !/^[0-7]$/.test(rawPermission)) throw new Error('FS_ACL_PERMISSION_INVALID');
            const acl = node.acl instanceof Map ? new Map(node.acl) : new Map(Object.entries(node.acl || {}));
            acl.set(normalizedKey, bits);
            syncAclMode(node, acl, normalizedKey);
            node.acl = acl;
            node.modifiedAt = Date.now();
            persistFS();
            emitChange('metadata', nodePath(node), { node });
            return snapshot(node, nodePath(node), false, false);
        };
        const isEmpty = input => {
            const target = toPublicPath(input);
            const node = internalNodeNoFollow(target);
            if (!node) throw new Error('ENOENT');
            assertPermission(target, node.kind === 'dir' ? 'list' : 'read', node);
            return node.kind === 'dir' ? list(target).length === 0 : recursiveSize(node) === 0;
        };
        const access = (input, action = undefined) => {
            const target = toPublicPath(input);
            const node = internalNodeNoFollow(target);
            if (!node) return action === undefined ? null : false;
            const details = accessFor(target, node);
            if (action === undefined) return details;
            const operation = String(action);
            if (!Object.hasOwn(details.permissions, operation))
                throw new TypeError(`FS_ACCESS_ACTION_INVALID:${operation}`);
            return details.permissions[operation] === true;
        };
        const touch = (paths, options = {}) => {
            const items = Array.isArray(paths) ? paths : [paths];
            const plan = items.map(path => {
                const target = toPublicPath(path);
                const node = internalNodeNoFollow(target);
                if (!node) {
                    if (options.create === false) throw new Error('ENOENT');
                    assertCreateAllowed(target);
                }
                else assertPermission(target, 'metadata', node);
                return { target, node };
            });
            for (const item of plan) {
                if (!item.node) createFile(item.target, '', { replace: false });
                else {
                    const time = Date.now();
                    item.node.accessedAt = time;
                    item.node.modifiedAt = time;
                    emitChange('metadata', item.target, { node: item.node });
                }
            }
            persistFS();
            return Object.freeze(items.map(path => snapshot(internalNodeNoFollow(path), toPublicPath(path), false, false)));
        };
        const walk = start => {
            const rootPath = toPublicPath(start);
            const root = internalNode(start);
            if (!root) return Object.freeze([]);
            assertPermission(rootPath, root.kind === 'dir' ? 'list' : 'read', root);
            const out = [];
            const visit = (node, path) => {
                try { assertPermission(path, node.kind === 'dir' ? 'list' : 'read', node); }
                catch { return; }
                out.push({ node: snapshot(node, path, false, false), path });
                if (node.kind === 'dir') for (const child of node.children.values()) visit(child, path === '/' ? `/${child.name}` : `${path}/${child.name}`);
            };
            visit(root, rootPath);
            return Object.freeze(out.map(item => Object.freeze(item)));
        };
        const calculateTreeStats = () => {
            if (treeStatsCache) return treeStatsCache;
            let nodes = 0;
            let bytes = 0;
            const stack = [rootNode];
            const seen = new Set();
            while (stack.length) {
                const node = stack.pop();
                if (!node || seen.has(node)) continue;
                seen.add(node);
                nodes += 1;
                if (node.kind === 'dir' && node.children instanceof Map) {
                    for (const child of node.children.values()) stack.push(child);
                } else {
                    bytes += Number(node.size) || 0;
                }
            }
            treeStatsCache = Object.freeze({ nodes, bytes });
            return treeStatsCache;
        };
        const systemStats = () => {
            const { nodes, bytes } = calculateTreeStats();
            return Object.freeze({
                available: true, nodes, bytes, schema: FS_SCHEMA, key: FS_KEY, version: VERSION,
                limits: Object.freeze({ maxNodes: FS_MAX_NODES, maxFileBytes: FS_MAX_FILE_BYTES, maxTotalBytes: FS_MAX_TOTAL_BYTES }),
                persistence: Object.freeze({
                    localStorage: canAccessGlobal('localStorage'),
                    indexedDB: Boolean(globalThis.indexedDB && typeof globalThis.indexedDB.open === 'function'),
                    database: FS_DB_NAME, snapshotKey: FS_KEY,
                    hydrated: persistence.idbHydrated, dirty: persistence.dirty, batching: persistence.batchDepth,
                    localWrites: persistence.localWrites, idbWrites: persistence.idbWrites,
                    lastSnapshotBytes: persistence.lastSnapshotBytes
                }),
                modifiedAt: Number(rootNode.modifiedAt) || null,
                browser: browserCapabilities()
            });
        };
        const createArchive = inputs => {
            const records = [];
            for (const input of inputs || []) {
                const node = internalNodeNoFollow(input);
                if (!node)
                    throw new Error('ENOENT');
                assertTreeCopyable(node);
                collectTar(node, toPublicPath(typeof input === 'string' ? input : input.path), records);
            }
            return buildTar(records);
        };
        const listArchive = input => {
            if (input instanceof Uint8Array || input instanceof ArrayBuffer)
                return parseTar(input);
            const bytes = readBytes(input);
            return parseTar(bytes || new Uint8Array());
        };
        const extractArchive = (input, options = {}) => {
            const records = listArchive(input);
            const base = normalizePath(options.destination || '/');
            if (!readNodeNoFollow(base)) assertCreateAllowed(base);
            if (!readNodeNoFollow(base) || readNodeNoFollow(base).kind !== 'dir')
                recursiveDirectory(base);
            const resolveArchiveMember = name => {
                const raw = String(name || '').replace(/\\/g, '/').replace(/^\/+/, '');
                if (!raw)
                    throw new Error('EINVAL');
                const pieces = raw.split('/').filter(Boolean);
                if (pieces.some(piece => piece === '..'))
                    throw new Error('EINVAL');
                const path = normalizePath(`${base}/${pieces.join('/')}`);
                const basePrefix = base === '/' ? '/' : `${base}/`;
                if (path !== base && !path.startsWith(basePrefix))
                    throw new Error('EINVAL');
                return path;
            };
            for (const rec of records) {
                const path = resolveArchiveMember(rec.name);
                const existing = readNodeNoFollow(path);
                if (rec.type === '5') {
                    if (!existing) assertCreateAllowed(path);
                    else if (existing.kind !== 'dir') throw new Error('ENOTDIR');
                }
                else if (existing) assertPermission(path, 'write', existing);
                else assertCreateAllowed(path);
            }
            for (const rec of records) {
                const path = resolveArchiveMember(rec.name);
                if (rec.type === '5') {
                    recursiveDirectory(path);
                }
                else {
                    const parent = splitParent(path).parentPath;
                    recursiveDirectory(parent);
                    if (rec.type === '2') {
                        replaceSpecialNode(path, makeSymlink('', null, String(rec.linkname || '')));
                    }
                    else if (rec.type === '6') {
                        replaceSpecialNode(path, makeFifo('', null));
                    }
                    else if (rec.type === '1') {
                        const target = normalizePath(`${base}/${String(rec.linkname || '')}`);
                        const linked = readNodeNoFollow(target);
                        if (!linked || linked.kind !== 'file')
                            throw new Error('ENOENT');
                        createFile(path, linked.data, { replace: true, mode: linked.mode, uid: linked.uid, gid: linked.gid });
                    }
                    else if (rec.type === '0' || rec.type === '\0') {
                        createFile(path, rec.data, { replace: true });
                    }
                    else {
                        throw new Error(`EOPNOTSUPP:${rec.type}`);
                    }
                }
            }
            persistFS();
            return records.length;
        };
        let lifecyclePhase = 'created';
        const lifecycleListeners = new Map();
        const lifecycleEmit = (event, payload = {}) => {
            const handlers = lifecycleListeners.get(event) || [];
            for (const handler of handlers) {
                try {
                    handler({ event, phase: lifecyclePhase, ...payload });
                }
                catch { }
            }
        };
        const lifecycleSet = phase => {
            lifecyclePhase = phase;
            lifecycleEmit(phase);
            return phase;
        };
        const lifecycle = Object.freeze({
            state: () => lifecyclePhase,
            ready: () => lifecyclePhase === 'ready',
            on: (event, handler) => {
                if (typeof handler !== 'function')
                    throw new TypeError('handler must be a function');
                const handlers = lifecycleListeners.get(event) || new Set();
                handlers.add(handler);
                lifecycleListeners.set(event, handlers);
                return () => handlers.delete(handler);
            },
            start: () => {
                if (lifecyclePhase === 'destroyed')
                    throw new Error('FS_DESTROYED');
                if (lifecyclePhase === 'starting' || (lifecyclePhase === 'ready' && rootNode.children.size))
                    return persistence.ready;
                lifecycleSet('starting');
                const initializeWithManifest = manifest => {
                    applyManifest(manifest);
                    const hydration = initializeFS();
                    const ready = Promise.resolve(hydration).then(() => {
                        lifecycleSet('ready');
                        return true;
                    }, error => {
                        lifecycleSet('failed');
                        throw error;
                    });
                    persistence.ready = ready;
                    return ready;
                };
                if (compiledFSManifest) {
                    try {
                        return initializeWithManifest(compiledFSManifest);
                    }
                    catch (error) {
                        lifecycleSet('failed');
                        persistence.ready = Promise.reject(error);
                        return persistence.ready;
                    }
                }
                const startup = loadFSManifest().then(initializeWithManifest).catch(error => {
                    lifecycleSet('failed');
                    throw error;
                });
                persistence.ready = startup;
                return startup;
            },
            stop: () => {
                if (lifecyclePhase === 'stopped' || lifecyclePhase === 'destroyed')
                    return lifecyclePhase;
                persistFS({ immediate: true });
                lifecycleSet('stopped');
                return lifecyclePhase;
            },
            reset: () => {
                if (lifecyclePhase === 'destroyed')
                    throw new Error('FS_DESTROYED');
                lifecycleSet('starting');
                reset();
                initializeFS();
                lifecycleSet('ready');
                lifecycleEmit('reset');
                return lifecyclePhase;
            },
            destroy: () => {
                if (lifecyclePhase === 'destroyed')
                    return lifecyclePhase;
                lifecycleSet('destroyed');
                lifecycleListeners.clear();
                for (const watcher of Array.from(changeWatchers)) watcher.active = false;
                changeWatchers.clear();
                return lifecyclePhase;
            }
        });
        const initializeFS = () => withChangesSuppressed(() => {
            let originWasErased = false;
            try {
                originWasErased = globalThis.__MUNITOS_ORIGIN_STORAGE_ERASED__ === true || globalThis.localStorage?.getItem(ERASED_STORAGE_KEY) === '1';
                if (originWasErased) {
                                                                                             
                                                                                             
                                                                                           
                    globalThis.localStorage?.removeItem(FS_KEY);
                    rootNode.children.clear();
                    rootNode.size = 0;
                    persistence.nodeEstimate = 1;
                    persistence.localLoaded = false;
                                                                                           
                                                                                              
                                                                                             
                    persistence.idbHydrated = true;
                    state.mounts?.clear?.();
                }
            } catch { }
            ensureDefaultRuntimeDevices();
            if (rootNode.children.size) {
                beginBatch();
                try {
                    repairFS();
                    applyManifestMetadata();
                    applyManifestFileMetadata();
                    ensureBrowserRoots();
                    refreshRuntimeFiles();
                }
                finally {
                    void endBatch({ flush: false });
                }
                return persistence.localLoaded ? Promise.resolve(true) : hydrateFromIndexedDB();
            }
            if (!loadFS()) {
                beginBatch();
                try {
                    REQUIRED_PATHS.forEach(recursiveDirectory);
                    applyManifestMetadata();
                    for (const file of DEFAULT_MANIFEST_FILES) {
                        const node = createFile(file.path, file.content, { mode: file.mode ?? 0o644, uid: file.uid, gid: file.gid }, { systemManaged: true });
                        node.attributes = new Set(file.attributes || []);
                    node.id = String(file.id || node.id || makeNodeId()); node.url = String(file.url || nodePath(node));
                    node.immutable = file.immutable === true; node.secret = file.secret === true;
                    node.browserMeta = { source: 'vfs.json', contentType: file.contentType, provider: file.provider || null, encoding: file.contentEncoding || null };
                    node.origin = file.origin || 'system'; node.protected = file.protected !== false;
                    if (file.contentExpression) node.manifestContentExpression = file.contentExpression;
                    if (file.manifestNameExpression) node.manifestNameExpression = file.manifestNameExpression;
                    }
                    applyManifestMetadata();
                    applyManifestFileMetadata();
                    if (legacyShadowContent) applyLegacyShadowContent();
                    if (pendingUserSnapshot) {
                        mergeUserDataSnapshot(pendingUserSnapshot);
                        pendingUserSnapshot = null;
                    }
                    ensureDefaultSpecialNodes();
                    ensureBrowserRoots();
                    refreshRuntimeFiles();
                    persistence.dirty = true;
                }
                finally {
                    void endBatch({ flush: false });
                }
                const hydration = originWasErased ? Promise.resolve(true) : hydrateFromIndexedDB();
                schedulePersistence(300);
                return Promise.resolve(hydration).then(result => {
                    if (originWasErased) {
                        try { globalThis.localStorage?.removeItem(ERASED_STORAGE_KEY); } catch { }
                        try { delete globalThis.__MUNITOS_ORIGIN_STORAGE_ERASED__; } catch { }
                    }
                    return result;
                });
            }
            beginBatch();
            try {
                repairFS();
                ensureBrowserRoots();
                refreshRuntimeFiles();
            }
            finally {
                void endBatch({ flush: false });
            }
            return hydrateFromIndexedDB();
        });
        const reset = (options = {}) => {
            persistence.dirty = false;
            if (persistence.writeTimer) {
                try {
                    typeof persistence.writeTimer === 'function' ? persistence.writeTimer() : clearTimeout(persistence.writeTimer);
                }
                catch { }
                persistence.writeTimer = null;
            }
            try {
                globalThis.localStorage?.removeItem(FS_KEY);
            }
            catch { }
            if (options.eraseOriginStorage !== true) {
                try { openVfsDb().then(db => { if (!db) return; const tx = db.transaction(FS_DB_STORE, 'readwrite'); tx.objectStore(FS_DB_STORE).delete('current'); tx.oncomplete = tx.onerror = tx.onabort = () => db.close(); }).catch(() => {}); }
                catch { }
            }
            rootNode.children.clear();
            rootNode.size = 0;
            rootNode.modifiedAt = now();
            persistence.nodeEstimate = 1;
            legacyShadowContent = null;
            pendingUserSnapshot = null;
            persistence.localLoaded = false;
            persistence.idbHydrated = false;
            if (state.mounts instanceof Map)
                state.mounts.clear();
            if (Array.isArray(state.blockDevices))
                state.blockDevices.length = 0;
            if (Array.isArray(state.usbDevices))
                state.usbDevices.length = 0;
            if (Array.isArray(state.namespaces))
                state.namespaces.length = 0;
            emitChange('reset', '/');
            return true;
        };
        return Object.freeze({
            system: Object.freeze({
                managedFiles: SYSTEM_MANAGED_FILE_PATHS,
                bindAccessContextProvider,
                readManagedFile: readManagedSystemFile,
                updateManagedFile: updateManagedSystemFile
            }),
            api: Object.freeze({
                version: VERSION,
                schema: FS_SCHEMA,
                initialize: lifecycle.start,
                reset,
                persist: persistFS,
                snapshot: () => serializeSnapshot(),
                restoreSnapshot: async input => {
                    const raw = typeof input === 'string' ? input : JSON.stringify(input);
                    if (typeof raw !== 'string' || raw.length > FS_MAX_TOTAL_BYTES * 2) throw new Error('FS_SNAPSHOT_SIZE_INVALID');
                    const data = JSON.parse(raw);
                    if (Number(data?.schema) !== FS_SCHEMA || !data.root) throw new Error('FS_SNAPSHOT_INVALID');
                    if (!mergeUserDataSnapshot(data)) throw new Error('FS_SNAPSHOT_INVALID');
                    validateBudget(); persistFS({ immediate: true }); emitChange('restore', '/'); return true;
                },
                dispose: () => { if (persistence.writeTimer) clearTimeout(persistence.writeTimer); persistence.writeTimer = null; if (persistence.db) { try { persistence.db.close(); } catch {} } return lifecycle.stop(); },
                resolve: resolvePath,
                normalize: normalizePath,
                inspect,
                stat,
                exists,
                existsExact,
                canCreateAt: input => {
                    const target = normalizePath(input);
                    const parent = readNodeNoFollow(target);
                    return Boolean(parent && parent.kind === 'dir');
                },
                read: readBytes,
                write,
                append,
                create,
                watch,
                access,
                mkdir,
                mkdirp,
                remove,
                copy,
                move,
                chmod,
                chown,
                link,
                mkfifo,
                getAttributes,
                setAttributes,
                getAcl,
                setAcl,
                isEmpty,
                touch,
                list,
                walk,
                content: input => { const target = toPublicPath(input); const node = internalNode(input); if (!node) return null; assertPermission(target, node.kind === 'dir' ? 'list' : 'read', node); return contentOf(node); },
                text: input => { const target = toPublicPath(input); const node = internalNode(input); if (!node) return null; assertPermission(target, node.kind === 'dir' ? 'list' : 'read', node); return fromBytes(contentOf(node)); },
                lines: input => { const target = toPublicPath(input); const node = internalNode(input); if (!node) return []; assertPermission(target, node.kind === 'dir' ? 'list' : 'read', node); return textLines(node); },
                size: input => { const target = toPublicPath(input); const node = internalNode(input); if (!node) return 0; assertPermission(target, node.kind === 'dir' ? 'list' : 'read', node); return recursiveSize(node); },
                modeString: input => { const target = toPublicPath(input); const node = internalNodeNoFollow(target); if (!node) return ''; assertTraversal(target, getAccessContext()); return modeString(node); },
                humanSize,
                parseDuration,
                sleep,
                md5,
                crc32,
                bytes: toBytes,
                fromBytes,
                byteLength,
                archive: Object.freeze({ create: createArchive, list: listArchive, extract: extractArchive }),
                integrity: checkIntegrity,
                stats: systemStats,
                browser,
                runtime: Object.freeze({ refreshFiles: refreshRuntimeFiles }),
                ready: () => persistence.ready,
                lifecycle,
                getVariable,
                setVariable
            }),
            initialize: lifecycle.start,
            reset,
            integrity: checkIntegrity,
            stats: systemStats,
            lifecycle,
            FS_KEY,
            FS_SCHEMA,
            ready: () => persistence.ready,
            browser,
            runtime: Object.freeze({ refreshFiles: refreshRuntimeFiles })
        });
    };
    let activeInstance = null;
    const initializeEngine = options => {
        const config = options && typeof options === 'object' ? options : {};
        if (activeInstance) throw new Error('FS_ALREADY_INITIALIZED');
        const instance = createFS(config.state || {});
        activeInstance = instance;
        if (typeof config.accessContextProvider === 'function') instance.system.bindAccessContextProvider(config.accessContextProvider);
        const startup = instance.lifecycle.start();
        if (startup && typeof startup.catch === 'function') startup.catch(() => {});
        const internalHandle = Object.freeze({ api: instance.api, system: instance.system, ready: () => instance.ready() });
        Object.defineProperty(globalThis, Symbol.for('MUNITOS.fs.internal'), { value: internalHandle, writable: false, configurable: true, enumerable: false });
        return Object.freeze({ ready: () => startup, status: () => instance.lifecycle.state() });
    };
    const engine = () => {
        if (!activeInstance) throw new Error('FS_NOT_INITIALIZED');
        return activeInstance.api;
    };
    const initialize = options => initializeEngine(options);
    const normalizePath = path => engine().normalize(path);
    const resolve = (path, options = {}) => engine().resolve(path, options);
    const read = path => engine().text(path);
    const write = (path, content, options = {}) => engine().write(path, content, options);
    const append = (path, content, options = {}) => engine().append(path, content, options);
    const createFile = (path, content = '', options = {}) => engine().create(path, content, options);
    const createDirectory = (path, options = {}) => engine().mkdir(path, options);
    const copy = (source, destination, options = {}) => engine().copy(source, destination, options);
    const move = (source, destination, options = {}) => engine().move(source, destination, options);
    const rename = (path, nextName) => {
        const source = normalizePath(path);
        const name = String(nextName ?? '').normalize('NFC');
        if (!name || name === '.' || name === '..' || /[\/\0]/.test(name) || name.length > 255 || /[\x00-\x1f\x7f]/.test(name)) throw new TypeError('FS_NAME_INVALID');
        const parent = source.slice(0, source.lastIndexOf('/')) || '/';
        return move(source, `${parent === '/' ? '' : parent}/${name}` || '/');
    };
    const remove = (path, options = {}) => engine().remove(path, options);
    const list = (path = '/', options = {}) => engine().list(path, options);
    const stat = (path, options = {}) => {
        const value = engine().stat(path, options);
        if (!value) return null;
        return Object.freeze({ ...value, mode: value.mode, modeString: engine().modeString(path) });
    };
    const exists = path => engine().exists(path);
    const search = (query, options = {}) => {
        const needle = String(query ?? '').normalize('NFC').trim().toLocaleLowerCase();
        if (!needle) throw new TypeError('FS_SEARCH_QUERY_REQUIRED');
        if (needle.length > 256) throw new RangeError('FS_SEARCH_QUERY_TOO_LONG');
        const rootPath = normalizePath(options.path || '/');
        const maxResults = Math.max(1, Math.min(1000, Number(options.limit) || 200));
        const matches = [];
        for (const entry of engine().walk(rootPath)) {
            if (matches.length >= maxResults) break;
            if (String(entry.name || '').normalize('NFC').toLocaleLowerCase().includes(needle) || String(entry.path || '').normalize('NFC').toLocaleLowerCase().includes(needle)) matches.push(entry);
        }
        return Object.freeze(matches);
    };
    const watch = (...args) => engine().watch(...args);
    const stats = () => engine().stats();
    const snapshot = () => engine().snapshot();
    const restoreSnapshot = input => engine().restoreSnapshot(input);
    const dispose = () => {
        const instance = activeInstance;
        if (!instance) return false;
        const result = instance.api.dispose();
        activeInstance = null;
        try { delete globalThis[Symbol.for('MUNITOS.fs.internal')]; } catch { }
        return result;
    };
    const publicSurface = { initialize, normalizePath, resolve, read, write, append, createFile, createDirectory, copy, move, rename, remove, list, stat, exists, search, watch, stats, snapshot, restoreSnapshot, dispose };
    const publicApi = Object.freeze(publicSurface);
    Object.defineProperty(globalThis, 'MUNITOSFileSystemAPI', { value: publicApi, configurable: false, writable: false, enumerable: true });
})();
