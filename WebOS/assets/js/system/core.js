(() => {
    'use strict';
    const FILE_VERSION = '2.9.1';
    const SYSTEM_CONFIG = globalThis.MUNITOSConfig;
    if (!SYSTEM_CONFIG || String(SYSTEM_CONFIG.version) !== '2.9.1') throw new Error('MUNITOS_CONFIG_UNAVAILABLE');
    const SYSTEM_RUNTIME_STORAGE_KEY = 'munitos.core.runtime.v1';
    let coreInitializationPromise = null;
    let coreLifecycleState = 'idle';
    let coreInitializationCount = 0;
    const nav = globalThis.navigator || {};
    const coreState = {
        mode: 'user',
        session: { authenticated: false, username: '', loginUsername: '', loginAt: 0, tty: 'pts/0' },
        previousDirectory: '/home/munitos',
        host: String(SYSTEM_CONFIG.system?.hostname || 'MUNITOS'),
        user: String(SYSTEM_CONFIG.core?.defaultUser || 'munitos'),
        cwd: '/home/munitos',
        language: String(nav.language || 'en-US'),
        history: [],
        historyFallback: [],
        variables: new Map(),
        exported: new Set(),
        readonly: new Set(),
        positional: [],
        umask: '0022',
        shellOptions: new Map(),
        users: new Map(),
        groups: new Map(),
        jobs: new Map(),
        nextJobId: 1,
        nextPid: 2000,
        processes: new Map(),
        sessions: new Map(),
        mounts: new Map(),
        blockDevices: [],
        usbDevices: [],
        namespaces: [],
        tty: { echo: true, canonical: true, signal: true, columns: 80, rows: 24, opost: true },
        security: { uid: 1000, euid: 1000, gid: 1000, egid: 1000, supplementaryGroups: [1000], capabilities: [], noNewPrivs: false },
        lastExitCode: 0,
        clock: { user: 0, system: 0, childUser: 0, childSystem: 0 },
        historyIndex: -1,
        executionGeneration: 0,
        executionSequence: 0,
        latestForegroundOperationId: null,
        latestForegroundSequence: 0,
        lastExitCodeSequence: 0,
        draft: '',
        commands: new Map(),
        aliases: new Map(),
        executionStack: [],
        completionRules: new Map(),
        terminalKeymap: new Map([
            ['ENTER', 'submit'], ['TAB', 'autocomplete'], ['ARROWUP', 'history-previous'],
            ['ARROWDOWN', 'history-next'], ['ESCAPE', 'cancel'], ['CTRL+L', 'clear'], ['CTRL+C', 'cancel']
        ]),
        managedTraps: new Map(),
        transcript: [],
        persistenceKey: 'munitos-terminal-ui:v1',
        installedPackages: new Set(),
        pkgModules: new Map(),
        pkgRegistry: new Map(),
        pkgCache: new Map(),
        activeFlow: null,
        activeFlowOperationId: null,
        identityStack: [],
        packageLifecycle: null,
        shell: 'MUNITOS Web Shell',
        terminal: 'MUNITOS Web Terminal',
        os: 'MUNITOS WebOS',
        kernel: `MUNITOS-Managed-Runtime ${FILE_VERSION}`,
        memory: { totalMB: Number(nav.deviceMemory) ? Number(nav.deviceMemory) * 1024 : null, display: Number(nav.deviceMemory) ? `${nav.deviceMemory} GB (device estimate)` : 'Unknown' },
        cpu: { architecture: 'Unknown', vendor: 'Unknown', model: 'Unknown', cpuCount: nav.hardwareConcurrency || null, coresPerSocket: nav.hardwareConcurrency || null, threadsPerCore: null, minMHz: null, maxMHz: null, flags: [], display: 'Unknown' },
        gpu: 'Unknown',
        resolution: 'Unknown',
        packages: '0 Installed Packages',
        uptime: '00:00:00',
        bootAt: Date.now(),
        startedAt: Date.now(),
        cores: nav.hardwareConcurrency || '?',
        resizeRaf: 0
    };
    const state = coreState;
    try {
        const savedRuntime = JSON.parse(globalThis.localStorage?.getItem(SYSTEM_RUNTIME_STORAGE_KEY) || 'null');
        if (savedRuntime && typeof savedRuntime.hostname === 'string' && /^[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?$/.test(savedRuntime.hostname)) state.host = savedRuntime.hostname;
    } catch { }
    const FS = globalThis.MUNITOSFileSystemAPI;
    if (!FS || typeof FS.initialize !== 'function') throw new Error('MUNITOS_FS_API_UNAVAILABLE');
    FS.initialize({ state });
    const fsInstance = globalThis[Symbol.for('MUNITOS.fs.internal')];
    if (!fsInstance?.api || typeof fsInstance.system?.bindAccessContextProvider !== 'function') throw new Error('FS_IDENTITY_PROVIDER_UNAVAILABLE');
    const fs = fsInstance.api;
    const fsSystem = fsInstance.system;
    fsInstance.system.bindAccessContextProvider(() => ({
        uid: Number(state.security?.uid ?? 1000), euid: Number(state.security?.euid ?? state.security?.uid ?? 1000),
        gid: Number(state.security?.gid ?? 1000), egid: Number(state.security?.egid ?? state.security?.gid ?? 1000),
        groups: Array.isArray(state.security?.supplementaryGroups) ? state.security.supplementaryGroups : [],
        username: String(state.user || '')
    }));
    let uiBridge = null;
    const setUIBridge = bridge => {
        uiBridge = bridge && typeof bridge === 'object' ? bridge : null;
        if (uiBridge) notifyIdentityUI();
        return Boolean(uiBridge);
    };
    const uiCall = (name, ...args) => typeof uiBridge?.[name] === 'function' ? uiBridge[name](...args) : undefined;
    const appendTranscript = entries => uiCall('appendTranscript', entries);
    const clearTranscript = () => uiCall('clearTranscript');
    const syncLiveEntries = () => uiCall('syncLiveEntries');
    const updatePrompt = () => uiCall('updatePrompt');
    const updateCaret = () => uiCall('updateCaret');
    const scrollToBottom = () => uiCall('scrollToBottom');
    const focusInput = () => uiCall('focusInput');
    const normalizeInput = value => uiCall('normalizeUserInput', value) ?? String(value ?? '');
    let operationCounter = 0;
    let eventsBound = false;
    let gpuDetected = false;
    let gpuCached = 'Unknown';
    let gpuCanvas = null;
    let gpuContext = null;
    let cachedCaretH = '';
    const operationRegistry = new Map();
    const flowRegistry = new Map();
    const createOperationId = () => `op-${Date.now()}-${++operationCounter}`;
    const createOperation = (command, options = {}) => {
        const id = createOperationId();
        const background = options.background === true;
        const sequence = ++state.executionSequence;
        if (!background) {
            for (const previous of operationRegistry.values()) {
                if (!previous.finished && !previous.cancelled && !previous.background && previous.id !== id)
                    previous.supersede();
            }
            state.latestForegroundOperationId = id;
            state.latestForegroundSequence = sequence;
        }
        const operation = {
            id,
            command,
            status: 'CREATED',
            createdAt: Date.now(),
            controller: new AbortController(),
            timers: new Set(),
            readers: new Set(),
            output: [],
            error: null,
            cancelled: false,
            superseded: false,
            finished: false,
            flowSession: null,
            pendingChain: null,
            commandPending: false,
            retryCount: 0,
            block: null,
            outputSeq: 0,
            generation: state.executionGeneration,
            sequence,
            background,
            jobId: options.jobId ?? null,
            append(entries) {
                if (!this.canEmitOutput() || !Array.isArray(entries) || !entries.length)
                    return;
                const validEntries = entries.filter(entry => entry && typeof entry === 'object').map(entry => {
                    this.outputSeq++;
                    return {
                        ...entry,
                        operationId: this.id,
                        sequence: this.outputSeq
                    };
                });
                if (!validEntries.length)
                    return;
                this.output.push(...validEntries);
                if (this.block) {
                    this.block.entries.push(...validEntries);
                    uiCall('appendOperationEntries', this.block, validEntries);
                    return;
                }
                appendTranscript(validEntries);
            },
            isLatestForeground() {
                return !this.background && !this.superseded && this.sequence === state.latestForegroundSequence && state.latestForegroundOperationId === this.id && this.generation === state.executionGeneration;
            },
            canEmitOutput() {
                return !this.finished && !this.cancelled && !this.superseded && this.generation === state.executionGeneration;
            },
            isActive() {
                return this.canEmitOutput();
            },
            isExecutionLive() {
                return !this.finished && !this.cancelled && this.generation === state.executionGeneration;
            },
            isSuperseded() {
                return this.superseded === true;
            },
            setStatus(status) {
                if (!this.finished)
                    this.status = status;
            },
            commitExitCode(code) {
                const normalized = Number.isInteger(code) ? code : 0;
                if (this.isLatestForeground()) {
                    state.lastExitCode = normalized;
                    state.lastExitCodeSequence = this.sequence;
                }
                return normalized;
            },
            clearResources() {
                for (const timer of this.timers) {
                    clearTimeout(timer);
                    clearInterval(timer);
                }
                this.timers.clear();
                for (const reader of this.readers) {
                    try {
                        reader.cancel();
                    }
                    catch { }
                }
                this.readers.clear();
            },
            supersede() {
                if (this.finished || this.cancelled || this.superseded)
                    return;
                this.superseded = true;
                if (this.flowSession && state.activeFlowOperationId === this.id)
                    clearActiveFlow();
                this.flowSession = null;
                try {
                    this.controller?.abort();
                }
                catch { }
                this.clearResources();
                this.setStatus('SUPERSEDED');
            },
            finish(status = 'COMPLETED') {
                if (this.finished)
                    return;
                this.status = this.superseded && status === 'COMPLETED' ? 'SUPERSEDED' : status;
                this.finished = true;
                try {
                    this.controller?.abort();
                }
                catch { }
                this.clearResources();
                this.controller = null;
                if (this.flowSession && state.activeFlowOperationId === this.id)
                    clearActiveFlow();
                this.flowSession = null;
                operationRegistry.delete(this.id);
                if (state.latestForegroundOperationId === this.id && status !== 'COMPLETED')
                    state.latestForegroundOperationId = null;
            },
            cancel() {
                if (this.finished)
                    return;
                this.cancelled = true;
                const activeFlow = this.flowSession;
                if (activeFlow && typeof activeFlow.cancel === 'function') {
                    try {
                        void activeFlow.cancel();
                    }
                    catch { }
                }
                try {
                    this.controller?.abort();
                }
                catch { }
                this.flowSession = null;
                this.clearResources();
                this.finish('CANCELLED');
            },
            fail(err) {
                if (this.finished)
                    return;
                this.error = err;
                this.finish('FAILED');
            },
            startRetry() {
                if (this.finished)
                    return;
                this.retryCount++;
                this.setStatus('RETRYING');
            }
        };
        operationRegistry.set(id, operation);
        return operation;
    };
    const createEntryRecord = entry => ({ type: 'entry', entry });
    const createOperationContext = operation => {
        const registerTimer = (fn, ms) => {
            if (!operation.isActive())
                return 0;
            const id = setTimeout(() => {
                operation.timers.delete(id);
                if (!operation.isActive())
                    return;
                try {
                    fn();
                }
                catch { }
            }, ms);
            operation.timers.add(id);
            return id;
        };
        const registerInterval = (fn, ms) => {
            if (!operation.isActive())
                return 0;
            const id = setInterval(() => {
                if (!operation.isActive()) {
                    clearInterval(id);
                    operation.timers.delete(id);
                    return;
                }
                try {
                    fn();
                }
                catch { }
            }, ms);
            operation.timers.add(id);
            return id;
        };
        const registerReader = reader => {
            if (!operation.isActive())
                return reader;
            operation.readers.add(reader);
            return reader;
        };
        const identity = captureCommandIdentity();
        return {
            requestId: operation.id,
            operation,
            ...identity,
            identity,
            background: operation.background === true,
            append: entries => operation.append(entries),
            appendNow: entries => operation.append(entries),
            appendLater: entries => operation.append(entries),
            isActive: () => operation.isActive(),
            isLatest: () => operation.isLatestForeground(),
            isCancelled: () => operation.cancelled || operation.superseded || operation.generation !== state.executionGeneration,
            getSignal: () => operation.controller?.signal,
            registerTimer,
            registerInterval,
            registerReader,
            createChildTask: (fn, ...args) => Promise.resolve().then(() => {
                if (!operation.isExecutionLive())
                    return undefined;
                return fn(...args);
            }),
            flow: Object.freeze({
                begin: () => null,
                next: () => null,
                cancel: () => null,
                resume: () => null
            })
        };
    };
    const displayPosixPath = value => {
        const normalized = String(value || '/').replaceAll('\\', '/').replace(/\/{2,}/g, '/');
        return normalized.startsWith('/') ? normalized : `/${normalized}`;
    };
    const formatUptime = ms => {
        const totalSeconds = Math.floor(ms / 1000);
        const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
        const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
        const seconds = String(totalSeconds % 60).padStart(2, '0');
        return `${hours}:${minutes}:${seconds}`;
    };
    const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
    const escHtml = str => String(str ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
    const tokenize = input => {
        input = normalizeInput(input);
        const out = [];
        const re = /"([^"]*)"|'([^']*)'|`([^`]*)`|(\S+)/g;
        let match;
        while ((match = re.exec(String(input ?? ''))) !== null)
            out.push(match[1] ?? match[2] ?? match[3] ?? match[4] ?? '');
        return out;
    };
    const detectGPU = () => {
        if (gpuDetected)
            return gpuCached;
        try {
            if (typeof globalThis.OffscreenCanvas !== 'function') {
                gpuCached = 'Unknown';
                gpuDetected = true;
                return gpuCached;
            }
            if (!gpuCanvas) gpuCanvas = new globalThis.OffscreenCanvas(1, 1);
            if (!gpuContext) {
                gpuContext = gpuCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) || gpuCanvas.getContext('experimental-webgl', { failIfMajorPerformanceCaveat: false });
            }
            if (!gpuContext) {
                gpuCached = 'Unknown';
                gpuDetected = true;
                return gpuCached;
            }
            const debugInfo = gpuContext.getExtension('WEBGL_debug_renderer_info');
            const renderer = debugInfo ? gpuContext.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : gpuContext.getParameter(gpuContext.RENDERER);
            gpuCached = renderer || 'Unknown';
            gpuDetected = true;
            return gpuCached;
        }
        catch {
            gpuCached = 'Unknown';
            gpuDetected = true;
            return gpuCached;
        }
    };
    const kernelRuntimeSnapshot = () => {
        try {
            const kernel = globalThis.MUNITOSKernelAPI;
            return kernel && typeof kernel.status === 'function' ? kernel.status() : null;
        }
        catch {
            return null;
        }
    };
    const refreshStaticRuntimeState = () => {
        const cores = navigator.hardwareConcurrency;
        state.cpu.cpuCount = Number.isSafeInteger(cores) && cores > 0 ? cores : null;
        state.cpu.coresPerSocket = state.cpu.cpuCount;
        state.cpu.display = state.cpu.cpuCount ? `${state.cpu.cpuCount} logical processor${state.cpu.cpuCount === 1 ? '' : 's'} (reported)` : 'Unknown';
        state.cores = state.cpu.cpuCount || '?';
        state.gpu = detectGPU();
        const viewport = window.visualViewport;
        const width = Math.max(0, Math.round(viewport?.width || globalThis.innerWidth || 0));
        const height = Math.max(0, Math.round(viewport?.height || globalThis.innerHeight || 0));
        const dpr = Number(window.devicePixelRatio || 1);
        state.resolution = width > 0 && height > 0
            ? `${width}×${height}${dpr !== 1 ? ` @ ${dpr}x` : ''}`
            : 'Unknown';
        state.packages = `${state.installedPackages.size} Installed Package${state.installedPackages.size === 1 ? '' : 's'}`;
        const snapshot = kernelRuntimeSnapshot();
        if (snapshot?.version)
            state.kernel = `MUNITOS-Managed-Runtime ${FILE_VERSION}`;
        if (snapshot?.capabilities?.hardware?.cpuCount)
            state.cpu.cpuCount = Number(snapshot.capabilities.hardware.cpuCount) || state.cpu.cpuCount;
    };
    const refreshDynamicRuntimeState = () => {
        state.uptime = formatUptime(Date.now() - state.bootAt);
    };
    const makeLine = (text, cls = 'output') => ({ type: 'line', html: `<span class="${escHtml(cls)}">${escHtml(text)}</span>` });
    const makeHtmlLine = html => ({ type: 'line', html: String(html ?? '') });
    const makeSpacer = () => ({ type: 'spacer' });
    const ensureCommandOutputBoundary = entries => {
        const normalized = Array.isArray(entries) ? [...entries] : [];
        if (normalized.at(-1)?.type !== 'spacer') normalized.push(makeSpacer());
        return normalized;
    };
    const makeLiveLine = (key, getText, cls = 'output') => ({ type: 'live', liveKey: key, getText, cls });
    const getStorage = () => { try {
        return globalThis.localStorage || null;
    }
    catch {
        return null;
    } };
    let authenticationRequired = false;
    const persist = () => {
        if (state.originStorageErased === true) return false;
        try {
            getStorage()?.setItem(state.persistenceKey, JSON.stringify({
                identitySchema: 2,
                authenticationRequired: authenticationRequired === true,
                mode: state.mode,
                cwd: state.cwd,
                user: state.user,
                history: state.history.slice(-200),
                session: { authenticated: state.session.authenticated === true, username: state.session.authenticated ? (state.session.username || state.user) : '', loginUsername: state.session.authenticated ? (state.session.loginUsername || state.session.username || state.user) : '', loginAt: state.session.authenticated && Number.isFinite(state.session.loginAt) ? state.session.loginAt : 0, tty: state.session.tty || 'pts/0' },
                identityStack: state.identityStack.slice(-32)
            }));
        }
        catch { }
    };
    const safeJsonParse = (raw, fallback) => {
        try {
            return raw ? JSON.parse(raw) : fallback;
        }
        catch {
            return fallback;
        }
    };
    const restore = () => {
        try {
            const raw = getStorage()?.getItem(state.persistenceKey);
            if (raw) {
                const saved = JSON.parse(raw);
                const savedSession = saved?.session && typeof saved.session === 'object' ? saved.session : {};
                const savedUser = String(saved?.user || '').toLowerCase();
                const savedMode = String(saved?.mode || '').toLowerCase();
                const savedUsername = String(savedSession.username || '').toLowerCase();
                const savedLoginUsername = String(savedSession.loginUsername || '').toLowerCase();
                const legacyGhostSession = savedSession.authenticated === true &&
                    [savedMode, savedUser, savedUsername, savedLoginUsername].includes('ghost');
                authenticationRequired = saved?.authenticationRequired === true || legacyGhostSession;

                if (Array.isArray(saved?.history)) {
                    state.history = saved.history.slice(-200);
                    state.historyIndex = state.history.length;
                }
                if (saved?.identitySchema === 1 || saved?.identitySchema === 2) {
                    state.session.authenticated = savedSession.authenticated === true && !legacyGhostSession;
                    state.session.username = state.session.authenticated && typeof savedSession.username === 'string' ? savedSession.username : '';
                    state.session.loginUsername = state.session.authenticated ? String(savedSession.loginUsername || savedSession.username || '') : '';
                    state.session.loginAt = state.session.authenticated && Number.isFinite(savedSession.loginAt) ? savedSession.loginAt : 0;
                    state.session.tty = typeof savedSession.tty === 'string' && savedSession.tty ? savedSession.tty : 'pts/0';
                }
                else {
                    state.session.authenticated = false;
                    state.session.username = '';
                    state.session.loginUsername = '';
                    state.session.loginAt = 0;
                    state.session.tty = 'pts/0';
                }

                if (state.session.authenticated && Array.isArray(saved?.identityStack)) {
                    const isLegacyGhostPath = value => {
                        const path = String(value || '').replace(/\\/g, '/').toLowerCase();
                        return path === '/users/ghost' || path.startsWith('/users/ghost/') || path === '/home/ghost' || path.startsWith('/home/ghost/');
                    };
                    state.identityStack = saved.identityStack
                        .filter(item => {
                            if (!item || typeof item !== 'object' || item.authenticated === false) return false;
                            const mode = String(item.mode || '').toLowerCase();
                            const user = String(item.user || '').toLowerCase();
                            const sessionUsername = String(item.sessionUsername || '').toLowerCase();
                            const loginUsername = String(item.loginUsername || '').toLowerCase();
                            const environment = item.environment && typeof item.environment === 'object' ? item.environment : {};
                            const userForMode = mode === 'root' ? 'root' : mode === 'user' ? 'munitos' : '';
                            const ghostEnvironment = ['USER', 'LOGNAME'].some(key => String(environment[key] || '').toLowerCase() === 'ghost') ||
                                ['HOME', 'PWD', 'OLDPWD'].some(key => isLegacyGhostPath(environment[key]));
                            return Boolean(userForMode) && user === userForMode && sessionUsername === userForMode &&
                                ['root', 'munitos'].includes(loginUsername) && loginUsername === String(state.session.loginUsername || '').toLowerCase() &&
                                !isLegacyGhostPath(item.cwd) && !isLegacyGhostPath(item.previousDirectory) && !ghostEnvironment;
                        })
                        .slice(-32)
                        .map(item => ({
                            mode: String(item.mode).toLowerCase(),
                            user: String(item.user).toLowerCase(),
                            sessionUsername: String(item.sessionUsername).toLowerCase(),
                            loginUsername: String(item.loginUsername).toLowerCase(),
                            authenticated: true,
                            cwd: typeof item.cwd === 'string' ? fs.resolve(item.cwd) : '/home/munitos',
                            previousDirectory: typeof item.previousDirectory === 'string' ? fs.resolve(item.previousDirectory) : '/home/munitos',
                            environment: item.environment && typeof item.environment === 'object' ? Object.fromEntries(['PATH', 'HOME', 'USER', 'LOGNAME', 'SHELL', 'PWD', 'OLDPWD'].filter(key => typeof item.environment[key] === 'string').map(key => [key, item.environment[key].slice(0, 4096)])) : null
                        }));
                }
                else state.identityStack.length = 0;

                if (state.session.authenticated) {
                    const restoredUser = String(state.session.username || '').toLowerCase();
                    const restoredLogin = String(state.session.loginUsername || '').toLowerCase();
                    if (!['munitos', 'root'].includes(restoredUser) || !['munitos', 'root'].includes(restoredLogin)) {
                        state.session.authenticated = false;
                        state.session.username = '';
                        state.session.loginUsername = '';
                        state.session.loginAt = 0;
                        authenticationRequired = true;
                    }
                }

                if (state.session.authenticated) {
                    const restoredUser = String(state.session.username).toLowerCase();
                    state.user = restoredUser;
                    state.mode = restoredUser === 'root' ? 'root' : 'user';
                    const home = restoredUser === 'root' ? '/root' : '/home/munitos';
                    const savedCwd = typeof saved.cwd === 'string' ? fs.resolve(saved.cwd) : home;
                    state.cwd = savedCwd.startsWith('/Users/Ghost/') || savedCwd === '/Users/Ghost' || savedCwd.startsWith('/home/ghost/') || savedCwd === '/home/ghost' || !fs.exists(savedCwd) ? home : savedCwd;
                    state.previousDirectory = state.cwd;
                    const identity = state.users.get(restoredUser);
                    if (identity) {
                        state.security.uid = identity.uid;
                        state.security.euid = identity.uid;
                        state.security.gid = identity.gid;
                        state.security.egid = identity.gid;
                        state.security.supplementaryGroups = Array.from(state.groups.values()).filter(group => group.members?.includes(restoredUser)).map(group => group.gid);
                        if (!state.security.supplementaryGroups.length) state.security.supplementaryGroups = [identity.gid];
                    }
                    const tty = state.session.tty || 'pts/0';
                    state.session.tty = tty;
                    state.sessions.set(tty, { tty, username: state.session.loginUsername, loginAt: state.session.loginAt || Date.now(), pid: 2000, idle: 0, host: 'managed' });
                }
                else {
                    state.session.authenticated = false;
                    state.session.username = '';
                    state.session.loginUsername = '';
                    state.session.loginAt = 0;
                    state.user = 'munitos';
                    state.mode = 'user';
                    state.cwd = '/home/munitos';
                    state.previousDirectory = '/home/munitos';
                    state.identityStack.length = 0;
                    state.sessions.clear();
                    state.security.uid = 1000;
                    state.security.euid = 1000;
                    state.security.gid = 1000;
                    state.security.egid = 1000;
                    state.security.supplementaryGroups = [1000];
                }
            }
        }
        catch {
            state.session.authenticated = false;
            state.session.username = '';
            state.session.loginUsername = '';
            state.session.loginAt = 0;
            state.mode = 'user';
            state.user = 'munitos';
            state.cwd = '/home/munitos';
            state.previousDirectory = '/home/munitos';
            state.identityStack.length = 0;
            state.sessions.clear();
            state.security.uid = 1000;
            state.security.euid = 1000;
            state.security.gid = 1000;
            state.security.egid = 1000;
            state.security.supplementaryGroups = [1000];
        }
        syncIdentityEnvironment({ loginShell: true });
    };
    const IDENTITY_PRESENTATION = Object.freeze({
        root: Object.freeze({ mode: 'root', label: 'Administrator', color: '#d41919', symbol: '#', permissions: Object.freeze({ administrator: true, sudo: true, packageManagement: true, manageOtherPasswords: true }) }),
        munitos: Object.freeze({ mode: 'user', label: 'User', color: '#55ffff', symbol: '$', permissions: Object.freeze({ administrator: false, sudo: true, packageManagement: false, manageOtherPasswords: false }) })
    });
    const IDENTITY_ALIASES = Object.freeze({
        administrator: 'root', admin: 'root', root: 'root',
        user: 'munitos', munitos: 'munitos'
    });
    const resolveIdentityName = value => IDENTITY_ALIASES[String(value ?? '').trim().normalize('NFKC').toLowerCase()] || null;
    const currentUser = () => state.mode === 'root' ? 'root' : 'munitos';
    const currentUserRecord = () => state.users.get(currentUser()) || state.users.get('munitos');
    const captureCommandIdentity = () => {
        const user = currentUser();
        const number = (value, fallback) => Number.isSafeInteger(Number(value)) && Number(value) >= 0 ? Number(value) : fallback;
        const groups = Array.isArray(state.security?.supplementaryGroups)
            ? [...new Set(state.security.supplementaryGroups.map(value => number(value, -1)).filter(value => value >= 0))]
            : [];
        return Object.freeze({
            user,
            mode: state.mode,
            cwd: displayPosixPath(state.cwd || '/'),
            home: displayPosixPath(currentUserRecord()?.home || (user === 'root' ? '/root' : '/home/munitos')),
            uid: number(state.security?.uid, user === 'root' ? 0 : 1000),
            euid: number(state.security?.euid, user === 'root' ? 0 : 1000),
            gid: number(state.security?.gid, user === 'root' ? 0 : 1000),
            egid: number(state.security?.egid, user === 'root' ? 0 : 1000),
            groups: Object.freeze(groups)
        });
    };
    const currentUserLabel = () => IDENTITY_PRESENTATION[currentUser()].label;
    const getIdentityLabel = requested => { const accountId = resolveIdentityName(requested) || currentUser(); return IDENTITY_PRESENTATION[accountId].label; };
    const getIdentityPresentation = (requested = currentUser()) => {
        const accountId = resolveIdentityName(requested) || currentUser();
        const { mode, label, color, symbol } = IDENTITY_PRESENTATION[accountId];
        return Object.freeze({ mode, label, color, symbol });
    };
    const notifyIdentityUI = () => {
        const identity = captureCommandIdentity();
        const snapshot = Object.freeze({
            ...getIdentityPresentation(),
            user: identity.user,
            host: String(state.host || 'munitos').toLowerCase(),
            cwd: identity.cwd
        });
        uiCall('applyIdentity', snapshot);
        return snapshot;
    };
    const identityAllows = (permission, requested = currentUser()) => {
        const accountId = resolveIdentityName(requested) || currentUser();
        return IDENTITY_PRESENTATION[accountId]?.permissions?.[permission] === true;
    };
    const syncIdentityEnvironment = (options = {}) => {
        const name = currentUser();
        const record = currentUserRecord();
        const home = state.mode === 'root' ? '/root' : record?.home || '/home/munitos';
        state.variables.set('USER', currentUserLabel());
        state.variables.set('LOGNAME', currentUserLabel());
        state.variables.set('HOME', home);
        state.variables.set('PWD', displayPosixPath(state.cwd));
        state.variables.set('OLDPWD', displayPosixPath(state.previousDirectory || state.cwd));
        state.variables.set('SHELL', String(record?.shell || 'MUNITOS Web Shell'));
        if (options.loginShell === true) {
            const path = name === 'root' ? '/usr/share/munitos/commands' : '/usr/share/munitos/commands:/home/munitos/.local/share/munitos/commands';
            state.variables.set('PATH', path);
        }
    };
    const setMode = (mode, options = {}) => {
        const next = String(mode || '').toLowerCase();
        if (!['user', 'root'].includes(next)) return false;
        if (!state.session.authenticated && next !== 'user') return false;
        const identityName = next === 'root' ? 'root' : 'munitos';
        const identity = state.users.get(identityName);
        if (!identity) return false;
        const changed = state.mode !== next || state.user !== identityName || state.session.username !== (state.session.authenticated ? identityName : '');
        state.mode = next;
        state.user = identityName;
        state.session.username = state.session.authenticated ? identityName : '';
        if (options.updateLoginPrincipal === true && state.session.authenticated) state.session.loginUsername = identityName;
        state.security.uid = identity.uid;
        state.security.euid = identity.uid;
        state.security.gid = identity.gid;
        state.security.egid = identity.gid;
        state.security.supplementaryGroups = Array.from(state.groups.values()).filter(g => g.members?.includes(identityName)).map(g => g.gid);
        if (!state.security.supplementaryGroups.length) state.security.supplementaryGroups = [identity.gid];
        syncIdentityEnvironment(options);
        if (changed) notifyIdentityUI();
        updatePrompt();
        updateCaret();
        refreshDynamicRuntimeState();
        syncLiveEntries();
        if (options.silent !== true) uiCall('setStatus', `${IDENTITY_PRESENTATION[identityName].label} account active.`, 'ready');
        if (options.persist !== false) persist();
        return true;
    };
    const snapshotIdentity = () => ({
        mode: state.mode,
        user: state.user,
        sessionUsername: state.session.username,
        loginUsername: state.session.loginUsername,
        authenticated: state.session.authenticated === true,
        cwd: state.cwd,
        previousDirectory: state.previousDirectory,
        environment: Object.fromEntries(['PATH', 'HOME', 'USER', 'LOGNAME', 'SHELL', 'PWD', 'OLDPWD'].map(key => [key, String(state.variables.get(key) ?? '')]))
    });
    const restoreIdentity = snapshot => {
        if (!snapshot || snapshot.authenticated !== true || !state.session.authenticated || !['user', 'root'].includes(snapshot.mode)) return false;
        const identityName = snapshot.mode === 'root' ? 'root' : 'munitos';
        const loginPrincipal = String(snapshot.loginUsername || '').toLowerCase();
        if (String(snapshot.user || '').toLowerCase() !== identityName || String(snapshot.sessionUsername || '').toLowerCase() !== identityName ||
            !['root', 'munitos'].includes(loginPrincipal) || loginPrincipal !== String(state.session.loginUsername || '').toLowerCase() || !state.users.has(identityName)) return false;
        state.user = identityName;
        state.session.username = identityName;
        state.cwd = fs.resolve(snapshot.cwd || state.users.get(identityName).home);
        if (!fs.exists(state.cwd)) state.cwd = state.users.get(identityName).home;
        state.previousDirectory = fs.resolve(snapshot.previousDirectory || state.cwd);
        if (!setMode(snapshot.mode, { loginShell: false })) return false;
        if (snapshot.environment && typeof snapshot.environment === 'object') {
            for (const key of ['PATH', 'HOME', 'USER', 'LOGNAME', 'SHELL', 'PWD', 'OLDPWD']) {
                if (typeof snapshot.environment[key] === 'string') state.variables.set(key, snapshot.environment[key]);
            }
        }
        return true;
    };
    const pushIdentity = () => {
        if (!state.session.authenticated || state.identityStack.length >= 32) return false;
        state.identityStack.push(snapshotIdentity());
        persist();
        return state.identityStack.length;
    };
    const popIdentity = () => {
        if (!state.session.authenticated) return false;
        const snapshot = state.identityStack.pop();
        if (!snapshot) return false;
        if (!restoreIdentity(snapshot)) {
            state.identityStack.push(snapshot);
            return false;
        }
        persist();
        return true;
    };
    const switchUser = (username, options = {}) => {
        const name = resolveIdentityName(username);
        if (!state.session.authenticated || !name || !state.users.has(name)) return false;
        const mode = String(options.mode || (name === 'root' ? 'root' : 'user')).toLowerCase();
        if (mode !== (name === 'root' ? 'root' : 'user')) return false;
        state.user = name;
        state.session.username = name;
        if (options.loginShell === true) state.session.loginUsername = state.session.loginUsername || name;
        if (options.resetHome) {
            state.previousDirectory = state.cwd;
            state.cwd = fs.resolve(state.users.get(name).home);
        }
        return setMode(mode, { loginShell: options.loginShell === true });
    };
    const enterRoot = options => {
        if (!state.session.authenticated) return false;
        if (options?.stack && !pushIdentity()) return false;
        if (switchUser('root', { mode: 'root', resetHome: options?.resetHome === true, loginShell: options?.loginShell === true })) return true;
        if (options?.stack) popIdentity();
        return false;
    };
    const enterUser = options => {
        if (!state.session.authenticated) return false;
        state.identityStack.length = 0;
        return switchUser('munitos', { mode: 'user', resetHome: options?.resetHome === true, loginShell: true });
    };
    const loginAs = (username, options = {}) => {
        const name = resolveIdentityName(username);
        if (state.session.authenticated || !name || !state.users.has(name)) return false;
        state.identityStack.length = 0;
        state.session.authenticated = true;
        state.session.loginAt = Date.now();
        state.session.username = name;
        state.session.loginUsername = name;
        state.user = name;
        const home = state.users.get(name).home;
        state.previousDirectory = state.cwd;
        state.cwd = fs.resolve(options.resetHome === false ? state.cwd : home);
        const mode = name === 'root' ? 'root' : 'user';
        const authenticated = setMode(mode, { loginShell: true, updateLoginPrincipal: true });
        if (!authenticated) {
            state.session.authenticated = false;
            state.session.username = '';
            state.session.loginUsername = '';
            state.session.loginAt = 0;
            return false;
        }
        authenticationRequired = false;
        const tty = state.session.tty || 'pts/0';
        state.sessions.set(tty, { tty, username: name, loginAt: state.session.loginAt, pid: 2000, idle: 0, host: 'managed' });
        persist();
        try { publishState(); } catch { }
        return true;
    };
    const logoutSession = () => {
        state.identityStack.length = 0;
        state.sessions.delete(state.session.tty);
        state.session.authenticated = false;
        state.session.username = '';
        state.session.loginUsername = '';
        state.session.loginAt = 0;
        state.user = 'munitos';
        state.mode = 'user';
        notifyIdentityUI();
        state.cwd = '/home/munitos';
        state.previousDirectory = '/home/munitos';
        state.security.uid = 1000;
        state.security.euid = 1000;
        state.security.gid = 1000;
        state.security.egid = 1000;
        state.security.supplementaryGroups = [1000];
        syncIdentityEnvironment({ loginShell: true });
        updatePrompt();
        updateCaret();
        refreshDynamicRuntimeState();
        syncLiveEntries();
        persist();
        try { publishState(); } catch { }
        return true;
    };
    const canSudo = username => {
        const name = resolveIdentityName(username || currentUser());
        if (!name || !identityAllows('sudo', name)) return false;
        const wheel = state.groups.get('wheel')?.members || [];
        const sudo = state.groups.get('sudo')?.members || [];
        return wheel.includes(name) || sudo.includes(name);
    };
    const runAsRoot = async (fn) => {
        if (typeof fn !== 'function' || !canSudo(currentUser())) return null;
        if (currentUser() === 'root') return await fn();
        const snapshot = snapshotIdentity();
        if (!setMode('root')) return null;
        try { return await fn(); }
        finally { restoreIdentity(snapshot); }
    };
    const setCwd = (path, options = {}) => {
        const resolved = fs.resolve(path);
        const node = fs.inspect(resolved);
        if (!node || node.kind !== 'dir') throw new Error('FS_CWD_NOT_DIRECTORY');
        state.cwd = resolved;
        state.variables.set('PWD', displayPosixPath(state.cwd));
        state.variables.set('OLDPWD', displayPosixPath(state.previousDirectory || state.cwd));
        notifyIdentityUI();
        updatePrompt();
        updateCaret();
        if (options.persist !== false) persist();
        try { publishState(); } catch { }
        return state.cwd;
    };
    globalThis.addEventListener?.('storage', event => {
        if (event?.key !== state.persistenceKey) return;
        const saved = safeJsonParse(event.newValue || '{}', {});
        if (!saved || typeof saved !== 'object') return;
        if (typeof saved.cwd === 'string' && saved.cwd) setCwd(saved.cwd, { persist: false });
        if (['user', 'root'].includes(saved.mode) && saved.mode !== state.mode)
            setMode(saved.mode, { persist: false, silent: true });
        updatePrompt();
        updateCaret();
    });
    const COMMAND_PRIORITY = Object.freeze({ fallback: -1000000, external: 100, internal: 200, shell: 300, core: 400 });
    const packageCommandPriority = command => {
        if (!command)
            return COMMAND_PRIORITY.fallback;
        if (command.source === 'core')
            return COMMAND_PRIORITY.core;
        if (command.source === 'shell')
            return COMMAND_PRIORITY.shell;
        if (command.source === 'package') {
            const record = state.pkgRegistry.get(command.packageKey);
            const external = packageApi.isInternalPackagePath?.(record?.resolved) !== true;
            return external ? COMMAND_PRIORITY.external : COMMAND_PRIORITY.internal;
        }
        return COMMAND_PRIORITY.fallback;
    };
    const fallbackCommands = new Map();
    const registerFallbackCommand = (name, meta = {}) => {
        const lower = String(name ?? '').trim().toLowerCase();
        if (!lower || fallbackCommands.has(lower))
            return false;
        fallbackCommands.set(lower, { name: lower, description: meta.description ?? '', usage: meta.usage ?? lower, aliases: Array.isArray(meta.aliases) ? meta.aliases.map(v => String(v).toLowerCase()) : [], kind: meta.kind === 'flow' ? 'flow' : 'plain', source: 'fallback', packageKey: null, begin: typeof meta.begin === 'function' ? meta.begin : null, next: typeof meta.next === 'function' ? meta.next : null, cancel: typeof meta.cancel === 'function' ? meta.cancel : null, resume: typeof meta.resume === 'function' ? meta.resume : null, run: typeof meta.run === 'function' ? meta.run : (() => []) });
        return true;
    };
    const unregisterFallbackCommand = name => fallbackCommands.delete(String(name ?? '').trim().toLowerCase());
    const registerCommand = (name, meta = {}, options = {}) => {
        const lower = String(name).trim().toLowerCase();
        if (!lower)
            return false;
        const isPackageCommand = options.source === 'package';
        const existing = state.commands.get(lower);
        if (existing && !isPackageCommand)
            return false;
        if (existing && isPackageCommand && existing.source === 'core')
            return false;
        const root = meta?.root === true
            ? true
            : Array.isArray(meta?.root)
                ? Array.from(new Set(meta.root.map(value => String(value).trim().toLowerCase()).filter(Boolean)))
                : false;
        const entry = { name: lower, description: meta?.description ?? '', helpDescription: meta?.helpDescription ?? '', usage: meta?.usage ?? '', aliases: Array.isArray(meta?.aliases) ? meta.aliases.map(a => String(a).toLowerCase()) : [], subcommands: isPackageCommand && meta?.subcommands && typeof meta.subcommands === 'object' && !Array.isArray(meta.subcommands) ? meta.subcommands : null, kind: meta?.kind === 'flow' ? 'flow' : 'plain', source: isPackageCommand ? 'package' : 'core', bridge: meta?.bridge === true, root, packageKey: isPackageCommand ? options.packageKey || null : null, begin: typeof meta?.begin === 'function' ? meta.begin : null, next: typeof meta?.next === 'function' ? meta.next : null, cancel: typeof meta?.cancel === 'function' ? meta.cancel : null, resume: typeof meta?.resume === 'function' ? meta.resume : null, run: typeof meta?.run === 'function' ? meta.run : (() => []) };
        state.commands.set(lower, entry);
        for (const alias of entry.aliases) {
            const existingAlias = state.aliases.get(alias);
            if (!existingAlias || !isPackageCommand)
                state.aliases.set(alias, lower);
        }
        return true;
    };
    const unregisterCommand = name => {
        const lower = String(name).toLowerCase();
        const cmd = state.commands.get(lower);
        if (!cmd)
            return false;
        for (const alias of cmd.aliases)
            if (state.aliases.get(alias) === lower)
                state.aliases.delete(alias);
        state.commands.delete(lower);
        return true;
    };
    const unregisterPackageCommands = packageKey => {
        const key = String(packageKey ?? '').trim();
        if (!key)
            return;
        for (const [name, command] of state.commands)
            if (command?.source === 'package' && command?.packageKey === key)
                unregisterCommand(name);
    };
    const resolveCommand = name => {
        const lower = String(name ?? '').toLowerCase();
        const candidates = [];
        const direct = state.commands.get(lower);
        if (direct && !(direct.source === 'core' && direct.bridge))
            candidates.push({ command: direct, priority: packageCommandPriority(direct) });
        const aliasTarget = state.aliases.get(lower);
        if (aliasTarget) {
            const aliasCommand = state.commands.get(aliasTarget);
            if (aliasCommand && !(aliasCommand.source === 'core' && aliasCommand.bridge))
                candidates.push({ command: aliasCommand, priority: packageCommandPriority(aliasCommand) });
        }
        const shellDirect = shellRegistry.get(lower);
        if (shellDirect) {
            const shellCommand = shellDirect.isAlias ? shellRegistry.get(shellDirect.target) : shellDirect;
            if (shellCommand)
                candidates.push({ command: shellCommand, priority: COMMAND_PRIORITY.shell });
        }
        else if (state.aliases.has(lower)) {
            const target = state.aliases.get(lower);
            const shellAlias = shellRegistry.get(target);
            if (shellAlias)
                candidates.push({ command: shellAlias.isAlias ? shellRegistry.get(shellAlias.target) : shellAlias, priority: COMMAND_PRIORITY.shell });
        }
        const fallback = fallbackCommands.get(lower);
        if (fallback)
            candidates.push({ command: fallback, priority: COMMAND_PRIORITY.fallback });
        const mappedFallback = Array.from(fallbackCommands.values()).find(command => command.aliases.includes(lower));
        if (mappedFallback)
            candidates.push({ command: mappedFallback, priority: COMMAND_PRIORITY.fallback });
        candidates.sort((a, b) => b.priority - a.priority);
        return candidates[0]?.command ?? null;
    };
    const commandList = () => Array.from(state.commands.values()).sort((a, b) => a.name.localeCompare(b.name, 'en'));
    const commandTokens = () => {
        const set = new Set();
        for (const cmd of state.commands.values())
            set.add(cmd.name);
        for (const alias of state.aliases.keys())
            set.add(alias);
        return Array.from(set).sort((a, b) => a.localeCompare(b, 'en'));
    };
    const helpLines = () => {
        const lines = [];
        const truncateDescription = value => {
            const text = String(value || '').replace(/\s+/g, ' ').trim();
            const characters = Array.from(text);
            return characters.length > 72 ? `${characters.slice(0, 69).join('')}...` : text;
        };
        const usageTail = (name, usage) => {
            const value = String(usage || name).trim();
            return value.toLowerCase().startsWith(`${String(name).toLowerCase()} `)
                ? value.slice(String(name).length).trimStart()
                : value.toLowerCase() === String(name).toLowerCase() ? '' : value;
        };
        const addCommand = (name, usage, description, commandClass = 'output', descriptionClass = 'muted') => {
            const label = String(name || '').trim();
            if (!label) return;
            const tail = usageTail(label, usage);
            lines.push(makeLine(`${label.padEnd(18)}${tail ? ` ${tail}` : ''}`, commandClass));
            const summary = truncateDescription(description);
            if (summary) lines.push(makeLine(`  ${summary}`, descriptionClass));
        };

        const addRegistrySection = (heading, commands) => {
            lines.push(makeLine(heading, 'accent'));
            if (!commands.length) lines.push(makeLine('  No commands registered.', 'muted'));
            for (const command of commands.sort((a, b) => a.name.localeCompare(b.name)))
                addCommand(command.name, command.usage, command.description, 'output', 'muted');
        };

                                                                                      
        const generalCommands = [...shellRegistry.values()].filter(command => !command.isAlias
            && command.name !== 'munitos' && command.group === 'general' && command.status !== CMD_STATUS.BLOCKED && command.capability !== CAPABILITY.BLOCKED);
        for (const command of commandList().filter(item => item.source === 'package'))
            if (!generalCommands.some(existing => existing.name === command.name)) generalCommands.push(command);
        const munitosCommands = [...shellRegistry.values()].filter(command => !command.isAlias
            && command.group === 'munitos' && command.name !== 'munitos'
            && command.status !== CMD_STATUS.BLOCKED && command.capability !== CAPABILITY.BLOCKED);
        const munCommand = shellRegistry.get('munitos');
        if (munCommand && !munCommand.isAlias && munCommand.status !== CMD_STATUS.BLOCKED) munitosCommands.push(munCommand);
        addRegistrySection('General Shell Commands', generalCommands);
        addRegistrySection('MUNITOS Commands', munitosCommands);

        lines.push(makeLine('Core Commands', 'accent'));
        const coreCommands = commandList().filter(command => command.source === 'core' && command.bridge !== true);
        if (!coreCommands.length) lines.push(makeLine('  No Core commands registered.', 'muted'));
        for (const command of coreCommands) addCommand(command.name, command.usage, command.description, 'output', 'muted');

        lines.push(makeLine('Aliases', 'accent'));
        const aliasEntries = new Map();
        for (const command of commandList()) {
            if (command.source === 'package') continue;
            for (const alias of command.aliases || []) {
                const target = command.name;
                if (!aliasEntries.has(alias)) aliasEntries.set(alias, { name: alias, target,
                    usage: `${alias}${usageTail(command.name, command.usage) ? ` ${usageTail(command.name, command.usage)}` : ''}`,
                    description: `Alias for ${command.name}: ${command.description || 'Runs the corresponding system command.'}` });
            }
        }
        for (const [alias, target] of state.aliases.entries()) {
            const canonical = String(target || '').toLowerCase();
            if (!aliasEntries.has(alias)) aliasEntries.set(alias, { name: alias, target: canonical,
                usage: `${alias}='${String(target)}'`, description: `Alias for ${canonical || 'a managed command'}.` });
        }
        if (!aliasEntries.size) lines.push(makeLine('  No aliases are registered.', 'muted'));
        for (const alias of [...aliasEntries.values()].sort((a, b) => a.name.localeCompare(b.name)))
            addCommand(alias.name, alias.usage, alias.description, 'output', 'muted');

        lines.push(makeLine('Forbidden Commands', 'accent'));
        const blockedCommands = [...shellRegistry.values()].filter(command => !command.isAlias
            && (command.status === CMD_STATUS.BLOCKED || command.capability === CAPABILITY.BLOCKED))
            .sort((a, b) => a.name.localeCompare(b.name));
        if (!blockedCommands.length) lines.push(makeLine('  No fully forbidden commands.', 'muted'));
        for (const command of blockedCommands) addCommand(command.name, command.usage, 'Restricted by MUNITOS security policy.', 'yellow-dark', 'muted');
        const partialForbidden = [...shellRegistry.values()].filter(command => !command.isAlias && command.forbiddenPatterns?.length);
        for (const command of partialForbidden) {
            for (const pattern of command.forbiddenPatterns)
                lines.push(makeLine(`  ${pattern}`, 'muted'));
        }
        return lines;
    };
    const setActiveFlow = (flow, operation = null) => {
        if (flow && operation) {
            flow._operationId = operation.id;
            flowRegistry.set(operation.id, flow);
            state.activeFlow = flow;
            state.activeFlowOperationId = operation.id;
        }
        else if (flow) {
            state.activeFlow = flow;
            state.activeFlowOperationId = null;
        }
        else {
            state.activeFlow = null;
            state.activeFlowOperationId = null;
        }
    };
    const clearActiveFlow = () => {
        const flow = state.activeFlow;
        if (flow?._operationId)
            flowRegistry.delete(flow._operationId);
        state.activeFlow = null;
        state.activeFlowOperationId = null;
    };
    const cancelAllOperations = (reason = 'cancelled', options = {}) => {
        const preserveOperationId = String(options?.preserveOperationId || '');
        const preserveOperation = preserveOperationId ? operationRegistry.get(preserveOperationId) : null;
        const preserveActiveOperation = Boolean(preserveOperation && !preserveOperation.finished && !preserveOperation.cancelled);
        if (!preserveActiveOperation) state.executionGeneration++;
        let operations = 0;
        for (const operation of Array.from(operationRegistry.values())) {
            if (!operation.finished && operation.id !== (preserveActiveOperation ? preserveOperationId : '')) {
                operation.cancel();
                operations++;
            }
        }
        let jobs = 0;
        for (const job of Array.from(state.jobs.values())) {
            if (job.state === 'RUNNING' ||
                job.process?.state === 'RUNNING') {
                terminateJob(job, 143, 'TERMINATED');
                jobs++;
            }
        }
        state.activeFlow = null;
        state.activeFlowOperationId = null;
        try {
            persist();
        }
        catch { }
        return {
            operations,
            jobs,
            reason: String(reason || 'cancelled')
        };
    };
    const deepFreeze = obj => {
        if (!obj || typeof obj !== 'object' || Object.isFrozen(obj))
            return obj;
        Object.freeze(obj);
        for (const key of Object.keys(obj)) {
            if (obj[key] && typeof obj[key] === 'object' && !Object.isFrozen(obj[key]))
                deepFreeze(obj[key]);
        }
        return obj;
    };
    const kernel = globalThis.MUNITOSKernelAPI;
    const kernelServices = globalThis[Symbol.for('MUNITOS.kernel.internal')];
    if (!kernel || typeof kernel.initialize !== 'function' || !kernelServices) throw new Error('MUNITOS Kernel failed to initialize.');
    const packageApi = kernelServices?.packages;
    if (!packageApi || typeof packageApi.installPackage !== 'function' || typeof kernelServices?.runtime?.bindCore !== 'function')
        throw new Error('MUNITOS Kernel Package Lifecycle failed to initialize.');
    const isPackageLifecycleOutputBlocked = (...args) => packageApi.isPackageLifecycleOutputBlocked(...args);
    const getRemotePackageDisplayName = (...args) => packageApi.getRemotePackageDisplayName(...args);
    const normalizeInstallSource = (...args) => packageApi.normalizeInstallSource(...args);
    const resolveInstallMode = (...args) => packageApi.resolveInstallMode(...args);
    const installPackage = (...args) => packageApi.installPackage(...args);
    const reinstallPackages = (...args) => packageApi.reinstallPackages(...args);
    const packageFailLines = (...args) => packageApi.packageFailLines(...args);
    const markPackageStatus = (...args) => packageApi.markPackageStatus(...args);
    const getPackageStatus = (...args) => packageApi.getPackageStatus?.(...args);
    const getPackageInventory = (...args) => packageApi.getPackageInventory?.(...args);
    const refreshPackageHashes = (...args) => packageApi.refreshPackageHashes?.(...args);
    const persistPackageRegistry = (...args) => packageApi.persistPackageRegistry(...args);
    const persistPackageCache = (...args) => packageApi.persistPackageCache(...args);
    const createScopedApi = ctx => {
        const scopedApi = Object.assign({}, apiRef, {
            runCommand: input => runCommand(input, ctx),
            append: entries => ctx?.append?.(entries),
            getSignal: () => ctx?.getSignal?.(),
            isActive: () => ctx?.isActive?.() === true,
            isCancelled: () => ctx?.isCancelled?.() === true,
            operation: ctx?.operation || null,
            context: ctx?.identity || null,
            filesystem: commandFileSystem,
            package: Object.assign({}, apiRef.package, {
                install: (input, options, _ctx) => installPackage(input, options, _ctx || ctx),
                reinstall: _ctx => reinstallPackages(_ctx || ctx),
                removePackage: (name, _ctx) => packageApi.removePackage?.(name, _ctx || ctx)
            })
        });
        Object.defineProperty(scopedApi, '__operationContext', {
            value: ctx,
            enumerable: false,
            configurable: false
        });
        return scopedApi;
    };
    const requestQuestion = async (title, detail = '', options = [], ctx = null) => {
        if (!Array.isArray(options) || options.length > 19) throw new TypeError('QUESTION_OPTIONS_INVALID');
        const allowedColors = new Set(['accent', 'mute', 'muted', 'danger', 'success', 'warning', 'info', 'output', 'white']);
        const safeHex = /^#[0-9a-f]{6}$/i;
        const ids = new Set();
        const normalized = options.map((option, index) => {
            if (!option || typeof option !== 'object' || Array.isArray(option)) throw new TypeError(`QUESTION_OPTION_INVALID:${index + 1}`);
            const keys = Object.keys(option);
            if (keys.some(key => !['color', 'name', 'actionId', 'disable'].includes(key))) throw new TypeError(`QUESTION_OPTION_FIELD_INVALID:${index + 1}`);
            if (Object.hasOwn(option, 'disable') && typeof option.disable !== 'boolean') throw new TypeError(`QUESTION_OPTION_DISABLE_INVALID:${index + 1}`);
            const name = String(option.name ?? '').trim();
            const actionId = String(option.actionId ?? '').trim();
            const disabled = option.disable === true;
            const requestedColor = String(option.color ?? 'white').trim().toLowerCase();
            const validColor = allowedColors.has(requestedColor) || safeHex.test(requestedColor);
            const color = disabled ? 'mute' : validColor ? requestedColor : 'white';
            if (!name || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name)) throw new TypeError(`QUESTION_OPTION_NAME_INVALID:${index + 1}`);
            if (!/^[a-z][a-z0-9_.:-]{0,63}$/i.test(actionId) || actionId.toLowerCase() === 'cancel' || ids.has(actionId)) throw new TypeError(`QUESTION_OPTION_ACTION_INVALID:${index + 1}`);
            ids.add(actionId);
            return Object.freeze({ color, name, actionId, disabled });
        });
        normalized.push(Object.freeze({ color: 'danger', name: 'Cancel', actionId: 'cancel' }));
        const operation = ctx?.operation || null;
        const appendFn = ctx?.append && typeof ctx.append === 'function' ? ctx.append : appendTranscript;
        const optionLine = (option, index) => {
            const label = `[${index + 1}]. ${option.name}`;
            if (option.disabled || option.color === 'mute' || option.color === 'muted') return makeLine(label, 'muted');
            if (safeHex.test(option.color)) return { type: 'line', html: `<span style="color:${option.color}">${escHtml(label)}</span>` };
            if (option.color === 'white') return makeLine(label, 'output');
            return makeLine(label, option.color);
        };
        appendFn([
            makeLine(String(title ?? '').slice(0, 240), 'accent'),
            detail ? makeLine(String(detail).slice(0, 1000), 'muted') : makeSpacer(),
            ...normalized.map(optionLine)
        ]);
        return new Promise(resolve => {
            let finalized = false;
            const finalize = value => {
                if (finalized) return;
                finalized = true;
                if (operation) {
                    operation.deferCommandOutputBoundary = true;
                    if (operation.flowSession === session) operation.flowSession = null;
                    if (state.activeFlow === session && state.activeFlowOperationId === operation.id) clearActiveFlow();
                    if (!operation.finished) operation.setStatus('RUNNING');
                } else if (state.activeFlow === session && state.activeFlowOperationId === null) clearActiveFlow();
                resolve(value);
            };
            const session = {
                step: 'waiting-question',
                _operationId: operation?.id || null,
                next: async input => {
                    const raw = String(input ?? '').trim();
                    if (!/^(?:[1-9]|1[0-9]|20)$/.test(raw)) return [
                        makeLine('Invalid selection.', 'danger'),
                        makeLine(`Enter a number from 1 to ${normalized.length}.`, 'muted')
                    ];
                    const selected = normalized[Number(raw) - 1];
                    if (!selected) return [makeLine('Invalid selection.', 'danger')];
                    if (selected.disabled) return [makeLine('This option is disabled.', 'danger'), makeLine('Choose another available option.', 'muted')];
                    finalize(selected.actionId);
                    if (selected.actionId === 'cancel') return [];
                    return [makeLine(`Selected: ${selected.name}`, 'accent')];
                },
                cancel: async () => {
                    finalize('cancel');
                    return [];
                },
                resume: () => [makeLine(`Flow is waiting for a selection (1-${normalized.length}).`, 'muted')],
                status: () => ({ active: !finalized, finalized, step: finalized ? 'idle' : 'waiting-question' })
            };
            if (operation) {
                operation.flowSession = session;
                operation.setStatus('WAITING');
                setActiveFlow(session, operation);
            } else setActiveFlow(session, null);
        });
    };
    const normalizeCommandOutput = result => result && typeof result === 'object' && !Array.isArray(result) && Array.isArray(result.lines) ? result.lines : Array.isArray(result) ? result : [];
    const shouldClearActiveFlow = flow => {
        try {
            const s = typeof flow?.status === 'function' ? flow.status() : null;
            return !s || s.active === false || s.finalized === true || s.step === 'idle';
        }
        catch {
            return false;
        }
    };
    const isFlowSession = x => Boolean(x && typeof x === 'object' && typeof x.next === 'function' && typeof x.cancel === 'function' && typeof x.resume === 'function' && typeof x.status === 'function');
    const parseCommandChain = input => {
        const source = String(input ?? '').trim();
        if (!source)
            return [];
        const units = [];
        let buffer = '';
        let quote = null;
        let escaped = false;
        const push = connector => {
            const command = buffer.trim();
            if (!command) {
                throw new CommandError('SYNTAX_ERROR', `syntax error near unexpected token '${connector}'`);
            }
            units.push({
                command,
                next: connector
            });
            buffer = '';
        };
        for (let i = 0; i < source.length; i++) {
            const ch = source[i];
            if (escaped) {
                buffer += ch;
                escaped = false;
                continue;
            }
            if (ch === '\\' && quote !== "'") {
                buffer += ch;
                escaped = true;
                continue;
            }
            if (quote) {
                buffer += ch;
                if (ch === quote)
                    quote = null;
                continue;
            }
            if (ch === "'" || ch === '"' || ch === '`') {
                quote = ch;
                buffer += ch;
                continue;
            }
            if (ch === ';') {
                push(';');
                continue;
            }
            if (ch === '&') {
                if (source[i + 1] === '&') {
                    push('&&');
                    i++;
                }
                else {
                    push('&');
                }
                continue;
            }
            buffer += ch;
        }
        if (quote) {
            throw new CommandError('SYNTAX_ERROR', `unexpected EOF while looking for matching '${quote}'`);
        }
        if (buffer.trim()) {
            units.push({
                command: buffer.trim(),
                next: null
            });
        }
        else if (units.length &&
            units.at(-1).next === '&&') {
            throw new CommandError('SYNTAX_ERROR', 'syntax error near unexpected token `&&`');
        }
        return units;
    };
    const inferCommandExitCode = entries => {
        if (!Array.isArray(entries))
            return 0;
        return entries.some(entry => entry?.cls === 'danger' ||
            (typeof entry?.html === 'string' &&
                /class="danger"/.test(entry.html))) ? 1 : 0;
    };
    const normalizePackageCommandOutput = result => {
        const items = Array.isArray(result) ? result : result && typeof result === 'object' && Array.isArray(result.lines) ? result.lines : null;
        if (!items) {
            if (result === null || result === undefined) return [];
            throw new Error('PACKAGE_OUTPUT_INVALID');
        }
        if (items.length > 500) throw new Error('PACKAGE_OUTPUT_LIMIT');
        return items.map(item => {
            if (typeof item === 'string') return makeLine(item.slice(0, 4000));
            if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('PACKAGE_OUTPUT_ENTRY_INVALID');
            if (item.type === 'spacer') return makeSpacer();
            if (item.type !== 'line' || typeof item.text !== 'string') throw new Error('PACKAGE_OUTPUT_ENTRY_INVALID');
            const requestedClass = String(item.cls || 'output');
            const cls = /^[a-z0-9 _-]{1,48}$/i.test(requestedClass) ? requestedClass : 'output';
            return makeLine(item.text.slice(0, 4000), cls);
        });
    };
    const normalizeExecutionResult = result => {
        if (isFlowSession(result)) {
            return {
                flow: result,
                entries: [],
                exitCode: 0
            };
        }
        if (result instanceof Result) {
            return {
                flow: null,
                entries: shellResultToEntries(result),
                exitCode: result.exitCode
            };
        }
        if (Array.isArray(result)) {
            return {
                flow: null,
                entries: result,
                exitCode: inferCommandExitCode(result)
            };
        }
        if (result &&
            typeof result === 'object' &&
            Array.isArray(result.lines)) {
            return {
                flow: isFlowSession(result.flow)
                    ? result.flow
                    : null,
                entries: result.lines,
                exitCode: Number.isInteger(result.exitCode)
                    ? result.exitCode
                    : inferCommandExitCode(result.lines)
            };
        }
        if (result == null || result === undefined) {
            return {
                flow: null,
                entries: [],
                exitCode: 0
            };
        }
        return {
            flow: null,
            entries: [makeLine(String(result))],
            exitCode: 0
        };
    };
    const startBackgroundCommand = commandText => {
        const job = createJob(commandText);
        const operation = createOperation(commandText, {
            background: true,
            jobId: job.id
        });
        job.process.operationId = operation.id;
        const backgroundCtx = createOperationContext(operation);
        void Promise.resolve().then(async () => {
            try {
                const result = await runCommand(commandText, backgroundCtx, { suppressBackground: true });
                if (isFlowSession(result)) {
                    try {
                        await result.cancel?.();
                    }
                    catch { }
                    clearActiveFlow();
                    operation.append([
                        makeLine(`[${job.id}] ${commandText}: interactive flow unavailable in background`, 'danger')
                    ]);
                    setJobState(job, 'STOPPED', 125);
                }
                else {
                    const entries = normalizeCommandOutput(result);
                    const exitCode = Number.isInteger(result?.exitCode)
                        ? result.exitCode
                        : inferCommandExitCode(entries);
                    if (entries.length) {
                        operation.append(entries);
                    }
                    setJobState(job, exitCode === 0 ? 'DONE' : 'FAILED', exitCode);
                    operation.append([
                        makeLine(`[${job.id}]  ${exitCode === 0
                            ? 'Done'
                            : `Exit ${exitCode}`}  ${commandText}`, exitCode === 0
                            ? 'muted'
                            : 'danger')
                    ]);
                }
            }
            catch (error) {
                operation.append([
                    makeLine(`[${job.id}]  Exit 1  ${commandText}`, 'danger'),
                    makeLine(String(error?.message ||
                        error ||
                        'background command failed'), 'muted')
                ]);
                setJobState(job, 'FAILED', 1);
            }
            finally {
                operation.finish(operation.cancelled
                    ? 'CANCELLED'
                    : 'COMPLETED');
                try {
                    persist();
                }
                catch { }
            }
        });
        return {
            job,
            entry: makeLine(`[${job.id}] ${job.pid}`, 'accent')
        };
    };
    const executeCommandUnit = async (commandText, ctx = {}, directArgs = null) => {
    const commandName = String(commandText ?? '').trim();
    const hasDirectArgs = Array.isArray(directArgs);
    const normalizedDirectArgs = hasDirectArgs ? directArgs.map(value => String(value ?? '')) : null;
    const input = hasDirectArgs ? [commandName, ...normalizedDirectArgs].join(' ') : commandName;
    if (!commandName || !input.trim()) return { flow: null, entries: [], exitCode: 0 };
    const rawTokens = hasDirectArgs ? [commandName, ...normalizedDirectArgs] : tokenize(input);
    if (!rawTokens.length) return { flow: null, entries: [], exitCode: 0 };
    let name = '';
    let args = [];
    let cmd = null;
    if (hasDirectArgs) {
        name = commandName.toLowerCase();
        args = normalizedDirectArgs;
        cmd = resolveCommand(name);
    }
    else {
        for (let length = rawTokens.length; length > 0; length--) {
            const candidate = rawTokens.slice(0, length).join(' ').toLowerCase();
            const resolved = resolveCommand(candidate);
            if (resolved) {
                name = candidate;
                args = rawTokens.slice(length);
                cmd = resolved;
                break;
            }
        }
    }
    if (!cmd) {
        for (let length = rawTokens.length; length > 0; length--) {
            const candidate = rawTokens.slice(0, length).join(' ').toLowerCase();
            const lazyPackage = packageApi.resolveLazyPackageForCommand?.(candidate);
            if (!lazyPackage) continue;
            try {
                await packageApi.ensurePackageLoaded(lazyPackage, ctx);
                const resolved = resolveCommand(candidate);
                if (resolved) {
                    name = candidate;
                    args = rawTokens.slice(length);
                    cmd = resolved;
                    break;
                }
            } catch { }
        }
    }
    if (!cmd) {
        const commandName = rawTokens[0];
        const authGate = ensureAuthenticated(commandName);
        if (authGate) return { flow: null, entries: authGate, exitCode: 1 };
        return { flow: null, entries: [makeLine(`bash: ${commandName}: command not found`, 'danger'), makeLine('Type "help" to see available commands.', 'muted')], exitCode: 127 };
    }
    const authGate = ensureAuthenticated(name);
    if (authGate) return { flow: null, entries: authGate, exitCode: 1 };
    const rootActions = Array.isArray(cmd.root) ? cmd.root : null;
    const rootRequired = cmd.root === true || Boolean(rootActions?.includes(String(args[0] || '').trim().toLowerCase()));
    const requiredPermission = String(cmd.name || name).toLowerCase() === 'pkg' ? 'packageManagement' : 'administrator';
    if (rootRequired && !identityAllows(requiredPermission)) {
        return {
            flow: null,
            entries: [makeLine(`${name} ${String(args[0] || '').trim()} requires root. Run with sudo or su.`, 'danger')],
            exitCode: 1
        };
    }
    const commandIdentity = captureCommandIdentity();
    const commandContext = Object.freeze({
        ...(ctx && typeof ctx === 'object' ? ctx : {}),
        ...commandIdentity,
        identity: commandIdentity,
        invokedAs: name,
        commandName: String(cmd.name || name).toLowerCase()
    });
    const scopedApi = createScopedApi(commandContext);
    const parentFrame = state.executionStack.at(-1) || null;
    const frame = Object.freeze({
        command: name,
        caller: parentFrame?.command || null,
        context: String(commandContext?.script || commandContext?.source || (commandContext?.background ? 'managed background job' : 'interactive shell')),
        input: input.slice(0, 2048),
        invocationDepth: state.executionStack.length + 1,
        startedAt: Date.now()
    });
    state.executionStack.push(frame);
    try {
        const rawResult = cmd.source === 'shell' ? await shellExecute(name, args, scopedApi, commandContext) : cmd.kind === 'flow' ? await cmd.begin?.({ raw: input, tokens: rawTokens, args, api: scopedApi, ctx: commandContext }) : await cmd.run({ raw: input, tokens: rawTokens, args, api: scopedApi, ctx: commandContext });
        const result = cmd.source === 'package' ? normalizePackageCommandOutput(rawResult) : rawResult;
        const normalized = normalizeExecutionResult(result);
        if (!normalized.flow && ctx?.operation && state.activeFlow && state.activeFlowOperationId === ctx.operation.id) {
            return { ...normalized, flow: state.activeFlow };
        }
        return normalized;
    } catch (error) {
        const detail = String(error?.message || error?.name || error || 'UNKNOWN_ERROR')
            .replace(/[\r\n\t]+/g, ' ')
            .slice(0, 180);
        return {
            flow: null,
            entries: [
                makeLine(`${name}: command execution failed.`, 'danger'),
                makeLine(`Cause: ${detail || 'UNKNOWN_ERROR'}`, 'muted')
            ],
            exitCode: 1
        };
    } finally {
        const frameIndex = state.executionStack.lastIndexOf(frame);
        if (frameIndex >= 0) state.executionStack.splice(frameIndex, 1);
    }
};
    const executeCommandChain = async (units, ctx = {}, startIndex = 0, previousExit = 0, collected = []) => {
        let exitCode = previousExit;
        for (let i = startIndex; i < units.length; i++) {
            const unit = units[i];
            const connector = i === 0
                ? null
                : units[i - 1].next;
            if (connector === '&&' &&
                exitCode !== 0) {
                continue;
            }
            if (ctx?.operation &&
                !ctx.operation.isActive()) {
                break;
            }
            if (unit.next === '&') {
                const background = startBackgroundCommand(unit.command);
                collected.push(background.entry);
                if (collected.at(-1)?.type !== 'spacer') collected.push(makeSpacer());
                exitCode = 0;
                continue;
            }
            const execution = await executeCommandUnit(unit.command, ctx);
            if (execution.flow) {
                if (ctx?.operation) {
                    ctx.operation.pendingChain = {
                        units,
                        nextIndex: i + 1,
                        previousExit: execution.exitCode,
                        collected: [...collected]
                    };
                }
                return {
                    flow: execution.flow,
                    entries: collected,
                    exitCode: execution.exitCode
                };
            }
            const deferBoundary = ctx?.operation?.deferCommandOutputBoundary === true;
            collected.push(...(deferBoundary ? (Array.isArray(execution.entries) ? execution.entries : []) : ensureCommandOutputBoundary(execution.entries)));
            exitCode = execution.exitCode;
            if (ctx?.operation &&
                !ctx.operation.isActive()) {
                break;
            }
        }
        if (ctx?.operation)
            ctx.operation.commitExitCode(exitCode);
        else
            state.lastExitCode = exitCode;
        return {
            flow: null,
            entries: collected,
            exitCode
        };
    };
    const MANAGED_EVENTS = new Set(['EXIT', 'ERR', 'INT', 'TERM', 'HUP']);
    const trapDispatching = new Set();
    let exitTrapDispatched = false;
    const listManagedTraps = () => Object.freeze([...state.managedTraps.entries()].sort((a, b) => a[0].localeCompare(b[0]))
        .map(([event, command]) => Object.freeze({ event, command })));
    const setManagedTrap = (event, command) => {
        const signal = String(event ?? '').trim().toUpperCase();
        const handler = String(command ?? '').trim();
        if (!MANAGED_EVENTS.has(signal) || handler.length > 2048) return false;
        if (!handler) state.managedTraps.delete(signal);
        else state.managedTraps.set(signal, handler);
        if (signal === 'EXIT' && handler) exitTrapDispatched = false;
        return true;
    };
    const dispatchManagedEvent = async (event, ctx = null) => {
        const signal = String(event ?? '').trim().toUpperCase();
        if (!MANAGED_EVENTS.has(signal) || trapDispatching.has(signal)) return null;
        const handler = state.managedTraps.get(signal);
        if (!handler) return null;
        if (signal === 'EXIT') {
            if (exitTrapDispatched) return null;
            exitTrapDispatched = true;
        }
        trapDispatching.add(signal);
        try {
            return await executeManagedInput(handler, { ...(ctx || {}), managedEvalDepth: 0, suppressTrapEvents: true }, { suppressTrapEvents: true });
        } finally { trapDispatching.delete(signal); }
    };
    const executeManagedInput = async (inputRaw, ctx = {}, options = {}) => {
        if (ctx?.operation && !ctx.operation.isActive()) return { lines: [], exitCode: 130 };
        const input = normalizeInput(inputRaw).trim();
        if (!input) return { lines: [], exitCode: 0 };
        if (input.length > 4096) return { lines: [makeLine('managed command input exceeds the 4096 character limit', 'danger')], exitCode: 2 };
        const depth = Number(ctx?.managedEvalDepth) || 0;
        if (depth > 8) return { lines: [makeLine('managed command evaluation depth limit exceeded', 'danger')], exitCode: 2 };
        let units;
        try { units = parseCommandChain(input); }
        catch (error) {
            const lines = [makeLine(String(error?.message || 'syntax error'), 'danger')];
            return { lines, exitCode: 2 };
        }
        if (!units.length) return { lines: [], exitCode: 0 };
        const execution = await executeCommandChain(units, ctx, 0, 0, []);
        if (!execution.flow && execution.exitCode !== 0 && !options.suppressTrapEvents && !ctx?.suppressTrapEvents)
            await dispatchManagedEvent('ERR', ctx);
        return { lines: execution.entries, exitCode: execution.exitCode, flow: execution.flow || null };
    };
    const runCommand = async (inputRaw, ctx = {}) => {
        const execution = await executeManagedInput(inputRaw, ctx);
        return execution.flow || execution.lines;
    };
    globalThis.addEventListener?.('beforeunload', () => { void dispatchManagedEvent('HUP'); });
    const handleFlowInput = async (input) => {
        const operation = operationRegistry.get(state.activeFlowOperationId) || null;
        const flow = state.activeFlow;
        if (!flow || (operation && !operation.isActive())) {
            return {
                output: [],
                ended: false
            };
        }
        if (!flow._inputQueue) {
            flow._inputQueue = [];
        }
        if (!flow._processing) {
            flow._processing = false;
        }
        return new Promise(resolve => {
            flow._inputQueue.push({
                input,
                resolve
            });
            if (flow._processing)
                return;
            flow._processing = true;
            const processQueue = async () => {
                while (flow._inputQueue.length > 0) {
                    const item = flow._inputQueue.shift();
                    const { input: flowInput, resolve: flowResolve } = item;
                    let output = [];
                    let ended = false;
                    try {
                        if (/^(cancel|abort)$/i.test(flowInput)) {
                            output = normalizeCommandOutput(await flow.cancel?.());
                        }
                        else if (/^resume$/i.test(flowInput)) {
                            output = normalizeCommandOutput(await flow.resume?.());
                        }
                        else if (typeof flow.next === 'function') {
                            output = normalizeCommandOutput(await flow.next(flowInput));
                        }
                        else {
                            output = [makeLine('Flow does not accept input.', 'danger')];
                        }
                        if (shouldClearActiveFlow(flow) && operation?.commandPending) {
                            while (operation.isActive() && operation.commandPending &&
                                !(state.activeFlow && state.activeFlow !== flow && state.activeFlowOperationId === operation.id)) {
                                await new Promise(resolve => setTimeout(resolve, 0));
                            }
                        }
                        if (shouldClearActiveFlow(flow)) {
                            const successor = state.activeFlow && state.activeFlow !== flow &&
                                (operation
                                    ? state.activeFlowOperationId === operation.id && operation.isActive()
                                    : state.activeFlowOperationId === null)
                                ? state.activeFlow
                                : null;
                            if (successor) {
                                if (operation) {
                                    operation.flowSession = successor;
                                    operation.setStatus('WAITING');
                                }
                                ended = false;
                            }
                            else {
                                if (state.activeFlow === flow) clearActiveFlow();
                                const pending = operation?.pendingChain || null;
                                if (operation) operation.pendingChain = null;
                                if (pending && operation?.isActive()) {
                                    const continuation = await executeCommandChain(pending.units, createOperationContext(operation), pending.nextIndex, pending.previousExit, pending.collected);
                                    output = [...output, ...continuation.entries];
                                    if (continuation.flow) {
                                        operation.flowSession = continuation.flow;
                                        operation.setStatus('WAITING');
                                        setActiveFlow(continuation.flow, operation);
                                        ended = false;
                                    }
                                    else ended = !state.activeFlow;
                                }
                                else ended = true;
                            }
                        }
                    }
                    catch {
                        output = [makeLine('Error: flow execution failed.', 'danger')];
                        if (state.activeFlow === flow) clearActiveFlow();
                        ended = true;
                    }
                    flowResolve({ output, ended });
                }
                flow._processing = false;
            };
            processQueue().catch(() => {
                flow._processing = false;
            });
        });
    };
    const capturePromptIdentity = () => Object.freeze({ ...getIdentityPresentation(), user: currentUser(), host: String(state.host || 'munitos').toLowerCase(), cwd: displayPosixPath(state.cwd || '/') });
    const buildRequestPrompt = input => uiCall('buildPromptEcho', input, capturePromptIdentity()) || makeLine(input, 'output');
    const createOperationBlock = (operation, promptEntry) => uiCall('createRequestBlock', operation, promptEntry) || null;
    const recordInputHistory = (input, options = {}) => {
        if (options.record !== false) {
            state.history.push(input);
            state.historyIndex = state.history.length;
        }
        state.draft = '';
        persist();
    };
    const submitInput = async rawInput => {
        const input = normalizeInput(rawInput);
        if (!input.trim()) return Object.freeze({ submitted: false, reason: 'empty' });
        if (/^(?:killall|cancel|stop)(?:\s+.*)?$/i.test(input.trim())) {
            cancelAllOperations(input);
            const operation = createOperation(input);
            operation.setStatus('RUNNING');
            operation.block = createOperationBlock(operation, buildRequestPrompt(input));
            operation.append([
                makeLine('All managed operations stopped.', 'accent'),
                makeLine('Running jobs, timers, readers and active interactive flows were cancelled.', 'muted')
            ]);
            operation.finish('CANCELLED');
            recordInputHistory(input);
            return Object.freeze({ submitted: true, status: 'cancelled', operationId: operation.id });
        }
        if (state.activeFlow) {
            const operation = operationRegistry.get(state.activeFlowOperationId);
            const activeFlowStatus = (() => { try { return state.activeFlow?.status?.() || null; } catch { return null; } })();
            const isPasswordFlow = state.activeFlow?.step === 'password' || activeFlowStatus?.inputType === 'password';
            const promptEntry = isPasswordFlow ? makeLine('Password: ********', 'muted') : buildRequestPrompt(input);
            if (operation?.isActive() && operation.block) operation.append([promptEntry]);
            else appendTranscript([promptEntry]);
            let result;
            try {
                result = await handleFlowInput(input);
            }
            catch {
                result = { output: [makeLine('Error executing flow input.', 'danger')], ended: true };
            }
            const flowEntries = result.ended ? ensureCommandOutputBoundary(result.output) : (Array.isArray(result.output) ? result.output : []);
            if (result.ended && operation) operation.deferCommandOutputBoundary = false;
            if (operation?.isActive()) {
                if (flowEntries.length) operation.append(flowEntries);
                if (result.ended) operation.finish('COMPLETED');
            }
            else if (flowEntries.length) appendTranscript(flowEntries);
            recordInputHistory(input, { record: !isPasswordFlow });
            try { notifyIdentityUI(); publishState(); } catch { }
            return Object.freeze({ submitted: true, status: result?.ended ? 'completed' : 'waiting', operationId: operation?.id || null });
        }
        const operation = createOperation(input);
        operation.setStatus('RUNNING');
        operation.block = createOperationBlock(operation, buildRequestPrompt(input));
        const context = createOperationContext(operation);
        let result;
        operation.commandPending = true;
        try {
            result = await runCommand(input, context);
        }
        catch {
            result = [makeLine('Error executing command.', 'danger')];
        }
        finally {
            operation.commandPending = false;
        }
        if (isFlowSession(result)) {
            operation.flowSession = result;
            operation.setStatus('WAITING');
            setActiveFlow(result, operation);
            if (Array.isArray(result.lines)) operation.append(result.lines);
        }
        else {
            const lines = normalizeCommandOutput(result);
            if (operation.isActive() && lines.length) operation.append(lines);
            operation.finish('COMPLETED');
        }
        recordInputHistory(input);
        try { notifyIdentityUI(); publishState(); } catch { }
        return Object.freeze({ submitted: true, status: operation.status.toLowerCase(), operationId: operation.id });
    };
    const navigateHistory = (direction, draft = '') => {
        if (!state.history.length) return Object.freeze({ changed: false, value: String(draft ?? '') });
        const step = Number(direction) < 0 ? -1 : 1;
        if (step < 0) {
            if (state.historyIndex <= 0) return Object.freeze({ changed: false, value: String(draft ?? '') });
            if (state.historyIndex === state.history.length) state.draft = String(draft ?? '');
            state.historyIndex--;
            return Object.freeze({ changed: true, value: String(state.history[state.historyIndex] ?? '') });
        }
        if (state.historyIndex < state.history.length - 1) {
            state.historyIndex++;
            return Object.freeze({ changed: true, value: String(state.history[state.historyIndex] ?? '') });
        }
        state.historyIndex = state.history.length;
        return Object.freeze({ changed: true, value: String(state.draft ?? '') });
    };
    const normalizeKeyChord = value => String(value ?? '').trim().replace(/^\\C-/i, 'CTRL+').replace(/^ctrl[-+]/i, 'CTRL+')
        .replace(/^control[-+]/i, 'CTRL+').replace(/^alt[-+]/i, 'ALT+').replace(/^shift[-+]/i, 'SHIFT+')
        .replace(/[\s-]+/g, match => match.includes('-') ? '+' : '').toUpperCase();
    const keyChordFromEvent = event => {
        if (!event || typeof event !== 'object') return '';
        const key = String(event.key || '').toUpperCase();
        if (!key) return '';
        return `${event.ctrlKey ? 'CTRL+' : ''}${event.altKey ? 'ALT+' : ''}${event.shiftKey ? 'SHIFT+' : ''}${key}`;
    };
    const setTerminalKeyBinding = (chord, action) => {
        const key = normalizeKeyChord(chord);
        const value = String(action ?? '').trim().toLowerCase();
        const supported = new Set(['submit', 'clear', 'cancel', 'history-previous', 'history-next', 'autocomplete']);
        if (!key || !supported.has(value)) return false;
        state.terminalKeymap.set(key, value);
        return true;
    };
    const getTerminalKeyBindings = () => Object.freeze([...state.terminalKeymap.entries()]
        .sort((a, b) => a[0].localeCompare(b[0])).map(([key, action]) => Object.freeze({ key, action })));
    const removeTerminalKeyBinding = chord => state.terminalKeymap.delete(normalizeKeyChord(chord));
    const getTerminalKeyAction = eventOrChord => state.terminalKeymap.get(normalizeKeyChord(typeof eventOrChord === 'string' ? eventOrChord : keyChordFromEvent(eventOrChord))) || null;
    const registerCompletionRule = (name, words, options = []) => {
        const command = String(name ?? '').trim().toLowerCase();
        const values = Array.isArray(words) ? words.map(value => String(value)).filter(Boolean).slice(0, 256) : [];
        const allowed = new Set(['filenames', 'nospace']);
        const flags = [...new Set((Array.isArray(options) ? options : []).map(value => String(value).toLowerCase()).filter(value => allowed.has(value)))];
        const resolved = resolveCommand(command);
        if (!command || !values.length || !resolved) return false;
        state.completionRules.set(String(resolved.name || command).toLowerCase(), { words: values, options: new Set(flags) });
        return true;
    };
    const removeCompletionRule = name => {
        const key = String(name ?? '').trim().toLowerCase();
        const canonical = resolveCommand(key)?.name?.toLowerCase() || key;
        return state.completionRules.delete(canonical) || state.completionRules.delete(key);
    };
    const listCompletionRules = () => Object.freeze([...state.completionRules.entries()].sort((a, b) => a[0].localeCompare(b[0]))
        .map(([command, rule]) => Object.freeze({ command, words: Object.freeze([...rule.words]), options: Object.freeze([...rule.options]) })));
    const setCompletionOption = (name, option, enabled = true) => {
        const command = String(name ?? '').trim().toLowerCase();
        const flag = String(option ?? '').trim().toLowerCase();
        if (!['filenames', 'nospace'].includes(flag)) return false;
        const canonicalCommand = String(resolveCommand(command)?.name || command).toLowerCase();
        const rule = state.completionRules.get(canonicalCommand) || state.completionRules.get(command);
        if (!rule) return false;
        if (enabled) rule.options.add(flag); else rule.options.delete(flag);
        return true;
    };
    const completionCandidates = (mode, prefix = '') => {
        const kind = String(mode || '').replace(/^-/, '').toLowerCase();
        const key = String(prefix ?? '').toLowerCase();
        let values = [];
        if (kind === 'c') values = commandTokens();
        else if (kind === 'a') values = [...new Set([
            ...[...shellRegistry.values()].filter(command => command.isAlias).map(command => command.name),
            ...state.aliases.keys()
        ])];
        else if (kind === 'f' || kind === 'd') {
            const raw = String(prefix ?? '');
            const slash = raw.lastIndexOf('/');
            const parent = slash >= 0 ? (raw.slice(0, slash) || '/') : state.cwd;
            const base = slash >= 0 ? raw.slice(slash + 1) : raw;
            try {
                values = fs.list(parent).filter(entry => kind === 'f' ? entry.kind !== 'dir' : entry.kind === 'dir')
                    .filter(entry => String(entry.name || '').toLowerCase().startsWith(base.toLowerCase()))
                    .map(entry => `${slash >= 0 ? raw.slice(0, slash + 1) : ''}${entry.name}${entry.kind === 'dir' ? '/' : ''}`);
            } catch { values = []; }
            return values.sort((a, b) => a.localeCompare(b));
        }
        return values.filter(value => String(value).toLowerCase().startsWith(key)).sort((a, b) => a.localeCompare(b));
    };
    const autocompleteInput = rawInput => {
        const raw = normalizeInput(rawInput);
        if (!raw.trim()) return null;
        const hasSpace = /\s/.test(raw);
        const trailingSpace = /\s$/.test(raw);
        if (!hasSpace) {
            const matches = completionCandidates('c', raw);
            if (matches.length !== 1) return null;
            state.draft = matches[0] + ' ';
            return state.draft;
        }
        let tokens;
        try { tokens = tokenize(raw); } catch { return null; }
        const command = String(tokens[0] || '').toLowerCase();
        if (!command) return null;
        const canonicalCommand = String(resolveCommand(command)?.name || command).toLowerCase();
        const rule = state.completionRules.get(canonicalCommand) || state.completionRules.get(command);
        const prefix = trailingSpace ? '' : String(tokens.at(-1) || '');
        let matches = [];
        let isDirectory = false;
        if (rule) {
            matches = rule.words.filter(value => value.toLowerCase().startsWith(prefix.toLowerCase()));
            if (rule.options.has('filenames')) matches = [...new Set([...matches, ...completionCandidates('f', prefix), ...completionCandidates('d', prefix)])];
        } else {
            const lastToken = prefix;
            const slash = lastToken.lastIndexOf('/');
            const parent = slash >= 0 ? (lastToken.slice(0, slash) || '/') : state.cwd;
            const base = slash >= 0 ? lastToken.slice(slash + 1) : lastToken;
            try {
                matches = fs.list(parent).filter(entry => String(entry.name || '').toLowerCase().startsWith(base.toLowerCase()))
                    .map(entry => { if (entry.kind === 'dir') isDirectory = true; return `${slash >= 0 ? lastToken.slice(0, slash + 1) : ''}${entry.name}${entry.kind === 'dir' ? '/' : ''}`; });
                matches = matches.filter(value => value.toLowerCase().startsWith(lastToken.toLowerCase()));
            } catch { matches = []; }
        }
        if (matches.length !== 1) return null;
        const candidate = matches[0];
        const directory = candidate.endsWith('/');
        const options = rule?.options || new Set();
        const suffix = directory || options.has('nospace') ? '' : ' ';
        const tokenStart = trailingSpace ? raw.length : Math.max(raw.lastIndexOf(' '), raw.lastIndexOf('\t')) + 1;
        state.draft = raw.slice(0, tokenStart) + candidate + suffix;
        return state.draft;
    };
    const shellRegistry = new Map();
    const CMD_STATUS = Object.freeze({ FULL: 'FULL', PARTIAL: 'PARTIAL', MANAGED: 'MANAGED', BLOCKED: 'BLOCKED', UNAVAILABLE: 'UNAVAILABLE' });
    const CAPABILITY = Object.freeze({ NATIVE: 'native', MANAGED: 'managed', EMULATED: 'emulated', PARTIAL: 'partial', BLOCKED: 'blocked' });
    class Result {
        constructor(opts = {}) {
            this.status = opts.status ?? 'success';
            this.exitCode = opts.exitCode ?? 0;
            this.stdout = opts.stdout ?? [];
            this.stderr = opts.stderr ?? [];
            this.message = opts.message ?? '';
            this.diagnostic = opts.diagnostic ?? '';
            this.changes = opts.changes ?? [];
            this.meta = opts.meta ?? {};
        }
        addLine(text, cls = 'output') {
            this.stdout.push({ text: String(text ?? ''), cls });
            return this;
        }
        addError(text, detail = '') {
            this.stderr.push({ text: String(text ?? ''), detail: String(detail ?? '') });
            if (this.exitCode === 0) this.exitCode = 1;
            if (this.status === 'success') this.status = 'failure';
            return this;
        }
        addChange(change) {
            this.changes.push(change);
            return this;
        }
        setMessage(msg) {
            this.message = String(msg ?? '');
            return this;
        }
        setDiagnostic(diag) {
            this.diagnostic = String(diag ?? '');
            return this;
        }
        success(msg = '') {
            this.status = 'success';
            this.exitCode = 0;
            if (msg)
                this.message = String(msg);
            return this;
        }
        failure(msg = '') {
            this.status = 'failure';
            this.exitCode = 1;
            if (msg)
                this.message = String(msg);
            return this;
        }
    }
    class CommandError extends Error {
        constructor(code, message, opts = {}) {
            super(message);
            this.name = 'CommandError';
            this.code = String(code || 'COMMAND_ERROR');
            this.command = opts.command || '';
            this.path = opts.path || '';
            this.argument = opts.argument || '';
            this.expected = opts.expected ?? '';
            this.actual = opts.actual ?? '';
            this.suggestion = opts.suggestion || '';
        }
        toResult() {
            const r = new Result().failure(this.message);
            r.stderr.push({ text: `${this.code}: ${this.message}`, detail: this.suggestion ? `Suggestion: ${this.suggestion}` : '' });
            if (this.path)
                r.stderr.push({ text: `path: ${this.path}`, detail: '' });
            return r;
        }
    }
    const parseInteger = value => {
        const n = Number(value);
        return Number.isFinite(n) ? Math.trunc(n) : null;
    };
    const getSnapshot = () => ({ mode: state.mode, cwd: state.cwd, history: state.history.slice(), commands: Array.from(state.commands.keys()), installed: Array.from(state.installedPackages), packages: getPackageInventory?.() || [] });
    const getMode = () => String(state.mode || 'user');
    const jobCompletionListeners = new Set();
    const getJob = value => {
        const key = String(value ?? '').replace(/^%/, '');
        if (!key)
            return null;
        const n = Number(key);
        if (Number.isInteger(n) && state.jobs.has(n))
            return state.jobs.get(n);
        return Array.from(state.jobs.values()).find(job => String(job.pid) === key) || null;
    };
    const createJob = (command, options = {}) => {
        const pid = state.nextPid++;
        const process = {
            pid,
            command,
            state: 'RUNNING',
            nice: options.nice ?? 0,
            uid: state.security.euid,
            sid: pid,
            pgid: pid,
            startedAt: Date.now(),
            shellOwned: true,
            background: true,
            exitCode: null,
            detached: false,
            operationId: options.operationId ?? null
        };
        state.processes.set(pid, process);
        const job = {
            id: state.nextJobId++,
            pid,
            command,
            state: 'RUNNING',
            process,
            detached: false,
            createdAt: Date.now(),
            endedAt: null
        };
        state.jobs.set(job.id, job);
        return job;
    };
    const setJobState = (job, status, exitCode = null) => {
        if (!job)
            return false;
        const next = String(status || 'DONE').toUpperCase();
        job.state = next;
        job.process.state = next === 'RUNNING' ? 'RUNNING' : 'EXIT';
        if (Number.isInteger(exitCode)) {
            job.process.exitCode = exitCode;
        }
        if (next !== 'RUNNING') {
            job.endedAt = Date.now();
            for (const listener of [...jobCompletionListeners]) { try { listener(job); } catch { } }
        }
        return true;
    };
    const waitForManagedJobs = async (identifiers = [], first = false) => {
        const requested = Array.isArray(identifiers) ? identifiers.map(getJob) : [];
        if (Array.isArray(identifiers) && identifiers.length && requested.some(job => !job))
            return { jobs: [], exitCode: 127, missing: true };
        const jobs = identifiers.length ? requested : [...state.jobs.values()].filter(job => job.state === 'RUNNING');
        const pending = jobs.filter(job => job.state === 'RUNNING');
        if (!pending.length) {
            const completed = jobs.filter(job => job.state !== 'RUNNING');
            const chosen = first ? completed.slice(-1) : completed;
            return { jobs: chosen, exitCode: chosen.length ? Number(chosen.at(-1).process?.exitCode ?? 0) : (first ? 127 : 0), missing: false };
        }
        const completed = [];
        await new Promise(resolve => {
            const listener = job => {
                if (!pending.includes(job)) return;
                completed.push(job);
                const allDone = pending.every(item => item.state !== 'RUNNING');
                if (first || allDone) { jobCompletionListeners.delete(listener); resolve(); }
            };
            jobCompletionListeners.add(listener);
            if (pending.every(item => item.state !== 'RUNNING')) { jobCompletionListeners.delete(listener); resolve(); }
        });
        const selected = first ? completed.slice(0, 1) : pending;
        return { jobs: selected, exitCode: selected.length ? Number(selected.at(-1).process?.exitCode ?? 0) : 0, missing: false };
    };
    const terminateJob = (job, exitCode = 143, status = 'TERMINATED') => {
        if (!job)
            return false;
        setJobState(job, status, exitCode);
        void dispatchManagedEvent('TERM');
        const operationId = job.process?.operationId;
        if (operationId) {
            const operation = operationRegistry.get(operationId);
            if (operation)
                operation.cancel();
        }
        return true;
    };
    const setBaseVariables = () => {
        const user = currentUserRecord();
        syncIdentityEnvironment({ loginShell: true });
        [['TERM', 'munitos-web'], ['HOSTNAME', String(state.host || SYSTEM_CONFIG.system.hostname || 'MUNITOS')]].forEach(([k, v]) => state.variables.set(k, v));
        ['SHELL', 'TERM', 'USER', 'LOGNAME', 'HOME', 'PWD', 'OLDPWD', 'PATH', 'HOSTNAME'].forEach(key => state.exported.add(key));
        if (user?.shell) state.variables.set('SHELL', user.shell);
    };
    const ERASED_STORAGE_KEY = 'munitos:origin-storage:erased:v1';
    const clearBrowserOriginStorage = async () => {
        const report = {
            localStorage: false, sessionStorage: false, cookies: 0,
            indexedDB: 0, caches: 0, serviceWorkers: 0, opfsEntries: 0,
            limitations: ['HttpOnly cookies', 'other origins', 'server-side data', 'browser-managed HTTP cache']
        };
                                                                                       
                                                                              
        try { globalThis.__MUNITOS_ORIGIN_STORAGE_ERASED__ = true; } catch { }
        try { globalThis.localStorage?.clear(); report.localStorage = true; } catch { }
        try { globalThis.sessionStorage?.clear(); report.sessionStorage = true; } catch { }

        try {
            const doc = globalThis.document;
            const location = globalThis.location || {};
            const visible = String(doc?.cookie || '').split(';').map(value => value.trim()).filter(Boolean);
            const names = [...new Set(visible.map(value => value.slice(0, value.indexOf('=') < 0 ? value.length : value.indexOf('=')).trim()).filter(Boolean))];
            const pathname = String(location.pathname || '/');
            const paths = new Set(['/']);
            let current = pathname.startsWith('/') ? pathname : `/${pathname}`;
            while (current && current !== '/') {
                paths.add(current);
                current = current.slice(0, current.lastIndexOf('/')) || '/';
            }
            const host = String(location.hostname || '').toLowerCase();
            const domains = new Set();
            if (host && !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) && !host.includes(':') && host !== 'localhost') {
                const parts = host.split('.');
                for (let index = 0; index < Math.max(0, parts.length - 1); index++) domains.add(`.${parts.slice(index).join('.')}`);
            }
            const secure = location.protocol === 'https:' ? '; Secure' : '';
            for (const name of names) {
                for (const path of paths) {
                    try { doc.cookie = `${name}=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=${path}; SameSite=Lax${secure}`; } catch { }
                    for (const domain of domains) {
                        try { doc.cookie = `${name}=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=${path}; Domain=${domain}; SameSite=Lax${secure}`; } catch { }
                    }
                }
                report.cookies++;
            }
                                                                                 
            const cookieStore = globalThis.cookieStore;
            if (cookieStore?.getAll && cookieStore?.delete) {
                const cookies = await cookieStore.getAll();
                for (const cookie of cookies) {
                    try {
                        await cookieStore.delete({ name: cookie.name, domain: cookie.domain, path: cookie.path || '/' });
                        report.cookies++;
                    } catch { }
                }
            }
        } catch { }

        try {
            const idb = globalThis.indexedDB;
            if (idb?.deleteDatabase) {
                const names = new Set(['munitos-fs-v4', 'munitos-fs-v3', 'munitos-fs-v2', 'munitos-fs-v1']);
                if (typeof idb.databases === 'function') {
                    try {
                        const databases = await idb.databases();
                        for (const database of databases || []) if (database?.name) names.add(database.name);
                    } catch { }
                }
                for (const name of names) {
                    const deleted = await new Promise(resolve => {
                        try {
                            const request = idb.deleteDatabase(name);
                            request.onsuccess = () => resolve(true);
                            request.onerror = () => resolve(false);
                            request.onblocked = () => resolve(false);
                        } catch { resolve(false); }
                    });
                    if (deleted) report.indexedDB++;
                }
            }
        } catch { }

        try {
            const cacheStorage = globalThis.caches;
            if (cacheStorage?.keys && cacheStorage?.delete) {
                const keys = await cacheStorage.keys();
                const results = await Promise.allSettled(keys.map(key => cacheStorage.delete(key)));
                report.caches = results.filter(item => item.status === 'fulfilled' && item.value === true).length;
            }
        } catch { }

        try {
            const serviceWorker = globalThis.navigator?.serviceWorker;
            if (serviceWorker?.getRegistrations) {
                const registrations = await serviceWorker.getRegistrations();
                const results = await Promise.allSettled(registrations.map(registration => registration.unregister()));
                report.serviceWorkers = results.filter(item => item.status === 'fulfilled' && item.value === true).length;
            }
        } catch { }

        try {
            const storage = globalThis.navigator?.storage;
            if (storage?.getDirectory) {
                const rootDirectory = await storage.getDirectory();
                const entries = [];
                for await (const [name] of rootDirectory.entries()) entries.push(name);
                for (const name of entries) {
                    try {
                        await rootDirectory.removeEntry(name, { recursive: true });
                        report.opfsEntries++;
                    } catch { }
                }
            }
        } catch { }

                                                                                
                                                                               
        try { globalThis.localStorage?.removeItem(ERASED_STORAGE_KEY); } catch { }
        return Object.freeze(report);
    };
    const resetMunitosEnvironment = async (options = {}) => {
        const eraseOriginStorage = options?.eraseOriginStorage === true;
        if (eraseOriginStorage && Number(state.security?.euid ?? state.security?.uid) !== 0)
            throw new Error('EPERM: only root may erase the complete MUNITOS filesystem');
        state.originStorageErased = eraseOriginStorage;
        cancelAllOperations('factory-reset', { preserveOperationId: options?.operationId });
        if (typeof packageApi.reset === 'function') await packageApi.reset();
        if (!eraseOriginStorage) fs.reset();
        state.cwd = '/home/munitos';
        state.previousDirectory = '/home/munitos';
        state.mode = 'user';
        state.user = 'munitos';
        state.identityStack.length = 0;
        state.session = { authenticated: false, username: '', loginUsername: '', loginAt: 0, tty: 'pts/0' };
        state.history = [];
        state.historyFallback = [];
        state.historyIndex = -1;
        state.completionRules.clear();
        state.managedTraps.clear();
        state.terminalKeymap.clear();
        for (const [key, action] of [['ENTER', 'submit'], ['TAB', 'autocomplete'], ['ARROWUP', 'history-previous'],
            ['ARROWDOWN', 'history-next'], ['ESCAPE', 'cancel'], ['CTRL+L', 'clear'], ['CTRL+C', 'cancel']])
            state.terminalKeymap.set(key, action);
        exitTrapDispatched = false;
        state.draft = '';
        state.variables.clear();
        state.exported.clear();
        state.readonly.clear();
        state.positional = [];
        state.umask = '0022';
        state.shellOptions.clear();
        state.users.clear();
        state.groups.clear();
        state.jobs.clear();
        state.processes.clear();
        state.sessions.clear();
        state.mounts.clear();
        state.blockDevices = [];
        state.usbDevices = [];
        state.namespaces = [];
        state.nextJobId = 1;
        state.nextPid = 2000;
        state.lastExitCode = 0;
        state.packageLifecycle = null;
        if (eraseOriginStorage) {
            await fs.dispose();
            await clearBrowserOriginStorage();
        }
        state.originStorageErased = false;
        await fs.initialize();
        await fs.ready();
        initializeUnifiedIdentity();
        setBaseVariables();
        setMode('user');
        persist();
        return true;
    };
    const shellRegister = (name, spec) => {
        const key = String(name ?? '').toLowerCase().trim();
        if (!key)
            return false;
        const fullSpec = {
            name: key,
            source: 'shell',
            description: spec.description ?? '',
            usage: spec.usage ?? key,
            group: spec.group === 'munitos' ? 'munitos' : 'general',
            status: spec.status ?? CMD_STATUS.FULL,
            capability: spec.capability ?? CAPABILITY.MANAGED,
            aliases: Array.isArray(spec.aliases) ? [...new Set(spec.aliases.map(alias => String(alias ?? '').trim().toLowerCase()).filter(Boolean))] : [],
            options: Array.isArray(spec.options) ? spec.options : [],
            arguments: Array.isArray(spec.arguments) ? spec.arguments : [],
            examples: Array.isArray(spec.examples) ? spec.examples : [],
            executor: typeof spec.executor === 'function' ? spec.executor : null,
            errorPolicy: spec.errorPolicy ?? 'display',
            outputPolicy: spec.outputPolicy ?? 'auto',
            mutatesFilesystem: spec.mutatesFilesystem === true,
            mutatesUsers: spec.mutatesUsers === true,
            mutatesJobs: spec.mutatesJobs === true,
            mutatesEnvironment: spec.mutatesEnvironment === true,
            mutatesSecurity: spec.mutatesSecurity === true,
            mutatesMounts: spec.mutatesMounts === true,
            forbiddenPatterns: Array.isArray(spec.forbiddenPatterns) ? spec.forbiddenPatterns.map(value => String(value)) : []
        };
        if (!fullSpec.executor)
            fullSpec.status = CMD_STATUS.UNAVAILABLE;
        shellRegistry.set(key, fullSpec);
        for (const alias of fullSpec.aliases)
            shellRegistry.set(alias.toLowerCase(), { ...fullSpec, name: alias.toLowerCase(), isAlias: true, target: key });
        return true;
    };
    const shellCommandExists = name => shellRegistry.has(String(name ?? '').toLowerCase()) || Boolean(getSnapshot()?.commands?.includes?.(String(name ?? '').toLowerCase()));
    const shellResolveCommand = name => {
        const key = String(name ?? '').toLowerCase();
        const direct = shellRegistry.get(key);
        if (direct && !direct.isAlias)
            return direct;
        if (direct?.isAlias)
            return shellRegistry.get(direct.target) || null;
        const resolved = resolveCommand(key);
        if (resolved?.source === 'package' || resolved?.source === 'core' || resolved?.source === 'fallback')
            return resolved;
        const snapshot = getSnapshot();
        if (Array.isArray(snapshot?.commands) && snapshot.commands.includes(key))
            return { name: key, description: 'Bridge command', usage: key, group: 'general', status: CMD_STATUS.FULL, capability: CAPABILITY.NATIVE, aliases: [], options: [], arguments: [], examples: [], executor: null, errorPolicy: 'display', outputPolicy: 'auto', source: 'bridge' };
        return null;
    };
    const shellExecute = async (name, args, api = null, ctx = null) => {
        ctx = ctx || api?.__operationContext || null;
        const key = String(name ?? '').toLowerCase();
        const command = resolveCommand(key) || shellResolveCommand(key);
        if (!command)
            return new Result().failure(`bash: ${name}: command not found`).addError(`bash: ${name}: command not found`, 'Command is not registered in the MUNITOS command registry.');
        if (command.source === 'bridge')
            return new Result().addLine(`${key}: bridge command`, 'muted');
        if (!command.executor) {
            const r = new Result().failure(`${key}: unavailable`);
            r.stderr.push({ text: `${key}: command unavailable`, detail: command.description || '' });
            return r;
        }
        try {
            const result = await command.executor({ args: Array.isArray(args) ? args : [], api, ctx, name: key, command });
            if (result instanceof Result) {
                if (command.mutatesFilesystem && ctx?.isActive?.() !== false)
                    fs.persist();
                return result;
            }
            if (Array.isArray(result)) {
                const r = new Result({ exitCode: inferCommandExitCode(result) });
                result.forEach(item => r.addLine(typeof item === 'string' ? item : item?.text ?? '', item?.cls || 'output'));
                return r;
            }
            if (result == null || result === undefined) {
                const r = new Result().success('command completed successfully');
                r.setDiagnostic('stdout: empty by design');
                return r;
            }
            return new Result().addLine(String(result));
        }
        catch (error) {
            if (ctx?.isCancelled?.() || ctx?.isActive?.() === false)
                return new Result({ status: 'cancelled', exitCode: 130 });
            if (error instanceof CommandError)
                return error.toResult();
            return new Result().failure(`${key}: command execution failed`).addError(`${key}: command execution failed`, String(error?.message || error || 'COMMAND_EXECUTION_FAILED'));
        }
    };
    const executeBuiltinCommand = async (name, args = [], api = null, ctx = null) => {
        const requested = String(name ?? '').trim().toLowerCase();
        const registered = shellRegistry.get(requested);
        const target = registered?.isAlias ? shellRegistry.get(registered.target) : registered;
        if (!target || target.source !== 'shell' || target.status === CMD_STATUS.BLOCKED
            || target.capability === CAPABILITY.BLOCKED || typeof target.executor !== 'function')
            return new Result().failure(`builtin: ${requested}: not a managed built-in`);
        if (target.name === 'builtin') return new Result().failure('builtin: recursive dispatch is not permitted');
                                                                                    
                                                                                        
                                                                                      
                                                                         
        const execution = await executeCommandUnit(target.name, ctx || {}, args);
        const result = new Result({ status: execution.exitCode === 0 ? 'success' : 'failure', exitCode: execution.exitCode });
        const decodeLine = line => {
            if (typeof line?.text === 'string') return { text: line.text, cls: line.cls || 'output' };
            const html = String(line?.html || '');
            const match = html.match(/^<span class="([a-z0-9 _-]{1,48})">([\s\S]*)<\/span>$/i);
            if (!match) return { text: html.replace(/<[^>]*>/g, ''), cls: 'output' };
            const text = match[2].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
            return { text, cls: match[1] };
        };
        for (const line of execution.entries || []) {
            const decoded = decodeLine(line);
            result.addLine(decoded.text, decoded.cls);
        }
        return result;
    };
    const shellRegisterSimple = (name, spec) => shellRegister(name, { ...spec, group: spec.group === 'munitos' ? 'munitos' : 'general' });
    const shellResultToEntries = result => {
        if (!(result instanceof Result))
            return [];
        const entries = [];
        for (const item of result.stdout) {
            entries.push(makeLine(item.text, item.cls || 'output'));
        }
        for (const item of result.stderr) {
            entries.push(makeLine(item.text, 'danger'));
            if (item.detail) {
                entries.push(makeLine(item.detail, 'muted'));
            }
        }
        if (result.message && result.status !== 'success' && !result.stderr.length) {
            entries.push(makeLine(result.message, 'danger'));
        }
        if (result.diagnostic && result.status === 'success' && !result.stdout.length) {
            entries.push(makeLine(result.diagnostic, 'muted'));
        }
        for (const change of result.changes) {
            entries.push(makeLine(change, 'muted'));
        }
        return entries;
    };
    const sha256Hex = value => {
        const text = String(value ?? '');
        const bytes = typeof TextEncoder === 'function'
            ? Array.from(new TextEncoder().encode(text))
            : (() => {
                const output = [];
                for (let index = 0; index < text.length; index++) {
                    let code = text.charCodeAt(index);
                    if (code >= 0xd800 && code <= 0xdbff) {
                        const next = text.charCodeAt(index + 1);
                        if (next >= 0xdc00 && next <= 0xdfff) {
                            code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
                            index++;
                        } else {
                            code = 0xfffd;
                        }
                    } else if (code >= 0xdc00 && code <= 0xdfff) {
                        code = 0xfffd;
                    }
                    if (code <= 0x7f) output.push(code);
                    else if (code <= 0x7ff) output.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
                    else if (code <= 0xffff) output.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
                    else output.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
                }
                return output;
            })();
        const bitLength = bytes.length * 8;
        bytes.push(0x80);
        while (bytes.length % 64 !== 56) bytes.push(0);
        const highLength = Math.floor(bitLength / 0x100000000);
        const lowLength = bitLength >>> 0;
        for (let shift = 24; shift >= 0; shift -= 8) bytes.push((highLength >>> shift) & 0xff);
        for (let shift = 24; shift >= 0; shift -= 8) bytes.push((lowLength >>> shift) & 0xff);
        const constants = new Uint32Array([
            0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
            0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
            0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
            0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
            0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
            0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
            0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
            0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
        ]);
        const hash = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
        const words = new Uint32Array(64);
        const rotate = (word, count) => (word >>> count) | (word << (32 - count));
        for (let offset = 0; offset < bytes.length; offset += 64) {
            for (let index = 0; index < 16; index++) {
                const position = offset + index * 4;
                words[index] = ((bytes[position] << 24) | (bytes[position + 1] << 16) | (bytes[position + 2] << 8) | bytes[position + 3]) >>> 0;
            }
            for (let index = 16; index < 64; index++) {
                const x = words[index - 15];
                const y = words[index - 2];
                const s0 = rotate(x, 7) ^ rotate(x, 18) ^ (x >>> 3);
                const s1 = rotate(y, 17) ^ rotate(y, 19) ^ (y >>> 10);
                words[index] = (words[index - 16] + s0 + words[index - 7] + s1) >>> 0;
            }
            let [a,b,c,d,e,f,g,h] = hash;
            for (let index = 0; index < 64; index++) {
                const sum1 = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25);
                const choice = (e & f) ^ (~e & g);
                const temp1 = (h + sum1 + choice + constants[index] + words[index]) >>> 0;
                const sum0 = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22);
                const majority = (a & b) ^ (a & c) ^ (b & c);
                const temp2 = (sum0 + majority) >>> 0;
                h = g; g = f; f = e; e = (d + temp1) >>> 0;
                d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
            }
            hash[0] = (hash[0] + a) >>> 0; hash[1] = (hash[1] + b) >>> 0;
            hash[2] = (hash[2] + c) >>> 0; hash[3] = (hash[3] + d) >>> 0;
            hash[4] = (hash[4] + e) >>> 0; hash[5] = (hash[5] + f) >>> 0;
            hash[6] = (hash[6] + g) >>> 0; hash[7] = (hash[7] + h) >>> 0;
        }
        return Array.from(hash, word => word.toString(16).padStart(8, '0')).join('');
    };
    const constantTimeEqual = (left, right) => {
        const a = String(left ?? '');
        const b = String(right ?? '');
        let difference = a.length ^ b.length;
        const length = Math.max(a.length, b.length);
        for (let index = 0; index < length; index++)
            difference |= (a.charCodeAt(index) || 0) ^ (b.charCodeAt(index) || 0);
        return difference === 0;
    };
    const IDENTITY_FILES = Object.freeze({ credentials: SYSTEM_CONFIG.paths?.shadow || '/etc/shadow' });
    const readIdentityText = (path, errorCode) => {
        const raw = path === IDENTITY_FILES.credentials && typeof fsSystem?.readManagedFile === 'function'
            ? fsSystem.readManagedFile(path)
            : null;
        if (typeof raw !== 'string' || !raw.trim()) throw new Error(`${errorCode}:missing:${path}`);
        return raw;
    };
    const parseColonDatabase = (path, errorCode, minimumFields) => {
        const records = [];
        for (const [index, line] of readIdentityText(path, errorCode).split(/\r?\n/).entries()) {
            if (!line || line.startsWith('#')) continue;
            const fields = line.split(':');
            if (fields.length < minimumFields || !fields[0]) throw new Error(`${errorCode}:invalid-line:${path}:${index + 1}`);
            records.push(fields);
        }
        return records;
    };
    const PASSWORD_HASH_SCHEME = String(SYSTEM_CONFIG.core?.password?.hashScheme || 'pbkdf2-sha256');
    const PASSWORD_HASH_ITERATIONS = Math.max(100000, Number(SYSTEM_CONFIG.core?.password?.iterations) || 600000);
    const PASSWORD_MIN_LENGTH = Math.max(8, Number(SYSTEM_CONFIG.core?.password?.minLength) || 12);
    const PASSWORD_MAX_LENGTH = Math.max(PASSWORD_MIN_LENGTH, Number(SYSTEM_CONFIG.core?.password?.maxLength) || 128);
    const PASSWORD_MAX_BYTES = Math.max(256, Number(SYSTEM_CONFIG.core?.password?.maxBytes) || 1024);
    const bytesToHex = bytes => Array.from(bytes, value => Number(value).toString(16).padStart(2, '0')).join('');
    const hexToBytes = value => {
        const hex = String(value || '');
        if (!/^(?:[a-f0-9]{2})+$/i.test(hex)) throw new Error('MUNITOS_PASSWORD_HASH_INVALID');
        return Uint8Array.from(hex.match(/.{2}/g), pair => Number.parseInt(pair, 16));
    };
    const normalizePassword = value => {
        const raw = String(value ?? '');
        try { return raw.normalize('NFC'); } catch { return raw; }
    };
    const validateNewPassword = value => {
        const password = normalizePassword(value);
        const length = Array.from(password).length;
        let bytes = 0;
        try { bytes = new TextEncoder().encode(password).byteLength; } catch { bytes = password.length * 2; }
        if (length < PASSWORD_MIN_LENGTH) return Object.freeze({ valid: false, reason: `Use at least ${PASSWORD_MIN_LENGTH} characters.` });
        if (length > PASSWORD_MAX_LENGTH || bytes > PASSWORD_MAX_BYTES) return Object.freeze({ valid: false, reason: `Use no more than ${PASSWORD_MAX_LENGTH} characters.` });
        if (!password.trim() || /[\u0000\r\n]/.test(password)) return Object.freeze({ valid: false, reason: 'The password cannot be empty or contain line breaks.' });
        return Object.freeze({ valid: true, reason: '' });
    };
    const passwordCrypto = () => {
        const cryptoApi = globalThis.crypto;
        if (!cryptoApi?.subtle || typeof cryptoApi.getRandomValues !== 'function') {
            const error = new Error('MUNITOS_PASSWORD_CRYPTO_UNAVAILABLE');
            error.code = 'MUNITOS_PASSWORD_CRYPTO_UNAVAILABLE';
            throw error;
        }
        return cryptoApi;
    };
    const derivePasswordBytes = async (password, salt, iterations = PASSWORD_HASH_ITERATIONS) => {
        const cryptoApi = passwordCrypto();
        const material = await cryptoApi.subtle.importKey('raw', new TextEncoder().encode(normalizePassword(password)), 'PBKDF2', false, ['deriveBits']);
        const bits = await cryptoApi.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, material, 256);
        return new Uint8Array(bits);
    };
    const createPasswordHash = async password => {
        const cryptoApi = passwordCrypto();
        const salt = new Uint8Array(16);
        cryptoApi.getRandomValues(salt);
        const derived = await derivePasswordBytes(password, salt, PASSWORD_HASH_ITERATIONS);
        return `${PASSWORD_HASH_SCHEME}$${PASSWORD_HASH_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(derived)}`;
    };
    const isSupportedPasswordHash = hash => /^sha256\$[a-f0-9]{64}$/i.test(String(hash || ''))
        || new RegExp(`^${PASSWORD_HASH_SCHEME}\\$${PASSWORD_HASH_ITERATIONS}\\$[a-f0-9]{32}\\$[a-f0-9]{64}$`, 'i').test(String(hash || ''));
    const findShadowFields = username => parseColonDatabase(IDENTITY_FILES.credentials, 'MUNITOS_SHADOW_INVALID', 2)
        .find(fields => fields[0].toLowerCase() === String(username || '').toLowerCase()) || null;
    const persistShadowFields = (username, update) => {
        const lines = readIdentityText(IDENTITY_FILES.credentials, 'MUNITOS_CREDENTIALS_INVALID').split(/\r?\n/);
        let found = false;
        const today = Math.floor(Date.now() / 86400000);
        const next = lines.map(line => {
            if (!line || line.startsWith('#')) return line;
            const fields = line.split(':');
            if (fields[0].toLowerCase() !== String(username || '').toLowerCase()) return line;
            if (found) throw new Error('MUNITOS_SHADOW_INVALID:duplicate-account');
            found = true;
            while (fields.length < 9) fields.push('');
            update(fields, today);
            return fields.join(':');
        });
        if (!found) throw new Error(`MUNITOS_SHADOW_INVALID:missing-account:${username}`);
        if (typeof fsSystem?.updateManagedFile !== 'function') throw new Error('FS_SYSTEM_FILE_MANAGER_UNAVAILABLE');
        fsSystem.updateManagedFile(IDENTITY_FILES.credentials, `${next.join('\n').replace(/\n+$/, '')}\n`, { mode: 0o600 });
        try { fs.persist?.(); } catch { }
        const account = state.users.get(String(username || '').toLowerCase());
        if (account) account.lastChange = today;
        return true;
    };
    const verifyAccountPassword = async (username, password) => {
        const user = String(username || '').trim().toLowerCase();
        if (!state.users.has(user)) return false;
        const fields = findShadowFields(user);
        const stored = String(fields?.[1] || '');
        const candidate = normalizePassword(password);
        if (/^sha256\$[a-f0-9]{64}$/i.test(stored)) {
            const valid = constantTimeEqual(sha256Hex(candidate), stored.slice(7).toLowerCase());
            if (valid) {
                try {
                    const upgradedHash = await createPasswordHash(candidate);
                    persistShadowFields(user, (row, today) => { row[1] = upgradedHash; row[2] = String(today); });
                } catch (error) {
                    if (error?.code !== 'MUNITOS_PASSWORD_CRYPTO_UNAVAILABLE') throw error;
                }
            }
            return valid;
        }
        const match = stored.match(/^pbkdf2-sha256\$(\d+)\$([a-f0-9]{32})\$([a-f0-9]{64})$/i);
        if (!match || Number(match[1]) !== PASSWORD_HASH_ITERATIONS) return false;
        const salt = hexToBytes(match[2]);
        const expected = match[3].toLowerCase();
        const actual = bytesToHex(await derivePasswordBytes(candidate, salt, PASSWORD_HASH_ITERATIONS));
        return constantTimeEqual(actual, expected);
    };
    const setAccountPassword = async (username, password) => {
        const user = String(username || '').trim().toLowerCase();
        if (!state.session.authenticated) throw new Error('MUNITOS_AUTHENTICATION_REQUIRED');
        if (!state.users.has(user)) throw new Error(`MUNITOS_ACCOUNT_NOT_FOUND:${user}`);
        const authenticatedPrincipal = resolveIdentityName(state.session.loginUsername || state.session.username);
        const administratorSession = currentUser() === 'root' && authenticatedPrincipal === 'root';
        if (user !== currentUser() && !administratorSession) throw new Error('AUTHORIZATION_DENIED');
        const validation = validateNewPassword(password);
        if (!validation.valid) {
            const error = new Error(validation.reason);
            error.code = 'MUNITOS_PASSWORD_POLICY_REJECTED';
            throw error;
        }
        const hash = await createPasswordHash(password);
        persistShadowFields(user, (fields, today) => { fields[1] = hash; fields[2] = String(today); });
        return true;
    };
    const initializeUnifiedIdentity = () => {
        const today = Math.floor(Date.now() / 86400000);
        const shadowRecords = parseColonDatabase(IDENTITY_FILES.credentials, 'MUNITOS_SHADOW_INVALID', 2);
        const configuredAccounts = Array.isArray(SYSTEM_CONFIG.core?.accounts) ? SYSTEM_CONFIG.core.accounts : [];
        const configuredGroups = Array.isArray(SYSTEM_CONFIG.core?.groups) ? SYSTEM_CONFIG.core.groups : [];
        state.users.clear();
        for (const record of configuredAccounts) {
            const id = String(record?.username || '').trim().toLowerCase();
            const uid = Number(record?.uid), gid = Number(record?.gid);
            const home = String(record?.home || ''), shell = String(record?.shell || '');
            if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(id) || !Number.isSafeInteger(uid) || uid < 0 || !Number.isSafeInteger(gid) || gid < 0 || !home.startsWith('/') || !shell.startsWith('/'))
                throw new Error(`MUNITOS_CONFIG_ACCOUNT_INVALID:${id || 'unknown'}`);
            if (state.users.has(id)) throw new Error(`MUNITOS_CONFIG_ACCOUNT_DUPLICATE:${id}`);
            state.users.set(id, {
                username: id, displayName: String(record.displayName || record.gecos || id),
                uid, gid, gecos: String(record.gecos || record.displayName || id), home, shell,
                groups: Array.isArray(record.groups) ? record.groups.map(value => String(value).toLowerCase()) : [],
                lastChange: today, minAge: 0, maxAge: 99999, warnAge: 7, inactive: -1, expire: -1
            });
            if (!fs.exists(home)) fs.mkdirp(home);
        }
        state.groups.clear();
        for (const record of configuredGroups) {
            const name = String(record?.name || '').trim();
            const gid = Number(record?.gid);
            if (!name || !Number.isSafeInteger(gid) || gid < 0 || state.groups.has(name)) throw new Error(`MUNITOS_CONFIG_GROUP_INVALID:${name || 'unknown'}`);
            state.groups.set(name, { name, gid, members: Array.isArray(record.members) ? record.members.map(value => String(value).toLowerCase()) : [] });
        }
        for (const [id, account] of state.users) {
            const fields = shadowRecords.find(item => item[0].toLowerCase() === id);
            if (!fields) throw new Error(`MUNITOS_SHADOW_INVALID:missing-account:${id}`);
            account.groups = account.groups.filter(name => state.groups.has(name));
            const readAge = (index, fallback) => {
                const value = Number(fields[index]);
                return fields[index] === '' || !Number.isSafeInteger(value) ? fallback : value;
            };
            account.lastChange = readAge(2, today);
            account.minAge = readAge(3, 0);
            account.maxAge = readAge(4, 99999);
            account.warnAge = readAge(5, 7);
            account.inactive = readAge(6, -1);
            account.expire = readAge(7, -1);
        }
        for (const fields of shadowRecords) {
            const id = fields[0].toLowerCase();
            const account = state.users.get(id);
            if (!account) throw new Error(`MUNITOS_SHADOW_INVALID:unknown-account:${id}`);
            if (!isSupportedPasswordHash(String(fields[1] || ''))) throw new Error(`MUNITOS_SHADOW_INVALID:hash:${id}`);
        }
        if (state.users.size !== 2 || !state.users.has('root') || !state.users.has('munitos')) throw new Error('MUNITOS_CONFIG_ACCOUNTS_INVALID:expected-root-and-default-user');
        if (state.users.get('root').uid !== 0 || state.users.get('munitos').uid !== 1000) throw new Error('MUNITOS_CONFIG_ACCOUNTS_INVALID:reserved-uid-mismatch');
        if (state.session.authenticated === true) {
            const user = state.session.loginUsername || state.session.username || state.user || SYSTEM_CONFIG.core.defaultUser || 'munitos';
            state.session.loginUsername = user;
            state.sessions.set('pts/0', { ...(state.sessions.get('pts/0') || {}), tty: 'pts/0', username: user, loginAt: state.session.loginAt || Date.now(), pid: 1, idle: 0, host: String(state.host || SYSTEM_CONFIG.system.hostname || 'MUNITOS').toLowerCase() });
        } else {
            state.session.username = '';
            state.session.loginUsername = '';
            state.session.loginAt = 0;
            state.sessions.delete('pts/0');
        }
    };
    const passwordConfigured = username => state.users.has(String(username || '').trim().toLowerCase());
    const beginPasswordFlow = ({ title, username, onSuccess, ctx, maxAttempts = 3 }) => {
        const operation = ctx?.operation || null;
        const appendFn = ctx?.append && typeof ctx.append === 'function' ? ctx.append : appendTranscript;
        appendFn([makeLine(title, 'accent'), makeLine('Password:', 'muted')]);
        let finalized = false;
        let attempts = 0;
        const finish = async (ok, password = '') => {
            if (finalized)
                return [];
            if (!ok) {
                attempts++;
                if (attempts < Math.max(1, maxAttempts))
                    return [makeLine('Authentication failure.', 'danger'), makeLine(`Password: attempt ${attempts + 1}/${Math.max(1, maxAttempts)}`, 'muted')];
                finalized = true;
                clearActiveFlow();
                if (operation) {
                    operation.flowSession = null;
                    operation.setStatus('RUNNING');
                }
                return [makeLine('Authentication failed: too many attempts.', 'danger')];
            }
            finalized = true;
            clearActiveFlow();
            if (operation) {
                operation.flowSession = null;
                operation.setStatus('RUNNING');
            }
            return typeof onSuccess === 'function' ? await onSuccess(password) : [makeLine('Authentication successful.', 'accent')];
        };
        const flow = {
            step: 'password',
            _operationId: operation?.id || null,
            next: async (input) => finish(await verifyAccountPassword(username, input), input),
            cancel: async () => {
                finalized = true;
                clearActiveFlow();
                if (operation) {
                    operation.flowSession = null;
                    operation.setStatus('RUNNING');
                }
                return [makeLine('Authentication cancelled.', 'muted')];
            },
            resume: () => [makeLine('Waiting for password input.', 'muted')],
            status: () => ({ active: !finalized, finalized, step: finalized ? 'idle' : 'password', inputType: finalized ? 'text' : 'password' })
        };
        if (operation) {
            operation.flowSession = flow;
            operation.setStatus('WAITING');
            setActiveFlow(flow, operation);
        }
        else
            setActiveFlow(flow, null);
        return flow;
    };
    const ensureAuthenticated = name => {
        if (state.session.authenticated === true)
            return null;
        const requested = String(name || '').trim().toLowerCase();
        const canonical = state.aliases.get(requested) || requested;
        if (canonical === 'login' || canonical === 'logout' || canonical === 'help' || canonical === 'munitos' || requested === 'lkernel')
            return null;
        return [makeLine('You are not logged in.', 'danger'), makeLine('Use "login [USERNAME]" to start a managed session.', 'muted')];
    };
    kernelServices.runtime.bindCore({
        state,
        fs: Object.freeze({ runtime: fs.runtime }),
        coreApi: () => globalThis[Symbol.for('MUNITOS.core.internal')] || null,
        authorize: action => {
            if (!state.session.authenticated) return false;
            if (action === 'package.manage') return currentUser() === 'root';
            if (action === 'package.execute') return true;
            return currentUser() === 'root';
        },
        registerCommand,
        unregisterCommand,
        append: appendTranscript,
        syncLiveEntries,
        refreshStaticRuntimeState,
        persist,
        requestQuestion,
        setActiveFlow,
        clearActiveFlow,
        unregisterPackageCommands,
        makeLine,
        makeSpacer
    });
    const apiRef = Object.freeze({
        registerCommand,
        unregisterCommand,
        registerFallbackCommand,
        unregisterFallbackCommand,
        setMode,
        snapshotIdentity,
        restoreIdentity,
        pushIdentity,
        popIdentity,
        switchUser,
        enterRoot,
        enterUser,
        resolveIdentityName,
        getIdentityLabel,
        loginAs,
        logoutSession,
        runAsRoot,
        canSudo,
        setCwd,
        setUIBridge,
        renderEntry: entry => uiCall('renderEntry', entry),
        clear: clearTranscript,
        append: entries => appendTranscript(Array.isArray(entries) ? entries : []),
        line: makeLine,
        spacer: makeSpacer,
        snapshot: () => ({
            mode: state.mode,
            cwd: state.cwd,
            kernel: kernelRuntimeSnapshot(),
            worker: globalThis.MUNITOSWorkerAPI?.status?.() || null,
            fs: typeof fs.stats === 'function' ? fs.stats() : null,
            history: state.history.slice(),
            commands: Array.from(state.commands.keys()),
            installed: Array.from(state.installedPackages),
            antivirusAvailable: Boolean(packageApi.antivirusAvailable?.()),
            packageInventory: getPackageInventory?.() || [],
            packages: Array.from(state.pkgRegistry.values())
        }),
        getMode: () => state.mode,
        runCommand,
        requestQuestion,
        cancelAllOperations,
        resetMunitosEnvironment,
        help: () => helpLines(),
        package: Object.freeze({
            ensureLoaded: (name, ctx) => packageApi.ensurePackageLoaded?.(name, ctx),
            registry: () => packageApi.getPackageRegistry?.() || [],
            getPackageStatus: name => packageApi.getPackageStatus?.(name) || null,
            getPackageInventory: () => packageApi.getPackageInventory?.() || [],
            repairRegistry: () => packageApi.repairRegistry?.() || { reindexed: 0, repaired: 0, skippedCorrupted: 0 },
            refreshPackageHashes: ctx => packageApi.refreshPackageHashes?.(ctx),
            reinstallPackage: (name, ctx) => packageApi.reinstallPackage?.(name, ctx),
            removePackage: (name, ctx) => packageApi.removePackage?.(name, ctx)
        })
    });
    const createScopedStateView = allowedFields => {
        const allowed = new Set(allowedFields);
        return new Proxy(Object.create(null), {
            get(_target, key) {
                if (typeof key !== 'string' || !allowed.has(key)) return undefined;
                return state[key];
            },
            set(_target, key, value) {
                if (typeof key !== 'string' || !allowed.has(key)) return false;
                state[key] = value;
                return true;
            },
            has(_target, key) { return typeof key === 'string' && allowed.has(key); },
            ownKeys() { return [...allowed]; },
            getOwnPropertyDescriptor(_target, key) {
                if (typeof key !== 'string' || !allowed.has(key)) return undefined;
                return { configurable: true, enumerable: true, get: () => state[key], set: value => { state[key] = value; } };
            },
            defineProperty() { return false; },
            deleteProperty() { return false; }
        });
    };
    const commandSession = createScopedStateView([
        'aliases', 'blockDevices', 'bootAt', 'clock', 'commands', 'cpu', 'cwd', 'exported',
        'gpu', 'groups', 'historyFallback', 'host', 'identityStack',
        'jobs', 'kernel', 'language', 'memory', 'mode', 'mounts', 'namespaces', 'nextPid',
        'os', 'packages', 'positional', 'previousDirectory', 'processes',
        'readonly', 'resolution', 'security', 'session', 'sessions', 'shell', 'shellOptions',
        'startedAt', 'terminal', 'tty', 'umask', 'uptime', 'usbDevices', 'user', 'users', 'variables'
    ]);
    const uiSession = createScopedStateView([
        'cwd', 'host', 'kernel', 'os', 'transcript'
    ]);
    const commandFileSystemMethods = [
        'archive', 'byteLength', 'bytes', 'chmod', 'chown', 'content', 'copy', 'crc32',
        'create', 'existsExact', 'fromBytes', 'humanSize', 'inspect', 'integrity', 'isEmpty',
        'lines', 'link', 'list', 'md5', 'mkdir', 'mkdirp', 'mkfifo', 'modeString',
        'normalize', 'parseDuration', 'remove', 'move', 'setAcl', 'setAttributes', 'size', 'sleep',
        'stats', 'touch', 'walk', 'write'
    ];
    const commandFileSystem = Object.freeze(Object.fromEntries(commandFileSystemMethods
        .filter(name => typeof fs[name] === 'function' || (name === 'archive' && fs.archive))
        .map(name => [name, name === 'archive' ? Object.freeze({
            ...(typeof fs.archive?.create === 'function' ? { create: (...args) => fs.archive.create(...args) } : {}),
            ...(typeof fs.archive?.list === 'function' ? { list: (...args) => fs.archive.list(...args) } : {}),
            ...(typeof fs.archive?.extract === 'function' ? { extract: (...args) => fs.archive.extract(...args) } : {})
        }) : (...args) => fs[name](...args)])));
    const cloneDiagnosticValue = value => {
        try { return value == null ? value : JSON.parse(JSON.stringify(value)); }
        catch { return {}; }
    };
    let uiDiagnosticsProvider = null;
    let uiDiagnosticsBound = false;
    const bindUiDiagnosticsProvider = provider => {
        if (typeof provider !== 'function' || uiDiagnosticsBound) return false;
        uiDiagnosticsProvider = provider;
        uiDiagnosticsBound = true;
        return true;
    };
    const getUiDiagnostics = () => {
        try {
            const value = uiDiagnosticsProvider?.();
            return value && typeof value === 'object' ? value : {};
        }
        catch { return {}; }
    };
    const getUiOptimizer = () => getUiDiagnostics().optimizer || null;
    const getBootOptimizer = () => getUiDiagnostics().boot || null;
    const runtimeDiagnostics = Object.freeze({
        snapshot: () => cloneDiagnosticValue(getUiOptimizer()?.snapshot?.() || {}),
        bootSnapshot: () => cloneDiagnosticValue(getBootOptimizer()?.snapshot?.() || {}),
        boot: async () => cloneDiagnosticValue(await getUiOptimizer()?.boot?.() || {}),
        scan: async () => cloneDiagnosticValue(await getUiOptimizer()?.scan?.() || {}),
        capabilities: () => cloneDiagnosticValue(getUiOptimizer()?.capabilities?.() || {}),
        experimental: () => cloneDiagnosticValue(getUiOptimizer()?.experimental?.() || {}),
        isolation: () => cloneDiagnosticValue(getUiOptimizer()?.isolation?.() || {}),
        windowingEngine: Object.freeze({ status: () => cloneDiagnosticValue(getUiOptimizer()?.windowingEngine?.status?.() || {}) }),
        render: Object.freeze({ status: () => cloneDiagnosticValue(getUiOptimizer()?.render?.status?.() || {}) }),
        cache: Object.freeze({
            status: () => cloneDiagnosticValue(getUiOptimizer()?.cache?.status?.() || {}),
            clear: () => getUiOptimizer()?.cache?.clear?.() ?? false,
            sweep: () => getUiOptimizer()?.cache?.sweep?.() ?? false
        }),
        network: Object.freeze({ scan: () => cloneDiagnosticValue(getUiOptimizer()?.network?.scan?.() || {}) }),
        resources: Object.freeze({
            rebalance: () => cloneDiagnosticValue(getUiOptimizer()?.resources?.rebalance?.() || {}),
            status: () => cloneDiagnosticValue(getUiOptimizer()?.resources?.status?.() || {})
        }),
        optimize: async initial => cloneDiagnosticValue(await getUiOptimizer()?.optimize?.(initial) || {}),
        tune: async () => cloneDiagnosticValue(await getUiOptimizer()?.tune?.() || {}),
        benchmark: async () => cloneDiagnosticValue(await getUiOptimizer()?.benchmark?.() || {}),
        cleanup: async options => cloneDiagnosticValue(await getUiOptimizer()?.cleanup?.(options || {}) || {})
    });
    const commandsApi = Object.freeze({
        session: commandSession,
        runtimeDiagnostics,
        Result,
        CMD_STATUS,
        CAPABILITY,
        shellRegistry,
        shellRegister,
        shellRegisterSimple,
        registerFallbackCommand,
        unregisterFallbackCommand,
        shellCommandExists,
        shellResolveCommand,
        shellExecute,
        shellResultToEntries,
        clearTranscript,
        currentUser,
        currentUserLabel,
        currentUserRecord,
        snapshotIdentity,
        restoreIdentity,
        pushIdentity,
        popIdentity,
        switchUser,
        enterRoot,
        enterUser,
        resolveIdentityName,
        getIdentityLabel,
        loginAs,
        logoutSession,
        runAsRoot,
        canSudo,
        parseInteger,
        getSnapshot,
        createJob,
        getJob,
        setJobState,
        waitForManagedJobs,
        terminateJob,
        executeBuiltinCommand,
        executeInput: (input, ctx = {}) => executeManagedInput(input, { ...ctx, managedEvalDepth: (Number(ctx?.managedEvalDepth) || 0) + 1, suppressTrapEvents: true }, { suppressTrapEvents: true }),
        executionStack: () => Object.freeze(state.executionStack.map(frame => Object.freeze({ ...frame }))),
        terminalKeymap: Object.freeze({ set: setTerminalKeyBinding, remove: removeTerminalKeyBinding, list: getTerminalKeyBindings, resolve: getTerminalKeyAction }),
        completion: Object.freeze({ register: registerCompletionRule, remove: removeCompletionRule, list: listCompletionRules, setOption: setCompletionOption, candidates: completionCandidates }),
        managedEvents: Object.freeze({ list: listManagedTraps, set: setManagedTrap, dispatch: dispatchManagedEvent }),
        cancelAllOperations,
        requestQuestion,
        makeLine,
        makeSpacer,
        setMode,
        setCwd,
        updatePrompt,
        updateCaret,
        appendTranscript,
        resolveCommand,
        helpLines,
        commandList,
        setActiveFlow,
        clearActiveFlow,
        beginPasswordFlow,
        verifyAccountPassword,
        setAccountPassword,
        validateNewPassword,
        passwordConfigured,
        getRemotePackageDisplayName,
        normalizeInstallSource,
        resolveInstallMode,
        installPackage,
        reinstallPackages,
        packageFailLines,
        markPackageStatus,
        getPackageStatus,
        getPackageInventory,
        refreshPackageHashes,
        refreshStaticRuntimeState,
        refreshDynamicRuntimeState,
        syncLiveEntries,
        persist,
        persistPackageRegistry,
        persistPackageCache,
        package: apiRef.package,
        filesystem: commandFileSystem,
        registerCommand,
        unregisterCommand,
        run: runCommand,
        registry: shellRegistry,
        scheduler: kernelServices.kernel.scheduler
    });
    const uiRuntime = Object.freeze({
        submitInput,
        navigateHistory,
        autocompleteInput,
        getKeyAction: getTerminalKeyAction,
        dispatchManagedEvent,
        getInputStatus: () => {
            const flow = state.activeFlow;
            let status = null;
            try { status = flow?.status?.() || null; } catch { status = null; }
            return Object.freeze({ active: Boolean(flow) && status?.active !== false, step: String(status?.step || (flow ? 'waiting' : 'idle')), inputType: status?.inputType === 'password' ? 'password' : 'text', operationId: state.activeFlowOperationId || null });
        },
        setDraft: value => { state.draft = String(value ?? ''); return state.draft; },
        getOperation: id => operationRegistry.get(id) || null,
        getOperations: () => Array.from(operationRegistry.values()),
        createEntryRecord,
        isPackageLifecycleOutputBlocked,
        clearTranscript,
        appendTranscript,
        syncLiveEntries: () => uiCall('syncLiveEntries'),
        updatePrompt: () => uiCall('updatePrompt'),
        updateCaret: () => uiCall('updateCaret'),
        focusInput: () => uiCall('focusInput'),
        scrollToBottom: () => uiCall('scrollToBottom')
    });
    const uiApi = Object.freeze({
        session: uiSession,
        runtime: uiRuntime,
        line: makeLine,
        spacer: makeSpacer,
        setBridge: setUIBridge,
        bindDiagnosticsProvider: bindUiDiagnosticsProvider
    });
    const initializeSystem = async () => {
        uiCall('setStatus', 'Initializing managed filesystem...', 'loading');
        fs.initialize();
        await fs.ready();
        uiCall('setStatus', 'Restoring system identity and session...', 'loading');
        initializeUnifiedIdentity();
        setBaseVariables();
        restore();
        initializeUnifiedIdentity();
        const authenticated = state.session.authenticated === true && state.users.has(String(state.session.username || ''))
            ? true
            : authenticationRequired ? false : loginAs('munitos', { resetHome: true });
        if (!authenticated && !authenticationRequired) throw new Error('Unable to establish the default MUNITOS user session.');
        setBaseVariables();
        notifyIdentityUI();
        updatePrompt();
        updateCaret();
        refreshStaticRuntimeState();
        refreshDynamicRuntimeState();
        const transcript = [
            makeLine(`MUNITOS Web Terminal ${FILE_VERSION}`, 'output'),
            makeSpacer(),
            makeLine('MUNITOS managed command runtime. Commands execute through the Core-owned registry and parser.', 'muted'),
            makeLine('Commands run in the MUNITOS runtime and operate on its managed filesystem.', 'muted'),
            makeLine('Files are stored in the MUNITOS Virtual Filesystem and managed persistence layer.', 'muted'),
            makeSpacer(),
            makeLine('Welcome to MUNITOS.', 'output'),
            ...(authenticationRequired ? [makeLine('Previous session invalidated. Authenticate with `login User` or `login Administrator`.', 'warning'), makeSpacer()] : []),
            makeSpacer(),
            makeLine('Type "help" to explore available commands.', 'muted'),
            makeSpacer()
        ].map(createEntryRecord);
        uiCall('setStatus', 'Restoring installed packages and runtime services...', 'loading');
        const restoreOutput = await reinstallPackages(null, { background: true });
        if (Array.isArray(restoreOutput) && restoreOutput.length)
            transcript.push(...restoreOutput.map(createEntryRecord));
        refreshStaticRuntimeState();
        refreshDynamicRuntimeState();
        persist();
        uiCall('setStatus', 'MUNITOS is ready.', 'ready');
        return Object.freeze({ transcript, snapshot: coreSnapshot() });
    };
    const initializeCore = () => {
        if (coreInitializationPromise) return coreInitializationPromise;
        coreLifecycleState = 'initializing';
        coreInitializationCount++;
        coreInitializationPromise = Promise.resolve().then(initializeSystem).then(result => {
            coreLifecycleState = 'ready';
            return result;
        }, error => {
            coreLifecycleState = 'failed';
            throw error;
        });
        return coreInitializationPromise;
    };
    const retryCoreInitialization = () => {
        if (coreLifecycleState !== 'failed') return initializeCore();
        coreInitializationPromise = null;
        coreLifecycleState = 'idle';
        return initializeCore();
    };
    const getCoreLifecycleStatus = () => Object.freeze({ state: coreLifecycleState, initializationCount: coreInitializationCount });
    const coreSnapshot = () => Object.freeze({
        mode: state.mode,
        cwd: state.cwd,
        user: state.user,
        host: state.host,
        os: state.os,
        kernel: state.kernel,
        installed: Object.freeze(Array.from(state.installedPackages)),
        packageInventory: Object.freeze(getPackageInventory?.() || [])
    });
    const internalCoreApi = Object.freeze({
        version: FILE_VERSION,
        getMode: () => state.mode,
        flags: Object.freeze({ canonicalGlobal: true, scopedConsumerAPIs: true, rawStateHidden: true, lifecycleNamespace: true }),
        snapshot: () => Object.freeze({
            ...coreSnapshot(), kernel: kernelRuntimeSnapshot(),
            worker: globalThis.MUNITOSWorkerAPI?.status?.() || null,
            fs: typeof fs.stats === 'function' ? fs.stats() : null,
            commandCount: state.commands.size,
            antivirusAvailable: Boolean(packageApi.antivirusAvailable?.())
        }),
        lifecycle: Object.freeze({ initialize: initializeCore, retry: retryCoreInitialization, status: getCoreLifecycleStatus, reset: (options = {}) => resetMunitosEnvironment(options) }),
        commands: commandsApi,
        ui: uiApi,
        kernel: Object.freeze({ snapshot: kernelRuntimeSnapshot, capabilities: () => kernel.capabilities(), probe: () => kernel.probe() })
    });
    const coreInternalKey = Symbol.for('MUNITOS.core.internal');
    Object.defineProperty(globalThis, coreInternalKey, { value: internalCoreApi, writable: false, configurable: false, enumerable: false });
    const stateListeners = new Set();
    const publicStateSnapshot = () => Object.freeze({ ...coreSnapshot(), authenticated: state.session.authenticated === true, session: Object.freeze({ username: String(state.session.username || ''), authenticated: state.session.authenticated === true, loginAt: Number(state.session.loginAt) || 0 }) });
    const publishState = () => {
        const snapshot = publicStateSnapshot();
        for (const listener of [...stateListeners]) { try { listener(snapshot); } catch { } }
        try { globalThis.dispatchEvent(new CustomEvent('munitos:core-state', { detail: snapshot })); } catch { }
        return snapshot;
    };
    const canAuthorize = (permission, resource = null) => {
        const action = String(permission || '').trim().toLowerCase();
        if (!action) return false;
        if (action.startsWith('filesystem.')) return true;
        if (!state.session.authenticated) return false;
        if (currentUser() === 'root') return true;
        if (['filesystem.read', 'filesystem.list', 'filesystem.stat'].includes(action)) return true;
        if (action === 'filesystem.create') {
            if (typeof resource !== 'string' || !resource.trim()) return false;
            try { return fs.canCreateAt(String(resource)) === true; } catch { return false; }
        }
        if (['filesystem.write', 'filesystem.append', 'filesystem.copy', 'filesystem.move', 'filesystem.rename', 'filesystem.remove'].includes(action)) {
            if (typeof resource !== 'string' || !resource.trim()) return false;
            try { return fs.exists(String(resource)); } catch { return false; }
        }
        if (action === 'package.manage' || action === 'system.manage' || action === 'user.manage') return canSudo(currentUser());
        return identityAllows(action, currentUser());
    };
    const requireAuthorization = (permission, resource = null) => {
        if (!canAuthorize(permission, resource)) { const error = new Error('AUTHORIZATION_DENIED'); error.code = 'AUTHORIZATION_DENIED'; throw error; }
        return true;
    };
    const notifyFilesystemChange = (operation, paths, result) => {
        try { globalThis.dispatchEvent(new CustomEvent('munitos:filesystem-change', { detail: Object.freeze({ operation, paths: Object.freeze((Array.isArray(paths) ? paths : [paths]).map(value => String(value || ''))) }) })); } catch { }
        return result;
    };
    const publicApi = Object.freeze({
        version: FILE_VERSION,
        config: () => SYSTEM_CONFIG,
        system: Object.freeze({
            hostname: Object.freeze({
                get: () => String(state.host || SYSTEM_CONFIG.system.hostname || 'MUNITOS'),
                set: value => {
                    const hostname = String(value ?? '').trim();
                    if (!/^[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?$/.test(hostname) || hostname.split('.').some(label => !label || label.length > 63)) throw new TypeError('HOSTNAME_INVALID');
                    if (!state.session.authenticated || !canSudo(currentUser())) { const error = new Error('AUTHORIZATION_DENIED'); error.code = 'AUTHORIZATION_DENIED'; throw error; }
                    state.host = hostname;
                    state.variables.set('HOSTNAME', hostname);
                    try { globalThis.localStorage?.setItem(SYSTEM_RUNTIME_STORAGE_KEY, JSON.stringify({ hostname })); } catch { }
                    try { fs.runtime?.refreshFiles?.(); } catch { }
                    persist();
                    updatePrompt();
                    publishState();
                    return hostname;
                }
            })
        }),
        lifecycle: Object.freeze({ boot: initializeCore, status: getCoreLifecycleStatus, retry: retryCoreInitialization, shutdown: async () => { await dispatchManagedEvent('EXIT'); cancelAllOperations('shutdown'); await kernel.shutdown(); await fs.dispose(); return true; }, reset: async (options = {}) => await resetMunitosEnvironment(options) }),
        session: Object.freeze({
            current: () => Object.freeze({ ...snapshotIdentity(), authenticated: state.session.authenticated === true }),
            login: async (username, password = '', options = {}) => {
                const target = resolveIdentityName(username);
                if (state.session.authenticated || !target || !state.users.has(target)) return false;
                if (passwordConfigured(target) && !(await verifyAccountPassword(target, password))) return false;
                return loginAs(target, options);
            },
            logout: logoutSession,
            switchUser: async (username, options = {}) => {
                const target = resolveIdentityName(username);
                if (!state.session.authenticated || !target || !state.users.has(target)) return false;
                if (target !== currentUser() && passwordConfigured(target) && !(await verifyAccountPassword(target, options.password || ''))) return false;
                const safeOptions = { ...options };
                delete safeOptions.password;
                return switchUser(target, safeOptions);
            }
        }),
        authorization: Object.freeze({ can: canAuthorize, require: requireAuthorization }),
        commands: Object.freeze({
            register: (name, metadata = {}, options = {}) => registerCommand(name, metadata, options),
            unregister: name => unregisterCommand(name),
            execute: async (input, context = {}) => { const result = await runCommand(input, context); publishState(); return result; },
            resolve: name => { const command = resolveCommand(name); return command ? Object.freeze({ name: command.name, description: command.description, usage: command.usage, source: command.source }) : null; },
            list: () => Object.freeze(commandList().map(command => Object.freeze({ name: command.name, description: command.description, usage: command.usage, source: command.source }))),
            requestQuestion
        }),
        filesystem: Object.freeze({
            read: path => { requireAuthorization('filesystem.read', String(path)); return fs.text(path); },
            readBytes: path => { requireAuthorization('filesystem.read', String(path)); return fs.read(path); },
            write: (path, content, options = {}) => { requireAuthorization('filesystem.write', String(path)); return notifyFilesystemChange('write', path, fs.write(path, content, options)); },
            writeBytes: (path, bytes, options = {}) => { requireAuthorization('filesystem.write', String(path)); return notifyFilesystemChange('write', path, fs.write(path, bytes, options)); },
            append: (path, content, options = {}) => { requireAuthorization('filesystem.append', String(path)); return notifyFilesystemChange('append', path, fs.append(path, content, options)); },
            createFile: (path, content = '', options = {}) => { const target = fs.normalize(path); const parent = target.slice(0, target.lastIndexOf('/')) || '/'; requireAuthorization('filesystem.create', parent); return notifyFilesystemChange('create-file', target, fs.create(target, content, options)); },
            createDirectory: (path, options = {}) => { const target = fs.normalize(path); const parent = target.slice(0, target.lastIndexOf('/')) || '/'; requireAuthorization('filesystem.create', parent); return notifyFilesystemChange('create-directory', target, fs.mkdir(target, options)); },
            copy: (source, destination, options = {}) => { requireAuthorization('filesystem.copy', String(source)); return notifyFilesystemChange('copy', [source, destination], fs.copy(source, destination, options)); },
            move: (source, destination, options = {}) => { requireAuthorization('filesystem.move', String(source)); return notifyFilesystemChange('move', [source, destination], fs.move(source, destination, options)); },
            rename: (path, name) => {
                const source = fs.normalize(String(path));
                const nextName = String(name ?? '').normalize('NFC');
                if (!nextName || nextName === '.' || nextName === '..' || /[\/\0]/.test(nextName) || nextName.length > 255)
                    throw new TypeError('FS_NAME_INVALID');
                requireAuthorization('filesystem.rename', source);
                const parent = source.slice(0, source.lastIndexOf('/')) || '/';
                const destination = `${parent === '/' ? '' : parent}/${nextName}` || '/';
                const renamed = fs.move(source, destination);
                return notifyFilesystemChange('rename', [source, destination], renamed);
            },
            remove: (path, options = {}) => { requireAuthorization('filesystem.remove', String(path)); return notifyFilesystemChange('remove', path, fs.remove(path, options)); },
            list: (path = '/', options = {}) => { requireAuthorization('filesystem.list', String(path)); return fs.list(path, options); },
            stat: (path, options = {}) => { requireAuthorization('filesystem.stat', String(path)); return fs.stat(path, options); },
            size: path => { const target = String(path); const record = fs.stat(target); if (!record) return 0; requireAuthorization(record.kind === 'dir' ? 'filesystem.list' : 'filesystem.read', target); return fs.size(target); },
            stats: () => { requireAuthorization('filesystem.list', '/'); return fs.stats(); },
            exists: path => { requireAuthorization('filesystem.stat', String(path)); return fs.exists(path); }
        }),
        packages: Object.freeze({
            install: (...args) => kernel.packages.install(...args),
            update: (...args) => kernel.packages.update(...args),
            remove: (...args) => kernel.packages.remove(...args),
            execute: (...args) => kernel.packages.execute(...args),
            list: (...args) => kernel.packages.list(...args),
            get: (...args) => kernel.packages.get(...args)
        }),
        state: Object.freeze({ snapshot: publicStateSnapshot, subscribe: listener => {
            if (typeof listener !== 'function') throw new TypeError('CORE_SUBSCRIBER_REQUIRED');
            stateListeners.add(listener); try { listener(publicStateSnapshot()); } catch { }
            return () => stateListeners.delete(listener);
        } })
    });
    Object.defineProperty(globalThis, 'MUNITOSCoreAPI', { value: publicApi, writable: false, configurable: false, enumerable: true });
    try { globalThis.dispatchEvent(new Event('MUNITOSCoreReady')); publishState(); } catch { }
})();
