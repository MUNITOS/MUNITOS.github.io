(() => {
    'use strict';
    const FILE_VERSION = '3.0.0';
    if (window.MUNITOSCommandsReady === true)
        return;
    const core = globalThis[Symbol.for('MUNITOS.core.internal')];
    if (!core?.commands || typeof core.commands.registerCommand !== 'function') {
        const status = document.getElementById('screenStatus');
        if (status) {
            status.textContent = 'MUNITOS Core failed to initialize commands.';
        }
        return;
    }
    const services = core.commands;
    if (!services) {
        const status = document.getElementById('screenStatus');
        if (status) {
            status.textContent = 'MUNITOS command services are unavailable.';
        }
        return;
    }
    const {
        session, Result, CMD_STATUS, CAPABILITY,
        shellRegistry, shellRegister, shellRegisterSimple, shellCommandExists, shellResolveCommand,
        shellExecute, shellResultToEntries, clearTranscript, filesystem,
        currentUser, currentUserRecord, currentUserLabel, getIdentityLabel,
        snapshotIdentity, restoreIdentity, pushIdentity, popIdentity, switchUser,
        enterRoot, enterUser, resolveIdentityName, loginAs, logoutSession, runAsRoot, canSudo,
        createJob, getJob, setJobState, waitForManagedJobs, terminateJob,
        executeBuiltinCommand, executeInput, executionStack, terminalKeymap, completion,
        managedEvents, cancelAllOperations, parseInteger, getSnapshot,
        makeLine, makeSpacer, setMode, setCwd, updatePrompt, updateCaret,
        appendTranscript, resolveCommand, commandList, setActiveFlow, clearActiveFlow,
        beginPasswordFlow, verifyAccountPassword, setAccountPassword, validateNewPassword, passwordConfigured, requestQuestion,
        getRemotePackageDisplayName, normalizeInstallSource, resolveInstallMode,
        installPackage, reinstallPackages, packageFailLines,
        markPackageStatus, refreshStaticRuntimeState, refreshDynamicRuntimeState,
        syncLiveEntries, persist, persistPackageRegistry, persistPackageCache
    } = services;
        const createCommandHelpers = dependencies => {
        const { core, session, filesystem, refreshStaticRuntimeState, refreshDynamicRuntimeState, Result } = dependencies || {};
        if (!core || !session || !filesystem || typeof Result !== 'function') {
            throw new TypeError('MUNITOS_COMMAND_CONFIG_DEPENDENCY_INVALID');
        }
    const displayPosixPath = value => { const normalized = String(value || '/').replaceAll('\\', '/').replace(/\/{2,}/g, '/'); return normalized.startsWith('/') ? normalized : `/${normalized}`; };
    const displayAccountName = value => { const key = String(value ?? '').trim().toLowerCase(); const record = session.users?.get(key); return String(record?.displayName || record?.gecos || value || ''); };
    const eraseMunitosFilesystem = async operationId => await core.lifecycle?.reset?.({ eraseOriginStorage: true, operationId }) === true;
    const INFO_VALUE_LIMIT = 100;
    const truncateInfoValue = value => {
        const text = String(value ?? 'Unknown').replace(/\s+/g, ' ').trim() || 'Unknown';
        const chars = Array.from(text);
        if (chars.length <= INFO_VALUE_LIMIT)
            return text;
        return `${chars.slice(0, INFO_VALUE_LIMIT - 3).join('')}...`;
    };
    const readBrowserHighEntropy = async () => {
        const uaData = globalThis.navigator?.userAgentData;
        if (!uaData || typeof uaData.getHighEntropyValues !== 'function') return {};
        try {
            const value = await uaData.getHighEntropyValues(['architecture', 'bitness', 'model', 'platformVersion']);
            return value && typeof value === 'object' ? value : {};
        } catch { return {}; }
    };
    const inferBrowserArchitecture = (hints, nav) => {
        const raw = String(hints?.architecture || '').trim().toLowerCase();
        const bits = String(hints?.bitness || '').trim();
        if (raw === 'x86') return bits === '64' ? 'x86_64' : bits === '32' ? 'i686' : 'x86';
        if (['x86_64', 'amd64', 'x64'].includes(raw)) return 'x86_64';
        if (['i386', 'i486', 'i586', 'i686', 'x86-32'].includes(raw)) return 'i686';
        if (['arm64', 'aarch64'].includes(raw)) return 'aarch64';
        if (raw === 'arm') return bits === '64' ? 'aarch64' : bits === '32' ? 'armv7l' : 'arm';
        if (raw) return raw.replace(/[^a-z0-9_.-]/g, '') || 'Unknown';

                                                                                 
                                                                                    
        const source = `${String(nav?.platform || '')} ${String(nav?.userAgent || '')} ${String(nav?.userAgentData?.platform || '')}`.toLowerCase();
        if (/(?:aarch64|arm64)/i.test(source)) return 'aarch64';
        if (/(?:x86_64|amd64|x64|win64)/i.test(source)) return 'x86_64';
        if (/(?:i[3-6]86|x86-32)/i.test(source)) return 'i686';
        if (/(?:^|\W)arm(?:v[0-9]+)?(?:$|\W)/i.test(source)) return 'arm';
        return 'Unknown';
    };
    const readBrowserCpuInfo = async () => {
        const nav = globalThis.navigator || {};
        const hints = await readBrowserHighEntropy();
        const logicalProcessors = Number.isSafeInteger(nav.hardwareConcurrency) && nav.hardwareConcurrency > 0
            ? nav.hardwareConcurrency : null;
        const architecture = inferBrowserArchitecture(hints, nav);
        const inferred64 = ['x86_64', 'aarch64', 'ppc64', 's390x', 'riscv64'].includes(architecture);
        const inferred32 = ['i686', 'armv7l', 'arm'].includes(architecture);
        return {
            logicalProcessors,
            architecture,
            bitness: String(hints.bitness || (inferred64 ? '64' : inferred32 ? '32' : 'Unknown')),
            deviceModel: String(hints.model || 'Unknown'),
            platform: String(nav.userAgentData?.platform || nav.platform || 'Unknown')
        };
    };
    const readBrowserMemoryInfo = () => {
        const nav = globalThis.navigator || {};
        const rawDeviceMemory = Number(nav.deviceMemory);
        const memory = Number.isFinite(rawDeviceMemory) && rawDeviceMemory > 0 ? rawDeviceMemory : null;
        const heap = globalThis.performance?.memory;
        const heapValues = heap && [heap.usedJSHeapSize, heap.totalJSHeapSize, heap.jsHeapSizeLimit].every(value => Number.isFinite(Number(value)))
            ? { used: Number(heap.usedJSHeapSize), committed: Number(heap.totalJSHeapSize), limit: Number(heap.jsHeapSizeLimit) }
            : null;
        return { deviceMemoryGB: memory, javascriptHeap: heapValues };
    };
    const readBrowserGpuInfo = async () => {
        const nav = globalThis.navigator || {};
        if (typeof nav.gpu?.requestAdapter === 'function') {
            try {
                const adapter = await nav.gpu.requestAdapter();
                if (adapter) {
                    let info = adapter.info || null;
                    if (!info && typeof adapter.requestAdapterInfo === 'function') {
                        try { info = await adapter.requestAdapterInfo(); } catch { }
                    }
                    const values = [info?.vendor, info?.architecture, info?.device, info?.description].filter(value => typeof value === 'string' && value.trim());
                    if (values.length) return { source: 'WebGPU adapter info', description: values.join(' / ') };
                }
            } catch { }
        }
        try {
            let canvas = null;
            if (typeof globalThis.OffscreenCanvas === 'function') canvas = new OffscreenCanvas(1, 1);
            else if (typeof document?.createElement === 'function') canvas = document.createElement('canvas');
            const gl = canvas?.getContext?.('webgl2') || canvas?.getContext?.('webgl') || canvas?.getContext?.('experimental-webgl');
            if (gl) {
                const extension = gl.getExtension?.('WEBGL_debug_renderer_info');
                const vendor = extension ? gl.getParameter(extension.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
                const renderer = extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
                const description = [vendor, renderer].filter(value => typeof value === 'string' && value.trim()).join(' / ');
                if (description) return { source: 'WebGL renderer info', description };
            }
        } catch { }
        return null;
    };
    const readBrowserScreenInfo = () => {
        const display = globalThis.screen || {};
        const width = Number(display.width) || Number(globalThis.innerWidth) || 0;
        const height = Number(display.height) || Number(globalThis.innerHeight) || 0;
        const availableWidth = Number(display.availWidth) || 0;
        const availableHeight = Number(display.availHeight) || 0;
        const viewportWidth = Number(globalThis.innerWidth) || 0;
        const viewportHeight = Number(globalThis.innerHeight) || 0;
        return {
            width, height, availableWidth, availableHeight, viewportWidth, viewportHeight,
            colorDepth: Number(display.colorDepth) || null,
            pixelDepth: Number(display.pixelDepth) || null,
            pixelRatio: Number.isFinite(Number(globalThis.devicePixelRatio)) && Number(globalThis.devicePixelRatio) > 0 ? Number(globalThis.devicePixelRatio) : null
        };
    };
    const formatDuration = seconds => {
        const whole = Math.max(0, Math.floor(Number(seconds) || 0));
        const days = Math.floor(whole / 86400);
        const hours = Math.floor((whole % 86400) / 3600);
        const minutes = Math.floor((whole % 3600) / 60);
        const remainder = whole % 60;
        return `${days ? `${days}d ` : ''}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
    };
    const formatBrowserBytes = value => filesystem.humanSize(Math.max(0, Number(value) || 0));
    const currentSystemInfo = async () => {
        refreshStaticRuntimeState();
        refreshDynamicRuntimeState();
        const [cpu, gpu] = await Promise.all([readBrowserCpuInfo(), readBrowserGpuInfo()]);
        const memory = readBrowserMemoryInfo();
        const screenInfo = readBrowserScreenInfo();
        const startedAt = Number(session.startedAt);
        const uptime = Number.isFinite(startedAt) && startedAt > 0 ? Math.max(0, (Date.now() - startedAt) / 1000) : null;
        const cpuLabel = `${cpu.logicalProcessors ?? 'Unknown'} logical processor(s); architecture ${cpu.architecture}; device model ${cpu.deviceModel}`;
        const memoryLabel = memory.javascriptHeap
            ? `Heap ${formatBrowserBytes(memory.javascriptHeap.used)} used / ${formatBrowserBytes(memory.javascriptHeap.limit)} limit`
            : (memory.deviceMemoryGB ? `${memory.deviceMemoryGB} GB device memory estimate` : 'Unknown');
        const resolution = screenInfo.width && screenInfo.height
            ? `${screenInfo.width}×${screenInfo.height}${screenInfo.pixelRatio && screenInfo.pixelRatio !== 1 ? ` @ ${screenInfo.pixelRatio}x` : ''}`
            : 'Unknown';
        return {
            os: 'MUNITOS WebOS',
            kernel: String(session.kernel || 'MUNITOS-Managed-Runtime'),
            uptime: uptime == null ? 'Unknown' : formatDuration(uptime),
            packages: truncateInfoValue(session.packages || 'Unknown'),
            shell: truncateInfoValue(session.shell || 'MUNITOS Web Shell'),
            resolution: truncateInfoValue(resolution),
            terminal: truncateInfoValue(session.terminal || 'MUNITOS Web Terminal'),
            cpu: truncateInfoValue(cpuLabel),
            gpu: truncateInfoValue(gpu?.description || 'Unknown'),
            memory: truncateInfoValue(memoryLabel),
            hostname: truncateInfoValue(session.host || 'MUNITOS'),
            user: truncateInfoValue(session.user || 'Unknown'),
            cwd: truncateInfoValue(session.cwd || '/'),
            language: truncateInfoValue(globalThis.navigator?.language || session.language || 'Unknown'),
            started: truncateInfoValue(startedAt ? new Date(startedAt).toLocaleString() : 'Unknown')
        };
    };
    const addSystemInfoLines = (result, rows) => {
        const labelWidth = Math.max(...rows.map(([label]) => label.length));
        for (const [label, value] of rows) {
            result.addLine(`${label.padEnd(labelWidth)} : ${value}`);
        }
        return result;
    };

        return Object.freeze({
            displayPosixPath, displayAccountName, eraseMunitosFilesystem, INFO_VALUE_LIMIT, truncateInfoValue,
            readBrowserHighEntropy, inferBrowserArchitecture, readBrowserCpuInfo, readBrowserMemoryInfo,
            readBrowserGpuInfo, readBrowserScreenInfo, formatDuration, formatBrowserBytes, currentSystemInfo,
            addSystemInfoLines,
        });
    };
    let commandHelpers;
    try {
        commandHelpers = createCommandHelpers({
            core, services, session, filesystem, Result, CMD_STATUS, CAPABILITY,
            refreshStaticRuntimeState, refreshDynamicRuntimeState
        });
    } catch (error) {
        const status = document.getElementById('screenStatus');
        if (status) {
            status.textContent = `MUNITOS command helpers failed: ${String(error?.message || 'COMMAND_HELPERS_INIT_FAILED')}`;
            status.dataset.state = 'error';
        }
        return;
    }
    if (!commandHelpers || typeof commandHelpers.currentSystemInfo !== 'function') {
        const status = document.getElementById('screenStatus');
        if (status) { status.textContent = 'MUNITOS command helpers returned an invalid API.'; status.dataset.state = 'error'; }
        return;
    }
    const {
        displayPosixPath, displayAccountName, eraseMunitosFilesystem, INFO_VALUE_LIMIT, truncateInfoValue,
        readBrowserHighEntropy, inferBrowserArchitecture, readBrowserCpuInfo, readBrowserMemoryInfo,
        readBrowserGpuInfo, readBrowserScreenInfo, formatDuration, formatBrowserBytes, currentSystemInfo,
        addSystemInfoLines,
    } = commandHelpers;

    const FORBIDDEN_PATTERNS = Object.freeze([
        Object.freeze({ command: 'chroot', scope: 'command', description: 'chroot' }),
        Object.freeze({ command: 'lsns', scope: 'command', description: 'lsns' }),
        Object.freeze({ command: 'unshare', scope: 'command', description: 'unshare' }),
        Object.freeze({ command: 'mknod', scope: 'arguments', position: 1, value: 'c', length: 4, description: 'mknod NAME c MAJOR MINOR' }),
        Object.freeze({ command: 'mknod', scope: 'arguments', position: 1, value: 'b', length: 4, description: 'mknod NAME b MAJOR MINOR' }),
        Object.freeze({ command: 'getconf', scope: 'arguments', position: 0, value: 'PAGE_SIZE', length: 1, description: 'getconf PAGE_SIZE' })
    ]);
    const findForbiddenPattern = (name, args = []) => {
        const command = String(name ?? '').trim().toLowerCase();
        const values = Array.isArray(args) ? args.map(value => String(value)) : [];
        return FORBIDDEN_PATTERNS.find(pattern => {
            if (pattern.command !== command) return false;
            if (pattern.scope === 'command') return true;
            if (pattern.scope === 'all-arguments') return values.length > 0;
            if (pattern.scope === 'subcommand') return values[0]?.toLowerCase() === String(pattern.value).toLowerCase();
            if (pattern.scope === 'arguments') return values.length === pattern.length && values[pattern.position]?.toLowerCase() === String(pattern.value).toLowerCase();
            if (pattern.scope === 'combination') {
                const expected = Array.isArray(pattern.values) ? pattern.values : [];
                return values.length === expected.length && expected.every((value, index) => String(value).toLowerCase() === values[index]?.toLowerCase());
            }
            return false;
        }) || null;
    };
    const forbiddenResult = command => new Result({ status: 'failure', exitCode: 126 })
        .addLine(`${String(command || '').trim().toLowerCase()}: operation is restricted by the MUNITOS security policy.`, 'yellow-dark')
        .addLine('The requested operation is outside the execution privileges assigned to MUNITOS-managed commands.', 'muted');
    const rci = ({ name }) => forbiddenResult(name);
    const rch = ({ args }) => {
        if (!args.length) return new Result().addLine('Use help to view the managed command catalogue.', 'muted');
        const target = shellResolveCommand(args[0]);
        if (!target) return new Result().failure(`No help available for ${args[0]}`);
        const result = new Result().addLine(target.name, 'accent')
            .addLine(`Usage: ${target.usage}`)
            .addLine(target.description || '', 'muted');
        if (target.status === CMD_STATUS.BLOCKED) return result.addLine('Restricted by MUNITOS security policy.', 'yellow-dark');
        const partial = FORBIDDEN_PATTERNS.filter(pattern => pattern.command === target.name && pattern.scope !== 'command');
        for (const pattern of partial) result.addLine(`Restricted form: ${pattern.description}`, 'yellow-dark');
        return result;
    };

const raa = ({ args }) => {
            const names = args.filter(value => !value.startsWith('-'));
            const printOnly = args.includes('-p');
            const set = args.includes('-s');
            const unset = args.includes('-u');
            const supported = new Set([
                'dotglob',
                'nocaseglob',
                'nullglob',
                'errexit'
            ]);
            if (!set &&
                !unset &&
                !printOnly &&
                !names.length) {
                const r = new Result();
                for (const name of supported) {
                    r.addLine(`${name} ${session.shellOptions.get(name) === true
                        ? 'on'
                        : 'off'}`);
                }
                return r;
            }
            if (printOnly ||
                (!set && !unset)) {
                const r = new Result();
                for (const name of names.length
                    ? names
                    : supported) {
                    if (!supported.has(name)) {
                        return r.failure(`shopt: ${name}: invalid shell option name`);
                    }
                    r.addLine(`shopt -${session.shellOptions.get(name) === true
                        ? 's'
                        : 'u'} ${name}`);
                }
                return r;
            }
            if (!names.length) {
                return new Result().failure('shopt: option name required');
            }
            for (const name of names) {
                if (!supported.has(name)) {
                    return new Result().failure(`shopt: ${name}: invalid shell option name`);
                }
                session.shellOptions.set(name, set && !unset);
            }
            return new Result().success();
        };

const rab = ({ args }) => {
            const job = getJob(args[0]) || Array.from(session.jobs.values()).at(-1);
            if (!job)
                return new Result().failure('bg: current: no such job');
            if (job.state === 'RUNNING')
                return new Result().failure(`bg: job ${job.id} is already running`);
            if (job.state !== 'STOPPED')
                return new Result().failure(`bg: job ${job.id} is not resumable`);
            setJobState(job, 'RUNNING');
            job.process.background = true;
            return new Result().addLine(`[${job.id}]+  ${job.command}`, 'accent').addChange(`Job ${job.id} resumed in background`);
        };

const rac = ({ args }) => {
            const userName = args.at(-1);
            const user = session.users.get(userName);
            if (!user)
                return new Result().failure(`chage: user '${userName}' does not exist`);
            let changed = false;
            for (let i = 0; i < args.length - 1; i++) {
                if (args[i] === '-M' && args[i + 1]) {
                    user.maxAge = parseInteger(args[++i]);
                    changed = true;
                }
                else if (args[i] === '-m' && args[i + 1]) {
                    user.minAge = parseInteger(args[++i]);
                    changed = true;
                }
                else if (args[i] === '-W' && args[i + 1]) {
                    user.warnAge = parseInteger(args[++i]);
                    changed = true;
                }
                else if (args[i] === '-I' && args[i + 1]) {
                    user.inactive = parseInteger(args[++i]);
                    changed = true;
                }
                else if (args[i] === '-E' && args[i + 1]) {
                    user.expire = parseInteger(args[++i]);
                    changed = true;
                }
            }
            if (changed)
                return new Result().addChange(`Password aging updated for ${userName}`);
            const r = new Result();
            r.addLine(`Last password change\t\t\t\t: ${user.lastChange}`);
            r.addLine(`Password expires\t\t\t\t: ${user.maxAge < 0 ? 'never' : user.lastChange + user.maxAge}`);
            r.addLine(`Password inactive\t\t\t\t: ${user.inactive < 0 ? 'never' : user.lastChange + user.maxAge + user.inactive}`);
            r.addLine(`Account expires\t\t\t\t\t: ${user.expire < 0 ? 'never' : user.expire}`);
            r.addLine(`Minimum number of days between password change\t: ${user.minAge}`);
            r.addLine(`Maximum number of days between password change\t: ${user.maxAge}`);
            r.addLine(`Number of days of warning before password expires\t: ${user.warnAge}`);
            return r;
        };

const rad = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('chattr: missing operand');
            const path = args.at(-1);
            if (!filesystem.existsExact(path))
                return new Result().failure(`chattr: No such file or directory: ${path}`);
            for (const exp of args.slice(0, -1)) {
                try {
                    filesystem.setAttributes(path, exp);
                }
                catch {
                    return new Result().failure(`chattr: Invalid argument: ${exp}`);
                }
            }
            return new Result().addChange(`Attributes updated for ${path}`);
        };

const rae = () => new Result().failure('chpasswd: batch password input is disabled because it exposes credentials in command history; use the interactive \"passwd\" command.');

const raf = ({ args }) => {
            const job = getJob(args[0]) || Array.from(session.jobs.values()).at(-1);
            if (!job)
                return new Result().failure('disown: no such job');
            job.detached = true;
            job.process.detached = true;
            job.process.shellOwned = false;
            return new Result().addChange(`Job ${job.id} detached`);
        };

const rag = async function({ args, api }) {
            return args.length ? shellExecute(args[0], args.slice(1), api) : new Result().success('no command specified');
        };

const rah = ({ args }) => {
            const job = getJob(args[0]) || Array.from(session.jobs.values()).at(-1);
            if (!job)
                return new Result().failure('fg: current: no such job');
            if (job.state !== 'RUNNING' && job.state !== 'STOPPED')
                return new Result().failure(`fg: job ${job.id} has already finished`);
            setJobState(job, 'RUNNING');
            job.process.background = false;
            return new Result().addLine(job.command, 'accent');
        };


const rai = ({ args }) => {
            const snapshot = getSnapshot();
            const history = Array.isArray(snapshot?.history) ? snapshot.history : session.historyFallback;
            const count = args[0] && /^\d+$/.test(args[0]) ? Number(args[0]) : history.length;
            const slice = history.slice(-count);
            const start = Math.max(1, history.length - slice.length + 1);
            const r = new Result();
            slice.forEach((value, i) => r.addLine(`${String(start + i).padStart(5, ' ')}  ${value}`));
            return r;
        };

const raj = ({ args, name }) => {
            const effectiveArgs = String(name || '').toLowerCase() === 'j' ? ['-l', ...args] : args;
            const showPid = effectiveArgs.includes('-l') ||
                effectiveArgs.includes('-p');
            const jobs = Array.from(session.jobs.values()).filter(job => !job.detached);
            const current = jobs
                .filter(job => job.state === 'RUNNING' || job.state === 'STOPPED')
                .at(-1)?.id ?? null;
            const previous = jobs
                .filter(job => job.id !== current &&
                (job.state === 'RUNNING' || job.state === 'STOPPED'))
                .at(-1)?.id ?? null;
            const r = new Result();
            for (const job of jobs) {
                const marker = job.id === current
                    ? '+'
                    : job.id === previous
                        ? '-'
                        : ' ';
                const stateText = job.state === 'TERMINATED'
                    ? 'Terminated'
                    : job.state === 'FAILED'
                        ? `Exit ${job.process?.exitCode ?? 1}`
                        : job.state === 'RUNNING'
                            ? 'Running'
                            : job.state === 'STOPPED'
                                ? 'Stopped'
                                : String(job.state || 'Unknown');
                r.addLine(`[${job.id}]${marker}  ${stateText.padEnd(11)}${showPid
                    ? ` ${job.pid}`
                    : ''} ${job.command}`);
            }
            return r;
        };

const rak = ({ args }) => {
            const targets = args.length ? args : [session.cwd];
            const r = new Result();
            for (const path of targets) {
                const node = filesystem.inspect(path);
                if (!node) {
                    r.addError(`lsattr: No such file or directory: ${path}`);
                    continue;
                }
                const attrs = Array.from(node.attributes).sort().join('').padEnd(16, '-');
                r.addLine(`${attrs} ${path}`);
            }
            return r;
        };

const ral = () => {
    const stats = filesystem.stats();
    const size = Number(stats?.limits?.maxTotalBytes);
    const result = new Result().addLine('NAME          SIZE       TYPE      MOUNTPOINT', 'accent');
    const mountEntries = session.mounts instanceof Map ? [...session.mounts.entries()] : [];
    const mountpoints = [...new Set(mountEntries.map(([target]) => String(target || '').trim()).filter(target => target.startsWith('/')))];
    if (!mountpoints.length) mountpoints.push('/');
    result.addLine(`MUNITOS-VFS   ${Number.isFinite(size) ? filesystem.humanSize(size) : 'Unknown'}   managed   ${mountpoints[0]}`);
    for (const mountpoint of mountpoints.slice(1))
        result.addLine(`MUNITOS-VFS   ${Number.isFinite(size) ? filesystem.humanSize(size) : 'Unknown'}   managed   ${mountpoint}`);
    for (const device of Array.isArray(session.blockDevices) ? session.blockDevices : []) {
        const name = String(device?.name || '').trim();
        if (!name || name === 'MUNITOS-VFS') continue;
        result.addLine(`${name.padEnd(13)}${(Number.isFinite(Number(device.size)) ? filesystem.humanSize(Number(device.size)) : 'Unknown').padEnd(11)}${String(device.type || 'managed').padEnd(10)}${String(device.mountpoint || '')}`);
    }
    return result;
};

const ram = async () => {
    const cpu = await readBrowserCpuInfo();
    const result = new Result();
    result.addLine(`Architecture:                         ${cpu.architecture}`);
    result.addLine(`CPU op-mode bitness:                  ${cpu.bitness}`);
    result.addLine(`CPU(s):                               ${cpu.logicalProcessors ?? 'Unknown'}`);
    result.addLine(`Platform:                             ${cpu.platform}`);
    result.addLine(`Device model:                          ${cpu.deviceModel}`);
    return result;
};

const ran = () => {
    const memory = readBrowserMemoryInfo();
    const stats = filesystem.stats();
    const result = new Result();
    result.addLine(`Runtime heap used:                    ${memory.javascriptHeap ? formatBrowserBytes(memory.javascriptHeap.used) : 'Unknown'}`);
    result.addLine(`Runtime heap committed:               ${memory.javascriptHeap ? formatBrowserBytes(memory.javascriptHeap.committed) : 'Unknown'}`);
    result.addLine(`Runtime heap limit:                   ${memory.javascriptHeap ? formatBrowserBytes(memory.javascriptHeap.limit) : 'Unknown'}`);
    result.addLine(`Device memory estimate:               ${memory.deviceMemoryGB ? `${memory.deviceMemoryGB} GB (estimated)` : 'Unknown'}`);
    result.addLine(`MUNITOS VFS storage budget:           ${Number.isFinite(Number(stats?.limits?.maxTotalBytes)) ? formatBrowserBytes(stats.limits.maxTotalBytes) : 'Unknown'}`);
    return result;
};

const rao = async () => {
    const registered = Array.isArray(session.usbDevices) ? [...session.usbDevices] : [];
    const usb = globalThis.navigator?.usb;
    if (typeof usb?.getDevices === 'function') {
        try { registered.push(...(await usb.getDevices() || [])); } catch { }
    }
    const result = new Result();
    if (!registered.length) return result.addLine('No managed USB devices registered.');
    const seen = new Set();
    for (const device of registered) {
        const vendor = Number(device?.vendorId);
        const product = Number(device?.productId);
        const key = Number.isFinite(vendor) && Number.isFinite(product) ? `${vendor}:${product}` : String(device?.id || device?.name || 'unknown');
        if (seen.has(key)) continue;
        seen.add(key);
        const id = Number.isFinite(vendor) && Number.isFinite(product) ? `${vendor.toString(16).padStart(4, '0')}:${product.toString(16).padStart(4, '0')}` : 'unknown:unknown';
        const label = [device?.manufacturerName, device?.productName, device?.name].filter(value => typeof value === 'string' && value.trim()).join(' ');
        result.addLine(`${id}${label ? ` ${label}` : ''}`);
    }
    return result;
};

const rap = ({ args }) => {
            const trim = args.includes('-t');
            const values = args.filter(v => v !== '-t');
            const name = values.shift();
            if (!name)
                return new Result().failure('mapfile: array name is required');
            session.variables.set(name, values.map(v => trim ? v : `${v}\n`));
            return new Result().addChange(`Array ${name} set`);
        };

const raq = ({ args }) => {
            const r = new Result();
            if (!args.length) {
                for (const m of session.mounts.values())
                    r.addLine(`${m.source} on ${m.target} type ${m.filesystem} (${m.options.join(',')})`);
                return r;
            }
            if (args.length === 1) {
                const target = filesystem.normalize(args[0]);
                const mount = session.mounts.get(target);
                if (!mount)
                    return r.failure(`mount: ${args[0]} is not mounted`);
                r.addLine(`${mount.source} on ${mount.target} type ${mount.filesystem} (${mount.options.join(',')})`);
                return r;
            }
            const [source, target, filesystemType = 'MUNITOS-FS', options = 'origin-scoped'] = args;
            const normalized = filesystem.normalize(target);
            filesystem.mkdirp(normalized);
            session.mounts.set(normalized, { source, target: normalized, filesystem: filesystemType, options: options.split(',') });
            return r.addChange(`Mounted ${source} on ${normalized}`);
        };

const rar = ({ args }) => {
            if (!args.length)
                return new Result().failure('Usage: umount TARGET');
            const target = filesystem.normalize(args[0]);
            if (!session.mounts.has(target))
                return new Result().failure(`umount: ${target}: not mounted.`);
            session.mounts.delete(target);
            return new Result().addChange(`Unmounted ${target}`);
        };

const ras = ({ args }) => {
            const priority = parseInteger(args[0]);
            const pid = parseInteger(args.includes('-p') ? args[args.indexOf('-p') + 1] : args[1]);
            if (priority == null || pid == null)
                return new Result().failure('renice: invalid priority or process ID');
            const process = session.processes.get(pid);
            if (!process)
                return new Result().failure(`renice: ${pid}: No such process`);
            process.nice = priority;
            return new Result().addLine(`${priority} (process ID ${pid})`, 'accent');
        };

const rat = ({ args }) => {
            const i = args.indexOf('-m');
            if (i === -1 || !args[i + 1] || !args[i + 2])
                return new Result().failure('Usage: setfacl -m RULE FILE');
            const node = filesystem.inspect(args[i + 2]);
            if (!node)
                return new Result().failure(`setfacl: ${args[i + 2]}: No such file or directory`);
            const match = args[i + 1].match(/^(user|group|mask|other):([^:]*):([rwx-]*)$/);
            if (!match)
                return new Result().failure(`setfacl: invalid ACL entry: ${args[i + 1]}`);
            const [, type, name, perm] = match;
            const targetPath = args[i + 2];
            let aclKey = type;
            if (type === 'user' || type === 'group') {
                const identity = String(name || '').trim();
                let numericId = /^\d+$/.test(identity) ? Number(identity) : null;
                if (numericId === null && type === 'user') {
                    const account = session.users.get(identity.toLowerCase());
                    if (account) numericId = Number(account.uid);
                }
                if (numericId === null && type === 'group') {
                    const group = Array.from(session.groups.values()).find(item => String(item.name).toLowerCase() === identity.toLowerCase());
                    if (group) numericId = Number(group.gid);
                }
                if (!Number.isSafeInteger(numericId) || numericId < 0)
                    return new Result().failure(`setfacl: unknown ${type}: '${identity}'`);
                aclKey = `${type}:${numericId}`;
            }
            try {
                filesystem.setAcl(targetPath, aclKey, perm);
            }
            catch {
                return new Result().failure(`setfacl: cannot set ACL on '${targetPath}'`);
            }
            return new Result().addChange(`ACL updated for ${args[i + 2]}`);
        };

const rau = ({ args }) => {
            for (let i = 0; i < args.length; i++) {
                const arg = args[i];
                if (arg === '--reuid' && args[i + 1] != null) {
                    session.security.euid = parseInteger(args[++i]) ?? session.security.euid;
                }
                else if (arg === '--regid' && args[i + 1] != null) {
                    session.security.egid = parseInteger(args[++i]) ?? session.security.egid;
                }
                else if (arg === '--clear-groups') {
                    session.security.supplementaryGroups = [];
                }
                else if (arg === '--no-new-privs') {
                    session.security.noNewPrivs = true;
                }
            }
            return new Result().addLine(`uid=${session.security.euid} gid=${session.security.egid} groups=${session.security.supplementaryGroups.join(',')}`);
        };

const rav = async function({ args, api }) {
            if (!args.length)
                return new Result().failure('Usage: setsid COMMAND [ARG...]');
            const pid = session.nextPid++;
            session.sessions.set(pid, { sid: pid, leaderPid: pid, controllingTTY: null });
            return await shellExecute(args[0], args.slice(1), api);
        };

const raw = ({ args }) => {
            const r = new Result();
            if (!args.length) {
                r.addLine(`speed 38400 baud; rows ${session.tty.rows}; columns ${session.tty.columns}; ${session.tty.echo ? 'echo' : '-echo'} ${session.tty.canonical ? 'icanon' : '-icanon'} ${session.tty.signal ? 'isig' : '-isig'} ${session.tty.opost ? 'opost' : '-opost'}`);
                return r;
            }
            if (args.includes('-a')) {
                r.addLine(`speed 38400 baud; rows ${session.tty.rows}; columns ${session.tty.columns}; line = 0;`);
                r.addLine(`${session.tty.echo ? 'echo' : '-echo'} ${session.tty.canonical ? 'icanon' : '-icanon'} ${session.tty.signal ? 'isig' : '-isig'} ${session.tty.opost ? 'opost' : '-opost'}`);
                return r;
            }
            if (args[0] === 'size') {
                r.addLine(`${session.tty.rows} ${session.tty.columns}`);
                return r;
            }
            for (const arg of args) {
                if (arg === 'echo')
                    session.tty.echo = true;
                if (arg === '-echo')
                    session.tty.echo = false;
                if (arg === 'icanon')
                    session.tty.canonical = true;
                if (arg === '-icanon')
                    session.tty.canonical = false;
                if (arg === 'isig')
                    session.tty.signal = true;
                if (arg === '-isig')
                    session.tty.signal = false;
                if (arg === 'opost')
                    session.tty.opost = true;
                if (arg === '-opost')
                    session.tty.opost = false;
            }
            return r;
        };

const rax = () => {
            const r = new Result();
            r.addLine(`${session.clock.user}m00.00 ${session.clock.system}m00.00`);
            r.addLine(`${session.clock.childUser}m00.00 ${session.clock.childSystem}m00.00`);
            return r;
        };

const ray = ({ args }) => {
            const r = new Result();
            if (!args.length) {
                r.addLine(session.umask);
                return r;
            }
            if (args[0] === '-S') {
                r.addLine(`u=${session.umask[1] === '7' ? 'rwx' : session.umask[1] === '6' ? 'rw-' : session.umask[1] === '5' ? 'r-x' : session.umask[1] === '4' ? 'r--' : '---'},g=${session.umask[2] === '7' ? 'rwx' : session.umask[2] === '6' ? 'rw-' : session.umask[2] === '5' ? 'r-x' : session.umask[2] === '4' ? 'r--' : '---'},o=${session.umask[3] === '7' ? 'rwx' : session.umask[3] === '6' ? 'rw-' : session.umask[3] === '5' ? 'r-x' : session.umask[3] === '4' ? 'r--' : '---'}`);
                return r;
            }
            if (!/^[0-7]{1,4}$/.test(args[0]))
                return r.failure(`umask: invalid octal number: ${args[0]}`);
            session.umask = args[0].padStart(4, '0');
            return r.addChange(`umask set to ${session.umask}`);
        };

const raz = async function({ args, api, ctx }) {
            let interval = 2;
            let count = 1;
            let index = 0;
            if (args[index] === '-n' && args[index + 1]) {
                interval = Number(args[index + 1]);
                index += 2;
            }
            if (args[index] === '-c' && args[index + 1]) {
                count = parseInteger(args[index + 1]) || 1;
                index += 2;
            }
            if (!args[index])
                return new Result().failure('Usage: watch [-n SEC] [-c COUNT] COMMAND [ARG...]');
            const r = new Result();
            for (let i = 0; i < count; i++) {
                if (ctx?.isActive?.() === false)
                    return new Result({ status: 'cancelled', exitCode: 130 });
                if (i > 0)
                    await filesystem.sleep(interval * 1000, api);
                if (ctx?.isActive?.() === false)
                    return new Result({ status: 'cancelled', exitCode: 130 });
                r.addLine(`Every ${interval}s: ${args[index]} ${args.slice(index + 1).join(' ')}`, 'accent');
                const result = await shellExecute(args[index], args.slice(index + 1), api, ctx);
                if (ctx?.isActive?.() === false)
                    return new Result({ status: 'cancelled', exitCode: 130 });
                if (result instanceof Result)
                    for (const l of result.stdout)
                        r.addLine(l.text, l.cls);
            }
            return r;
        };

const rba = ({ args }) => {
            const r = new Result();
            if (!args.length) {
                for (const [k, v] of Array.from(session.aliases.entries()).sort(([a], [b]) => a.localeCompare(b)))
                    r.addLine(`alias ${k}='${String(v).replaceAll("'", "'\\''")}'`);
                return r;
            }
            for (const item of args) {
                const m = item.match(/^([A-Za-z_][A-Za-z0-9_-]*)=(.*)$/);
                if (!m) {
                    if (!session.aliases.has(item)) {
                        r.addError(`alias: ${item}: not found`);
                        continue;
                    }
                    r.addLine(`alias ${item}='${session.aliases.get(item)}'`);
                    continue;
                }
                session.aliases.set(m[1], m[2].replace(/^['"]|['"]$/g, ''));
                r.addChange(`Alias ${m[1]} set`);
            }
            return r;
        };

const rbb = ({ args }) => {
            if (!args.length)
                return new Result().failure('Usage: apropos KEYWORD');
            const key = args.join(' ').toLowerCase();
            const r = new Result();
            for (const c of Array.from(shellRegistry.values()).filter(c => !c.isAlias && `${c.name} ${c.description}`.toLowerCase().includes(key)))
                r.addLine(`${c.name} - ${c.description}`);
            return r;
        };

const rbc = async () => { const cpu = await readBrowserCpuInfo(); return new Result().addLine(cpu.architecture || 'Unknown'); };

const rbd = ({ args }) => {
            if (!args.length) return new Result().failure('Usage: basename NAME [SUFFIX]');
            let multiple = false;
            let suffixOption = null;
            let parsingOptions = true;
            const operands = [];
            for (let index = 0; index < args.length; index++) {
                const value = String(args[index] ?? '');
                if (parsingOptions && value === '--') { parsingOptions = false; continue; }
                if (parsingOptions && (value === '--help' || value === '-h')) {
                    return new Result().addLine('Usage: basename NAME [SUFFIX]').addLine('       basename -a NAME...').addLine('       basename -s SUFFIX NAME...');
                }
                if (parsingOptions && value === '--version') return new Result().addLine(`basename (MUNITOS) ${FILE_VERSION}`);
                if (parsingOptions && (value === '-a' || value === '--multiple')) { multiple = true; continue; }
                if (parsingOptions && value === '-s') {
                    if (index + 1 >= args.length) return new Result().failure('basename: option requires an argument -- s');
                    suffixOption = String(args[++index] ?? '');
                    multiple = true;
                    continue;
                }
                if (parsingOptions && value.startsWith('--suffix=')) { suffixOption = value.slice('--suffix='.length); multiple = true; continue; }
                if (parsingOptions && value.startsWith('-')) return new Result().failure(`basename: invalid option -- '${value}'`);
                operands.push(value);
            }
            if (!operands.length) return new Result().failure('Usage: basename NAME [SUFFIX]');
            if (!multiple && operands.length > 2) return new Result().failure('basename: extra operand');
            const extract = input => {
                const original = String(input ?? '').replaceAll('\\', '/');
                const trimmed = original.replace(/\/+$/, '');
                let base = trimmed ? trimmed.slice(trimmed.lastIndexOf('/') + 1) : original.startsWith('/') ? '/' : '';
                const suffix = suffixOption !== null ? suffixOption : (!multiple ? String(operands[1] ?? '') : '');
                if (suffix && base !== suffix && base.endsWith(suffix)) base = base.slice(0, -suffix.length);
                return base;
            };
            const result = new Result();
            const names = multiple ? operands : operands.slice(0, 1);
            for (const operand of names) result.addLine(extract(operand));
            return result;
        };

const rbe = ({ args }) => {
            if (!args.length) return new Result().failure('Usage: cat FILE...');
            const r = new Result();
            for (const path of args) {
                const node = filesystem.inspect(path);
                if (!node) { r.addError(`cat: ${path}: No such file or directory`); continue; }
                if (node.kind === 'dir') { r.addError(`cat: ${path}: Is a directory`); continue; }
                if (node.kind !== 'file' && node.kind !== 'fifo') { r.addError(`cat: ${path}: Operation not supported for ${node.kind}`); continue; }
                try {
                    for (const value of filesystem.lines(node)) r.addLine(value);
                } catch (error) {
                    const code = String(error?.message || error || 'EIO');
                    r.addError(`cat: ${path}: ${code === 'EISDIR' ? 'Is a directory' : code}`);
                }
            }
            return r;
        };

const rbf = ({ args, name }) => {
            const shortcuts = { '..': '..', '...': '../..', '....': '../../..' };
            const effectiveArgs = Object.hasOwn(shortcuts, String(name || '').toLowerCase())
                ? [shortcuts[String(name).toLowerCase()], ...args] : args;
            if (effectiveArgs.length > 1) return new Result().failure('bash: cd: too many arguments');
            const target = effectiveArgs[0] === '-' ? session.previousDirectory : (effectiveArgs[0] || currentUserRecord()?.home || '/home/munitos');
            if (!target) return new Result().failure('bash: cd: OLDPWD not set');
            let path;
            try { path = filesystem.normalize(target); }
            catch (error) { return new Result().failure(`bash: cd: ${target}: ${String(error?.message || 'Invalid path')}`); }
            const node = filesystem.inspect(path);
            if (!node || node.kind !== 'dir') return new Result().failure(`bash: cd: ${target}: No such directory`);
            session.previousDirectory = session.cwd;
            setCwd(path);
            return new Result().success('directory changed').addChange(`cwd: ${session.cwd}`);
        };

const rbg = ({ args }) => {
            const username = args.at(-1) ? String(args.at(-1)).toLowerCase() : currentUser();
            const user = session.users.get(username);
            if (!user)
                return new Result().failure(`chfn: user '${username}' does not exist`);
            const i = args.findIndex(v => v === '-f' || v === '--full-name');
            if (i !== -1 && args[i + 1]) {
                user.gecos = args[i + 1];
                return new Result().addChange(`Full name updated for ${username}`);
            }
            return new Result().addLine(`Full Name: ${user.gecos}`);
        };

const rbh = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('Usage: chgrp GROUP FILE...');
            const group = session.groups.get(args[0]);
            if (!group)
                return new Result().failure(`chgrp: invalid group: '${args[0]}'`);
            for (const path of args.slice(1)) {
                const node = filesystem.inspect(path);
                if (!node)
                    return new Result().failure(`chgrp: cannot access '${path}': No such file or directory`);
                filesystem.chown(node.path, undefined, group.gid);
            }
            return new Result().addChange(`Group changed for ${args.slice(1).join(', ')}`);
        };

const rbi = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('Usage: chmod MODE FILE...');
            for (const path of args.slice(1)) {
                const node = filesystem.inspect(path);
                if (!node)
                    return new Result().failure(`chmod: cannot access '${path}': No such file or directory`);
                try {
                    filesystem.chmod(node.path, args[0]);
                }
                catch {
                    return new Result().failure(`chmod: invalid mode: '${args[0]}'`);
                }
            }
            return new Result().addChange(`Permissions changed for ${args.slice(1).join(', ')}`);
        };

const rbj = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('Usage: chown OWNER[:GROUP] FILE...');
            const [ownerName, groupName] = args[0].split(':');
            const owner = session.users.get(ownerName) || Array.from(session.users.values()).find(u => String(u.uid) === ownerName);
            if (!owner)
                return new Result().failure(`chown: invalid user: '${ownerName}'`);
            const group = groupName ? (session.groups.get(groupName) || Array.from(session.groups.values()).find(g => String(g.gid) === groupName)) : null;
            if (groupName && !group)
                return new Result().failure(`chown: invalid group: '${groupName}'`);
            for (const path of args.slice(1)) {
                const node = filesystem.inspect(path);
                if (!node)
                    return new Result().failure(`chown: cannot access '${path}': No such file or directory`);
                filesystem.chown(node.path, owner.uid, group ? group.gid : undefined);
            }
            return new Result().addChange(`Ownership changed for ${args.slice(1).join(', ')}`);
        };

const POSIX_CKSUM_TABLE = (() => {
            const table = new Uint32Array(256);
            for (let index = 0; index < 256; index++) {
                let value = (index << 24) >>> 0;
                for (let bit = 0; bit < 8; bit++) value = (value & 0x80000000) ? ((value << 1) ^ 0x04c11db7) >>> 0 : (value << 1) >>> 0;
                table[index] = value >>> 0;
            }
            return table;
        })();
        const calculatePosixCksum = input => {
            const bytes = filesystem.bytes(input);
            let crc = 0;
            const update = byte => { crc = (((crc << 8) >>> 0) ^ POSIX_CKSUM_TABLE[((crc >>> 24) ^ byte) & 0xff]) >>> 0; };
            for (const byte of bytes) update(byte);
            let length = bytes.length;
            while (length > 0) { update(length & 0xff); length = Math.floor(length / 256); }
            return { checksum: (~crc) >>> 0, length: bytes.length };
        };
        const rbk = ({ args }) => {
            if (!args.length) return new Result().failure('cksum: standard input is unavailable; specify FILE...');
            const r = new Result();
            for (const path of args) {
                const node = filesystem.inspect(path);
                if (!node) { r.addError(`cksum: ${path}: No such file or directory`); continue; }
                if (node.kind === 'dir') { r.addError(`cksum: ${path}: Is a directory`); continue; }
                if (node.kind !== 'file') { r.addError(`cksum: ${path}: Not a regular file`); continue; }
                try {
                    const { checksum, length } = calculatePosixCksum(filesystem.content(node));
                    r.addLine(`${checksum} ${length} ${path}`);
                } catch (error) {
                    r.addError(`cksum: ${path}: ${String(error?.message || 'I/O error')}`);
                }
            }
            return r;
        };

const rbl = () => {
            clearTranscript();
            return new Result();
        };

const rbm = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('Usage: cmp FILE1 FILE2');
            const a = filesystem.inspect(args[0]);
            const b = filesystem.inspect(args[1]);
            if (!a || !b)
                return new Result().failure('cmp: No such file or directory');
            const aa = filesystem.bytes(filesystem.content(a));
            const bb = filesystem.bytes(filesystem.content(b));
            for (let i = 0; i < Math.max(aa.length, bb.length); i++) {
                if (aa[i] !== bb[i])
                    return new Result().addLine(`${args[0]} ${args[1]} differ: byte ${i + 1}`);
            }
            return new Result().success('files identical');
        };

const rbn = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('Usage: comm FILE1 FILE2');
            const a = filesystem.lines(filesystem.inspect(args[0])).filter(Boolean);
            const b = filesystem.lines(filesystem.inspect(args[1])).filter(Boolean);
            const all = Array.from(new Set([...a, ...b])).sort();
            const r = new Result();
            for (const v of all)
                r.addLine(a.includes(v) && b.includes(v) ? `\t\t${v}` : a.includes(v) ? v : `\t${v}`);
            return r;
        };

const rbo = ({ args }) => {
            const r = new Result();
            for (const name of args) {
                const c = shellResolveCommand(name);
                if (c)
                    r.addLine(`${name}: ${c.capability || 'command'}`);
                else
                    r.addLine(`command: ${name}: not found`, 'danger');
            }
            return r;
        };

const rbp = ({ args }) => new Result().addLine(`continue: returned control to the current flow${args[0] ? ` at level ${args[0]}` : ''}.`, 'muted');

const rbq = ({ args }) => {
            const recursive = args.includes('-r') || args.includes('-R');
            const values = args.filter(v => v !== '-r' && v !== '-R');
            if (values.length < 2)
                return new Result().failure('Usage: cp [-r] SOURCE... DEST');
            const destNode = filesystem.inspect(values.at(-1));
            const destination = values.at(-1);
            for (const sourcePath of values.slice(0, -1)) {
                const source = filesystem.inspect(sourcePath);
                if (!source)
                    return new Result().failure(`cp: cannot stat '${sourcePath}': No such file or directory`);
                if (source.kind === 'dir' && !recursive)
                    return new Result().failure(`cp: -r not specified; omitting directory '${sourcePath}'`);
                filesystem.copy(source, destNode?.kind === 'dir' ? `${destination}/${source.name}` : destination);
            }
            return new Result().addChange(`Copied to ${destination}`);
        };

const rbr = ({ args }) => {
            const create = args.includes('-o');
            const extract = args.includes('-i');
            const list = args.includes('-t');
            const fileFlag = args.indexOf('-F');
            const archivePath = fileFlag >= 0 ? args[fileFlag + 1] : args.find(value => !value.startsWith('-'));
            if (!archivePath || Number(create) + Number(extract) + Number(list) !== 1)
                return new Result().failure('Usage: cpio -o ARCHIVE FILE... | cpio -t ARCHIVE | cpio -i ARCHIVE');
            if (create) {
                const files = (fileFlag >= 0 ? args.slice(fileFlag + 2) : args.slice(args.indexOf('-o') + 1)).filter(value => value !== archivePath && !value.startsWith('-'));
                if (!files.length) return new Result().failure('cpio: no input files specified');
                const entries = [];
                for (const input of files) {
                    const node = filesystem.inspect(input);
                    if (!node || node.kind !== 'file') return new Result().failure(`cpio: cannot read '${input}'`);
                    entries.push({ name: filesystem.normalize(input).replace(/^[\/]+/, ''), content: filesystem.fromBytes(filesystem.content(input)) ?? '' });
                }
                try {
                    filesystem.create(archivePath, JSON.stringify({ format: 'MUNITOS-CPIO-1', entries }), { replace: true });
                } catch { return new Result().failure('cpio: archive creation failed'); }
                return new Result().addChange(`Created ${entries.length} archive member(s) in ${archivePath}`);
            }
            let archive;
            try { archive = JSON.parse(filesystem.fromBytes(filesystem.content(archivePath)) || ''); }
            catch { return new Result().failure(`cpio: '${archivePath}' is not a valid MUNITOS cpio archive`); }
            if (archive?.format !== 'MUNITOS-CPIO-1' || !Array.isArray(archive.entries))
                return new Result().failure(`cpio: '${archivePath}' is not a valid MUNITOS cpio archive`);
            if (list) {
                const result = new Result();
                for (const entry of archive.entries) result.addLine(entry.name);
                return result;
            }
            let restored = 0;
            for (const entry of archive.entries) {
                if (!entry || typeof entry.name !== 'string' || typeof entry.content !== 'string' || entry.name.startsWith('/') || entry.name.includes('\0'))
                    return new Result().failure('cpio: archive member is invalid');
                const memberParts = entry.name.replace(/\\/g, '/').split('/').filter(Boolean);
                if (!memberParts.length || memberParts.some(part => part === '..'))
                    return new Result().failure('cpio: archive member path is unsafe');
                const target = `/${memberParts.join('/')}`;
                const parent = target.slice(0, target.lastIndexOf('/')) || '/';
                try { filesystem.mkdirp(parent); filesystem.create(target, entry.content, { replace: true }); restored++; }
                catch { return new Result().failure(`cpio: cannot extract '${entry.name}'`); }
            }
            return new Result().addChange(`Extracted ${restored} archive member(s)`);
        };

const rbs = ({ args }) => {
            const d = args.includes('-d') ? args[args.indexOf('-d') + 1] : '\t';
            const f = (args.includes('-f') ? args[args.indexOf('-f') + 1] : '1').split(',').map(v => Number(v) - 1);
            const files = args.filter((v, i) => !v.startsWith('-') && v !== d && i !== (args.indexOf('-d') + 1) && i !== (args.indexOf('-f') + 1));
            if (!files.length)
                return new Result().failure('Usage: cut -d DELIM -f LIST FILE...');
            const r = new Result();
            for (const path of files)
                for (const v of filesystem.lines(filesystem.inspect(path)))
                    r.addLine(f.map(i => v.split(d)[i] ?? '').join(d));
            return r;
        };

const rbt = ({ args }) => {
            const now = new Date();
            if (args[0]?.startsWith('+')) {
                let fmt = args[0].slice(1);
                fmt = fmt.replaceAll('%Y', String(now.getFullYear())).replaceAll('%m', String(now.getMonth() + 1).padStart(2, '0')).replaceAll('%d', String(now.getDate()).padStart(2, '0')).replaceAll('%H', String(now.getHours()).padStart(2, '0')).replaceAll('%M', String(now.getMinutes()).padStart(2, '0')).replaceAll('%S', String(now.getSeconds()).padStart(2, '0')).replaceAll('%s', String(Math.floor(now.getTime() / 1000)));
                return new Result().addLine(fmt);
            }
            return new Result().addLine(now.toString());
        };

const rbu = ({ args }) => {
            const values = {};
            for (const arg of args) {
                const i = arg.indexOf('=');
                if (i > 0)
                    values[arg.slice(0, i)] = arg.slice(i + 1);
            }
            if (!values.if || !values.of)
                return new Result().failure('dd: missing if= or of= operand');
            const source = ['zero', 'ZERO', '/dev/zero'].includes(values.if) ? new Uint8Array((parseInteger(values.bs) || 512) * (parseInteger(values.count) || 1)) : filesystem.bytes(filesystem.content(filesystem.inspect(values.if)));
            if (!source && values.if !== 'zero' && values.if !== 'ZERO' && values.if !== '/dev/zero') return new Result().failure(`dd: cannot read input '${values.if}'`);
            const bs = parseInteger(values.bs) || 512;
            const count = parseInteger(values.count) || 1;
            const skip = (parseInteger(values.skip) || 0) * bs;
            const selected = source.slice(skip, skip + bs * count);
            const existing = filesystem.inspect(values.of);
            filesystem.create(values.of, selected, { replace: true, mode: existing?.mode || 0o644 });
            const r = new Result();
            r.addLine(`${Math.ceil(selected.length / bs)}+0 records in`);
            r.addLine(`${Math.ceil(selected.length / bs)}+0 records out`);
            r.addLine(`${selected.length} bytes copied`);
            return r;
        };

const rbv = ({ args }) => {
            const r = new Result();
            if (!args.length) {
                for (const [k, v] of Array.from(session.variables.entries()).sort(([a], [b]) => a.localeCompare(b)))
                    r.addLine(`declare ${session.exported.has(k) ? '-x ' : ''}${session.readonly.has(k) ? '-r ' : ''}${k}=${String(v)}`);
                return r;
            }
            for (const item of args.filter(v => !v.startsWith('-'))) {
                const i = item.indexOf('=');
                const key = i > 0 ? item.slice(0, i) : item;
                const value = i > 0 ? item.slice(i + 1) : session.variables.get(key) ?? '';
                if (session.readonly.has(key))
                    return r.failure(`bash: ${key}: readonly variable`);
                session.variables.set(key, value);
            }
            return r.addChange('Variables updated');
        };

const rbw = ({ args }) => {
    const stats = filesystem.stats();
    const total = Number(stats?.limits?.maxTotalBytes);
    const used = Math.max(0, Number(stats?.bytes) || 0);
    const nodes = Number(stats?.nodes);
    if (!Number.isFinite(total) || total < 0) return new Result().failure('df: managed filesystem capacity is not configured');
    const available = Math.max(0, total - used);
    const percentage = total > 0 ? Math.min(100, Math.ceil(used / total * 100)) : 0;
    const human = args.includes('-h') || args.includes('--human-readable');
    const format = value => human ? filesystem.humanSize(value) : String(Math.ceil(value / 1024));
    const result = new Result().addLine('Filesystem      1K-blocks   Used   Available Use% Mounted on', 'accent');
    result.addLine(`MUNITOS-VFS     ${format(total).padStart(9)} ${format(used).padStart(7)} ${format(available).padStart(11)} ${String(percentage).padStart(3)}% /`);
    if (Number.isFinite(nodes)) result.addLine(`Nodes: ${nodes}`, 'muted');
    return result;
};

const rbx = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('Usage: diff FILE1 FILE2');
            const a = filesystem.lines(filesystem.inspect(args[0]));
            const b = filesystem.lines(filesystem.inspect(args[1]));
            const r = new Result();
            for (let i = 0; i < Math.max(a.length, b.length); i++) {
                if (a[i] === b[i])
                    continue;
                if (a[i] != null)
                    r.addLine(`< ${a[i]}`);
                if (b[i] != null)
                    r.addLine(`> ${b[i]}`);
            }
            return r;
        };

const rby = ({ args }) => {
            if (args.length < 3)
                return new Result().failure('Usage: diff3 FILE1 FILE2 FILE3');
            const files = args.slice(0, 3).map(filesystem.inspect);
            if (files.some(v => !v))
                return new Result().failure('diff3: No such file or directory');
            const rows = files.map(filesystem.lines);
            const r = new Result();
            for (let i = 0; i < Math.max(...rows.map(r => r.length)); i++) {
                const vals = rows.map(r => r[i] ?? '');
                if (vals.every(v => v === vals[0]))
                    continue;
                r.addLine(`<<<<<<< ${args[0]}`);
                r.addLine(vals[0]);
                r.addLine('|||||||');
                r.addLine(vals[1]);
                r.addLine('=======');
                r.addLine(vals[2]);
                r.addLine(`>>>>>>> ${args[2]}`);
            }
            return r;
        };

const rbz = async function({ args, api }) {
            return shellExecute('ls', ['-l', ...args], api);
        };

const rca = ({ args }) => {
            if (!args.length)
                return new Result().failure('Usage: dirname NAME');
            const path = String(args[0]).replace(/\/+$/, '') || '/';
            const i = path.lastIndexOf('/');
            return new Result().addLine(i <= 0 ? '/' : path.slice(0, i));
        };

const rcb = () => new Result().addLine(session.cwd);

const rcc = ({ args }) => {
    const targets = [];
    let human = false;
    let summary = false;
    let all = false;
    let maxDepth = Infinity;
    for (let index = 0; index < args.length; index++) {
        const value = args[index];
        if (value === '--human-readable') human = true;
        else if (value === '--summarize') summary = true;
        else if (value === '--all') all = true;
        else if (value === '--max-depth' || value === '-d') {
            if (args[index + 1] === undefined) return new Result().failure(`du: ${value} requires a depth`);
            maxDepth = Math.max(0, parseInteger(args[++index]) ?? 0);
        } else if (/^-[A-Za-z]+$/.test(value)) {
            for (const flag of value.slice(1)) {
                if (flag === 'h') human = true;
                else if (flag === 's') summary = true;
                else if (flag === 'a') all = true;
                else if (flag === 'd') {
                    if (args[index + 1] === undefined) return new Result().failure('du: -d requires a depth');
                    maxDepth = Math.max(0, parseInteger(args[++index]) ?? 0);
                } else return new Result().failure(`du: unsupported option: -${flag}`);
            }
        } else if (!value.startsWith('-') || value === '-') targets.push(value);
        else return new Result().failure(`du: unsupported option: ${value}`);
    }
    const paths = targets.length ? targets : [session.cwd];
    const result = new Result();
    for (const path of paths) {
        const root = filesystem.inspect(path);
        if (!root) {
            result.addError(`du: cannot access '${path}': No such file or directory`);
            continue;
        }
        const baseDepth = filesystem.normalize(path).split('/').filter(Boolean).length;
        const entries = filesystem.walk(path);
        const selected = summary ? [entries[0]] : entries.filter(({ node, path: itemPath }) => {
            const depth = itemPath.split('/').filter(Boolean).length - baseDepth;
            return depth <= maxDepth && (all || node.kind === 'dir' || itemPath === path);
        });
        for (const entry of selected) {
            const size = entry.node.kind === 'dir' ? filesystem.size(entry.path) : entry.node.size;
            const value = human ? filesystem.humanSize(size) : String(Math.ceil(size / 1024));
            result.addLine(`${value}\t${entry.path}`);
        }
    }
    return result;
};

const rcd = ({ args }) => {
            let newline = true;
            let interpret = false;
            let index = 0;
            while (index < args.length && /^-neE+$/.test(args[index])) {
                if (args[index].includes('n'))
                    newline = false;
                if (args[index].includes('e'))
                    interpret = true;
                if (args[index].includes('E'))
                    interpret = false;
                index++;
            }
            let text = args.slice(index).join(' ');
            if (interpret)
                text = text.replaceAll('\\n', '\n').replaceAll('\\t', '\t').replaceAll('\\r', '\r').replaceAll('\\\\', '\\');
            return new Result().addLine(text);
        };

const rce = ({ args }) => {
            const builtins = Array.from(shellRegistry.values()).filter(c => !c.isAlias && c.group === 'general').map(c => c.name);
            const r = new Result();
            if (args.includes('-a')) {
                for (const name of builtins)
                    r.addLine(`${name} enabled`);
                return r;
            }
            r.addLine(builtins.join(' '));
            return r;
        };

const rcf = async function({ args, api }) {
            const rest = [];
            for (const arg of args) {
                const i = arg.indexOf('=');
                if (i > 0) {
                    const key = arg.slice(0, i);
                    const value = arg.slice(i + 1);
                    session.variables.set(key, value);
                    session.exported.add(key);
                }
                else {
                    rest.push(arg);
                }
            }
            if (rest.length)
                return shellExecute(rest[0], rest.slice(1), api);
            const r = new Result();
            for (const k of Array.from(session.exported).sort())
                r.addLine(`${k}=${session.variables.get(k) ?? ''}`);
            return r;
        };

const rcg = ({ args }) => {
            const r = new Result();
            if (!args.length) {
                for (const k of Array.from(session.exported).sort())
                    r.addLine(`declare -x ${k}="${String(session.variables.get(k) ?? '')}"`);
                return r;
            }
            for (const item of args) {
                const i = item.indexOf('=');
                if (i > 0) {
                    const key = item.slice(0, i);
                    if (session.readonly.has(key))
                        return r.failure(`bash: ${key}: readonly variable`);
                    session.variables.set(key, item.slice(i + 1));
                    session.exported.add(key);
                }
                else {
                    session.exported.add(item);
                }
            }
            return r.addChange('Variables exported');
        };

const rcj = ({ args }) => {
            const r = new Result();
            for (const path of args) {
                const node = filesystem.inspect(path);
                if (!node) {
                    r.addError(`file: ${path}: cannot open`);
                    continue;
                }
                const type = node.kind === 'dir' ? 'directory' : node.kind === 'symlink' ? `symbolic link to ${node.target}` : node.kind === 'fifo' ? 'fifo' : 'ASCII text';
                r.addLine(`${path}: ${type}`);
            }
            return r;
        };

const rck = ({ args }) => {
    let index = 0;
    const start = args[0] && !args[0].startsWith('-') ? args[index++] : session.cwd;
    const root = filesystem.inspect(start, { follow: false }) || filesystem.inspect(start);
    if (!root) return new Result().failure(`find: '${start}': No such file or directory`);
    let maxDepth = Infinity;
    let minDepth = 0;
    let type = null;
    let namePattern = null;
    let insensitive = false;
    let emptyOnly = false;
    let sizeFilter = null;
    let mtimeFilter = null;
    const parseGlob = value => new RegExp(`^${String(value).replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*').replaceAll('?', '.')}$`, insensitive ? 'i' : '');
    for (; index < args.length; index++) {
        const option = args[index];
        if (option === '-name' || option === '-iname') {
            if (!args[index + 1]) return new Result().failure(`find: ${option}: missing pattern`);
            insensitive = option === '-iname';
            namePattern = parseGlob(args[++index]);
        } else if (option === '-type') {
            type = args[++index];
            if (!['f', 'd', 'l', 'p'].includes(type)) return new Result().failure(`find: invalid type '${type}'`);
        } else if (option === '-maxdepth' || option === '-mindepth') {
            const depth = parseInteger(args[++index]);
            if (depth === null || depth < 0) return new Result().failure(`find: ${option}: invalid depth`);
            if (option === '-maxdepth') maxDepth = depth;
            else minDepth = depth;
        } else if (option === '-empty') {
            emptyOnly = true;
        } else if (option === '-size') {
            const match = String(args[++index] || '').match(/^([+-]?)(\d+)([cwbkMG]?)$/);
            if (!match) return new Result().failure('find: -size expects [+|-]NUMBER[c|w|b|k|M|G]');
            const unit = ({ c: 1, w: 2, b: 512, k: 1024, M: 1024 ** 2, G: 1024 ** 3 })[match[3] || 'b'];
            sizeFilter = { sign: match[1], unit, count: Number(match[2]) };
        } else if (option === '-mtime') {
            const match = String(args[++index] || '').match(/^([+-]?)(\d+)$/);
            if (!match) return new Result().failure('find: -mtime expects [+|-]DAYS');
            mtimeFilter = { sign: match[1], days: Number(match[2]) };
        } else if (option === '-print' || option === '-depth') {
            continue;
        } else if (option === '!' || option === '-not') {
            return new Result().failure('find: negated expressions are not supported by this managed implementation');
        } else {
            return new Result().failure(`find: unsupported expression '${option}'`);
        }
    }
    const base = filesystem.normalize(start);
    const baseDepth = base.split('/').filter(Boolean).length;
    const entries = filesystem.walk(start).filter(({ node, path }) => {
        const depth = path.split('/').filter(Boolean).length - baseDepth;
        if (depth < minDepth || depth > maxDepth) return false;
        if (type && ({ f: 'file', d: 'dir', l: 'symlink', p: 'fifo' })[type] !== node.kind) return false;
        if (namePattern && !namePattern.test(node.name)) return false;
        if (emptyOnly && !(node.kind === 'dir' ? filesystem.isEmpty(path) : node.size === 0)) return false;
        if (sizeFilter) {
            const size = node.kind === 'dir' ? filesystem.size(path) : node.size;
            const rounded = Math.ceil(size / sizeFilter.unit);
            if (sizeFilter.sign === '+' && rounded <= sizeFilter.count) return false;
            if (sizeFilter.sign === '-' && rounded >= sizeFilter.count) return false;
            if (!sizeFilter.sign && rounded !== sizeFilter.count) return false;
        }
        if (mtimeFilter) {
            const days = Math.floor(Math.max(0, Date.now() - node.modifiedAt) / 86400000);
            if (mtimeFilter.sign === '+' && days <= mtimeFilter.days) return false;
            if (mtimeFilter.sign === '-' && days >= mtimeFilter.days) return false;
            if (!mtimeFilter.sign && days !== mtimeFilter.days) return false;
        }
        return true;
    });
    const result = new Result();
    for (const entry of entries) result.addLine(entry.path, 'path');
    return result;
};

const rcl = async function({ args, api }) {
            if (args.length < 2)
                return new Result().failure('Usage: flock FILE COMMAND [ARG...]');
            const key = filesystem.normalize(args[0]);
            const locks = session.variables.get('__FLOCKS') || new Set();
            if (locks.has(key))
                return new Result().failure('flock: Resource temporarily unavailable');
            locks.add(key);
            session.variables.set('__FLOCKS', locks);
            try {
                return await shellExecute(args[1], args.slice(2), api);
            }
            finally {
                locks.delete(key);
            }
        };

const rcm = ({ args }) => {
            const wi = args.indexOf('-w');
            const width = wi !== -1 ? parseInteger(args[wi + 1]) || 80 : 80;
            const files = args.filter((v, i) => !v.startsWith('-') && i !== wi + 1);
            const r = new Result();
            for (const path of files)
                for (const value of filesystem.lines(filesystem.inspect(path))) {
                    if (!value) {
                        r.addLine('');
                        continue;
                    }
                    for (let i = 0; i < value.length; i += width)
                        r.addLine(value.slice(i, i + width));
                }
            return r;
        };

const rcn = ({ args }) => {
            const r = new Result();
            for (const path of args.filter(v => !v.startsWith('-'))) {
                const node = filesystem.inspect(path);
                if (!node) {
                    r.addError(`fmt: ${path}: No such file or directory`);
                    continue;
                }
                const words = filesystem.fromBytes(filesystem.content(node)).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
                let current = '';
                for (const word of words) {
                    if (current && current.length + 1 + word.length > 75) {
                        r.addLine(current);
                        current = word;
                    }
                    else {
                        current = current ? `${current} ${word}` : word;
                    }
                }
                if (current)
                    r.addLine(current);
            }
            return r;
        };

const rco = () => {
    const memory = readBrowserMemoryInfo();
    const result = new Result().addLine('Managed Runtime Memory', 'accent');
    result.addLine(`Runtime Heap Used:       ${memory.javascriptHeap ? formatBrowserBytes(memory.javascriptHeap.used) : 'Unknown'}`);
    result.addLine(`Runtime Heap Committed:  ${memory.javascriptHeap ? formatBrowserBytes(memory.javascriptHeap.committed) : 'Unknown'}`);
    result.addLine(`Runtime Heap Limit:      ${memory.javascriptHeap ? formatBrowserBytes(memory.javascriptHeap.limit) : 'Unknown'}`);
    result.addLine(`Device Memory Estimate:  ${memory.deviceMemoryGB ? `${memory.deviceMemoryGB} GB (estimated)` : 'Unknown'}`);
    return result;
};

const rcp = async ({ args }) => {
    if (!args.length) return new Result().failure('Usage: getconf VARIABLE');
    const variable = String(args[0]).trim();
    if (findForbiddenPattern('getconf', [variable])) return forbiddenResult('getconf');
    const cpu = await readBrowserCpuInfo();
    const values = {
        _NPROCESSORS_ONLN: cpu.logicalProcessors,
        _NPROCESSORS_CONF: cpu.logicalProcessors,
        LONG_BIT: Number(cpu.bitness) || null
    };
    if (!Object.hasOwn(values, variable) || values[variable] == null) return new Result().addLine('Unknown');
    return new Result().addLine(String(values[variable]));
};

const rcq = ({ args }) => {
            if (!args.length)
                return new Result().failure('Usage: getent DATABASE [KEY]');
            const db = args[0];
            const key = args[1];
            const r = new Result();
            if (db === 'passwd') {
                const rows = key ? [session.users.get(key)].filter(Boolean) : Array.from(session.users.values());
                for (const u of rows)
                    r.addLine(`${u.username}:x:${u.uid}:${u.gid}:${u.gecos}:${u.home}:${u.shell}`);
            }
            else if (db === 'group') {
                const rows = key ? [session.groups.get(key)].filter(Boolean) : Array.from(session.groups.values());
                for (const g of rows)
                    r.addLine(`${g.name}:x:${g.gid}:${g.members.join(',')}`);
            }
            else if (db === 'hosts') {
                const hosts = [['127.0.0.1', 'localhost'], ['::1', 'localhost ip6-localhost'], ['127.0.1.1', 'MUNITOS']];
                for (const v of hosts.filter(v => !key || v[1].split(/\s+/).includes(key)))
                    r.addLine(`${v[0]} ${v[1]}`);
            }
            else if (db === 'services') {
                const services = [['ssh', '22/tcp'], ['http', '80/tcp'], ['https', '443/tcp'], ['domain', '53/udp']];
                for (const v of services.filter(v => !key || v[0] === key))
                    r.addLine(`${v[0]} ${v[1]}`);
            }
            else {
                r.addError(`getent: Name Service Switch database '${db}' is not available`);
            }
            return r;
        };

const rcr = ({ args }) => {
            if (!args.length)
                return new Result().failure('Usage: getopt OPTSTRING PARAMETERS');
            const optString = args[0];
            const params = args.slice(1);
            const out = [];
            for (let i = 0; i < params.length; i++) {
                const arg = params[i];
                if (arg === '--') {
                    out.push('--', ...params.slice(i + 1));
                    break;
                }
                if (arg.startsWith('--')) {
                    out.push(arg);
                    continue;
                }
                if (arg.startsWith('-') && arg !== '-') {
                    for (let j = 1; j < arg.length; j++) {
                        const c = arg[j];
                        const p = optString.indexOf(c);
                        if (p === -1)
                            return new Result().failure(`getopt: unrecognized option '--${c}'`);
                        out.push(`-${c}`);
                        if (optString[p + 1] === ':' && params[i + 1] != null)
                            out.push(params[++i]);
                    }
                    continue;
                }
                out.push('--', arg, ...params.slice(i + 1));
                break;
            }
            return new Result().addLine(out.join(' '));
        };

const rcs = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('Usage: getopts OPTSTRING NAME');
            const optString = args[0];
            const name = args[1];
            const idx = Number(session.variables.get('__GETOPTS_INDEX') || 1);
            const token = session.positional[idx - 1];
            if (!token) {
                session.variables.set(name, '?');
                return new Result();
            }
            const option = token.slice(1, 2);
            if (!token.startsWith('-') || token === '--' || !optString.includes(option)) {
                session.variables.set(name, '?');
                return new Result();
            }
            session.variables.set(name, option);
            session.variables.set('__GETOPTS_INDEX', idx + 1);
            return new Result();
        };

const rct = ({ args, name }) => {
            const invokedAs = String(name || 'grep').toLowerCase();
            const effectiveArgs = invokedAs === 'egrep' ? ['-E', ...args] : invokedAs === 'fgrep' ? ['-F', ...args] : args;
            let i = 0;
            let fixedStrings = false;
            let ignoreCase = false;
            let showLineNumbers = false;
            while (i < effectiveArgs.length && effectiveArgs[i].startsWith('-')) {
                const option = effectiveArgs[i++];
                if (option === '--') break;
                for (const flag of option.slice(1)) {
                    if (flag === 'F') fixedStrings = true;
                    else if (flag === 'E') fixedStrings = false;
                    else if (flag === 'i') ignoreCase = true;
                    else if (flag === 'n') showLineNumbers = true;
                    else return new Result().failure(`grep: unsupported option '${option}'`);
                }
            }
            const pattern = effectiveArgs[i++];
            if (!pattern)
                return new Result().failure('Usage: grep [OPTIONS] PATTERN [FILE...]');
            const escapeRegExp = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            let re;
            try {
                re = new RegExp(fixedStrings ? escapeRegExp(pattern) : pattern, ignoreCase ? 'i' : '');
            }
            catch {
                return new Result().failure(`grep: invalid regular expression: ${pattern}`);
            }
            const files = effectiveArgs.slice(i);
            if (!files.length)
                return new Result();
            const r = new Result();
            for (const path of files) {
                const node = filesystem.inspect(path);
                if (!node) {
                    r.addError(`grep: ${path}: No such file or directory`);
                    continue;
                }
                filesystem.lines(node).forEach((v, n) => {
                    if (re.test(v))
                        r.addLine(`${files.length > 1 ? `${path}:` : ''}${showLineNumbers ? `${n + 1}:` : ''}${v}`);
                    re.lastIndex = 0;
                });
            }
            return r;
        };

const rcu = ({ args }) => {
            const username = String(args[0] || currentUser()).toLowerCase();
            const groups = Array.from(session.groups.values()).filter(g => g.members.includes(username) || session.users.get(username)?.gid === g.gid).map(g => g.name);
            return new Result().addLine(`${username} : ${groups.join(' ')}`);
        };

const rcv = async function({ args }) {
            if (!args.length)
                return new Result().failure('Usage: gzip FILE...');
            if (typeof CompressionStream !== 'function')
                return new Result().failure('gzip: managed compression backend is unavailable');
            const r = new Result();
            for (const path of args) {
                const node = filesystem.inspect(path);
                if (!node) {
                    r.addError(`gzip: ${path}: No such file or directory`);
                    continue;
                }
                const stream = new Blob([filesystem.bytes(filesystem.content(node))]).stream().pipeThrough(new CompressionStream('gzip'));
                const data = new Uint8Array(await new Response(stream).arrayBuffer());
                filesystem.create(path.endsWith('.gz') ? path : `${path}.gz`, data, { replace: true, mode: node.mode, uid: node.uid, gid: node.gid });
                if (!path.endsWith('.gz'))
                    filesystem.remove(path);
            }
            return r.addChange(`Compressed ${args.join(', ')}`);
        };

const rcw = async function({ args }) {
            if (typeof DecompressionStream !== 'function')
                return new Result().failure('gunzip: managed decompression backend is unavailable');
            const r = new Result();
            for (const path of args) {
                const node = filesystem.inspect(path);
                if (!node) {
                    r.addError(`gunzip: ${path}: No such file or directory`);
                    continue;
                }
                try {
                    const stream = new Blob([filesystem.bytes(filesystem.content(node))]).stream().pipeThrough(new DecompressionStream('gzip'));
                    const data = new Uint8Array(await new Response(stream).arrayBuffer());
                    filesystem.create(path.endsWith('.gz') ? path.slice(0, -3) : `${path}.out`, data, { replace: true, mode: node.mode, uid: node.uid, gid: node.gid });
                    filesystem.remove(path);
                }
                catch {
                    r.addError(`gunzip: ${path}: invalid compressed data`);
                }
            }
            return r.addChange(`Decompressed ${args.join(', ')}`);
        };

const rcx = ({ args }) => {
            let cache = session.variables.get('__HASH');
            if (!(cache instanceof Map))
                cache = new Map();
            if (args.includes('-r')) {
                cache.clear();
                session.variables.set('__HASH', cache);
                return new Result().addChange('Hash table cleared');
            }
            const names = args.filter(v => v !== '-r');
            if (!names.length) {
                const r = new Result();
                for (const [k, v] of cache.entries())
                    r.addLine(`${k}=${v}`);
                return r;
            }
            for (const name of names)
                if (shellCommandExists(name))
                    cache.set(name, `MUNITOS command registry:${name}`);
            session.variables.set('__HASH', cache);
            return new Result().addChange('Hash table updated');
        };

const rcy = ({ args }) => {
            let count = 10;
            let i = 0;
            if (args[i] === '-n' && args[i + 1]) {
                count = parseInteger(args[++i]) || 10;
                i++;
            }
            const files = args.slice(i);
            const r = new Result();
            for (const path of files) {
                const node = filesystem.inspect(path);
                if (!node) {
                    r.addError(`head: ${path}: No such file or directory`);
                    continue;
                }
                if (files.length > 1)
                    r.addLine(`==> ${path} <==`, 'accent');
                for (const v of filesystem.lines(node).slice(0, count))
                    r.addLine(v);
            }
            return r;
        };

const rcz = ({ args }) => {
            const hostnameApi = globalThis.MUNITOSCoreAPI?.system?.hostname;
            if (typeof hostnameApi?.get !== 'function' || typeof hostnameApi?.set !== 'function') return new Result().failure('hostname: system identity service is unavailable');
            if (!args.length) return new Result().addLine(hostnameApi.get());
            try {
                const hostname = hostnameApi.set(args[0]);
                return new Result().addChange(`Hostname changed to ${hostname}`);
            } catch (error) {
                return new Result().failure(error?.code === 'AUTHORIZATION_DENIED' ? 'hostname: administrator privileges are required' : 'hostname: invalid hostname');
            }
        };

const rda = ({ args }) => {
            const u = session.users.get(args[0] || currentUser()) || Array.from(session.users.values()).find(v => String(v.uid) === String(args[0]));
            if (!u)
                return new Result().failure(`id: '${args[0]}': no such user`);
            const memberships = Array.isArray(u.groups) ? u.groups : [];
            const groupRecords = Array.from(session.groups.values()).filter(g => g.members.includes(u.username) || memberships.includes(g.name) || g.gid === u.gid);
            const primary = groupRecords.find(g => g.gid === u.gid);
            const groups = groupRecords.map(g => `${g.gid}(${g.name})`).join(' ');
            return new Result().addLine(`uid=${u.uid}(${u.displayName || displayAccountName(u.username)}) gid=${u.gid}(${primary?.name || u.username}) groups=${groups}`);
        };

const rdb = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('Usage: install SOURCE DEST');
            const source = filesystem.inspect(args[0]);
            if (!source)
                return new Result().failure(`install: cannot stat '${args[0]}'`);
            const dest = filesystem.inspect(args[1]);
            filesystem.copy(source, dest?.kind === 'dir' ? `${args[1]}/${source.name}` : args[1]);
            return new Result().addChange(`Installed to ${args[1]}`);
        };

const rdc = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('Usage: join FILE1 FILE2');
            const left = filesystem.lines(filesystem.inspect(args[0]));
            const right = filesystem.lines(filesystem.inspect(args[1]));
            const map = new Map();
            for (const row of right) {
                const p = row.split(/\s+/);
                const key = p.shift();
                if (!map.has(key))
                    map.set(key, []);
                map.get(key).push(p.join(' '));
            }
            const r = new Result();
            for (const row of left) {
                const p = row.split(/\s+/);
                const key = p.shift();
                for (const suffix of map.get(key) || [])
                    r.addLine(`${key} ${p.join(' ')} ${suffix}`.trim());
            }
            return r;
        };

const rdd = ({ args }) => {
            const pids = args
                .filter(value => !value.startsWith('-'))
                .map(Number)
                .filter(Number.isInteger);
            if (!pids.length) {
                return new Result().failure('Usage: kill [-SIGNAL] PID...');
            }
            for (const pid of pids) {
                const process = session.processes.get(pid);
                if (!process) {
                    return new Result().failure(`bash: kill: (${pid}) - No such process`);
                }
                const job = Array.from(session.jobs.values()).find(item => item.pid === pid);
                if (job) {
                    terminateJob(job, 143, 'TERMINATED');
                }
                else {
                    process.state = 'EXIT';
                    process.exitCode = 143;
                }
            }
            return new Result().addChange(`Killed ${pids.length} process(es)`);
        };

const rde = ({ args }) => {
            const result = cancelAllOperations(args.join(' ') || 'killall');
            return new Result()
                .addLine('All managed operations stopped.', 'accent')
                .addLine(`Operations cancelled: ${result.operations}`, 'muted')
                .addLine(`Jobs terminated: ${result.jobs}`, 'muted')
                .addChange('Execution generation advanced; stale asynchronous output is suppressed.');
        };

const rdf = ({ args }) => {
            if (!args.length)
                return new Result().failure('Usage: less FILE');
            const node = filesystem.inspect(args[0]);
            if (!node)
                return new Result().failure(`less: ${args[0]}: No such file or directory`);
            const r = new Result();
            for (const v of filesystem.lines(node))
                r.addLine(v);
            r.addLine('(END)', 'muted');
            return r;
        };

const rdg = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('Usage: link FILE LINK_NAME');
            const source = filesystem.inspect(args[0]);
            if (!source)
                return new Result().failure(`link: '${args[0]}': No such file or directory`);
            try {
                filesystem.link(args[0], args[1], false);
            }
            catch (error) {
                return new Result().failure(`link: '${args[1]}': ${error?.message === 'EEXIST' ? 'File exists' : 'operation failed'}`);
            }
            return new Result().addChange(`Link created: ${args[1]}`);
        };

const rdh = ({ args }) => {
    const symbolic = args.includes('-s') || args.includes('--symbolic');
    const values = args.filter(value => !['-s', '--symbolic'].includes(value));
    if (values.length !== 2) return new Result().failure('Usage: ln [-s] TARGET LINK_NAME');
    const [target, linkPath] = values;
    if (filesystem.inspect(linkPath, { follow: false })) return new Result().failure(`ln: failed to create link '${linkPath}': File exists`);
    try {
        filesystem.link(target, linkPath, symbolic);
    } catch (error) {
        return new Result().failure(`ln: failed to create link '${linkPath}': ${error?.message || 'operation failed'}`);
    }
    return new Result().addChange(`Link created: ${linkPath}`);
};

const rdi = async function({ args, api }) {
            return shellExecute('declare', args, api);
        };

const rdj = ({ args }) => {
            const r = new Result();
            if (args.includes('-a')) {
                r.addLine('C');
                r.addLine('C.UTF-8');
                r.addLine('en_US.UTF-8');
                return r;
            }
            r.addLine('LANG=en_US.UTF-8');
            r.addLine('LC_CTYPE="en_US.UTF-8"');
            r.addLine('LC_MESSAGES="en_US.UTF-8"');
            return r;
        };

const rdk = ({ args, name }) => {
    const aliasDefaults = { l: ['-CF'], ll: ['-l'], la: ['-A'], lx: ['-lXB'], lk: ['-lSr'], lt: ['-ltr'], lu: ['-ltur'], lr: ['-lR'] };
    const effectiveArgs = [...(aliasDefaults[String(name || '').toLowerCase()] || []), ...args];
    const options = { long: false, all: false, almostAll: false, human: false, directory: false, recursive: false, reverse: false, classify: false, ignoreBackup: false, useAccessTime: false, sort: 'name' };
    const paths = [];
    let endOfOptions = false;
    for (let index = 0; index < effectiveArgs.length; index++) {
        const value = effectiveArgs[index];
        if (!endOfOptions && value === '--') { endOfOptions = true; continue; }
        if (!endOfOptions && value.startsWith('--')) {
            if (value === '--all') options.all = true;
            else if (value === '--almost-all') options.almostAll = true;
            else if (value === '--directory') options.directory = true;
            else if (value === '--recursive') options.recursive = true;
            else if (value === '--human-readable') options.human = true;
            else if (value === '--reverse') options.reverse = true;
            else if (value.startsWith('--sort=')) options.sort = value.slice(7);
            else return new Result().failure(`ls: unrecognized option '${value}'`);
        } else if (!endOfOptions && /^-[A-Za-z]+$/.test(value)) {
            for (const flag of value.slice(1)) {
                if (flag === 'l') options.long = true;
                else if (flag === 'a') options.all = true;
                else if (flag === 'A') options.almostAll = true;
                else if (flag === 'h') options.human = true;
                else if (flag === 'd') options.directory = true;
                else if (flag === 'R') options.recursive = true;
                else if (flag === 'r') options.reverse = true;
                else if (flag === 'F') options.classify = true;
                else if (flag === 'B') options.ignoreBackup = true;
                else if (flag === 'X') options.sort = 'extension';
                else if (flag === 'u') { options.useAccessTime = true; if (options.sort === 'time') options.sort = 'access'; }
                else if (flag === 'C') {                                                                                      }
                else if (flag === 'S') options.sort = 'size';
                else if (flag === 't') options.sort = 'time';
                else return new Result().failure(`ls: invalid option -- '${flag}'`);
            }
        } else paths.push(value);
    }
    if (!['name', 'size', 'time', 'access', 'extension'].includes(options.sort)) return new Result().failure(`ls: unsupported sort key '${options.sort}'`);
    const targets = paths.length ? paths : [session.cwd];
    const result = new Result();
    const sortEntries = entries => {
        const extensionOf = name => { const value = String(name || ''); const index = value.lastIndexOf('.'); return index > 0 ? value.slice(index).toLowerCase() : ''; };
        const sorted = [...entries].sort((a, b) => options.sort === 'size' ? b.size - a.size || a.name.localeCompare(b.name) : options.sort === 'time' ? b.modifiedAt - a.modifiedAt || a.name.localeCompare(b.name) : options.sort === 'access' ? b.accessedAt - a.accessedAt || a.name.localeCompare(b.name) : options.sort === 'extension' ? extensionOf(a.name).localeCompare(extensionOf(b.name)) || a.name.localeCompare(b.name) : a.name.localeCompare(b.name));
        return options.reverse ? sorted.reverse() : sorted;
    };
    const renderEntry = entry => {
        let name = entry.kind === 'symlink' ? `${entry.name} -> ${entry.target}` : entry.name;
        if (options.classify) name += entry.kind === 'dir' ? '/' : entry.kind === 'symlink' ? '@' : entry.kind === 'fifo' ? '|' : '';
        if (!options.long) return name;
        const size = options.human ? filesystem.humanSize(entry.size) : String(entry.size);
        return `${filesystem.modeString(entry)} ${String(entry.uid).padStart(4)} ${String(entry.gid).padEnd(4)} ${size.padStart(8)} ${new Date(options.useAccessTime ? entry.accessedAt : entry.modifiedAt).toLocaleString()} ${name}`;
    };
    for (const target of targets) {
        const node = filesystem.inspect(target, { follow: false }) || filesystem.inspect(target);
        if (!node) { result.addError(`ls: cannot access '${target}': No such file or directory`); continue; }
        if (node.kind !== 'dir' || options.directory) { result.addLine(options.directory ? renderEntry(node) : options.long ? renderEntry(node) : target, 'path'); continue; }
        const queue = [{ path: target, node, depth: 0 }];
        while (queue.length) {
            const current = queue.shift();
            if (options.recursive || targets.length > 1) result.addLine(`${current.path}:`, 'accent');
            const allEntries = filesystem.list(current.path);
            const entries = sortEntries(allEntries.filter(entry => (options.all || options.almostAll || !entry.name.startsWith('.')) && (!options.ignoreBackup || !entry.name.endsWith('~'))));
            for (const entry of entries) result.addLine(renderEntry(entry), entry.kind === 'dir' ? 'path' : 'output');
            if (options.recursive) {
                for (const entry of entries) if (entry.kind === 'dir') queue.push({ path: entry.path, node: entry, depth: current.depth + 1 });
            }
        }
    }
    return result;
};

const rdl = ({ args }) => {
            const r = new Result();
            for (const path of args) {
                const node = filesystem.inspect(path);
                if (!node) {
                    r.addLine(`md5sum: ${path}: No such file or directory`, 'danger');
                    continue;
                }
                r.addLine(`${filesystem.md5(filesystem.content(node))}  ${path}`);
            }
            return r;
        };

const rdm = ({ args }) => {
            const parents = args.includes('-p');
            const paths = args.filter(v => !v.startsWith('-'));
            if (!paths.length) return new Result().failure('Usage: mkdir [-p] DIRECTORY...');
            for (const path of paths) {
                try {
                    parents ? filesystem.mkdirp(path) : filesystem.mkdir(path);
                }
                catch (error) {
                    return new Result().failure(`mkdir: cannot create directory '${path}'`).addError(`mkdir: cannot create directory '${path}'`, String(error?.message || error));
                }
            }
            return new Result().addChange(`Created ${paths.join(', ')}`);
        };

const rdn = ({ args }) => {
    if (findForbiddenPattern('mknod', args)) return forbiddenResult('mknod');
    if (args.length !== 2 || String(args[1]).toLowerCase() !== 'p' || !args[0])
        return new Result().failure('Usage: mknod NAME p');
    try {
        filesystem.mkfifo(args[0]);
        return new Result().addLine(`FIFO created: ${displayPosixPath(filesystem.normalize(args[0]))}`, 'success');
    } catch (error) {
        return new Result().failure(`mknod: cannot create FIFO '${args[0]}'`).addError(`mknod: cannot create FIFO '${args[0]}'`, String(error?.message || error));
    }
};

const rdo = ({ args }) => {
            for (const path of args) {
                try {
                    filesystem.mkfifo(path);
                }
                catch {
                    return new Result().failure(`mkfifo: cannot create '${path}'`);
                }
            }
            return new Result().addChange(`Created FIFO(s): ${args.join(', ')}`);
        };

const rdp = ({ args }) => {
            const directory = args.includes('-d');
            const template = args.find(v => !v.startsWith('-')) || 'tmp.XXXXXX';
            const random = Math.random().toString(36).slice(2, 8);
            const name = template.includes('XXXXXX') ? template.replace('XXXXXX', random) : `${template}${random}`;
            const path = filesystem.normalize(name);
            directory ? filesystem.mkdirp(path) : filesystem.create(path, '', { replace: true, mode: 0o600 });
            return new Result().addLine(path);
        };

const rdq = ({ args }) => {
            if (!args.length)
                return new Result().failure('Usage: more FILE');
            const node = filesystem.inspect(args[0]);
            if (!node)
                return new Result().failure(`more: ${args[0]}: No such file or directory`);
            const r = new Result();
            for (const v of filesystem.lines(node))
                r.addLine(v);
            return r;
        };

const rdr = ({ args }) => {
            if (!args.length)
                return new Result().failure('Usage: mountpoint PATH');
            const p = filesystem.normalize(args[0]);
            return session.mounts.has(p) ? new Result().addLine(`${p} is a mountpoint`, 'success') : new Result().failure(`${p} is not a mountpoint`);
        };

const rds = ({ args }) => {
    const values = args.filter(value => !value.startsWith('-'));
    if (values.length !== 2) return new Result().failure('Usage: mv SOURCE DEST');
    const [source, destination] = values;
    if (!filesystem.inspect(source, { follow: false })) return new Result().failure(`mv: cannot stat '${source}': No such file or directory`);
    try {
        filesystem.move(source, destination);
        return new Result().addChange(`Moved ${source} to ${destination}`);
    } catch (error) {
        return new Result().failure(`mv: cannot move '${source}' to '${destination}'`).addError(`mv: cannot move '${source}' to '${destination}'`, String(error?.message || error));
    }
};

const rdt = async function({ args, api }) {
            let adjustment = 10;
            let index = 0;
            if (args[0] === '-n' && args[1]) {
                adjustment = parseInteger(args[1]) ?? 10;
                index = 2;
            }
            if (!args[index])
                return new Result().addLine(`nice: ${adjustment}`);
            const job = createJob(args[index], { nice: adjustment });
            const result = await shellExecute(args[index], args.slice(index + 1), api);
            job.process.state = 'EXIT';
            job.state = 'DONE';
            return result;
        };

const rdu = ({ args }) => {
            const files = args.filter(v => !v.startsWith('-'));
            let n = 1;
            const r = new Result();
            for (const path of files)
                for (const v of filesystem.lines(filesystem.inspect(path)))
                    r.addLine(`${String(n++).padStart(6)}\t${v}`);
            return r;
        };

const rdv = async function({ args, api }) {
            if (!args.length)
                return new Result().failure('Usage: nohup COMMAND [ARG...]');
            const p = session.nextPid++;
            session.processes.set(p, { pid: p, command: args[0], state: 'RUNNING', nice: 0, uid: session.security.euid, sid: p, pgid: p, startedAt: Date.now(), shellOwned: false, background: true, detached: true, noHangup: true, exitCode: null });
            return shellExecute(args[0], args.slice(1), api);
        };

const rdw = async () => { const cpu = await readBrowserCpuInfo(); return new Result().addLine(cpu.logicalProcessors == null ? 'Unknown' : String(cpu.logicalProcessors)); };

const rdx = ({ args }) => {
            if (!args.length)
                return new Result().failure('Usage: od FILE');
            const node = filesystem.inspect(args.at(-1));
            if (!node)
                return new Result().failure(`od: ${args.at(-1)}: No such file or directory`);
            const bytes = filesystem.bytes(filesystem.content(node));
            const hex = args.some(v => v.includes('x'));
            const r = new Result();
            for (let i = 0; i < bytes.length; i += 16)
                r.addLine(`${i.toString(8).padStart(7, '0')} ${Array.from(bytes.slice(i, i + 16)).map(v => hex ? v.toString(16).padStart(2, '0') : v.toString(8).padStart(3, '0')).join(' ')}`);
            return r;
        };

const rdy = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('Usage: paste FILE1 FILE2');
            const data = args.map(v => filesystem.lines(filesystem.inspect(v)));
            const max = Math.max(...data.map(v => v.length));
            const r = new Result();
            for (let i = 0; i < max; i++)
                r.addLine(data.map(v => v[i] ?? '').join('\t'));
            return r;
        };

const rdz = ({ args }) => {
            const r = new Result();
            for (const path of args)
                if (path.length > 4096)
                    r.addError(`pathchk: ${path}: name too long`);
            return r;
        };

const rea = ({ args }) => {
            if (!args.length)
                return new Result().failure('Usage: pidof PROGRAM');
            const pids = Array.from(session.processes.values()).filter(p => p.command.split(/\s+/)[0] === args[0] && p.state !== 'EXIT').map(p => p.pid);
            return pids.length ? new Result().addLine(pids.join(' ')) : new Result();
        };

const reb = () => {
            const target = String(session.previousDirectory || '');
            const node = target ? filesystem.inspect(target) : null;
            if (!node || node.kind !== 'dir') return new Result().failure('popd: directory stack is empty or invalid');
            const current = session.cwd;
            session.previousDirectory = current;
            setCwd(target);
            return new Result().addLine(session.cwd);
        };

const rec = ({ args }) => {
            const r = new Result();
            for (const path of args.filter(v => !v.startsWith('-'))) {
                const node = filesystem.inspect(path);
                if (!node) {
                    r.addError(`pr: ${path}: No such file or directory`);
                    continue;
                }
                r.addLine(`Page 1 of ${path}`, 'accent');
                for (const v of filesystem.lines(node))
                    r.addLine(v);
                r.addLine('', 'output');
            }
            return r;
        };

const red = ({ args }) => {
            if (!args.length)
                return new Result();
            let i = 1;
            const out = args[0].replace(/%[sdifcx%]/g, m => {
                if (m === '%%')
                    return '%';
                const v = args[i++] ?? '';
                return m === '%d' || m === '%i' ? String(parseInteger(v) || 0) : m === '%f' ? String(Number(v) || 0) : m === '%c' ? String(v).charAt(0) : m === '%x' ? (Number(v) || 0).toString(16) : String(v);
            }).replaceAll('\\n', '\n').replaceAll('\\t', '\t').replaceAll('\\r', '\r').replaceAll('\\\\', '\\');
            const r = new Result();
            for (const v of out.split('\n'))
                r.addLine(v);
            return r;
        };

const ree = ({ args }) => {
            if (args.length !== 1) return new Result().failure('Usage: pushd DIRECTORY');
            let path;
            try { path = filesystem.normalize(args[0]); }
            catch (error) { return new Result().failure(`pushd: ${args[0]}: ${String(error?.message || 'Invalid path')}`); }
            const node = filesystem.inspect(path);
            if (!node || node.kind !== 'dir') return new Result().failure(`pushd: ${args[0]}: No such directory`);
            session.previousDirectory = session.cwd;
            setCwd(path);
            return new Result().addLine(session.cwd);
        };

const ref = () => new Result().addLine(displayPosixPath(session.cwd), 'path');

const reg = ({ args }) => {
            const name = args.find(v => v !== '-r');
            if (!name)
                return new Result().failure('read: variable name is required');
            return new Result().addLine(`read: use interactive shell input for ${name}`, 'muted');
        };

const reh = ({ args }) => {
            const trim = args.includes('-t');
            const values = args.filter(v => v !== '-t');
            const name = values.shift();
            if (!name)
                return new Result().failure('Usage: readarray [-t] NAME [VALUE...]');
            session.variables.set(name, values.map(v => trim ? v : `${v}\n`));
            return new Result().addChange(`Array ${name} set`);
        };

const rei = ({ args }) => {
            const r = new Result();
            if (!args.length) {
                for (const name of Array.from(session.readonly).sort())
                    r.addLine(`declare -r ${name}="${session.variables.get(name) ?? ''}"`);
                return r;
            }
            for (const item of args) {
                const i = item.indexOf('=');
                const name = i > 0 ? item.slice(0, i) : item;
                if (i > 0)
                    session.variables.set(name, item.slice(i + 1));
                session.readonly.add(name);
            }
            return r.addChange('Variables marked read-only');
        };

const rej = ({ args }) => {
            const r = new Result();
            for (const path of args)
                r.addLine(filesystem.normalize(path), 'path');
            return r;
        };

const rek = () => {
            session.tty = { echo: true, canonical: true, signal: true, columns: 80, rows: 24, opost: true };
            return new Result().addLine('Terminal reset.').addChange('Terminal attributes reset');
        };

const rel = ({ args }) => {
            const r = new Result();
            for (const path of args)
                for (const v of filesystem.lines(filesystem.inspect(path)))
                    r.addLine(Array.from(v).reverse().join(''));
            return r;
        };

const rem = async function({ args, ctx }) {
            if (!args.length) {
                return new Result().failure('rm: missing operand');
            }
            let recursive = false;
            let force = false;
            let interactive = false;
            let interactiveOnce = false;
            let verbose = false;
            let dirOnly = false;
            let preserveRoot = false;
            let interactiveMode = '';
            const paths = [];
            let endOfOptions = false;
            for (const arg of args) {
                if (endOfOptions) {
                    paths.push(arg);
                    continue;
                }
                if (arg === '--') {
                    endOfOptions = true;
                    continue;
                }
                if (arg.startsWith('-') &&
                    arg !== '-') {
                    if (arg.startsWith('--')) {
                        if (arg === '--help') {
                            return new Result()
                                .addLine('Usage: rm [OPTION]... FILE...', 'accent')
                                .addLine('  -f, --force        ignore nonexistent files and arguments')
                                .addLine('  -i                 prompt before every removal')
                                .addLine('  -I                 prompt once before removing many files')
                                .addLine('  -r, -R, --recursive remove directories recursively')
                                .addLine('  -d, --dir          remove empty directories')
                                .addLine('  -v, --verbose      explain what is being done')
                                .addLine('      --preserve-root protect /')
                                .addLine('      --no-preserve-root allow a single exact root target to reset the current managed storage scope');
                        }
                        if (arg === '--version') {
                            return new Result().addLine(`rm (MUNITOS core) ${FILE_VERSION}`);
                        }
                        if (arg === '--recursive') {
                            recursive = true;
                        }
                        else if (arg === '--force') {
                            force = true;
                        }
                        else if (arg === '--interactive') {
                            interactive = true;
                        }
                        else if (arg.startsWith('--interactive=')) {
                            interactive = true;
                            interactiveMode =
                                arg.slice(14);
                        }
                        else if (arg === '--verbose') {
                            verbose = true;
                        }
                        else if (arg === '--dir') {
                            dirOnly = true;
                        }
                        else if (arg === '--preserve-root') {
                            preserveRoot = true;
                        }
                        else if (arg === '--no-preserve-root') {
                            preserveRoot = false;
                        }
                        else {
                            return new Result().failure(`rm: unrecognized option '${arg}'`);
                        }
                    }
                    else {
                        for (const flag of arg.slice(1)) {
                            if (flag === 'r' ||
                                flag === 'R') {
                                recursive = true;
                            }
                            else if (flag === 'f') {
                                force = true;
                            }
                            else if (flag === 'i') {
                                interactive = true;
                            }
                            else if (flag === 'I') {
                                interactiveOnce = true;
                            }
                            else if (flag === 'v') {
                                verbose = true;
                            }
                            else if (flag === 'd') {
                                dirOnly = true;
                            }
                            else {
                                return new Result().failure(`rm: invalid option -- '${flag}'`);
                            }
                        }
                    }
                    continue;
                }
                paths.push(arg);
            }
            if (!paths.length) {
                return new Result().failure('rm: missing operand');
            }
            const rootTargets = paths.map(path => {
                const raw = String(path || '');
                const normalized = filesystem.normalize(path);
                return Object.freeze({ raw, normalized, rootLike: normalized === '/' || raw === '/*' || raw === '/**' });
            });
            const rootRequested = rootTargets.some(target => target.rootLike);
            const exactOriginResetTarget = paths.length === 1
                && (rootTargets[0]?.raw === '/' || rootTargets[0]?.raw === '/*');
            if (rootRequested &&
                recursive &&
                !force) {
                return new Result().failure("rm: it is dangerous to operate recursively on '/' without -f");
            }
            if (rootRequested && recursive && force && !preserveRoot) {
                                                                                
                                                                                     
                if (!exactOriginResetTarget) {
                    return new Result().failure("rm: refusing mixed or expanded root operands; use exactly '/' or '/*'");
                }
                const erased = await eraseMunitosFilesystem(ctx?.requestId);
                if (!erased) return new Result().failure('rm: cannot reset the current managed storage scope');
                return new Result();
            }
            if (rootRequested &&
                recursive &&
                force &&
                preserveRoot) {
                return new Result().failure("rm: it is dangerous to operate recursively on '/': preserve-root is enabled");
            }
            if (interactiveMode &&
                ![
                    'always',
                    'once',
                    'never'
                ].includes(interactiveMode)) {
                return new Result().failure(`rm: invalid argument for --interactive: '${interactiveMode}'`);
            }
            if (interactive &&
                force &&
                interactiveMode !== 'always') {
                interactive = false;
            }
            if (interactiveOnce) {
                const approval = await requestQuestion('Proceed with removal?', `About to remove ${paths.length} path(s).`, [{ color: 'danger', name: 'Remove paths', actionId: 'remove' }], ctx);
                if (approval !== 'remove') {
                    return new Result().failure('rm: operation cancelled');
                }
            }
            const removed = [];
            for (const path of paths) {
                const node = filesystem.inspect(path);
                if (!node) {
                    if (!force) {
                        return new Result().failure(`rm: cannot remove '${path}': No such file or directory`);
                    }
                    continue;
                }
                if (node.path === '/') {
                    return new Result().failure("rm: cannot remove '/'");
                }
                if (node.kind === 'dir' &&
                    !filesystem.isEmpty(path) &&
                    !recursive) {
                    return new Result().failure(`rm: cannot remove '${path}': Is a directory`);
                }
                if (dirOnly &&
                    node.kind !== 'dir') {
                    return new Result().failure(`rm: cannot remove '${path}': Not a directory`);
                }
                if (interactive) {
                    const approval = await requestQuestion(`Remove '${path}'?`, 'Choose whether to remove this path.', [{ color: 'danger', name: 'Remove', actionId: 'remove' }], ctx);
                    if (approval !== 'remove') {
                        if (!force) {
                            return new Result().failure(`rm: not removing '${path}'`);
                        }
                        continue;
                    }
                }
                try {
                    filesystem.remove(path, { recursive });
                    removed.push(path);
                }
                catch (error) {
                    if (!force) {
                        return new Result()
                            .failure(`rm: cannot remove '${path}'`)
                            .addError(`rm: cannot remove '${path}'`, String(error?.message ||
                            error));
                    }
                }
            }
            const r = new Result();
            if (verbose) {
                for (const path of removed) {
                    r.addLine(`removed '${path}'`, 'muted');
                }
            }
            if (removed.length) {
                r.addChange(`Removed ${removed.join(', ')}`);
            }
            return r;
        };

const ren = ({ args }) => {
    const paths = args.filter(value => !value.startsWith('-'));
    if (!paths.length) return new Result().failure('Usage: rmdir DIRECTORY...');
    const result = new Result();
    for (const path of paths) {
        const node = filesystem.inspect(path, { follow: false });
        if (!node || node.kind !== 'dir') return result.failure(`rmdir: failed to remove '${path}': Not a directory`);
        try {
            if (!filesystem.isEmpty(node)) return result.failure(`rmdir: failed to remove '${path}': Directory not empty`);
            filesystem.remove(path);
        } catch (error) {
            return result.failure(`rmdir: failed to remove '${path}'`).addError(`rmdir: failed to remove '${path}'`, String(error?.message || error));
        }
    }
    return result.addChange(`Removed ${paths.join(', ')}`);
};

const reo = async function({ args, api, ctx }) {
            if (!args.length)
                return new Result().failure('Usage: run-parts DIRECTORY');
            const dir = filesystem.inspect(args[0]);
            if (!dir || dir.kind !== 'dir')
                return new Result().failure(`run-parts: failed to open directory ${args[0]}`);
            const r = new Result();
            for (const script of filesystem.list(dir).filter(n => n.kind === 'file'))
                for (const cmd of filesystem.fromBytes(filesystem.content(script)).split('\n').map(v => v.trim()).filter(v => v && !v.startsWith('#'))) {
                    const tokens = cmd.match(/"[^"]*"|'[^']*'|\S+/g) || [];
                    const normalized = tokens.map(v => v.replace(/^['"]|['"]$/g, ''));
                    const result = await shellExecute(normalized[0], normalized.slice(1), api, ctx);
                    if (result instanceof Result)
                        for (const l of result.stdout)
                            r.addLine(l.text, l.cls);
                }
            return r;
        };

const rep = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('Usage: sed SCRIPT FILE...');
            const script = args[0];
            const subst = script.match(/^s\/(.*)\/(.*)\/([gi]*)$/);
            const del = script.match(/^\/(.*)\/d$/);
            const r = new Result();
            for (const path of args.slice(1)) {
                let lines = filesystem.lines(filesystem.inspect(path));
                if (subst) {
                    const [, a, b, f] = subst;
                    const re = new RegExp(a, f);
                    lines = lines.map(v => v.replace(re, b));
                }
                else if (del) {
                    const re = new RegExp(del[1]);
                    lines = lines.filter(v => !re.test(v));
                }
                const node = filesystem.inspect(path);
                if (node)
                    filesystem.write(node, lines.join('\n') + '\n');
                for (const v of lines)
                    r.addLine(v);
            }
            return r.addChange('File(s) modified');
        };

const req = ({ args }) => {
            let first = 1;
            let step = 1;
            let last = 1;
            if (args.length === 1)
                last = Number(args[0]);
            else if (args.length === 2) {
                first = Number(args[0]);
                last = Number(args[1]);
            }
            else {
                first = Number(args[0]);
                step = Number(args[1]);
                last = Number(args[2]);
            }
            if (!Number.isFinite(first) || !Number.isFinite(step) || !Number.isFinite(last) || step === 0)
                return new Result().failure('seq: invalid numeric argument');
            const r = new Result();
            if (step > 0)
                for (let v = first; v <= last; v += step)
                    r.addLine(String(v));
            else
                for (let v = first; v >= last; v += step)
                    r.addLine(String(v));
            return r;
        };

const rer = ({ args }) => {
            const r = new Result();
            if (!args.length) {
                for (const [k, v] of Array.from(session.variables.entries()).sort(([a], [b]) => a.localeCompare(b)))
                    r.addLine(`${k}=${Array.isArray(v) ? v.join(' ') : v}`);
                return r;
            }
            for (const arg of args.filter(v => v !== '--')) {
                if (/^[-+][euxfx]$/.test(arg)) {
                    session.shellOptions.set(arg.slice(1), arg[0] === '-');
                }
                else {
                    const i = arg.indexOf('=');
                    if (i > 0)
                        session.variables.set(arg.slice(0, i), arg.slice(i + 1));
                }
            }
            return r.addChange('Shell state updated');
        };

const res = ({ args }) => {
            const n = args[0] == null ? 1 : parseInteger(args[0]);
            if (n == null || n < 0)
                return new Result().failure('shift: numeric argument required');
            session.positional = session.positional.slice(n);
            return new Result().addChange(`Shifted ${n} position(s)`);
        };

const ret = ({ args }) => {
            const remove = args.includes('-u');
            for (const path of args.filter(v => !v.startsWith('-'))) {
                const node = filesystem.inspect(path);
                if (!node || node.kind !== 'file')
                    return new Result().failure(`shred: ${path}: No such file`);
                filesystem.write(node, new Uint8Array(node.size));
                if (remove)
                    filesystem.remove(path);
            }
            return new Result().addChange(`Shredded ${args.filter(v => !v.startsWith('-')).join(', ')}`);
        };

const reu = ({ args }) => {
            if (!args.length)
                return new Result().failure('Usage: shuf FILE');
            const values = filesystem.lines(filesystem.inspect(args[0]));
            for (let i = values.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [values[i], values[j]] = [values[j], values[i]];
            }
            const r = new Result();
            for (const v of values)
                r.addLine(v);
            return r;
        };

const rev = async function({ args, api, ctx }) {
            if (!args.length)
                return new Result().failure('Usage: filesystem.sleep NUMBER[SUFFIX] [NUMBER[SUFFIX]...]');
            let duration = 0;
            for (const value of args) {
                const parsed = filesystem.parseDuration(value);
                if (!Number.isFinite(parsed))
                    return new Result().failure(`sleep: invalid time interval '${value}'`);
                duration += parsed;
            }
            await filesystem.sleep(duration, api);
            if (ctx?.isActive?.() === false)
                return new Result({ status: 'cancelled', exitCode: 130 });
            return new Result().success('sleep completed');
        };

const rew = ({ args }) => {
            const numeric = args.includes('-n');
            const reverse = args.includes('-r');
            const unique = args.includes('-u');
            const values = args.filter(v => !v.startsWith('-')).flatMap(path => filesystem.lines(filesystem.inspect(path)));
            values.sort(numeric ? (a, b) => Number(a) - Number(b) : (a, b) => a.localeCompare(b, 'en'));
            if (reverse)
                values.reverse();
            const r = new Result();
            for (const v of unique ? Array.from(new Set(values)) : values)
                r.addLine(v);
            return r;
        };

const rex = async function({ args, api, ctx }) {
            if (!args.length)
                return new Result().failure('Usage: source FILE');
            if (ctx?.isActive?.() === false)
                return new Result({ status: 'cancelled', exitCode: 130 });
            const node = filesystem.inspect(args[0]);
            if (!node)
                return new Result().failure(`source: ${args[0]}: No such file or directory`);
            const r = new Result();
            for (const cmd of filesystem.fromBytes(filesystem.content(node)).split('\n').map(v => v.trim()).filter(v => v && !v.startsWith('#'))) {
                if (ctx?.isActive?.() === false)
                    return new Result({ status: 'cancelled', exitCode: 130 });
                const tokens = cmd.match(/"[^"]*"|'[^']*'|\S+/g) || [];
                const normalized = tokens.map(v => v.replace(/^['"]|['"]$/g, ''));
                const result = await shellExecute(normalized[0], normalized.slice(1), api);
                if (result instanceof Result)
                    for (const l of result.stdout)
                        r.addLine(l.text, l.cls);
            }
            return r;
        };

const rey = ({ args }) => {
            let lineCount = 1000;
            let index = 0;
            if (args[0] === '-l') {
                lineCount = parseInteger(args[1]) || 1000;
                index = 2;
            }
            const file = args[index];
            const prefix = args[index + 1];
            if (!file || !prefix)
                return new Result().failure('Usage: split [-l LINES] FILE PREFIX');
            const lines = filesystem.lines(filesystem.inspect(file));
            let part = 0;
            for (let i = 0; i < lines.length; i += lineCount)
                filesystem.create(`${filesystem.normalize(prefix)}${String(part++).padStart(2, '0')}`, lines.slice(i, i + lineCount).join('\n') + '\n', { replace: true });
            return new Result().addChange(`Split into ${part} piece(s)`);
        };

const rez = ({ args }) => {
            const r = new Result();
            for (const path of args) {
                const node = filesystem.inspect(path);
                if (!node) {
                    r.addLine(`stat: cannot statx '${path}': No such file or directory`, 'danger');
                    continue;
                }
                const type = node.kind === 'dir' ? 'directory' : node.kind === 'symlink' ? 'symbolic link' : node.kind === 'fifo' ? 'fifo' : 'regular file';
                r.addLine(`  File: ${path}\n  Size: ${node.size}\tType: ${type}\n  Access: (${(node.mode & 0o7777).toString(8).padStart(4, '0')}/${filesystem.modeString(node).slice(1)})\tUid: (${node.uid})\tGid: (${node.gid})\n  Modify: ${new Date(node.modifiedAt).toString()}`);
            }
            return r;
        };

const rfa = ({ args }) => {
            const r = new Result();
            for (const path of args) {
                const bytes = filesystem.bytes(filesystem.content(filesystem.inspect(path)));
                let current = '';
                for (const b of bytes) {
                    if (b >= 32 && b <= 126)
                        current += String.fromCharCode(b);
                    else {
                        if (current.length >= 4)
                            r.addLine(current);
                        current = '';
                    }
                }
                if (current.length >= 4)
                    r.addLine(current);
            }
            return r;
        };

const rfb = ({ args }) => {
            let count = 10;
            let index = 0;
            if (args[0] === '-n') {
                count = parseInteger(args[1]) || 10;
                index = 2;
            }
            const files = args.slice(index);
            const r = new Result();
            for (const path of files) {
                const node = filesystem.inspect(path);
                if (!node) {
                    r.addError(`tail: ${path}: No such file or directory`);
                    continue;
                }
                if (files.length > 1)
                    r.addLine(`==> ${path} <==`, 'accent');
                for (const v of filesystem.lines(node).slice(-count))
                    r.addLine(v);
            }
            return r;
        };

const rfc = ({ args }) => {
            const create = args.includes('-c');
            const extract = args.includes('-x');
            const list = args.includes('-t');
            const fi = args.indexOf('-f');
            const archive = fi !== -1 ? args[fi + 1] : null;
            if (!archive)
                return new Result().failure('Usage: tar -cf ARCHIVE FILE... | tar -xf ARCHIVE | tar -tf ARCHIVE');
            if (create) {
                const inputs = args.slice(fi + 2).filter(v => !v.startsWith('-'));
                try {
                    filesystem.create(archive, filesystem.archive.create(inputs), { replace: true });
                }
                catch {
                    return new Result().failure('tar: archive creation failed');
                }
                return new Result().addChange(`Archive created: ${archive}`);
            }
            if (list) {
                try {
                    const records = filesystem.archive.list(archive);
                    const r = new Result();
                    for (const rec of records)
                        r.addLine(rec.name);
                    return r;
                }
                catch {
                    return new Result().failure(`tar: ${archive}: invalid tar archive`);
                }
            }
            if (extract) {
                try {
                    const count = filesystem.archive.extract(archive);
                    return new Result().addChange(`Extracted ${count} member(s)`);
                }
                catch {
                    return new Result().failure(`tar: ${archive}: invalid tar archive`);
                }
            }
            return new Result().failure('tar: unsupported mode');
        };

const rfd = ({ args }) => {
            if (!args.length)
                return new Result().failure('Usage: tee FILE [VALUE ...]');
            const text = args.slice(1).join(' ');
            filesystem.create(args[0], text ? `${text}\n` : '', { replace: true });
            const r = new Result();
            for (const v of text.split('\n').filter(Boolean))
                r.addLine(v);
            return r;
        };

const rfe = ({ args }) => {
            if (!args.length)
                return new Result();
            let result = false;
            if (args.length === 2 && args[0] === '-e')
                result = Boolean(filesystem.inspect(args[1]));
            else if (args.length === 2 && args[0] === '-d')
                result = filesystem.inspect(args[1])?.kind === 'dir';
            else if (args.length === 2 && args[0] === '-f')
                result = filesystem.inspect(args[1])?.kind === 'file';
            else if (args.length === 3 && ['=', '==', '!='].includes(args[1]))
                result = args[1] === '!=' ? args[0] !== args[2] : args[0] === args[2];
            else if (args.length === 3 && ['-eq', '-ne', '-lt', '-le', '-gt', '-ge'].includes(args[1])) {
                const a = Number(args[0]);
                const b = Number(args[2]);
                if (Number.isFinite(a) && Number.isFinite(b)) {
                    if (args[1] === '-eq')
                        result = a === b;
                    if (args[1] === '-ne')
                        result = a !== b;
                    if (args[1] === '-lt')
                        result = a < b;
                    if (args[1] === '-le')
                        result = a <= b;
                    if (args[1] === '-gt')
                        result = a > b;
                    if (args[1] === '-ge')
                        result = a >= b;
                }
            }
            session.variables.set('__TEST_STATUS', result ? '0' : '1');
            return result ? new Result().success('test passed').setDiagnostic('exitCode=0') : new Result().failure('test failed').setDiagnostic('exitCode=1');
        };

const rff = async function({ args, api, ctx }) {
            if (!args.length)
                return new Result().failure('Usage: time COMMAND [ARG...]');
            const start = performance.now();
            const result = await shellExecute(args[0], args.slice(1), api, ctx);
            const r = result instanceof Result ? result : new Result();
            r.addLine(`real\t0m${((performance.now() - start) / 1000).toFixed(3)}s`, 'muted');
            r.addLine('user\t0m0.000s', 'muted');
            r.addLine('sys\t0m0.000s', 'muted');
            return r;
        };

const rfg = async function({ args, api, ctx }) {
            if (args.length < 2)
                return new Result().failure('Usage: timeout DURATION COMMAND [ARG...]');
            const duration = filesystem.parseDuration(args[0]);
            if (!Number.isFinite(duration))
                return new Result().failure(`timeout: invalid time interval '${args[0]}'`);
            let timer = 0;
            let signalCleanup = null;
            const commandPromise = Promise.resolve().then(() => shellExecute(args[1], args.slice(2), api, ctx)).then(output => ({ timedOut: false, output }));
            const timeoutPromise = new Promise(resolve => {
                const finish = () => resolve({ timedOut: true, output: new Result().failure(`timeout: ${args[1]}: command timed out`) });
                if (ctx?.registerTimer)
                    timer = ctx.registerTimer(finish, duration);
                else
                    timer = setTimeout(finish, duration);
            });
            const cancelPromise = new Promise(resolve => {
                const signal = ctx?.getSignal?.();
                if (!signal)
                    return;
                const cancel = () => resolve({ timedOut: false, cancelled: true, output: new Result({ status: 'cancelled', exitCode: 130 }) });
                if (signal.aborted)
                    cancel();
                else {
                    signal.addEventListener('abort', cancel, { once: true });
                    signalCleanup = () => signal.removeEventListener('abort', cancel);
                }
            });
            const result = await Promise.race([commandPromise, timeoutPromise, cancelPromise]);
            if (timer && !ctx?.registerTimer)
                clearTimeout(timer);
            signalCleanup?.();
            return result.output;
        };

const rfh = ({ args }) => {
    const noCreate = args.includes('-c') || args.includes('--no-create');
    const paths = args.filter(value => !value.startsWith('-'));
    if (!paths.length) return new Result().failure('Usage: touch [-c] FILE...');
    try {
        filesystem.touch(paths, { create: !noCreate });
        return new Result().addChange(`Touched ${paths.join(', ')}`);
    } catch (error) {
        return new Result().failure(`touch: cannot update '${paths.join(', ')}'`).addError('touch: operation failed', String(error?.message || error));
    }
};

const rfi = ({ args }) => {
            if (args.length < 2)
                return new Result().failure('Usage: tr SET1 SET2 [TEXT]');
            const a = args[0];
            const b = args[1];
            const text = args.slice(2).join(' ');
            const map = new Map();
            for (let i = 0; i < a.length; i++)
                map.set(a[i], b[Math.min(i, b.length - 1)] ?? '');
            return new Result().addLine(Array.from(text).map(ch => map.get(ch) ?? ch).join(''));
        };

const rfl = ({ args }) => {
            const r = new Result();
            for (const name of args) {
                const c = shellResolveCommand(name);
                if (c)
                    r.addLine(`${name} is ${c.capability} (${c.status || 'FULL'})`);
                else
                    r.addLine(`${name}: not found`, 'danger');
            }
            return r;
        };

const rfm = ({ args }) => {
            for (const name of args)
                session.aliases.delete(name);
            return new Result().addChange(`Removed alias(es): ${args.join(', ')}`);
        };

const rfn = async () => {
    const info = await currentSystemInfo();
    const stats = filesystem.stats();
    const result = new Result().addLine('MUNITOS WebOS', 'accent').addLine('');
    return addSystemInfoLines(result, [
        ['OS', info.os], ['Runtime', info.kernel], ['Version', FILE_VERSION], ['Shell', info.shell],
        ['Terminal', info.terminal], ['Hostname', info.hostname], ['User', info.user], ['CPU', info.cpu],
        ['GPU', info.gpu], ['Memory', info.memory], ['Resolution', info.resolution],
        ['VFS', `${formatBrowserBytes(stats.bytes)} / ${formatBrowserBytes(stats.limits.maxTotalBytes)}`],
        ['Packages', info.packages], ['Uptime', info.uptime]
    ]);
};

const rfo = async () => {
    const info = await currentSystemInfo();
    const stats = filesystem.stats();
    const result = new Result().addLine('MUNITOS System Information', 'accent').addLine('');
    return addSystemInfoLines(result, [
        ['OS', info.os], ['Runtime', info.kernel], ['Version', FILE_VERSION], ['Shell', info.shell],
        ['Terminal', info.terminal], ['Hostname', info.hostname], ['User', info.user], ['CPU', info.cpu],
        ['GPU', info.gpu], ['Memory', info.memory], ['Resolution', info.resolution],
        ['VFS', `${formatBrowserBytes(stats.bytes)} used / ${formatBrowserBytes(stats.limits.maxTotalBytes)} capacity`],
        ['Packages', info.packages], ['Uptime', info.uptime], ['Started', info.started]
    ]);
};

const rfp = async ({ args }) => {
    const cpu = await readBrowserCpuInfo();
    const values = {
        s: 'MUNITOS', n: String(session.host || 'munitos'), r: FILE_VERSION,
        v: 'MUNITOS-Managed-Runtime', m: cpu.architecture || 'Unknown', o: 'MUNITOS WebOS'
    };
    if (args.includes('-a')) return new Result().addLine(Object.values(values).join(' '));
    if (!args.length) return new Result().addLine(values.s);
    const flags = [];
    for (const arg of args) if (/^-([snrvmo]+)$/.test(arg)) for (const flag of arg.slice(1)) if (!flags.includes(flag)) flags.push(flag);
    return new Result().addLine(flags.map(flag => values[flag]).join(' '));
};

const rfq = async () => {
    const info = await readBrowserGpuInfo();
    if (!info) return new Result().addLine('GPU Adapter: Unknown');
    return new Result().addLine(`GPU Adapter: ${info.description}`)
        .addLine(`Information Source: ${info.source}`, 'muted');
};

const rfr = () => {
    const info = readBrowserScreenInfo();
    const value = (width, height) => width && height ? `${width}x${height}` : 'Unknown';
    const result = new Result();
    result.addLine(`Screen: ${value(info.width, info.height)}`);
    result.addLine(`Available Area: ${value(info.availableWidth, info.availableHeight)}`);
    result.addLine(`Viewport: ${value(info.viewportWidth, info.viewportHeight)}`);
    result.addLine(`Color Depth: ${info.colorDepth ? `${info.colorDepth} bits` : 'Unknown'}`);
    result.addLine(`Pixel Depth: ${info.pixelDepth ? `${info.pixelDepth} bits` : 'Unknown'}`);
    result.addLine(`Device Pixel Ratio: ${Number.isFinite(info.pixelRatio) ? info.pixelRatio : 'Unknown'}`);
    return result;
};

const rfs = async () => {
    const result = new Result();
    const getBattery = globalThis.navigator?.getBattery;
    if (typeof getBattery !== 'function') return result.addLine('Charging: Unknown').addLine('Level: Unknown').addLine('Charging Time: Unknown').addLine('Discharging Time: Unknown');
    try {
        const battery = await getBattery.call(globalThis.navigator);
        result.addLine(`Charging: ${battery.charging === true ? 'yes' : battery.charging === false ? 'no' : 'Unknown'}`);
        result.addLine(`Level: ${Number.isFinite(Number(battery.level)) ? `${Math.round(Number(battery.level) * 100)}%` : 'Unknown'}`);
        result.addLine(`Charging Time: ${Number.isFinite(Number(battery.chargingTime)) && battery.chargingTime !== Infinity ? `${Math.round(Number(battery.chargingTime))} seconds` : 'Unknown'}`);
        result.addLine(`Discharging Time: ${Number.isFinite(Number(battery.dischargingTime)) && battery.dischargingTime !== Infinity ? `${Math.round(Number(battery.dischargingTime))} seconds` : 'Unknown'}`);
        return result;
    } catch { return result.addLine('Charging: Unknown').addLine('Level: Unknown').addLine('Charging Time: Unknown').addLine('Discharging Time: Unknown'); }
};

const rft = () => {
    const nav = globalThis.navigator || {};
    const connection = nav.connection || nav.mozConnection || nav.webkitConnection || null;
    const result = new Result();
    result.addLine(`Connectivity: ${typeof nav.onLine === 'boolean' ? (nav.onLine ? 'Online' : 'Offline') : 'Unknown'}`);
    result.addLine(`Effective Type: ${connection?.effectiveType || 'Unknown'}`);
    result.addLine(`Downlink Estimate: ${Number.isFinite(Number(connection?.downlink)) ? `${connection.downlink} Mbps (estimated)` : 'Unknown'}`);
    result.addLine(`RTT Estimate: ${Number.isFinite(Number(connection?.rtt)) ? `${connection.rtt} ms (estimated)` : 'Unknown'}`);
    result.addLine(`Save Data: ${typeof connection?.saveData === 'boolean' ? (connection.saveData ? 'Enabled' : 'Disabled') : 'Unknown'}`);
    return result;
};

const rfu = () => {
    const stats = filesystem.stats();
    const total = Number(stats?.limits?.maxTotalBytes);
    const used = Math.max(0, Number(stats?.bytes) || 0);
    const available = Number.isFinite(total) ? Math.max(0, total - used) : null;
    const persistence = stats?.persistence || {};
    const result = new Result();
    result.addLine(`VFS Usage: ${formatBrowserBytes(used)}`);
    result.addLine(`VFS Capacity: ${Number.isFinite(total) ? formatBrowserBytes(total) : 'Unknown'}`);
    result.addLine(`Remaining Space: ${available == null ? 'Unknown' : formatBrowserBytes(available)}`);
    result.addLine(`Node Count: ${Number.isFinite(Number(stats?.nodes)) ? stats.nodes : 'Unknown'}`);
    result.addLine(`Maximum Nodes: ${Number.isFinite(Number(stats?.limits?.maxNodes)) ? stats.limits.maxNodes : 'Unknown'}`);
    result.addLine(`Maximum File Size: ${Number.isFinite(Number(stats?.limits?.maxFileBytes)) ? formatBrowserBytes(stats.limits.maxFileBytes) : 'Unknown'}`);
    result.addLine(`Persistence Status: ${persistence.hydrated === true ? 'Hydrated' : persistence.hydrated === false ? 'Pending' : 'Unknown'}`);
    result.addLine(`Local Writes: ${Number.isFinite(Number(persistence.localWrites)) ? persistence.localWrites : 'Unknown'}`);
    result.addLine(`IndexedDB Writes: ${Number.isFinite(Number(persistence.idbWrites)) ? persistence.idbWrites : 'Unknown'}`);
    return result;
};

const rfv = () => {
    const nav = globalThis.navigator || {};
    const result = new Result();
    result.addLine(`User Agent: ${nav.userAgent || 'Unknown'}`);
    result.addLine(`Platform: ${nav.userAgentData?.platform || nav.platform || 'Unknown'}`);
    result.addLine(`Vendor: ${nav.vendor || 'Unknown'}`);
    result.addLine(`Language: ${nav.language || 'Unknown'}`);
    result.addLine(`Connectivity: ${typeof nav.onLine === 'boolean' ? (nav.onLine ? 'Online' : 'Offline') : 'Unknown'}`);
    if (nav.userAgentData?.brands?.length) result.addLine(`Browser Brands: ${nav.userAgentData.brands.map(item => `${item.brand}/${item.version}`).join(', ')}`);
    return result;
};

const rfw = ({ args }) => {
            const count = args.includes('-c');
            const r = new Result();
            for (const path of args.filter(v => !v.startsWith('-'))) {
                const lines = filesystem.lines(filesystem.inspect(path));
                for (let i = 0; i < lines.length;) {
                    let j = i + 1;
                    while (j < lines.length && lines[j] === lines[i])
                        j++;
                    r.addLine(count ? `${String(j - i).padStart(7)} ${lines[i]}` : lines[i]);
                    i = j;
                }
            }
            return r;
        };

const rfx = ({ args }) => {
            if (!args.length)
                return new Result().failure('Usage: unlink NAME');
            const node = filesystem.inspect(args[0]);
            if (!node || node.kind === 'dir')
                return new Result().failure(`unlink: cannot unlink '${args[0]}'`);
            filesystem.remove(args[0]);
            return new Result().addChange(`Unlinked ${args[0]}`);
        };

const rfy = ({ args }) => {
            for (const name of args) {
                if (session.readonly.has(name))
                    return new Result().failure(`bash: unset: ${name}: cannot unset: readonly variable`);
                session.variables.delete(name);
                session.exported.delete(name);
            }
            return new Result().addChange(`Unset ${args.join(', ')}`);
        };

const rfz = () => {
    const startedAt = Number(session.startedAt);
    if (!Number.isFinite(startedAt) || startedAt <= 0) return new Result().addLine('Uptime: Unknown');
    const seconds = Math.max(0, (Date.now() - startedAt) / 1000);
    return new Result().addLine(` ${new Date().toTimeString().slice(0, 8)} up ${formatDuration(seconds)}`);
};

const rga = () => new Result().addLine(Array.from(new Set(Array.from(session.sessions.values()).map(item => displayAccountName(item.username)).filter(Boolean))).join(' '));

const rgb = ({ args }) => {
            const lines = args.includes('-l');
            const words = args.includes('-w');
            const bytes = args.includes('-c');
            const chars = args.includes('-m');
            const files = args.filter(v => !v.startsWith('-'));
            if (!files.length)
                return new Result().failure('Usage: wc [-lwmc] FILE...');
            const r = new Result();
            for (const path of files) {
                const node = filesystem.inspect(path);
                if (!node) {
                    r.addLine(`wc: ${path}: No such file or directory`, 'danger');
                    continue;
                }
                const text = filesystem.fromBytes(filesystem.content(node));
                const lc = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
                const wc = text.trim() ? text.trim().split(/\s+/).length : 0;
                const bc = filesystem.byteLength(filesystem.content(node));
                const cc = Array.from(text).length;
                const fields = [];
                if (lines || (!words && !bytes && !chars))
                    fields.push(String(lc).padStart(7));
                if (words || (!lines && !bytes && !chars))
                    fields.push(String(wc).padStart(7));
                if (bytes || (!lines && !words && !chars))
                    fields.push(String(bc).padStart(7));
                if (chars)
                    fields.push(String(cc).padStart(7));
                r.addLine(`${fields.join(' ')} ${path}`);
            }
            return r;
        };

const rgc = ({ args }) => {
            const r = new Result();
            for (const name of args)
                r.addLine(shellResolveCommand(name) ? `${name}: built-in command in MUNITOS Web Terminal` : `${name}:`);
            return r;
        };

const rgd = ({ args }) => {
            const r = new Result();
            for (const name of args) {
                if (session.aliases.has(name)) {
                    r.addLine(`${name}: aliased to ${session.aliases.get(name)}`);
                    continue;
                }
                const c = shellResolveCommand(name);
                if (c)
                    r.addLine(`${name}: MUNITOS command registry (${c.capability})`);
                else
                    r.addLine(`which: ${name}: command not found in the MUNITOS registry`, 'danger');
            }
            return r;
        };

const rge = () => { const rows = Array.from(session.sessions.values()); const result = new Result(); const names = rows.map(item => displayAccountName(item.username)); const width = Math.max(10, ...names.map(name => name.length)); for (let index = 0; index < rows.length; index++) { const item = rows[index]; result.addLine(`${names[index].padEnd(width)} ${String(item.tty || 'pts/0').padEnd(12)} ${new Date(Number(item.loginAt) || Date.now()).toLocaleString()} (managed-session)`); } return result; };

const rgf = () => session.session.authenticated ? new Result().addLine(currentUserLabel()) : new Result().failure('logname: no login name');

const rgh = async function({ args, api }) {
            if (!args.length)
                return new Result().failure('Usage: xargs COMMAND [ARG...]');
            const input = session.variables.get('__XARGS_INPUT');
            const values = Array.isArray(input) ? input : String(input ?? '').split(/\s+/).filter(Boolean);
            if (!values.length)
                return shellExecute(args[0], args.slice(1), api);
            const r = new Result();
            for (const value of values) {
                const result = await shellExecute(args[0], [...args.slice(1), value], api);
                if (result instanceof Result)
                    for (const l of result.stdout)
                        r.addLine(l.text, l.cls);
            }
            return r;
        };

const rgi = async function({ args }) {
            if (typeof DecompressionStream !== 'function')
                return new Result().failure('zcat: managed decompression backend is unavailable');
            const r = new Result();
            for (const path of args) {
                try {
                    const node = filesystem.inspect(path);
                    const stream = new Blob([filesystem.bytes(filesystem.content(node))]).stream().pipeThrough(new DecompressionStream('gzip'));
                    const data = new Uint8Array(await new Response(stream).arrayBuffer());
                    for (const v of filesystem.fromBytes(data).split('\n'))
                        r.addLine(v);
                }
                catch {
                    r.addError(`zcat: ${path}: invalid compressed data`);
                }
            }
            return r;
        };

const rgj = async function({ args }) {
            if (args.length < 2)
                return new Result().failure('Usage: zgrep PATTERN FILE.gz...');
            if (typeof DecompressionStream !== 'function')
                return new Result().failure('zgrep: managed decompression backend is unavailable');
            const re = new RegExp(args[0]);
            const r = new Result();
            for (const path of args.slice(1)) {
                try {
                    const node = filesystem.inspect(path);
                    const stream = new Blob([filesystem.bytes(filesystem.content(node))]).stream().pipeThrough(new DecompressionStream('gzip'));
                    const data = new Uint8Array(await new Response(stream).arrayBuffer());
                    filesystem.fromBytes(data).split('\n').forEach((v, i) => {
                        if (re.test(v))
                            r.addLine(`${path}:${i + 1}:${v}`);
                        re.lastIndex = 0;
                    });
                }
                catch {
                    r.addError(`zgrep: ${path}: invalid compressed data`);
                }
            }
            return r;
        };

const rgk = async function({ args, api }) {
            const result = await shellExecute('zcat', args, api);
            if (result instanceof Result) {
                result.addLine('(END)', 'muted');
                return result;
            }
            const r = new Result();
            for (const l of result.stdout)
                r.addLine(l.text, l.cls);
            r.addLine('(END)', 'muted');
            return r;
        };

const rgl = async function({ args, api }) {
            return shellExecute('zless', args, api);
        };

const rgm = ({ args }) => {
            const r = new Result();
            let storage;
            try {
                storage = globalThis.localStorage;
            }
            catch {
                return r.failure('Local storage service is unavailable.');
            }
            if (!storage)
                return r.failure('localStorage is not supported');
            try {
                if (!args.length) {
                    for (const [k, v] of Object.entries(storage))
                        r.addLine(`${k}=${v}`);
                    if (!r.stdout.length)
                        r.addLine('(empty)', 'muted');
                    return r;
                }
                const key = args[0];
                if (args.includes('--delete')) {
                    storage.removeItem(key);
                    r.addChange(`Deleted localStorage key: ${key}`);
                }
                else {
                    const value = args.slice(1).join(' ');
                    if (value) {
                        storage.setItem(key, value);
                        r.addChange(`Set ${key}=${value}`);
                    }
                    else {
                        r.addLine(`${key}=${storage.getItem(key) ?? ''}`);
                    }
                }
                const node = filesystem.inspect('/home/munitos/.local/share/munitos/browser/Storage/LocalStorage.db');
                if (node)
                    filesystem.write(node, Object.entries(storage).map(([k, v]) => `${k}=${v}`).join('\n') || 'empty\n');
            }
            catch {
                return r.failure('localStorage operation failed');
            }
            return r;
        };

const rgn = ({ args }) => {
            const r = new Result();
            let cookie = '';
            try {
                cookie = String(document.cookie || '');
            }
            catch {
                return r.failure('Cookie service is unavailable.');
            }
            if (!args.length) {
                r.addLine(cookie || '(no cookies)');
                return r;
            }
            const key = args[0];
            try {
                if (args.includes('--delete')) {
                    document.cookie = `${encodeURIComponent(key)}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
                    r.addChange(`Deleted cookie: ${key}`);
                }
                else {
                    const value = args.slice(1).join(' ');
                    if (value) {
                        document.cookie = `${encodeURIComponent(key)}=${encodeURIComponent(value)}; path=/; SameSite=Lax`;
                        r.addChange(`Set ${key}=${value}`);
                    }
                    else {
                        const match = cookie.split(';').map(s => s.trim()).find(s => s.startsWith(`${encodeURIComponent(key)}=`));
                        r.addLine(match ? decodeURIComponent(match.slice(encodeURIComponent(key).length + 1)) : '');
                    }
                }
                const node = filesystem.inspect('/home/munitos/.local/share/munitos/browser/Storage/Cookies.db');
                if (node)
                    filesystem.write(node, document.cookie || 'empty\n');
            }
            catch {
                return r.failure('cookie operation failed');
            }
            return r;
        };

const rgo = async () => {
    const result = new Result();
    const serviceWorker = globalThis.navigator?.serviceWorker;
    if (!serviceWorker || typeof serviceWorker.getRegistrations !== 'function') {
        return result.addLine('Registration: Not Registered').addLine('Controller: None').addLine('State: Unknown').addLine('Lifecycle: Inactive');
    }
    try {
        const registrations = await serviceWorker.getRegistrations();
        const registration = registrations.find(item => item.active || item.waiting || item.installing) || registrations[0] || null;
        if (!registration) return result.addLine('Registration: Not Registered').addLine('Controller: None').addLine('State: Unknown').addLine('Lifecycle: Inactive');
        const worker = registration.active || registration.waiting || registration.installing || null;
        result.addLine(`Registration: ${registration.scope || 'Registered'}`);
        result.addLine(`Controller: ${serviceWorker.controller ? 'Active' : 'None'}`);
        result.addLine(`State: ${worker?.state || 'Unknown'}`);
        result.addLine(`Lifecycle: ${registration.active ? 'Activated' : registration.waiting ? 'Waiting' : registration.installing ? 'Installing' : 'Registered'}`);
        return result;
    } catch { return result.addLine('Registration: Unknown').addLine('Controller: Unknown').addLine('State: Unknown').addLine('Lifecycle: Unknown'); }
};

const rgp = async ({ args = [], ctx = {} } = {}) => {
            const result = new Result();
            const command = String(args[0] || 'status').toLowerCase();
            const runtime = optimizer();
            if (!runtime) return result.failure('MUNITOS runtime diagnostics are unavailable.');
            const runtimeSnapshot = () => runtime.snapshot?.() || {};
            const uiRuntimeVersion = () => runtimeSnapshot().version || null;
            const hasUiRuntime = () => uiRuntimeVersion() === VERSION;
            const uiDiagnosticCommands = new Set([
                'status', 'profile', 'boot', 'probe', 'scan', 'capabilities', 'experimental',
                'gpu', 'memory', 'scheduler', 'network', 'resources', 'isolation', 'cache',
                'optimize', 'tune', 'benchmark', 'clean'
            ]);
            if (uiDiagnosticCommands.has(command) && !hasUiRuntime()) {
                const uiVersion = uiRuntimeVersion();
                const reason = uiVersion
                    ? `UI runtime version mismatch (Core ${VERSION}, UI ${uiVersion})`
                    : 'UI runtime diagnostics are not attached to this session';
                return result.failure(`munitos ${command}: ${reason}.`);
            }
            try {
                switch (command) {
                    case 'help': return help(result);
                    case 'status': return reportStatus(result);
                    case 'profile': {
                        const snap = runtime.snapshot();
                        const metrics = snap.metrics || {};
                        add(result, 'MUNITOS Runtime Profiler', 'accent');
                        add(result, `FPS: ${metrics.fps ?? 'n/a'} | frame: ${Number.isFinite(metrics.frameTime) ? `${metrics.frameTime.toFixed(2)} ms` : 'n/a'} | score: ${metrics.score ?? 'n/a'}`);
                        add(result, `Responsiveness: ${metrics.responsiveness || 'unknown'} | long tasks: ${metrics.longTasks ?? 0} | total: ${Math.round(metrics.longTaskTotal || 0)} ms`);
                        add(result, `Event latency: ${metrics.interactionLatency ?? 'n/a'} ms | profiler: ${booleanLabel(snap.profiler?.running)}`);
                        return result;
                    }
                    case 'boot': await runtime.boot(); return reportBoot(result);
                    case 'probe': return await reportProbe(result);
                    case 'scan': {
                        const report = await runtime.scan();
                        const values = Object.values(report.capabilities || {});
                        const supported = values.filter(item => ['supported', 'controlled', 'available', 'enabled'].includes(item?.state)).length;
                        add(result, `Capability scan complete: ${supported}/${values.length} supported.`, 'accent');
                        add(result, `Environment: ${report.browser?.family || 'Unknown'} ${report.browser?.version || ''} | score: ${report.metrics?.score ?? 'n/a'} | responsiveness: ${report.metrics?.responsiveness || 'unknown'}`);
                        return result;
                    }
                    case 'capabilities': return reportCapabilities(result);
                    case 'experimental': return reportExperimental(result);
                    case 'gpu': return reportGpu(result);
                    case 'memory': return reportMemory(result);
                    case 'scheduler': return reportScheduler(result);
                    case 'network': return reportNetwork(result);
                    case 'resources': return await reportResources(result);
                    case 'isolation': return reportIsolation(result);
                    case 'cache': return reportCache(args.slice(1), result);
                    case 'worker': return await reportWorker(args.slice(1), result);
                    case 'optimize': {
                        const report = await runtime.optimize(false);
                        add(result, `Optimization complete. Score ${report.score ?? 'n/a'}; responsiveness ${report.responsiveness || 'unknown'}; strategy ${report.worker?.strategy || 'none'}.`, 'accent');
                        return result;
                    }
                    case 'tune': {
                        const report = await runtime.tune();
                        add(result, `Adaptive tuning: ${report.after?.action || 'no allocation change'} | score ${report.after?.score ?? 'n/a'} | ${report.after?.responsiveness || 'unknown'}.`, 'accent');
                        return result;
                    }
                    case 'benchmark': {
                        const report = await runtime.benchmark();
                        const baseline = report?.baseline;
                        const optimized = report?.optimized;
                        const validSample = sample => sample && Number.isFinite(sample.iterations)
                            && Number.isFinite(sample.elapsedMs) && Number.isFinite(sample.opsPerSecond);
                        if (!validSample(baseline) || !validSample(optimized)) {
                            return result.failure('munitos benchmark: the UI runtime did not return complete benchmark measurements.');
                        }
                        add(result, `Main-thread baseline: ${baseline.iterations} operations in ${baseline.elapsedMs.toFixed(2)} ms (${baseline.opsPerSecond} ops/s).`, 'output');
                        add(result, `Optimized-loop sample: ${optimized.iterations} operations in ${optimized.elapsedMs.toFixed(2)} ms (${optimized.opsPerSecond} ops/s; ${Number(optimized.yields) || 0} yields).`, 'output');
                        if (report.worker && Number.isFinite(report.worker.iterations) && Number.isFinite(report.worker.elapsed) && Number.isFinite(report.worker.opsPerSecond))
                            add(result, `Worker benchmark: ${report.worker.iterations} iterations in ${report.worker.elapsed.toFixed(2)} ms (${report.worker.opsPerSecond} ops/s).`, 'accent');
                        else add(result, 'Worker benchmark unavailable; main-thread measurements completed.', 'muted');
                        return result;
                    }
                    case 'clean': {
                        const report = await runtime.cleanup({ deep: true });
                        const cacheStatus = runtime.cache?.status?.() || {};
                        if (!report?.maintenance || !Number.isFinite(cacheStatus.entries)) {
                            return result.failure('munitos clean: runtime maintenance did not return a valid maintenance and cache report.');
                        }
                        add(result, 'Runtime maintenance complete. No user files or package state were deleted.', 'accent');
                        const activeEntries = Math.max(0, Math.trunc(cacheStatus.entries));
                        const entryLabel = activeEntries === 1 ? 'entry' : 'entries';
                        add(result, `Cache sweep: ${activeEntries} active ${entryLabel} | memory pressure: ${report.maintenance.memoryPressure || 'unknown'}`);
                        add(result, `Storage inspection: LS=${report.maintenance.localStorageKeys ?? 0} | cookies=${report.maintenance.cookieBytes ?? 0} bytes | CacheStorage=${report.maintenance.caches?.length ?? 0} | IndexedDB=${report.maintenance.indexedDB?.length ?? 0}`);
                        return result;
                    }
                    case 'selftest': return await runSelftest(result);
                    case 'version': return add(result, `MUNITOS ${VERSION}`, 'accent');
                    default: return result.failure(`munitos: unknown subcommand '${command}'. Run 'munitos help'.`);
                }
            } catch (error) {
                return result.failure(`munitos ${command} failed.`).addError(error?.message || String(error), 'Runtime command failure.');
            }
        };

const rgq = ({ args }) => {
    const paths = args.filter(value => !value.startsWith('-'));
    if (!paths.length) return new Result().failure('Usage: readlink FILE...');
    const result = new Result();
    for (const path of paths) {
        const node = filesystem.inspect(path, { follow: false });
        if (!node) result.addError(`readlink: ${path}: No such file or directory`);
        else if (node.kind !== 'symlink') result.addError(`readlink: ${path}: not a symbolic link`);
        else result.addLine(node.target);
    }
    return result;
};

const rgr = ({ args }) => {
    const options = { all: false, dirsOnly: false, fullPath: false, maxDepth: Infinity };
    const paths = [];
    for (let index = 0; index < args.length; index++) {
        const value = args[index];
        if (value === '-a') options.all = true;
        else if (value === '-d') options.dirsOnly = true;
        else if (value === '-f') options.fullPath = true;
        else if (value === '-L' && args[index + 1] !== undefined) options.maxDepth = Math.max(0, parseInteger(args[++index]) ?? 0);
        else if (!value.startsWith('-')) paths.push(value);
        else return new Result().failure(`tree: unsupported option '${value}'`);
    }
    const start = paths[0] || session.cwd;
    const root = filesystem.inspect(start);
    if (!root) return new Result().failure(`tree: '${start}': No such file or directory`);
    const result = new Result();
    const rootLabel = options.fullPath ? filesystem.normalize(start) : root.name || '/';
    result.addLine(rootLabel, 'accent');
    let files = 0;
    let directories = root.kind === 'dir' ? 1 : 0;
    const visit = (directory, prefix, depth) => {
        if (depth >= options.maxDepth || directory.kind !== 'dir') return;
        const entries = filesystem.list(directory).filter(entry => options.all || !entry.name.startsWith('.')).sort((a, b) => a.name.localeCompare(b.name));
        const visible = options.dirsOnly ? entries.filter(entry => entry.kind === 'dir') : entries;
        visible.forEach((entry, index) => {
            const last = index === visible.length - 1;
            const connector = last ? '└── ' : '├── ';
            const name = options.fullPath ? entry.path : entry.name;
            result.addLine(`${prefix}${connector}${name}${entry.kind === 'dir' ? '/' : entry.kind === 'symlink' ? ` -> ${entry.target}` : ''}`, entry.kind === 'dir' ? 'path' : 'output');
            if (entry.kind === 'dir') {
                directories++;
                visit(entry, `${prefix}${last ? '    ' : '│   '}`, depth + 1);
            } else if (!options.dirsOnly) files++;
        });
    };
    visit(root, '', 0);
    result.addLine('');
    result.addLine(`${directories} director${directories === 1 ? 'y' : 'ies'}, ${files} file${files === 1 ? '' : 's'}`, 'muted');
    return result;
};

    const rgs = ({ args }) => {
        if (!args.length || args[0] === '-p') {
            const result = new Result();
            for (const binding of terminalKeymap.list()) result.addLine(`bind '${binding.key}' ${binding.action}`);
            return result;
        }
        if (args[0] === '-r') {
            if (!args[1]) return new Result().failure('Usage: bind -r KEY');
            return terminalKeymap.remove(args[1]) ? new Result().addLine(`Binding removed: ${args[1]}`, 'success') : new Result().failure(`bind: no binding for ${args[1]}`);
        }
        const key = args[0];
        const action = args[1];
        const supported = new Set(['submit', 'clear', 'cancel', 'history-previous', 'history-next', 'autocomplete']);
        if (!key || !supported.has(String(action || '').toLowerCase()))
            return new Result().failure('Usage: bind KEY submit|clear|cancel|history-previous|history-next|autocomplete');
        return terminalKeymap.set(key, String(action).toLowerCase())
            ? new Result().addLine(`Binding set: ${key} -> ${String(action).toLowerCase()}`, 'success')
            : new Result().failure(`bind: invalid key: ${key}`);
    };

    const rgt = async ({ args, api, ctx }) => {
        if (!args.length) return new Result().failure('Usage: builtin COMMAND [ARG...]');
        return executeBuiltinCommand(args[0], args.slice(1), api, ctx);
    };

    const rgu = () => {
        const stack = executionStack();
        const current = stack.at(-1) || null;
        const caller = stack.at(-2) || (current?.caller ? stack.find(frame => frame.command === current.caller) : null);
        if (!caller) return new Result().addLine('caller: no managed invocation frame');
        const result = new Result();
        result.addLine(`Calling Command: ${current?.command || 'Unknown'}`);
        result.addLine(`Caller Frame: ${caller.command || 'Unknown'}`);
        result.addLine(`Script or Context: ${caller.context || 'interactive shell'}`);
        result.addLine(`Invocation Depth: ${stack.length}`);
        return result;
    };

    const rgv = ({ args }) => {
        const mode = args.find(value => /^-[cafd]$/.test(value));
        if (!mode) return new Result().failure('Usage: compgen -c|-a|-f|-d [PREFIX]');
        const prefix = args.filter(value => value !== mode && value !== '--').at(-1) || '';
        const candidates = completion.candidates(mode.slice(1), prefix);
        const result = new Result();
        for (const candidate of candidates) result.addLine(candidate);
        return result;
    };

    const rgw = ({ args }) => {
        if (args[0] === '-p') {
            const rules = completion.list();
            const result = new Result();
            if (!rules.length) return result.addLine('No managed completion rules registered.', 'muted');
            for (const rule of rules) result.addLine(`complete ${rule.options.map(value => `-o ${value}`).join(' ')} -W '${rule.words.join(' ')}' ${rule.command}`.replace(/complete  -W/, 'complete -W'));
            return result;
        }
        if (args[0] === '-r') {
            const command = args[1];
            if (!command) return new Result().failure('Usage: complete -r COMMAND');
            return completion.remove(command) ? new Result().addLine(`Completion rule removed: ${command}`, 'success') : new Result().failure(`complete: no rule for ${command}`);
        }
        let cursor = 0;
        const options = [];
        let words = null;
        let command = '';
        while (cursor < args.length) {
            const value = args[cursor++];
            if (value === '-o' && cursor < args.length) { options.push(args[cursor++]); continue; }
            if (value === '-W' && cursor < args.length) { words = args[cursor++].split(/\s+/).filter(Boolean); continue; }
            if (!value.startsWith('-')) command = value;
        }
        if (!command || !words?.length) return new Result().failure('Usage: complete -W "WORD ..." COMMAND');
        if (!completion.register(command, words, options)) return new Result().failure(`complete: unable to register completion rule for ${command}`);
        return new Result().addLine(`Completion rule registered: ${command} (${words.length} candidates)`, 'success');
    };

    const rgx = ({ args }) => {
        const flag = args[0];
        const option = args[1];
        const command = args[2];
        if (!['-o', '+o'].includes(flag) || !['filenames', 'nospace'].includes(option) || !command)
            return new Result().failure('Usage: compopt -o|+o filenames|nospace COMMAND');
        const enabled = flag === '-o';
        return completion.setOption(command, option, enabled)
            ? new Result().addLine(`Completion option ${option}: ${enabled ? 'enabled' : 'disabled'} for ${command}`, 'success')
            : new Result().failure(`compopt: no completion rule for ${command}`);
    };

    const executeNestedManagedInput = async (input, ctx) => {
        const execution = await executeInput(input, ctx);
        const result = new Result({ status: Number(execution?.exitCode) === 0 ? 'success' : 'failure', exitCode: Number.isInteger(execution?.exitCode) ? execution.exitCode : 0 });
        for (const line of Array.isArray(execution?.lines) ? execution.lines : []) {
            const html = String(line?.html || '');
            const match = html.match(/^<span class="([^"]+)">([\s\S]*)<\/span>$/);
            const text = match ? match[2].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'") : String(line?.text || '');
            result.addLine(text, match?.[1] || 'output');
        }
        return result;
    };

    const rgy = async ({ args, ctx }) => {
        const input = args.join(' ');
        if (!input.trim()) return new Result().failure('Usage: eval COMMAND...');
        if (input.length > 4096) return new Result().failure('eval: input exceeds managed command limit');
        return executeNestedManagedInput(input, ctx);
    };

    const rgz = async ({ args, ctx }) => {
        const history = Array.isArray(getSnapshot().history) ? getSnapshot().history : (session.historyFallback || []);
        const listing = args.includes('-l') || args.length === 0;
        if (listing) {
            const result = new Result();
            const startIndex = Math.max(0, history.length - 100);
            for (let index = startIndex; index < history.length; index++) result.addLine(`${String(index + 1).padStart(5)}  ${history[index]}`);
            if (!history.length) result.addLine('fc: history is empty', 'muted');
            return result;
        }
        if (args[0] === '-s') {
            const selector = args[1];
            const index = selector ? Number(selector) - 1 : history.length - 1;
            if (!Number.isInteger(index) || index < 0 || !history[index]) return new Result().failure(`fc: ${selector || 'previous'}: history entry not found`);
            if (/^\s*fc\b/i.test(String(history[index]))) return new Result().failure('fc: recursive history re-execution is not permitted');
            return executeNestedManagedInput(history[index], ctx);
        }
        return new Result().failure('Usage: fc -l | fc -s [HISTORY_NUMBER]');
    };

    const rha = ({ args }) => {
        const supported = ['EXIT', 'ERR', 'INT', 'TERM', 'HUP'];
        if (!args.length || args[0] === '-p') {
            const result = new Result();
            for (const item of managedEvents.list()) result.addLine(`trap -- '${item.command.replaceAll("'", "'\''")}' ${item.event}`);
            if (!result.stdout.length) result.addLine('No managed event handlers registered.', 'muted');
            return result;
        }
        if (args[0] === '-l') return new Result().addLine(supported.join(' '));
        if (args[0] === '-') {
            const event = String(args[1] || '').toUpperCase();
            if (!supported.includes(event) || !managedEvents.set(event, '')) return new Result().failure(`trap: unsupported managed event: ${event}`);
            return new Result().addLine(`Handler removed: ${event}`, 'success');
        }
        const command = String(args[0] || '').replace(/^['"]|['"]$/g, '');
        const event = String(args[1] || '').toUpperCase();
        if (!supported.includes(event) || !managedEvents.set(event, command)) return new Result().failure(`trap: unsupported managed event: ${event || 'Unknown'}`);
        return new Result().addLine(`Managed event handler registered: ${event}`, 'success');
    };

    const rhb = ({ args }) => {
        const stats = filesystem.stats();
        const limits = stats?.limits || {};
        const result = new Result();
        const maxFile = Number(limits.maxFileBytes);
        const maxTotal = Number(limits.maxTotalBytes);
        const maxNodes = Number(limits.maxNodes);
        if (args.includes('-a') || !args.length) {
            result.addLine(`Managed maximum file size (bytes, -f): ${Number.isFinite(maxFile) ? maxFile : 'Unknown'}`);
            result.addLine(`Managed total storage limit (bytes): ${Number.isFinite(maxTotal) ? maxTotal : 'Unknown'}`);
            result.addLine(`Managed maximum nodes: ${Number.isFinite(maxNodes) ? maxNodes : 'Unknown'}`);
            return result;
        }
        const option = args.find(value => /^-[a-zA-Z]$/.test(value));
        if (option === '-f' && Number.isFinite(maxFile)) return result.addLine(String(Math.floor(maxFile / 512)));
        return result.failure(`ulimit: ${option || args[0]}: no enforced managed limit is registered`);
    };

    const rhc = async ({ args }) => {
        const first = args.includes('-n');
        const identifiers = args.filter(value => value !== '-n').map(value => value.replace(/^%/, ''));
        const jobs = identifiers.map(value => getJob(Number(value) || value)).filter(Boolean);
        if (identifiers.length && jobs.length !== identifiers.length) return new Result({ status: 'failure', exitCode: 127 }).addLine(`wait: ${identifiers.find(value => !getJob(Number(value) || value)) || 'job'}: not found`, 'danger');
        const waiting = await waitForManagedJobs(jobs.map(job => job.id), first);
        const result = new Result({ status: waiting.exitCode === 0 ? 'success' : 'failure', exitCode: waiting.exitCode });
        for (const job of waiting.jobs) result.addLine(`Job ${job.id}: ${job.state} (exit ${Number(job.process?.exitCode) || 0})`, 'muted');
        if (!waiting.jobs.length) result.addLine('wait: no managed jobs', 'muted');
        return result;
    };

                                                                                  
                                                                              
                                                                               
                                                                                  
    const cD = Object.create(null);
cD['help'] = {
        d: 'Show the parent command list, detailed command information, or the complete command tree.',
        u: 'help [-i COMMAND [SUBCOMMAND...]] | help -f [COMMAND [SUBCOMMAND...]] | help about',
        a: ['?'],
        e: rch
    };
    cD['bind'] = { d: 'Manage the managed Terminal keymap.', u: 'bind -p | bind KEY ACTION', e: rgs };
    cD['builtin'] = { d: 'Run a registered MUNITOS built-in directly.', u: 'builtin COMMAND [ARG...]', e: rgt };
    cD['caller'] = { d: 'Display the managed command invocation stack.', u: 'caller', e: rgu };
    cD['compgen'] = { d: 'Generate command, alias and VFS completion candidates.', u: 'compgen -c|-a|-f|-d [PREFIX]', e: rgv };
    cD['complete'] = { d: 'Register managed Terminal completion rules.', u: 'complete -p | complete -W "WORD ..." COMMAND | complete -r COMMAND', e: rgw };
    cD['compopt'] = { d: 'Set supported managed completion options.', u: 'compopt -o|+o filenames|nospace COMMAND', e: rgx };
    cD['eval'] = { d: 'Parse and execute input through the managed shell parser.', u: 'eval COMMAND...', e: rgy };
    cD['fc'] = { d: 'List and re-execute managed command history.', u: 'fc -l | fc -s [HISTORY_NUMBER]', e: rgz };
    cD['trap'] = { d: 'Manage EXIT, ERR, INT, TERM and HUP handlers.', u: 'trap -p | trap COMMAND EVENT | trap - EVENT', e: rha };
    cD['ulimit'] = { d: 'Display enforced managed VFS resource limits.', u: 'ulimit -a | ulimit -f', e: rhb };
    cD['wait'] = { d: 'Wait for managed shell jobs.', u: 'wait [-n] [JOB_ID...]', e: rhc };
    cD['mknod'] = { d: 'Create a managed FIFO node.', u: 'mknod NAME p', s: CMD_STATUS.PARTIAL, p: ['mknod NAME c MAJOR MINOR', 'mknod NAME b MAJOR MINOR'], f: true, e: rdn };
    cD['shopt'] = {
        d: 'Manage supported managed shell options.',
        u: 'shopt [-spu] [OPTION]...',
        e: raa
    };
    cD['bg'] = {
        d: 'Resume a stopped managed job in the background.',
        u: 'bg [%job]',
        m: true,
        e: rab
    };
    cD['chage'] = {
        d: 'Manage account password aging information.',
        u: 'chage [options] user',
        e: rac
    };
    cD['chattr'] = {
        d: 'Modify managed inode attributes.',
        u: 'chattr [+|-]ATTRIBUTES FILE',
        f: true,
        e: rad
    };
    cD['chpasswd'] = {
        d: 'Batch password changes are disabled; use the secure interactive passwd command.',
        u: 'chpasswd',
        v: true,
        e: rae
    };
    cD['chroot'] = { d: 'Restricted by MUNITOS security policy.', u: 'chroot', s: CMD_STATUS.BLOCKED, e: rci };
    cD['disown'] = {
        d: 'Detach a managed job from the current shell.',
        u: 'disown [%job]',
        m: true,
        e: raf
    };
    cD['exec'] = {
        d: 'Execute a command inside the managed shell context.',
        u: 'exec COMMAND [ARG...]',
        e: rag
    };
    cD['fg'] = {
        d: 'Move a managed job to the foreground.',
        u: 'fg [%job]',
        m: true,
        e: rah
    };
    cD['history'] = {
        d: 'Display command history.',
        u: 'history [N]',
        a: ['h'],
        e: rai
    };
    cD['jobs'] = {
        d: 'List managed shell jobs.',
        u: 'jobs [-l|-p]',
        a: ['j'],
        e: raj
    };
    cD['lsattr'] = {
        d: 'Display managed inode attributes.',
        u: 'lsattr [FILE...]',
        e: rak
    };
    cD['lsblk'] = {
        d: 'Display managed storage volumes.',
        u: 'lsblk',
        s: CMD_STATUS.PARTIAL,
        e: ral
    };
    cD['lscpu'] = {
        d: 'Display measured processor and platform information.',
        u: 'lscpu',
        s: CMD_STATUS.PARTIAL,
        e: ram
    };
    cD['lsmem'] = {
        d: 'Display measured runtime memory and managed memory budget.',
        u: 'lsmem',
        s: CMD_STATUS.PARTIAL,
        e: ran
    };
    cD['lsusb'] = {
        d: 'Display registered managed USB devices.',
        u: 'lsusb',
        s: CMD_STATUS.PARTIAL,
        e: rao
    };
    cD['lsns'] = { d: 'Restricted by MUNITOS security policy.', u: 'lsns', s: CMD_STATUS.BLOCKED, e: rci };
    cD['battery'] = {
        d: 'Display reported battery telemetry.',
        u: 'battery',
        s: CMD_STATUS.PARTIAL,
        e: rfs
    };
    cD['browserinfo'] = {
        d: 'Display runtime environment identifiers.',
        u: 'browserinfo',
        e: rfv
    };
    cD['gpuinfo'] = {
        d: 'Display reported GPU adapter information.',
        u: 'gpuinfo',
        s: CMD_STATUS.PARTIAL,
        e: rfq
    };
    cD['networkinfo'] = {
        d: 'Display network connectivity and link estimates.',
        u: 'networkinfo',
        s: CMD_STATUS.PARTIAL,
        e: rft
    };
    cD['screeninfo'] = {
        d: 'Display current screen and viewport measurements.',
        u: 'screeninfo',
        e: rfr
    };
    cD['storageinfo'] = {
        d: 'Display managed VFS usage and capacity.',
        u: 'storageinfo',
        s: CMD_STATUS.PARTIAL,
        e: rfu
    };
    cD['mapfile'] = {
        d: 'Read values into a managed shell array.',
        u: 'mapfile [-t] ARRAY [VALUE ...]',
        e: rap
    };
    cD['mount'] = {
        d: 'Manage managed filesystem mounts.',
        u: 'mount [SOURCE TARGET]',
        t: true,
        e: raq
    };
    cD['umount'] = {
        d: 'Unmount managed filesystems.',
        u: 'umount TARGET',
        t: true,
        e: rar
    };
    cD['renice'] = {
        d: 'Change managed process scheduling priority.',
        u: 'renice PRIORITY [-p] PID',
        m: true,
        e: ras
    };
    cD['setfacl'] = {
        d: 'Manage managed POSIX ACL entries.',
        u: 'setfacl -m RULE FILE',
        f: true,
        e: rat
    };
    cD['setpriv'] = {
        d: 'Modify the managed security context.',
        u: 'setpriv [--reuid UID] [--regid GID] [--clear-groups]',
        q: true,
        e: rau
    };
    cD['setsid'] = {
        d: 'Create a managed session.',
        u: 'setsid COMMAND [ARG...]',
        e: rav
    };
    cD['stty'] = {
        d: 'Manage managed terminal attributes.',
        u: 'stty [-a|size|echo|-echo]',
        e: raw
    };
    cD['times'] = {
        d: 'Display managed shell CPU times.',
        u: 'times',
        e: rax
    };
    cD['unshare'] = { d: 'Restricted by MUNITOS security policy.', u: 'unshare', s: CMD_STATUS.BLOCKED, e: rci };
    cD['umask'] = {
        d: 'Display or change the managed shell file-creation mask.',
        u: 'umask [-S] [MODE]',
        e: ray
    };
    cD['watch'] = {
        d: 'Repeatedly execute a MUNITOS command.',
        u: 'watch [-n SEC] [-c COUNT] COMMAND [ARG...]',
        e: raz
    };
    cD['alias'] = {
        d: 'Manage shell aliases.',
        u: 'alias [NAME[=VALUE] ...]',
        e: rba
    };
    cD['apropos'] = {
        d: 'Search the local command description database.',
        u: 'apropos KEYWORD',
        e: rbb
    };
    cD['arch'] = {
        d: 'Display the reported CPU architecture.',
        u: 'arch',
        e: rbc
    };
    cD['basename'] = {
        d: 'Strip directory and optional suffix from a pathname.',
        u: 'basename NAME [SUFFIX]',
        e: rbd
    };
    cD['cat'] = {
        d: 'Concatenate managed files.',
        u: 'cat FILE...',
        a: ['readfile'],
        e: rbe
    };
    cD['cd'] = {
        d: 'Change the managed working directory.',
        u: 'cd [DIRECTORY]',
        a: ['..', '...', '....'],
        e: rbf
    };
    cD['chfn'] = {
        d: 'Change managed user information.',
        u: 'chfn [OPTION] [USER]',
        v: true,
        e: rbg
    };
    cD['chgrp'] = {
        d: 'Change managed group ownership.',
        u: 'chgrp GROUP FILE...',
        f: true,
        e: rbh
    };
    cD['chmod'] = {
        d: 'Change managed file permissions.',
        u: 'chmod MODE FILE...',
        f: true,
        e: rbi
    };
    cD['chown'] = {
        d: 'Change managed file ownership.',
        u: 'chown OWNER[:GROUP] FILE...',
        f: true,
        e: rbj
    };
    cD['cksum'] = {
        d: 'Calculate CRC checksum and byte count.',
        u: 'cksum FILE...',
        e: rbk
    };
    cD['clear'] = {
        d: 'Clear the MUNITOS transcript.',
        u: 'clear',
        a: ['cls'],
        e: rbl
    };
    cD['cmp'] = {
        d: 'Compare two managed files byte by byte.',
        u: 'cmp FILE1 FILE2',
        e: rbm
    };
    cD['comm'] = {
        d: 'Compare two sorted managed files.',
        u: 'comm FILE1 FILE2',
        e: rbn
    };
    cD['command'] = {
        d: 'Inspect command resolution.',
        u: 'command [-v] NAME...',
        e: rbo
    };
    cD['continue'] = {
        d: 'Continue a managed shell flow.',
        u: 'continue [N]',
        e: rbp
    };
    cD['cp'] = {
        d: 'Copy managed files and directories.',
        u: 'cp [-r] SOURCE... DEST',
        a: ['copy'],
        f: true,
        e: rbq
    };
    cD['cpio'] = {
        d: 'Create or extract basic managed cpio archives.',
        u: 'cpio -o | cpio -i',
        s: CMD_STATUS.PARTIAL,
        e: rbr
    };
    cD['cut'] = {
        d: 'Extract selected fields from managed text.',
        u: 'cut -d DELIM -f LIST FILE...',
        e: rbs
    };
    cD['date'] = {
        d: 'Display the managed system date and time.',
        u: 'date [+FORMAT]',
        e: rbt
    };
    cD['dd'] = {
        d: 'Copy and transform managed data.',
        u: 'dd if=FILE of=FILE [bs=N] [count=N]',
        f: true,
        e: rbu
    };
    cD['declare'] = {
        d: 'Declare or display managed shell variables.',
        u: 'declare [NAME[=VALUE] ...]',
        e: rbv
    };
    cD['df'] = {
        d: 'Display usage and capacity of the MUNITOS Virtual Filesystem.',
        u: 'df [-h]',
        e: rbw
    };
    cD['diff'] = {
        d: 'Compare two managed text files.',
        u: 'diff FILE1 FILE2',
        e: rbx
    };
    cD['diff3'] = {
        d: 'Compare three managed text files.',
        u: 'diff3 FILE1 FILE2 FILE3',
        e: rby
    };
    cD['dir'] = {
        d: 'List managed directory contents.',
        u: 'dir [OPTION]... [FILE]...',
        e: rbz
    };
    cD['dirname'] = {
        d: 'Strip the final component from a pathname.',
        u: 'dirname NAME',
        e: rca
    };
    cD['dirs'] = {
        d: 'Display the managed directory stack.',
        u: 'dirs',
        e: rcb
    };
    cD['du'] = {
        d: 'Estimate managed filesystem usage.',
        u: 'du [-h] [PATH]',
        e: rcc
    };
    cD['echo'] = {
        d: 'Write arguments to standard output.',
        u: 'echo [-neE] [ARG ...]',
        e: rcd
    };
    cD['enable'] = {
        d: 'Display package-provided builtin-style commands.',
        u: 'enable [-a]',
        e: rce
    };
    cD['env'] = {
        d: 'Display the managed exported environment.',
        u: 'env [NAME=VALUE ...] [COMMAND]',
        e: rcf
    };
    cD['export'] = {
        d: 'Export managed shell variables.',
        u: 'export NAME[=VALUE] ...',
        e: rcg
    };
    cD['false'] = {
        d: 'Return a failure status.',
        u: 'false',
        s: CMD_STATUS.FULL,
        c: () => new Result().failure('false').setDiagnostic('false')
    };
    cD['file'] = {
        d: 'Determine managed file types.',
        u: 'file FILE...',
        e: rcj
    };
    cD['find'] = {
        d: 'Search the managed filesystem hierarchy.',
        u: 'find [PATH] [FILTER]',
        e: rck
    };
    cD['flock'] = {
        d: 'Create a managed cooperative lock.',
        u: 'flock FILE COMMAND [ARG...]',
        e: rcl
    };
    cD['fold'] = {
        d: 'Wrap text at a specified width.',
        u: 'fold [-w WIDTH] FILE...',
        e: rcm
    };
    cD['fmt'] = {
        d: 'Format managed text.',
        u: 'fmt FILE...',
        e: rcn
    };
    cD['free'] = {
        d: 'Display measured runtime heap and device memory telemetry.',
        u: 'free [-h]',
        e: rco
    };
    cD['getconf'] = {
        d: 'Display POSIX configuration values defined by MUNITOS.',
        u: 'getconf VARIABLE',
        p: ['getconf PAGE_SIZE'],
        e: rcp
    };
    cD['getent'] = {
        d: 'Query the local managed NSS-style databases.',
        u: 'getent DATABASE [KEY]',
        e: rcq
    };
    cD['getopt'] = {
        d: 'Parse simple command-line options.',
        u: 'getopt OPTSTRING PARAMETERS',
        e: rcr
    };
    cD['getopts'] = {
        d: 'Parse managed shell positional options.',
        u: 'getopts OPTSTRING NAME',
        e: rcs
    };
    cD['grep'] = {
        d: 'Search managed files with regular expressions.',
        u: 'grep [OPTIONS] PATTERN [FILE...]',
        a: ['egrep', 'fgrep'],
        e: rct
    };
    cD['groups'] = {
        d: 'Display managed group memberships.',
        u: 'groups [USER]',
        e: rcu
    };
    cD['gzip'] = {
        d: 'Compress managed files with gzip.',
        u: 'gzip FILE...',
        f: true,
        e: rcv
    };
    cD['gunzip'] = {
        d: 'Decompress managed gzip files.',
        u: 'gunzip FILE.gz...',
        f: true,
        e: rcw
    };
    cD['hash'] = {
        d: 'Inspect the managed command hash table.',
        u: 'hash [-r] [NAME...]',
        e: rcx
    };
    cD['head'] = {
        d: 'Display the beginning of managed files.',
        u: 'head [-n NUMBER] FILE...',
        e: rcy
    };
    cD['hostname'] = {
        d: 'Display or change the managed hostname.',
        u: 'hostname [NAME]',
        f: true,
        e: rcz
    };
    cD['id'] = {
        d: 'Display managed user and group identity.',
        u: 'id [USER]',
        e: rda
    };
    cD['install'] = {
        d: 'Install a managed file or directory.',
        u: 'install SOURCE DEST',
        f: true,
        e: rdb
    };
    cD['join'] = {
        d: 'Join two sorted managed files on a field.',
        u: 'join FILE1 FILE2',
        e: rdc
    };
    cD['kill'] = {
        d: 'Terminate managed processes.',
        u: 'kill [-SIGNAL] PID...',
        a: ['terminate', 'killproc', 'send-signal'],
        m: true,
        e: rdd
    };
    cD['killall'] = {
        d: 'Stop all managed jobs, operations and active flows.',
        u: 'killall [NAME]',
        a: ['cancel', 'stop', 'terminate-all', 'stop-all', 'cancel-all'],
        m: true,
        e: rde
    };
    cD['less'] = {
        d: 'Display a managed file.',
        u: 'less FILE',
        e: rdf
    };
    cD['link'] = {
        d: 'Create a managed hard link.',
        u: 'link FILE LINK_NAME',
        f: true,
        e: rdg
    };
    cD['ln'] = {
        d: 'Create managed hard or symbolic links.',
        u: 'ln [-s] TARGET LINK_NAME',
        f: true,
        e: rdh
    };
    cD['local'] = {
        d: 'Declare a managed local variable.',
        u: 'local NAME[=VALUE]',
        e: rdi
    };
    cD['locale'] = {
        d: 'Display managed locale settings.',
        u: 'locale [-a]',
        e: rdj
    };
    cD['ls'] = {
        d: 'List managed filesystem contents.',
        u: 'ls [OPTION]... [FILE]...',
        a: ['dirlist', 'l', 'll', 'la', 'lx', 'lk', 'lt', 'lu', 'lr'],
        e: rdk
    };
    cD['md5sum'] = {
        d: 'Calculate MD5 hashes for managed files.',
        u: 'md5sum FILE...',
        e: rdl
    };
    cD['mkdir'] = {
        d: 'Create managed directories.',
        a: ['makedir'],
        u: 'mkdir [-p] DIRECTORY...',
        f: true,
        e: rdm
    };
    cD['mkfifo'] = {
        d: 'Create managed FIFO nodes.',
        u: 'mkfifo NAME...',
        f: true,
        e: rdo
    };
    cD['mktemp'] = {
        d: 'Create a temporary managed file or directory.',
        u: 'mktemp [-d] [TEMPLATE]',
        f: true,
        e: rdp
    };
    cD['more'] = {
        d: 'Display a managed file.',
        u: 'more FILE',
        e: rdq
    };
    cD['mountpoint'] = {
        d: 'Test whether a managed path is a mount point.',
        u: 'mountpoint PATH',
        e: rdr
    };
    cD['mv'] = {
        d: 'Move or rename managed files.',
        u: 'mv SOURCE DEST',
        a: ['move'],
        f: true,
        e: rds
    };
    cD['nice'] = {
        d: 'Start a managed process with a nice value.',
        u: 'nice [-n ADJUSTMENT] COMMAND [ARG...]',
        e: rdt
    };
    cD['nl'] = {
        d: 'Number lines in managed text.',
        u: 'nl FILE...',
        e: rdu
    };
    cD['nohup'] = {
        d: 'Run a managed command detached from hangups.',
        u: 'nohup COMMAND [ARG...]',
        e: rdv
    };
    cD['nproc'] = {
        d: 'Display the reported logical processor count.',
        u: 'nproc',
        e: rdw
    };
    cD['od'] = {
        d: 'Dump managed file data.',
        u: 'od [-An] [-tx1] FILE',
        e: rdx
    };
    cD['paste'] = {
        d: 'Merge lines from managed files.',
        u: 'paste FILE1 FILE2',
        e: rdy
    };
    cD['pathchk'] = {
        d: 'Validate managed pathnames.',
        u: 'pathchk NAME...',
        e: rdz
    };
    cD['pidof'] = {
        d: 'Display managed PIDs by command name.',
        u: 'pidof PROGRAM',
        e: rea
    };
    cD['popd'] = {
        d: 'Restore the previous managed directory.',
        u: 'popd',
        e: reb
    };
    cD['pr'] = {
        d: 'Format managed files for paginated output.',
        u: 'pr FILE...',
        e: rec
    };
    cD['printf'] = {
        d: 'Format and print managed shell output.',
        u: 'printf FORMAT [ARG...]',
        e: red
    };
    cD['pushd'] = {
        d: 'Push the current directory and change directory.',
        u: 'pushd DIRECTORY',
        e: ree
    };
    cD['pwd'] = {
        d: 'Display the managed working directory.',
        u: 'pwd',
        a: ['cwd'],
        e: ref
    };
    cD['read'] = {
        d: 'Read interactive managed shell input.',
        u: 'read [-r] NAME',
        e: reg
    };
    cD['readarray'] = {
        d: 'Store values in a managed shell array.',
        u: 'readarray [-t] NAME [VALUE...]',
        e: reh
    };
    cD['readonly'] = {
        d: 'Mark managed variables read-only.',
        u: 'readonly NAME[=VALUE] ...',
        e: rei
    };
    cD['readlink'] = {
        d: 'Display the target of a managed symbolic link.',
        u: 'readlink FILE...',
        e: rgq
    };
    cD['realpath'] = {
        d: 'Resolve a managed pathname.',
        u: 'realpath PATH...',
        e: rej
    };
    cD['reset'] = {
        d: 'Reset managed terminal attributes.',
        u: 'reset',
        e: rek
    };
    cD['rev'] = {
        d: 'Reverse managed text lines.',
        u: 'rev FILE...',
        e: rel
    };
    cD['rm'] = {
        d: 'Remove managed files and directories.',
        u: 'rm [-fivIrRdv] FILE... | rm -rf / | rm -rf /*',
        a: ['remove'],
        f: true,
        e: rem
    };
    cD['rmdir'] = {
        d: 'Remove empty managed directories.',
        u: 'rmdir DIRECTORY...',
        f: true,
        e: ren
    };
    cD['run-parts'] = {
        d: 'Run simple managed scripts in a directory.',
        u: 'run-parts DIRECTORY',
        e: reo
    };
    cD['sed'] = {
        d: 'Edit managed text streams.',
        u: 'sed SCRIPT FILE...',
        f: true,
        e: rep
    };
    cD['seq'] = {
        d: 'Print a numeric sequence.',
        u: 'seq [FIRST] [INCREMENT] LAST',
        e: req
    };
    cD['set'] = {
        d: 'Display or update managed shell session.',
        u: 'set [-e|-u|-x] [NAME=VALUE]',
        e: rer
    };
    cD['shift'] = {
        d: 'Shift managed positional parameters.',
        u: 'shift [N]',
        e: res
    };
    cD['shred'] = {
        d: 'Overwrite and remove managed file data.',
        u: 'shred [-u] FILE...',
        f: true,
        e: ret
    };
    cD['shuf'] = {
        d: 'Randomize managed text lines.',
        u: 'shuf FILE',
        e: reu
    };
    cD['sleep'] = {
        d: 'Wait for managed time.',
        u: 'sleep NUMBER[SUFFIX] [NUMBER[SUFFIX]...]',
        e: rev
    };
    cD['sort'] = {
        d: 'Sort managed text.',
        u: 'sort [OPTIONS] FILE...',
        e: rew
    };
    cD['source'] = {
        d: 'Execute simple commands from a managed file.',
        u: 'source FILE',
        e: rex
    };
    cD['split'] = {
        d: 'Split managed files into pieces.',
        u: 'split [-l LINES] FILE PREFIX',
        f: true,
        e: rey
    };
    cD['stat'] = {
        d: 'Display managed file metadata.',
        u: 'stat FILE...',
        e: rez
    };
    cD['strings'] = {
        d: 'Extract printable strings from managed data.',
        u: 'strings FILE...',
        e: rfa
    };
    cD['tail'] = {
        d: 'Display the end of managed files.',
        u: 'tail [-n NUMBER] FILE...',
        e: rfb
    };
    cD['tar'] = {
        d: 'Create, list or extract basic managed tar archives.',
        u: 'tar -cf ARCHIVE FILE... | tar -xf ARCHIVE | tar -tf ARCHIVE',
        f: true,
        e: rfc
    };
    cD['tee'] = {
        d: 'Write values to a managed file and echo them.',
        u: 'tee FILE [VALUE ...]',
        f: true,
        e: rfd
    };
    cD['shell-test'] = {
        d: 'Evaluate simple managed shell conditions.',
        u: 'shell-test EXPRESSION',
        e: rfe
    };
    cD['time'] = {
        d: 'Measure managed command execution time.',
        u: 'time COMMAND [ARG...]',
        e: rff
    };
    cD['timeout'] = {
        d: 'Run a managed command with a timeout.',
        u: 'timeout DURATION COMMAND [ARG...]',
        e: rfg
    };
    cD['touch'] = {
        d: 'Create managed files or update timestamps.',
        u: 'touch FILE...',
        f: true,
        e: rfh
    };
    cD['tr'] = {
        d: 'Translate selected characters.',
        u: 'tr SET1 SET2 [TEXT]',
        e: rfi
    };
    cD['tree'] = {
        d: 'Display the managed directory hierarchy.',
        u: 'tree [-a] [-d] [-f] [-L LEVEL] [DIRECTORY]',
        e: rgr
    };
    cD['true'] = {
        d: 'Return a success status.',
        u: 'true',
        s: CMD_STATUS.FULL,
        c: () => new Result().success('true').setDiagnostic('true')
    };
    cD['tty'] = {
        d: 'Display the managed terminal device.',
        u: 'tty',
        c: () => new Result().addLine('MUNITOS Console 1')
    };
    cD['type'] = {
        d: 'Describe managed command resolution.',
        u: 'type NAME...',
        e: rfl
    };
    cD['unalias'] = {
        d: 'Remove managed shell aliases.',
        u: 'unalias NAME...',
        e: rfm
    };
    cD['neofetch'] = {
        d: 'Display a one-time snapshot of the MUNITOS managed runtime.',
        u: 'neofetch',
        e: rfn
    };
    cD['sysinfo'] = {
        d: 'Display detailed MUNITOS managed runtime information.',
        u: 'sysinfo',
        e: rfo
    };
    cD['uname'] = {
        d: 'Display MUNITOS managed runtime identity and reported architecture.',
        u: 'uname [-a|-s|-r|-m|-n|-o]',
        e: rfp
    };
    cD['uniq'] = {
        d: 'Filter adjacent duplicate lines.',
        u: 'uniq [-c] FILE...',
        e: rfw
    };
    cD['unlink'] = {
        d: 'Remove one managed directory entry.',
        u: 'unlink NAME',
        f: true,
        e: rfx
    };
    cD['unset'] = {
        d: 'Remove managed shell variables.',
        u: 'unset NAME...',
        e: rfy
    };
    cD['uptime'] = {
        d: 'Display the MUNITOS runtime uptime.',
        u: 'uptime',
        e: rfz
    };
    cD['users'] = { d: 'Display currently logged-in managed users.', u: 'users', e: rga };
    cD['vdir'] = {
        d: 'Long-format managed directory listing.',
        u: 'vdir [FILE]...',
        e: rbz
    };
    cD['wc'] = {
        d: 'Count lines, words, characters and bytes.',
        u: 'wc [-lwmc] FILE...',
        e: rgb
    };
    cD['whereis'] = {
        d: 'Locate built-in commands in the MUNITOS command registry.',
        u: 'whereis NAME...',
        e: rgc
    };
    cD['which'] = {
        d: 'Locate managed commands in PATH.',
        u: 'which NAME...',
        e: rgd
    };
    cD['who'] = {
        d: 'Display managed logged-in sessions.', u: 'who',
        e: rge
    };
    cD['logname'] = { d: 'Print the login name of the current session.', u: 'logname', e: rgf };
    cD['whoami'] = {
        d: 'Display the current managed username.',
        u: 'whoami',
        a: ['who-am-i'],
        c: () => new Result().addLine(currentUserLabel())
    };
    cD['xargs'] = {
        d: 'Construct and execute managed command lines.',
        u: 'xargs COMMAND [ARG...]',
        e: rgh
    };
    cD['zcat'] = {
        d: 'Decompress and print managed gzip data.',
        u: 'zcat FILE.gz...',
        e: rgi
    };
    cD['zgrep'] = {
        d: 'Search decompressed managed gzip files.',
        u: 'zgrep PATTERN FILE.gz...',
        e: rgj
    };
    cD['zless'] = {
        d: 'Display decompressed managed gzip content.',
        u: 'zless FILE.gz...',
        e: rgk
    };
    cD['zmore'] = {
        d: 'Display decompressed managed gzip content.',
        u: 'zmore FILE.gz...',
        e: rgl
    };
    cD['localStorage'] = {
        d: 'View or edit managed client storage.',
        u: 'localstorage [KEY [VALUE] | --delete KEY]',
        e: rgm
    };
    cD['cookies'] = {
        d: 'View or edit available session cookies.',
        u: 'cookies [KEY [VALUE] | --delete KEY]',
        e: rgn
    };
    cD['sw'] = {
        d: 'Show Service Worker status.',
        u: 'sw',
        e: rgo
    };
    const registershellBridgeCommands = () => {
        for (const [name, command] of shellRegistry.entries()) {
            if (command.isAlias || name === 'help') {
                continue;
            }
            const ok = core.commands.registerCommand(name, {
                description: command.description,
                usage: command.usage,
                aliases: command.aliases || [],
                bridge: true,
                run: async ({ args, ctx }) => {
                    const result = await shellExecute(name, args, null, ctx);
                    return shellResultToEntries(result);
                }
            });
            if (ok === false) {
                const existing = session.commands.get(name);
                if (!existing || existing.source !== 'core') {
                    throw new Error(`CORE_COMMAND_REGISTRATION_FAILED:${name}`);
                }
            }
        }
    };
                                                                                  
                                                                               
                                                                        
                                                                                  
    const HELP_SUBCOMMANDS = Object.freeze({
        help: [
            { name: '-i', usage: 'help -i COMMAND [SUBCOMMAND...]', description: 'Show detailed information about one command or subcommand.' },
            { name: '-f', usage: 'help -f [COMMAND [SUBCOMMAND...]]', description: 'Show the complete command catalogue, or one command tree.' },
            { name: 'about', usage: 'help about', description: 'Show MUNITOS terminal and filesystem information.' }
        ],
        pkg: [
            { name: 'update', usage: 'pkg update', description: 'Refresh package registry and package integrity metadata.' },
            { name: 'install', usage: 'pkg install PACKAGE|URL', description: 'Install a package from a validated source.' },
            { name: 'reinstall', usage: 'pkg reinstall [PACKAGE]', description: 'Reinstall all packages or one selected package.' },
            { name: 'remove', usage: 'pkg remove PACKAGE', description: 'Deactivate and remove one installed package.' },
            { name: 'list', usage: 'pkg list', description: 'List registered packages and their states.' },
            { name: 'inspect', usage: 'pkg inspect PACKAGE', description: 'Inspect package trust, status, direct execution and hashes.' },
            { name: 'policy', usage: 'pkg policy', description: 'Display direct package execution and antivirus rules.' },
            { name: 'search', usage: 'pkg search [QUERY]', description: 'Search the validated internal package catalogue; package entry files use .mjs.' }
        ],
        munitos: [
            { name: 'help', usage: 'munitos help', description: 'Show MUNITOS runtime command syntax.' },
            { name: 'status', usage: 'munitos status', description: 'Display runtime health and subsystem status.' },
            { name: 'profile', usage: 'munitos profile', description: 'Display runtime responsiveness and profiler measurements.' },
            { name: 'boot', usage: 'munitos boot', description: 'Run the managed runtime boot routine.' },
            { name: 'probe', usage: 'munitos probe', description: 'Probe runtime capabilities and subsystem availability.' },
            { name: 'scan', usage: 'munitos scan', description: 'Scan browser capabilities and runtime metrics.' },
            { name: 'capabilities', usage: 'munitos capabilities', description: 'List the active capability matrix.' },
            { name: 'experimental', usage: 'munitos experimental', description: 'List experimental runtime feature states.' },
            { name: 'gpu', usage: 'munitos gpu', description: 'Display WebGL and WebGPU capability information.' },
            { name: 'memory', usage: 'munitos memory', description: 'Display memory and heap telemetry.' },
            { name: 'scheduler', usage: 'munitos scheduler', description: 'Display scheduling APIs and worker allocation.' },
            { name: 'network', usage: 'munitos network', description: 'Display network optimizer information.' },
            { name: 'resources', usage: 'munitos resources', description: 'Display adaptive resource allocation.' },
            { name: 'isolation', usage: 'munitos isolation', description: 'Display runtime isolation capabilities.' },
            { name: 'cache', usage: 'munitos cache [status|clear|sweep]', description: 'Inspect or maintain the UI TTL/LRU cache.', children: [
                { name: 'status', usage: 'munitos cache status', description: 'Show cache entries, bytes, hits and misses.' },
                { name: 'clear', usage: 'munitos cache clear', description: 'Clear the UI runtime cache.' },
                { name: 'sweep', usage: 'munitos cache sweep', description: 'Remove expired cache entries.' }
            ] },
            { name: 'worker', usage: 'munitos worker [start|stop|status|benchmark|run]', description: 'Manage the Dedicated Worker pool.', children: [
                { name: 'start', usage: 'munitos worker start', description: 'Start or recover the managed Worker pool.' },
                { name: 'stop', usage: 'munitos worker stop', description: 'Stop the managed Worker pool.' },
                { name: 'status', usage: 'munitos worker status', description: 'Show Worker pool health and counters.' },
                { name: 'benchmark', usage: 'munitos worker benchmark', description: 'Measure aggregate Worker throughput.' },
                { name: 'run', usage: 'munitos worker run TASK [JSON]', description: 'Run a registered Worker task with an optional payload.' }
            ] },
            { name: 'optimize', usage: 'munitos optimize', description: 'Run the runtime optimization pass.' },
            { name: 'tune', usage: 'munitos tune', description: 'Run adaptive runtime tuning.' },
            { name: 'benchmark', usage: 'munitos benchmark', description: 'Measure baseline and optimized-loop performance.' },
            { name: 'clean', usage: 'munitos clean', description: 'Clean runtime caches and managed transient resources.' },
            { name: 'selftest', usage: 'munitos selftest', description: 'Run runtime and integration self-tests.' },
            { name: 'version', usage: 'munitos version', description: 'Display the MUNITOS runtime version.' },
            
        ],
        complete: [
            { name: '-p', usage: 'complete -p', description: 'Print registered completion rules.' },
            { name: '-W', usage: 'complete -W "WORD ..." COMMAND', description: 'Register a fixed-word completion rule.' },
            { name: '-r', usage: 'complete -r COMMAND', description: 'Remove a completion rule.' }
        ],
        compopt: [
            { name: '-o', usage: 'compopt -o filenames COMMAND', description: 'Enable a supported completion option.' },
            { name: '+o', usage: 'compopt +o filenames COMMAND', description: 'Disable a supported completion option.' }
        ],
        cpio: [
            { name: '-o', usage: 'cpio -o', description: 'Create a managed cpio archive.' },
            { name: '-i', usage: 'cpio -i', description: 'Extract a managed cpio archive.' }
        ],
        fc: [
            { name: '-l', usage: 'fc -l', description: 'List managed command history.' },
            { name: '-s', usage: 'fc -s [HISTORY_NUMBER]', description: 'Re-execute a selected history entry.' }
        ],
        shopt: [
            { name: '-s', usage: 'shopt -s OPTION', description: 'Enable a supported shell option.' },
            { name: '-u', usage: 'shopt -u OPTION', description: 'Disable a supported shell option.' },
            { name: '-p', usage: 'shopt -p', description: 'Print supported shell options.' }
        ],
        stty: [
            { name: '-a', usage: 'stty -a', description: 'Display all supported terminal attributes.' },
            { name: 'size', usage: 'stty size', description: 'Display terminal row and column dimensions.' },
            { name: 'echo', usage: 'stty echo', description: 'Enable terminal input echo.' },
            { name: '-echo', usage: 'stty -echo', description: 'Disable terminal input echo.' }
        ],
        tar: [
            { name: '-cf', usage: 'tar -cf ARCHIVE FILE...', description: 'Create a managed tar archive.' },
            { name: '-xf', usage: 'tar -xf ARCHIVE', description: 'Extract a managed tar archive.' },
            { name: '-tf', usage: 'tar -tf ARCHIVE', description: 'List archive members.' }
        ],
        trap: [
            { name: '-p', usage: 'trap -p', description: 'List managed event handlers.' },
            { name: 'COMMAND EVENT', usage: 'trap COMMAND EVENT', description: 'Register a managed event handler.' },
            { name: '-', usage: 'trap - EVENT', description: 'Remove a managed event handler.' }
        ],
        ulimit: [
            { name: '-a', usage: 'ulimit -a', description: 'Display enforced managed resource limits.' },
            { name: '-f', usage: 'ulimit -f', description: 'Display the enforced file-size limit.' }
        ],
        umask: [
            { name: '-S', usage: 'umask -S', description: 'Display the symbolic file-creation mask.' },
            { name: 'MODE', usage: 'umask MODE', description: 'Set the managed file-creation mask.' }
        ]
    });

    const normalizeHelpName = value => String(value ?? '').trim().toLowerCase();
    const HELP_GLOBAL_COMMAND_LIMIT = 86;
    const HELP_GLOBAL_DESCRIPTION_LIMIT = 76;
    const truncateHelpLine = (value, limit, enabled = true) => {
        const text = String(value ?? '').replace(/\s+/g, ' ').trim();
        if (!enabled) return text;
        const characters = Array.from(text);
        return characters.length > limit ? `${characters.slice(0, Math.max(0, limit - 3)).join('')}...` : text;
    };
    const collectHelpCommands = () => {
        const canonical = new Map();
        const aliasTargets = new Map();
        const mergeCommand = command => {
            if (!command?.name) return;
            const name = normalizeHelpName(command.name);
            if (!name) return;
            const previous = canonical.get(name) || {};
            canonical.set(name, {
                ...previous,
                ...command,
                name,
                aliases: [...new Set([...(previous.aliases || []), ...(command.aliases || [])].map(normalizeHelpName).filter(Boolean))],
                description: String(command.description || previous.description || ''),
                usage: String(previous.usage || command.usage || name)
            });
        };

        for (const command of shellRegistry.values()) {
            if (!command?.name || command.isAlias) continue;
            mergeCommand(command);
        }
        for (const command of commandList()) {
            if (!command?.name || (command.source === 'core' && command.bridge === true)) continue;
            mergeCommand(command);
        }
        for (const command of shellRegistry.values()) {
            if (command?.isAlias && command.name && command.target) aliasTargets.set(normalizeHelpName(command.name), normalizeHelpName(command.target));
        }
        for (const command of commandList()) {
            const target = normalizeHelpName(command?.name);
            for (const alias of command?.aliases || []) {
                const key = normalizeHelpName(alias);
                if (key && target && !aliasTargets.has(key)) aliasTargets.set(key, target);
            }
        }
        for (const [alias, target] of session.aliases || []) {
            const key = normalizeHelpName(alias);
            const commandName = normalizeHelpName(String(target || '').match(/^([A-Za-z0-9_.-]+)/)?.[1]);
            if (key && commandName && !aliasTargets.has(key)) aliasTargets.set(key, commandName);
        }

                                                                             
                                                                          
        const records = new Map(canonical);
        for (const [alias, target] of aliasTargets) {
            if (!alias || canonical.has(alias)) continue;
            const command = canonical.get(target);
            if (!command) continue;
            const canonicalName = command.name;
            const canonicalUsage = String(command.usage || canonicalName).trim();
            const aliasUsage = replaceHelpCommandName(canonicalUsage, canonicalName, alias);
            records.set(alias, {
                ...command,
                name: alias,
                usage: aliasUsage,
                description: `Alias of ${canonicalName}. ${String(command.description || 'Runs the corresponding managed command.')}`.trim(),
                aliases: [],
                source: 'alias',
                isAlias: true,
                target: canonicalName,
                canonicalName,
                canonicalCommand: command
            });
        }
        return [...records.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
    };

    const resolveHelpCommand = requested => {
        const key = normalizeHelpName(requested);
        if (!key) return null;
        const command = collectHelpCommands().find(item => normalizeHelpName(item.name) === key);
        if (!command) return null;
        const canonicalName = normalizeHelpName(command.canonicalName || command.target || command.name);
        return {
            command: command.canonicalCommand || command,
            entry: command,
            canonicalName,
            displayName: key,
            isAlias: command.isAlias === true,
            aliasValue: command.isAlias ? `${canonicalName}` : ''
        };
    };

    const replaceHelpCommandName = (usage, canonicalName, displayName) => {
        const value = String(usage || canonicalName).trim();
        const canonical = normalizeHelpName(canonicalName);
        if (!canonical || canonical === normalizeHelpName(displayName)) return value;
        if (normalizeHelpName(value) === canonical) return displayName;
        if (normalizeHelpName(value).startsWith(`${canonical} `)) return `${displayName}${value.slice(canonical.length)}`;
        return value;
    };

    const countHelpNodes = nodes => (nodes || []).reduce((count, node) => count + 1 + countHelpNodes(node.children), 0);
    const appendHelpNode = (lines, node, canonicalName, displayName, depth = 1, truncate = true) => {
        const usage = replaceHelpCommandName(node.usage, canonicalName, displayName);
        const prefix = '  '.repeat(depth);
        lines.push(makeLine(`${prefix}${truncateHelpLine(usage, HELP_GLOBAL_COMMAND_LIMIT - prefix.length, truncate)}`, 'blue'));
        const description = truncateHelpLine(node.description, HELP_GLOBAL_DESCRIPTION_LIMIT, truncate);
        if (description) lines.push(makeLine(`${prefix}  ${description}`, 'muted'));
        for (const child of node.children || []) appendHelpNode(lines, child, canonicalName, displayName, depth + 1, truncate);
    };

    const commandSubcommands = reference => {
        if (reference.isAlias) return [];
        if (reference.command?.source === 'package') {
            const root = reference.canonicalName;
            const build = (tree, prefix = []) => Object.entries(tree || {}).map(([name, value]) => {
                const path = [...prefix, name];
                const branch = value && typeof value === 'object' && !Array.isArray(value);
                return {
                    name,
                    usage: branch && value.u ? String(value.u) : `${root} ${path.join(' ')}`,
                    description: branch ? String(value.d || '') : String(value || ''),
                    helpDescription: branch ? String(value.hd || '') : '',
                    children: branch ? build(value.subcommands, path) : []
                };
            });
            return build(reference.command.subcommands || {});
        }
        return HELP_SUBCOMMANDS[reference.canonicalName] || [];
    };
    const appendCommandSpacer = lines => {
        if (lines.at(-1)?.type !== 'spacer') lines.push(makeSpacer());
    };
    const renderCommandListEntry = (lines, record, { truncate = true, includeAliasInfo = true } = {}) => {
        const name = normalizeHelpName(record.name);
        const usage = truncateHelpLine(record.usage || name, HELP_GLOBAL_COMMAND_LIMIT, truncate);
        lines.push(makeLine(usage, 'output'));
        const descriptionText = record.isAlias && !includeAliasInfo
            ? String(record.description || '')
            : String(record.description || '');
        const description = truncateHelpLine(descriptionText, HELP_GLOBAL_DESCRIPTION_LIMIT, truncate);
        if (description) lines.push(makeLine(`  ${description}`, 'muted'));
        if (record.isAlias && includeAliasInfo) lines.push(makeLine(`  Alias: ${name} -> ${record.canonicalName || record.target}`, 'muted'));
        if (record.status === CMD_STATUS.BLOCKED || record.capability === CAPABILITY.BLOCKED) {
            lines.push(makeLine('  Restricted by MUNITOS security policy.', 'muted'));
        }
        appendCommandSpacer(lines);
    };

    const renderDetailedHelp = (reference, branchTokens = []) => {
        const { command, canonicalName, displayName, isAlias, aliasValue } = reference;
        const nodes = commandSubcommands(reference);
        let selectedNode = null;
        let selectedPath = [];
        if (branchTokens.length) {
            let current = nodes;
            for (const token of branchTokens) {
                const found = current.find(node => normalizeHelpName(node.name) === normalizeHelpName(token));
                if (!found) return null;
                selectedNode = found;
                selectedPath.push(found);
                current = found.children || [];
            }
        }
        const subjectName = selectedPath.length ? `${displayName} ${selectedPath.map(node => node.name).join(' ')}` : displayName;
        const subjectUsage = selectedNode
            ? replaceHelpCommandName(selectedNode.usage, canonicalName, displayName)
            : replaceHelpCommandName(command.usage || canonicalName, canonicalName, displayName);
        const subjectDescription = selectedNode?.description || command.description || '';
        const lines = [makeLine(subjectName, 'output'), makeLine(`Usage: ${subjectUsage}`, 'muted')];
        if (isAlias) {
            lines.push(makeLine(`Alias: ${displayName} -> ${aliasValue || canonicalName}`, 'muted'));
            lines.push(makeLine(`Canonical command: ${canonicalName}`, 'muted'));
        } else if (command.aliases?.length) {
            lines.push(makeLine(`Aliases: ${command.aliases.join(', ')}`, 'muted'));
        }
        if (subjectDescription) lines.push(makeLine(`Description: ${subjectDescription}`, 'muted'));
        const subjectHelpDescription = selectedNode?.helpDescription || command.helpDescription || '';
        if (subjectHelpDescription) lines.push(makeLine(`Help: ${subjectHelpDescription}`, 'muted'));
        if (selectedNode) lines.push(makeLine(`Parent command: ${canonicalName}`, 'muted'));
        if (command.source) lines.push(makeLine(`Source: ${command.source}`, 'muted'));
        if (command.packageKey) lines.push(makeLine(`Package: ${command.packageKey}`, 'muted'));
        const status = command.status || CMD_STATUS.FULL;
        lines.push(makeLine(`Availability: ${status === CMD_STATUS.BLOCKED ? 'restricted' : String(status).toLowerCase()}`, status === CMD_STATUS.BLOCKED ? 'yellow-dark' : 'muted'));
        if (command.capability) lines.push(makeLine(`Capability: ${command.capability}`, 'muted'));
        if (command.root) lines.push(makeLine(`Root required: ${command.root === true ? 'yes' : command.root.join(', ')}`, 'muted'));
        if (Array.isArray(command.arguments) && command.arguments.length) {
            lines.push(makeLine('Arguments:', 'muted'));
            for (const item of command.arguments) lines.push(makeLine(`  ${typeof item === 'string' ? item : item.name || JSON.stringify(item)}`, 'muted'));
        }
        if (Array.isArray(command.options) && command.options.length) {
            lines.push(makeLine('Options:', 'muted'));
            for (const item of command.options) lines.push(makeLine(`  ${typeof item === 'string' ? item : item.usage || item.name || JSON.stringify(item)}`, 'muted'));
        }
        if (Array.isArray(command.examples) && command.examples.length) {
            lines.push(makeLine('Examples:', 'muted'));
            for (const item of command.examples) lines.push(makeLine(`  ${typeof item === 'string' ? item : item.command || item.usage || JSON.stringify(item)}`, 'muted'));
        }
        const partial = FORBIDDEN_PATTERNS.filter(pattern => pattern.command === canonicalName && pattern.scope !== 'command');
        if (partial.length) {
            lines.push(makeLine('Restricted forms:', 'muted'));
            for (const pattern of partial) lines.push(makeLine(`  ${pattern.description}`, 'yellow-dark'));
        }
        const remaining = selectedNode ? selectedNode.children || [] : nodes;
        if (remaining.length) {
            lines.push(makeLine('Subcommands:', 'muted'));
            for (const node of remaining) appendHelpNode(lines, node, canonicalName, displayName, 1, false);
        }
        return lines;
    };

    const renderFullHelp = (reference, branchPath = [], { truncate = true } = {}) => {
        const { command, canonicalName, displayName, isAlias } = reference;
        const allNodes = commandSubcommands(reference);
        const selectedPath = [];
        let current = allNodes;
        for (const token of branchPath || []) {
            const found = current.find(node => normalizeHelpName(node.name) === normalizeHelpName(token));
            if (!found) return null;
            selectedPath.push(found);
            current = found.children || [];
        }
        const lines = [];
        const rootUsage = replaceHelpCommandName(command.usage || canonicalName, canonicalName, displayName);
        lines.push(makeLine(truncateHelpLine(rootUsage, HELP_GLOBAL_COMMAND_LIMIT, truncate), 'output'));
        if (command.description) lines.push(makeLine(`  ${truncateHelpLine(command.description, HELP_GLOBAL_DESCRIPTION_LIMIT, truncate)}`, 'muted'));
        if (command.helpDescription) lines.push(makeLine(`  ${truncateHelpLine(command.helpDescription, HELP_GLOBAL_DESCRIPTION_LIMIT, truncate)}`, 'muted'));
        if (isAlias) lines.push(makeLine(`  Alias: ${displayName} -> ${canonicalName}`, 'muted'));
        let active = allNodes;
        for (const node of selectedPath) {
            appendHelpNode(lines, { ...node, children: [] }, canonicalName, displayName, 1 + selectedPath.indexOf(node), truncate);
            active = node.children || [];
        }
        if (!selectedPath.length) {
            for (const node of allNodes) appendHelpNode(lines, node, canonicalName, displayName, 1, truncate);
        } else if (active.length) {
            for (const node of active) appendHelpNode(lines, node, canonicalName, displayName, selectedPath.length + 1, truncate);
        }
        appendCommandSpacer(lines);
        return lines;
    };

    const registerCoreCommands = () => {
        registerCommand('help', {
            description: 'List every parent command, inspect one command, or display the complete command tree.',
            usage: 'help [COMMAND] | help -i COMMAND [SUBCOMMAND...] | help -f [COMMAND [SUBCOMMAND...]] | help about',
            aliases: ['?'],
            run: ({ args }) => {
                const mode = normalizeHelpName(args[0]);
                const records = collectHelpCommands();
                if (!args.length) {
                    const lines = [makeLine(`Total commands: ${records.length}`, 'muted')];
                    for (const record of records) renderCommandListEntry(lines, record);
                    return lines;
                }
                if (mode === 'about' && args.length === 1) {
                    const integrityIssues = filesystem.integrity();
                    const fsStats = filesystem.stats();
                    return [
                        makeLine('About MUNITOS Web Terminal', 'output'),
                        makeLine('MUNITOS managed command runtime and virtual filesystem.', 'muted'),
                        makeLine(`Managed filesystem: ${fsStats.available ? 'enabled' : 'unavailable'}`, 'output'),
                        makeLine(`Registered commands: ${records.length}`, 'output'),
                        makeLine(`FS nodes: ${fsStats.nodes}`, 'output'),
                        makeLine(`Integrity issues: ${integrityIssues.length}`, integrityIssues.length ? 'danger' : 'output')
                    ];
                }
                if (mode === '-f' && args.length === 1) {
                    let subcommandCount = 0;
                    for (const record of records) subcommandCount += countHelpNodes(commandSubcommands({ canonicalName: record.canonicalName || record.name, isAlias: record.isAlias }));
                    const total = records.length + subcommandCount;
                    const lines = [makeLine(`Total entries: ${total} (commands and subcommands)`, 'muted')];
                    for (const record of records) {
                        const reference = {
                            command: record.canonicalCommand || record, entry: record,
                            canonicalName: record.canonicalName || record.name,
                            displayName: record.name, isAlias: record.isAlias === true
                        };
                        lines.push(...(renderFullHelp(reference) || []));
                    }
                    return lines;
                }
                if ((mode === '-i' && !args[1]) || (mode === '-f' && args[1] === '-')) {
                    return [makeLine('Usage: help -i COMMAND [SUBCOMMAND...] | help -f [COMMAND [SUBCOMMAND...]]', 'danger')];
                }
                if (mode === '-i' || mode === '-f') {
                    const requested = args[1];
                    const reference = resolveHelpCommand(requested);
                    if (!reference) return [makeLine(`No help available for ${requested}`, 'danger')];
                    const branchTokens = args.slice(2);
                    if (mode === '-i') {
                        const details = renderDetailedHelp(reference, branchTokens);
                        return details || [makeLine(`No help available for ${requested} ${branchTokens.join(' ')}`.trim(), 'danger')];
                    }
                    const output = renderFullHelp(reference, branchTokens, { truncate: false });
                    if (!output) return [makeLine(`No help available for ${requested} ${branchTokens.join(' ')}`.trim(), 'danger')];
                    const count = 1 + (reference.isAlias ? 0 : (branchTokens.length + countHelpNodes(branchTokens.length ? branchTokens.reduce((nodes, token) => nodes.find(item => normalizeHelpName(item.name) === normalizeHelpName(token))?.children || [], commandSubcommands(reference)) : commandSubcommands(reference))));
                    return [makeLine(`Total entries: ${count} (selected command tree)`, 'muted'), ...output];
                }
                                                                                 
                const reference = resolveHelpCommand(args[0]);
                if (!reference) return [makeLine(`No help available for ${args[0]}`, 'danger')];
                const details = renderDetailedHelp(reference, args.slice(1));
                return details || [makeLine(`No help available for ${args[0]} ${args.slice(1).join(' ')}`.trim(), 'danger')];
            }
        });
        const makePackageCommandRunner = canonicalToolKey => async ({ args, ctx }) => {
            const toolKey = String(ctx?.invokedAs || '').toLowerCase() === 'apt' && canonicalToolKey === 'pkg' ? 'apt' : canonicalToolKey;
            const packageApi = services.package || {};
            const runUpdateCommand = async () => {
                const now = new Date();
                const registryRepair = typeof packageApi.repairRegistry === 'function'
                    ? packageApi.repairRegistry()
                    : { reindexed: 0, repaired: 0, skippedCorrupted: 0 };
                const reindexed = Number(registryRepair?.reindexed) || 0;
                const repaired = Number(registryRepair?.repaired) || 0;
                const reconciled = Number(registryRepair?.reconciled) || 0;
                const skippedCorrupted = Number(registryRepair?.skippedCorrupted) || 0;
                let hashUpdated = 0;
                let externalUpdated = 0;
                let updateAvailable = 0;
                let hashUnavailable = 0;
                let hashReport = { internalUpdated: 0, externalUpdated: 0, updateAvailable: 0, unavailable: 0 };
                if (typeof packageApi.refreshPackageHashes === 'function') {
                    try {
                        hashReport = await packageApi.refreshPackageHashes(ctx) || hashReport;
                        hashUpdated = Number(hashReport.internalUpdated) || 0;
                        externalUpdated = Number(hashReport.externalUpdated) || 0;
                        updateAvailable = Number(hashReport.updateAvailable) || 0;
                        hashUnavailable = Number(hashReport.unavailable) || 0;
                    }
                    catch {
                        hashUnavailable = reindexed;
                    }
                }
                refreshStaticRuntimeState();
                refreshDynamicRuntimeState();
                syncLiveEntries();
                persistPackageRegistry();
                persistPackageCache();
                persist();
                return [
                    makeLine(`${toolKey}: updating package lists...`, 'accent'),
                    makeLine('Hit:1 local registry'),
                    makeLine('Hit:2 local cache'),
                    makeLine(`Reindexed: ${reindexed} record${reindexed === 1 ? '' : 's'}`),
                    makeLine(`Repaired: ${repaired} record${repaired === 1 ? '' : 's'}`),
                    makeLine(`Hash check: ${reindexed} package${reindexed === 1 ? '' : 's'} checked.`, 'muted'),
                    hashUpdated ? makeLine(`${hashUpdated} internal package${hashUpdated === 1 ? '' : 's'} updated; the new hash is registered.`, 'success') : makeSpacer(),
                    externalUpdated ? makeLine(`${externalUpdated} external package${externalUpdated === 1 ? '' : 's'} updated after antivirus scan and approval; the new hash is registered.`, 'success') : makeSpacer(),
                    reconciled ? makeLine(`Reconciled installed-package index: ${reconciled} consistency issue repaired.`, 'accent') : makeSpacer(),
                    updateAvailable ? makeLine(`${updateAvailable} package update${updateAvailable === 1 ? '' : 's'} remain pending approval or could not be committed; the current package stays active.`, 'muted') : makeSpacer(),
                    ...(Array.isArray(hashReport?.results) ? hashReport.results.filter(item => item?.status === 'update-pending').map(item => makeLine(`Update ${String(item.key || 'package')}: ${String(item.code || 'PACKAGE_UPDATE_PENDING')}${item.error ? ` — ${String(item.error).slice(0, 180)}` : ''}`, 'danger')) : []),
                    hashUnavailable ? makeLine(`${hashUnavailable} package hash check${hashUnavailable === 1 ? '' : 's'} unavailable.`, 'muted') : makeSpacer(),
                    skippedCorrupted
                        ? makeLine(`Skipped: ${skippedCorrupted} corrupted package${skippedCorrupted === 1 ? '' : 's'}`, 'danger')
                        : makeSpacer(),
                    makeLine('Reading package lists... Done'),
                    makeLine(`Last update: ${now.toLocaleString()}`, 'dim')
                ];
            };
            if (!args.length) {
                return [
                    makeLine(`Usage: ${toolKey} <update|install|reinstall|remove|list|inspect|policy|search> [target]`, 'danger'),
                    makeLine(`Use ${toolKey} update to refresh package lists.`, 'muted')
                ];
            }
            const sub = String(args[0] || '').toLowerCase();
            const target = args.slice(1).join(' ').trim();
            switch (sub) {
                case 'update': {
                    return runUpdateCommand();
                }
                case 'install': {
                    const installArgs = args.slice(1);
                    const installTarget = installArgs.join(' ').trim();
                    if (!installTarget) {
                        return [
                            makeLine(`${toolKey} install: missing package name or URL`, 'danger')
                        ];
                    }
                    try {
                        normalizeInstallSource(installTarget);
                    }
                    catch (error) {
                        return packageFailLines(toolKey, getRemotePackageDisplayName(installTarget), 'source', error, {
                            sourceType: 'invalid',
                            installMode: 'invalid',
                            transport: 'none'
                        });
                    }
                    return installPackage(installTarget, {
                        toolKey
                    }, ctx);
                }
                case 'reinstall': {
                    if (target) {
                        const packageApi = services.package || {};
                        if (typeof packageApi.reinstallPackage !== 'function') return [makeLine(`${toolKey} reinstall: targeted package rebuild is not available for ${target}`, 'danger')];
                        return packageApi.reinstallPackage(target, ctx);
                    }
                    return reinstallPackages(ctx);
                }
                case 'remove': {
                    if (!target) return [makeLine(`${toolKey} remove: missing package name`, 'danger')];
                    if (args.length > 2) return [makeLine(`${toolKey} remove: remove one package at a time`, 'danger')];
                    if (typeof packageApi.removePackage !== 'function') return [makeLine(`${toolKey} remove: package removal is not available`, 'danger')];
                    return packageApi.removePackage(target, ctx);
                }
                case 'list': {
                    const inventory = typeof packageApi.getPackageInventory === 'function'
                        ? packageApi.getPackageInventory()
                        : (services.package?.registry?.() || []);
                    if (!inventory.length)
                        return [makeLine('No package registry entries.', 'muted')];
                    return inventory.map(pkg => {
                        const status = pkg.status || 'unknown';
                        const cls = ['enabled', 'active'].includes(status) ? 'accent' : ['quarantined', 'corrupted', 'hash-changed'].includes(status) ? 'danger' : 'output';
                        return makeLine(`${pkg.packageName || pkg.key}  [${pkg.internal ? 'internal' : 'external'}|${status}]  execution=${pkg.execution || 'direct'}  JS-security=${Number.isFinite(Number(pkg.averageJavaScriptSecurity)) ? `${Number(pkg.averageJavaScriptSecurity)}/100` : 'n/a'}  hash=${pkg.hashStatus || 'unknown'}  ${pkg.version || pkg.manifest?.version || 'unknown'}`, cls);
                    });
                }
                case 'inspect': {
                    if (!target)
                        return [makeLine(`${toolKey} inspect: missing package name`, 'danger')];
                    const packageApi = services.package || {};
                    const status = typeof packageApi.getPackageStatus === 'function' ? packageApi.getPackageStatus(target) : null;
                    if (!status)
                        return [makeLine(`No record for ${target}`, 'danger')];
                    const lines = [
                        makeLine(`Package: ${status.packageName}`, 'accent'),
                        makeLine(`Type: ${status.internal ? 'Internal' : 'External'}`),
                        makeLine(`Version: ${status.version || 'unknown'}`),
                        makeLine(`Status: ${status.status || 'unknown'}`, ['enabled', 'active'].includes(status.status) ? 'accent' : ['quarantined', 'corrupted', 'hash-changed'].includes(status.status) ? 'danger' : 'output'),
                        makeLine(`Enabled: ${status.enabled ? 'yes' : 'no'}`),
                        makeLine(`Execution: ${status.execution || 'direct'}`),
                        makeLine('System API access: direct MUNITOS and browser APIs'),
                        makeLine(`Trusted: ${status.trusted ? 'yes' : 'no'}`),
                        makeLine(`Quarantined: ${status.quarantined ? 'yes' : 'no'}`),
                        makeLine(`Hash: ${status.hashCurrent ? status.hashCurrent : 'none'} (${status.hashStatus || 'unknown'})`, 'dim'),
                        makeLine(`Trusted Hash: ${status.hashTrusted || 'none'}`, 'dim'),
                        makeLine(`Approval: ${status.approvalRequired ? (status.approved ? 'approved' : 'required') : 'not-required'}`),
                        makeLine(`Update: ${status.update ? 'yes' : 'no'}`),
                        makeLine('Install Mode: direct', 'dim'),
                        makeLine(`Source Type: ${status.sourceKind || 'unknown'}`, 'dim'),
                        makeLine(`Transport: ${status.transport || 'unknown'}`, 'dim'),
                        makeLine(`Resolved: ${status.resolved || '(none)'}`, 'dim')
                    ];
                    if (!status.internal) {
                        lines.push(makeLine(`Antivirus: ${status.antivirus?.status || 'unknown'} | risk ${status.antivirus?.riskPercentage ?? 'n/a'}%`, 'info'));
                        lines.push(makeLine(`Average JavaScript security: ${Number.isFinite(Number(status.averageJavaScriptSecurity)) ? `${Number(status.averageJavaScriptSecurity)}/100` : 'not available'}`, 'info'));
                    }
                    return lines;
                }
                case 'policy':
                    return [
                        makeLine('Package execution policy:', 'accent'),
                        makeLine('Core/system commands have the highest execution priority.'),
                        makeLine('Packages execute directly in the MUNITOS page and can use normal browser and MUNITOS APIs.'),
                        makeLine('A package must pass manifest/structure validation and antivirus scanning before installation.'),
                        makeLine('Internal package entry files and external HTTPS source URLs must end in .mjs.'),
                        makeLine('Every new install and code update requires explicit user approval; changed hashes are committed only after a successful update.'),
                        makeLine('Failed updates keep the previous active package. Only invalid or dangerous package code is quarantined.')
                    ];
                case 'search': {
                    const query = target.toLowerCase();
                    const catalogApi = packageApi.catalog || packageApi.getInternalPackageCatalog;
                    if (typeof catalogApi !== 'function') return [makeLine(`${toolKey} search: package catalogue is unavailable`, 'danger')];
                    let catalog;
                    try { catalog = await catalogApi(); }
                    catch (error) { return [makeLine(`${toolKey} search: ${String(error?.message || 'PACKAGE_INDEX_UNAVAILABLE')}`, 'danger')]; }
                    const entries = Array.isArray(catalog?.packages) ? catalog.packages : [];
                    const matches = entries.filter(pkg => !query || [pkg.name, pkg.description, pkg.help, pkg.usage].some(value => String(value || '').toLowerCase().includes(query)));
                    const lines = [makeLine(`${toolKey}: ${matches.length} package${matches.length === 1 ? '' : 's'} found${query ? ` for \"${target}\"` : ''}.`, 'accent')];
                    for (const pkg of matches) {
                        lines.push(makeLine(`${pkg.name}  ${pkg.version}  ${pkg.entryPoint || `${pkg.name}.mjs`}`, 'output'));
                        if (pkg.description) lines.push(makeLine(`  ${pkg.description}`, 'muted'));
                    }
                    if (!matches.length) lines.push(makeLine('No matching internal packages.', 'muted'));
                    if (catalog?.missing?.length) lines.push(makeLine(`Unavailable sources: ${catalog.missing.join(', ')}`, 'muted'));
                    return lines;
                }
                default:
                    return [
                        makeLine(`${toolKey}: unknown subcommand ${sub}`, 'danger')
                    ];
            }
        };
        registerCommand('pkg', {
            description: 'Package console.',
            usage: 'pkg <update|install|reinstall|remove|list|inspect|policy|search> [target]',
            aliases: ['apt'],
            root: ['update', 'install', 'reinstall', 'remove'],
            run: makePackageCommandRunner('pkg')
        });
        const R = (name, usage, description, run, aliases = []) => registerCommand(name, { description, usage, run, aliases });
        const authLine = (text, cls = 'output') => makeLine(text, cls);
        R('sudo', 'sudo <command> [args...]', 'Run a command with temporary managed root privileges.', async ({ args, ctx }) => {
            if (!session.session.authenticated)
                return [authLine('sudo: you are not logged in.', 'danger')];
            if (!args.length)
                return [authLine('sudo: a command is required', 'danger')];
            const user = currentUser();
            if (!canSudo(user))
                return [authLine(`sudo: ${currentUserLabel()} cannot acquire root privileges.`, 'danger')];
            const run = () => runAsRoot(() => core.commands.run(args.join(' '), ctx));
            if (currentUser() === 'root')
                return run();
            if (!passwordConfigured(user))
                return [authLine(`sudo: no password verifier is configured for ${currentUserLabel()}.`, 'danger')];
            beginPasswordFlow({ title: `[sudo] password for ${user}:`, username: user, ctx, onSuccess: async () => run() });
            return [];
        });
        R('su', 'su [Administrator|User] [-|-l|--login]', 'Switch to an account managed by Core. Defaults to Administrator.', ({ args, ctx }) => {
            if (!session.session.authenticated)
                return [authLine('su: you are not logged in.', 'danger')];
            let loginShell = false;
            const values = args.filter(arg => {
                if (arg === '-' || arg === '-l' || arg === '--login') {
                    loginShell = true;
                    return false;
                }
                return true;
            });
            if (values.length > 1)
                return [authLine('Usage: su [Administrator|User] [-|-l|--login]', 'danger')];
            const requested = values[0] || 'Administrator';
            const target = resolveIdentityName(requested);
            if (!target || !session.users.has(target))
                return [authLine(`su: account '${requested}' does not exist. Use Administrator or User.`, 'danger')];
            if (target === currentUser())
                return [authLine(`su: already running as ${currentUserLabel()}.`, 'muted')];
            const complete = () => {
                if (!switchUser(target, { resetHome: loginShell, loginShell }))
                    return [authLine(`su: unable to switch to ${target}.`, 'danger')];
                return [authLine(`Switched to ${getIdentityLabel(target)}.`, 'accent')];
            };
            if (currentUser() === 'root' || !passwordConfigured(target))
                return complete();
            beginPasswordFlow({ title: `Password for ${getIdentityLabel(target)}:`, username: target, ctx, onSuccess: async () => complete() });
            return [];
        });
        R('login', 'login [user]', 'Authenticate a managed user and create the one active login session.', ({ args, ctx }) => {
            if (session.session.authenticated)
                return [authLine(`login: already logged in as ${currentUser()}. Logout first.`, 'muted')];
            const requested = String(args[0] || 'User').trim();
            const target = resolveIdentityName(requested);
            if (!target || !session.users.has(target))
                return [authLine(`login: ${requested}: account not found`, 'danger')];
            const complete = () => {
                if (session.session.authenticated)
                    return [authLine(`login: a session is already active for ${currentUser()}.`, 'danger')];
                if (!loginAs(target, { resetHome: true }))
                    return [authLine(`login: ${target}: unable to create session`, 'danger')];
                session.sessions.set(session.session.tty, { tty: session.session.tty, username: session.session.loginUsername || target, loginAt: session.session.loginAt, pid: 2000, idle: 0, host: 'managed' });
                return [authLine(`Last login: ${new Date(session.session.loginAt).toString()}`, 'muted'), authLine(`Welcome to MUNITOS, ${session.users.get(target)?.displayName || target}.`, 'accent')];
            };
            if (!passwordConfigured(target))
                return complete();
            beginPasswordFlow({ title: `MUNITOS login: ${target}`, username: target, ctx, onSuccess: async () => complete() });
            return [];
        }, ['signin', 'auth']);
        R('logout', 'logout', 'Terminate the current managed login session.', () => {
            if (!session.session.authenticated)
                return [authLine('logout: no active login session.', 'muted')];
            const previous = currentUser();
            logoutSession();
            return [authLine(`logout: ${previous}`, 'accent'), authLine('Session terminated. Use "login [USERNAME]" to authenticate.', 'muted')];
        }, ['signout', 'logoff']);
        const beginPasswordSetup = (target, ctx, options = {}) => {
            let phase = 'new';
            let candidate = '';
            let attempts = 0;
            let finalized = false;
            const operation = ctx?.operation || null;
            const flow = {
                step: 'password',
                _operationId: operation?.id || null,
                next: async input => {
                    if (finalized) return [];
                    if (phase === 'new') {
                        const validation = validateNewPassword(input);
                        if (!validation.valid) {
                            attempts++;
                            if (attempts >= 3) {
                                finalized = true;
                                clearActiveFlow();
                                if (operation) { operation.flowSession = null; operation.setStatus('RUNNING'); }
                                return [authLine(`passwd: ${validation.reason}`, 'danger'), authLine('Password change cancelled after three invalid attempts.', 'muted')];
                            }
                            return [authLine(`passwd: ${validation.reason}`, 'danger'), authLine('New password:', 'muted')];
                        }
                        candidate = String(input).normalize('NFC');
                        phase = 'confirm';
                        return [authLine('Retype new password:', 'muted')];
                    }
                    const confirmation = String(input ?? '').normalize('NFC');
                    if (candidate !== confirmation) {
                        candidate = '';
                        phase = 'new';
                        attempts++;
                        if (attempts >= 3) {
                            finalized = true;
                            clearActiveFlow();
                            if (operation) { operation.flowSession = null; operation.setStatus('RUNNING'); }
                            return [authLine('passwd: passwords did not match; password change cancelled.', 'danger')];
                        }
                        return [authLine('passwd: passwords do not match.', 'danger'), authLine('New password:', 'muted')];
                    }
                    try {
                        await setAccountPassword(target, confirmation);
                        candidate = '';
                        finalized = true;
                        clearActiveFlow();
                        if (operation) { operation.flowSession = null; operation.setStatus('RUNNING'); }
                        return [authLine(`passwd: password updated successfully for ${getIdentityLabel(target)}.`, 'accent')];
                    }
                    catch (error) {
                        candidate = '';
                        finalized = true;
                        clearActiveFlow();
                        if (operation) { operation.flowSession = null; operation.setStatus('RUNNING'); }
                        const message = error?.code === 'MUNITOS_PASSWORD_CRYPTO_UNAVAILABLE'
                            ? 'secure password hashing requires a browser secure context (HTTPS or localhost).'
                            : error?.code === 'AUTHORIZATION_DENIED'
                                ? 'only the account owner or a directly authenticated Administrator can change this password.'
                                : error?.code === 'MUNITOS_PASSWORD_POLICY_REJECTED'
                                    ? String(error.message || 'password policy rejected the value.')
                                    : 'unable to update the protected password database.';
                        return [authLine(`passwd: ${message}`, 'danger')];
                    }
                },
                cancel: async () => {
                    candidate = '';
                    finalized = true;
                    clearActiveFlow();
                    if (operation) { operation.flowSession = null; operation.setStatus('RUNNING'); }
                    return [authLine('passwd: password change cancelled.', 'muted')];
                },
                resume: () => [authLine(phase === 'confirm' ? 'Retype new password:' : 'New password:', 'muted')],
                status: () => ({ active: !finalized, finalized, step: finalized ? 'idle' : 'password', inputType: finalized ? 'text' : 'password' })
            };
            if (operation) {
                operation.flowSession = flow;
                operation.setStatus('WAITING');
                setActiveFlow(flow, operation);
            }
            else setActiveFlow(flow, null);
            const prefix = options.adminReset === true ? `Set a new password for ${getIdentityLabel(target)}.` : 'Choose a new password.';
            return [authLine(prefix, 'muted'), authLine('New password:', 'muted')];
        };
        R('passwd', 'passwd [USER]', 'Change the current account password or reset another account password as Administrator.', ({ args, ctx }) => {
            if (!session.session.authenticated)
                return [authLine('passwd: you must be logged in to change a password.', 'danger')];
            if (args.length > 1)
                return [authLine('Usage: passwd [USER]', 'danger')];
            const requested = args[0] ? resolveIdentityName(args[0]) : currentUser();
            if (!requested || !session.users.has(requested))
                return [authLine(`passwd: account '${args[0] || ''}' does not exist.`, 'danger')];
            const actor = currentUser();
            if (requested !== actor && (actor !== 'root' || session.session.loginUsername !== 'root'))
                return [authLine('passwd: only a directly authenticated Administrator session can reset another account password.', 'danger')];
            if (requested !== actor)
                return beginPasswordSetup(requested, ctx, { adminReset: true });
            beginPasswordFlow({
                title: `Current password for ${getIdentityLabel(requested)}:`,
                username: requested,
                ctx,
                onSuccess: async () => beginPasswordSetup(requested, ctx)
            });
            return [];
        }, ['password', 'chpass']);
        R('exit', 'exit', 'Return to the default User account without ending the login session.', () => {
            if (!session.session.authenticated)
                return [authLine('You are not logged in.', 'danger'), authLine('Use "login [Administrator|User]" to start a managed session.', 'muted')];
            if (currentUser() === 'munitos')
                return [authLine('Already running as User.', 'muted')];
            if (!enterUser({ resetHome: true }))
                return [authLine('exit: unable to return to the User account.', 'danger')];
            return [authLine('Returned to User. Login session remains active.', 'accent')];
        });
    };
    const VERSION = FILE_VERSION;
    const optimizer = () => services.runtimeDiagnostics || null;
    const add = (result, text, cls = 'output') => result.addLine(String(text), cls);
    const booleanLabel = value => value ? 'yes' : 'no';
    const workerControl = globalThis[Symbol.for('MUNITOS.worker.internal')];
    const workerStatus = () => globalThis.MUNITOSWorkerAPI?.status?.() || { status: 'unsupported', supported: false, workers: 0, busy: 0, queued: 0, completed: 0, failures: 0, attempts: [] };
    const reportStatus = result => {
        const snap = optimizer()?.snapshot?.() || {};
        const metrics = snap.metrics || {};
        const worker = snap.worker || workerStatus();
        const windowingEngine = snap.contentWindowing || optimizer()?.windowingEngine?.status?.() || {};
        const render = snap.render || optimizer()?.render?.status?.() || {};
        const cache = snap.cache || optimizer()?.cache?.status?.() || {};
        const resources = snap.resources || optimizer()?.resources?.status?.() || {};
        const profiler = snap.profiler || {};
        add(result, `MUNITOS ${VERSION} runtime status`, 'accent');
        add(result, `Phase: ${snap.phase || 'starting'}`);
        add(result, `Profile: ${snap.profile || 'unknown'}; responsiveness ${metrics.responsiveness || 'unknown'}; score ${metrics.score ?? 'n/a'}`);
        add(result, `Frame rate: ${metrics.fps ?? 'n/a'} FPS; frame time ${Number.isFinite(metrics.frameTime) ? `${metrics.frameTime.toFixed(2)} ms` : 'n/a'}`);
        add(result, `Long tasks: ${metrics.longTasks ?? 0}; total ${Math.round(metrics.longTaskTotal || 0)} ms; event latency ${metrics.interactionLatency ?? 'n/a'} ms`);
        add(result, `Profiler: ${booleanLabel(profiler.running)}; Long Task observer ${booleanLabel(profiler.longTaskObserver)}; Event Timing ${booleanLabel(profiler.eventTimingObserver)}`);
        add(result, `Rendering: ${render.optimized ?? 0} optimized blocks; enabled ${booleanLabel(render.enabled)}`);
        add(result, `Transcript windowing: ${booleanLabel(windowingEngine.enabled)} (${windowingEngine.mode || 'auto'}); ${windowingEngine.mounted ?? 0}/${windowingEngine.items ?? 0} mounted; ${windowingEngine.detached ?? 0} detached`);
        add(result, `Workers: ${worker.status}; ${worker.workers ?? 0} active; ${worker.recovering ?? 0} recovering; ${worker.busy ?? 0} busy; ${worker.queued ?? 0} queued; ${worker.completed ?? worker.tasks ?? 0} tasks; ${worker.failures ?? 0} failures`);
        add(result, `Worker strategy: ${worker.strategy || 'none'}; restarts ${worker.totalRestarts ?? worker.restarts ?? 0}`);
        add(result, `Cache: ${cache.entries ?? 0}/${cache.limit ?? 0} entries; ${cache.bytes ?? 0} bytes; hit rate ${cache.hitRate ?? 0}%`);
        add(result, `Resources: target ${resources.targetWorkers ?? 0}; active ${resources.activeWorkers ?? 0}; pressure ${resources.pressure || 'unknown'}`);
        add(result, `Network hints: ${snap.network?.preconnects ?? 0}; origins ${snap.network?.origins ?? 0}`);
        add(result, 'Run `munitos help` for available runtime commands.', 'muted');
        return result;
    };
    const reportBoot = async result => {
        const boot = await Promise.resolve(optimizer()?.bootSnapshot?.() || {});
        const actions = Array.isArray(boot.actions) ? boot.actions.slice(-32) : [];
        add(result, `MUNITOS ${VERSION} Boot Trace`, 'accent');
        add(result, `Phase: ${boot.phase || 'unknown'} | Started: ${boot.startedAt ? new Date(boot.startedAt).toISOString() : 'unknown'} | Ready: ${boot.readyAt ? new Date(boot.readyAt).toISOString() : 'unknown'}`);
        const cleanup = boot.cleanup || {};
        add(result, `Cleanup: LS=${cleanup.localStorage ?? 0} Cookies=${cleanup.cookies ?? 0} Cache=${cleanup.caches ?? 0} IDB=${cleanup.indexedDB ?? 0} SW=${cleanup.serviceWorkers ?? 0}`);
        if (!actions.length) add(result, 'Boot actions: none recorded.', 'muted');
        else for (const item of actions) add(result, `${new Date(item.at).toISOString()}  ${item.phase}${item.detail ? ` — ${item.detail}` : ''}`, 'muted');
        return result;
    };
    const runtimeDetail = value => String(value ?? 'Unknown').replace(/browser/gi, 'runtime').replace(/not exposed/gi, 'Unknown').replace(/unavailable/gi, 'Unknown');
    const reportProbe = async result => {
        const scan = await optimizer()?.scan?.();
        const workerProbe = await workerControl?.probe?.();
        const snapshot = optimizer()?.snapshot?.() || {};
        const caps = snapshot.capabilities || {};
        const summary = Object.values(caps).reduce((acc, item) => { acc.total++; if (['supported', 'controlled', 'available', 'enabled'].includes(item?.state)) acc.supported++; return acc; }, { total: 0, supported: 0 });
        add(result, `MUNITOS Managed Runtime ${VERSION} — Diagnostics`, 'accent');
        add(result, `Phase: ${snapshot.phase || 'unknown'} | Score: ${snapshot.metrics?.score ?? 'n/a'} | Profile: ${snapshot.profile || 'unknown'}`);
        add(result, `Capabilities: ${summary.supported}/${summary.total} supported`);
        add(result, `Worker strategy: ${workerProbe?.strategy || 'none'} | probe: ${runtimeDetail(workerProbe?.reason || 'not-run')}`, workerProbe?.ok ? 'accent' : 'muted');
        for (const attempt of workerProbe?.strategies || []) add(result, `${attempt.strategy}: ${runtimeDetail(attempt.error || attempt.state || 'ready')}`, 'muted');
        for (const [key, item] of Object.entries(caps).sort((a, b) => a[0].localeCompare(b[0]))) add(result, `${key.padEnd(24)} ${item?.state || 'unknown'}${item?.detail ? ` — ${runtimeDetail(item.detail)}` : ''}`, item?.state === 'supported' ? 'output' : 'muted');
        add(result, `Cores: ${navigator.hardwareConcurrency ?? 'n/a'} | Memory: ${navigator.deviceMemory ?? 'n/a'} GB`, 'muted');
        return result;
    };
    const reportCapabilities = result => {
        const caps = optimizer()?.capabilities?.() || {};
        add(result, 'MUNITOS Capability Matrix', 'accent');
        for (const [key, item] of Object.entries(caps).sort((a, b) => a[0].localeCompare(b[0]))) add(result, `${key.padEnd(26)} ${item?.state || 'unknown'}${item?.detail ? ` — ${runtimeDetail(item.detail)}` : ''}`, item?.state === 'supported' ? 'output' : 'muted');
        add(result, `${Object.keys(caps).length} capability checks`, 'accent');
        return result;
    };
    const reportExperimental = result => {
        const items = optimizer()?.experimental?.() || {};
        add(result, 'Managed Runtime Experimental Feature Matrix', 'accent');
        for (const [key, item] of Object.entries(items)) add(result, `${item.title || key}: ${item.state || 'unknown'} — ${runtimeDetail(item.detail || '')}`, 'muted');
        add(result, 'Runtime feature flags are reported from the active environment.', 'muted');
        return result;
    };
    const reportGpu = result => {
        const gpu = optimizer()?.snapshot?.()?.gpu || {};
        const webgl = gpu.webgl || {};
        const webgpu = gpu.webgpu || {};
        add(result, 'GPU Capability Report', 'accent');
        add(result, `WebGL: ${booleanLabel(webgl.supported)} | WebGL2: ${booleanLabel(webgl.webgl2)} | Vendor: ${webgl.vendor || 'n/a'} | Renderer: ${webgl.renderer || 'n/a'}`);
        add(result, `WebGPU: ${webgpu.state || 'unknown'} | ${runtimeDetail(webgpu.detail || 'Unknown')}`);
        if (webgpu.features?.length) add(result, `WebGPU features: ${webgpu.features.join(', ')}`, 'muted');
        if (webgpu.limits) add(result, `Limits: ${JSON.stringify(webgpu.limits)}`, 'muted');
        return result;
    };
    const reportMemory = result => {
        const snap = optimizer()?.snapshot?.() || {};
        const memory = snap.metrics?.memory;
        add(result, 'Memory Telemetry', 'accent');
        add(result, `Device memory estimate: ${navigator.deviceMemory ?? 'Unknown'} GB | Heap pressure: ${snap.metrics?.heapPressure || 'unknown'}`);
        add(result, `JS heap: ${memory ? `${(memory.used / 1048576).toFixed(1)} / ${(memory.limit / 1048576).toFixed(1)} MiB (${(memory.ratio * 100).toFixed(1)}%)` : 'Unknown'}`);
        add(result, `DOM nodes: ${snap.metrics?.domNodes ?? 'Unknown'} | request blocks: ${snap.metrics?.requestBlocks ?? 'Unknown'} | transcript entries: ${snap.contentWindowing?.items ?? 'Unknown'}`);
        add(result, `Resource memory budget: ${snap.resources?.memoryBudget ?? 'unknown'} GB`, 'muted');
        return result;
    };
    const reportScheduler = result => {
        const caps = optimizer()?.capabilities?.() || {};
        add(result, 'Scheduler Engine', 'accent');
        add(result, `scheduler.yield: ${caps.schedulerYield?.state || 'unknown'} | scheduler.postTask: ${caps.schedulerPostTask?.state || 'unknown'}`);
        add(result, `requestIdleCallback: ${caps.idleCallback?.state || 'unknown'} | requestAnimationFrame: ${booleanLabel(typeof requestAnimationFrame === 'function')}`);
        add(result, `Active worker allocation: ${workerStatus().workers ?? 0}`);
        add(result, 'Fallback chain: postTask → requestIdleCallback → requestAnimationFrame → setTimeout.', 'muted');
        return result;
    };
    const reportNetwork = result => {
        const info = optimizer()?.network?.scan?.() || {};
        add(result, 'Network Optimizer', 'accent');
        add(result, `Enabled: ${booleanLabel(optimizer()?.snapshot?.()?.network?.enabled)} | origins: ${info.origins ?? 0} | hints: ${info.preconnects ?? 0}`);
        add(result, `Connection: ${info.connection?.effectiveType || 'unknown'} | downlink: ${info.connection?.downlink ?? 'n/a'} Mbps | RTT: ${info.connection?.rtt ?? 'n/a'} ms | save-data: ${booleanLabel(info.connection?.saveData)}`);
        return result;
    };
    const reportResources = async result => {
        const info = optimizer()?.resources?.rebalance?.() || {};
        await workerControl?.resize?.(info.targetWorkers || 1);
        add(result, 'Adaptive Resource Governor', 'accent');
        add(result, `Logical cores: ${info.cores ?? 'n/a'} | safe target: ${info.targetWorkers ?? 0} | active: ${workerStatus().workers ?? 0}`);
        add(result, `Pressure: ${info.pressure || 'unknown'} | device memory: ${info.memoryGB ?? 'unknown'} GB`);
        return result;
    };
    const reportIsolation = result => {
        const info = optimizer()?.isolation?.() || {};
        add(result, 'Managed Runtime Isolation', 'accent');
        add(result, `Secure context: ${booleanLabel(info.secureContext)} | cross-origin isolated: ${booleanLabel(info.crossOriginIsolated)}`);
        add(result, `SharedArrayBuffer exposed: ${booleanLabel(info.sharedArrayBuffer)} | Service Worker API: ${booleanLabel(info.serviceWorker)}`);
        add(result, 'Managed execution remains within the active session and storage policy.', 'muted');
        return result;
    };
    const reportCache = (args, result) => {
        const cache = optimizer()?.cache;
        const action = String(args[0] || '').toLowerCase();
        const statusBefore = cache?.status?.() || {};
        if (!Number.isFinite(statusBefore.entries) || !Number.isFinite(statusBefore.limit))
            return result.failure('munitos cache: the UI TTL/LRU cache is not attached to this session.');
        if (action === 'clear') {
            if (cache.clear?.() !== true) return result.failure('munitos cache clear: the cache could not be cleared.');
            add(result, 'Runtime cache cleared.', 'accent');
        } else if (action === 'sweep') {
            const swept = cache.sweep?.();
            if (!swept || !Number.isFinite(swept.entries)) return result.failure('munitos cache sweep: the cache sweep did not return a valid status.');
            add(result, 'Expired cache entries swept.', 'accent');
        } else if (action && action !== 'status') return result.failure('Usage: munitos cache [status|clear|sweep]');
        const status = cache.status();
        add(result, 'MUNITOS TTL/LRU Cache', 'accent');
        add(result, `Entries: ${status.entries}/${status.limit} | bytes: ${status.bytes}`);
        add(result, `Hits: ${status.hits} | misses: ${status.misses} | hit rate: ${status.hitRate}%`);
        return result;
    };
    const reportWorker = async (args, result) => {
        const action = String(args[0] || 'status').toLowerCase();
        const worker = globalThis.MUNITOSWorkerAPI;
        const controller = workerControl;
        if (!worker || !controller) return result.failure('MUNITOSWorkerAPI is unavailable.');
        if (action === 'start') {
            const ok = await controller.ensure();
            const status = worker.status();
            add(result, `Worker pool ${ok ? 'started' : 'unavailable'}. Strategy: ${status.strategy || 'none'}; workers: ${status.workers ?? 0}.`, ok ? 'accent' : 'danger');
            if (!ok) for (const attempt of status.attempts || []) add(result, `${attempt.strategy}: ${attempt.error || attempt.state}`, 'muted');
            return result;
        }
        if (action === 'stop') {
            controller.stop();
            add(result, 'Worker pool stopped.', 'accent');
            return result;
        }
        if (action === 'benchmark') {
            try {
                const report = await controller.benchmark();
                add(result, `Worker benchmark: ${report.workers} worker(s) | aggregate ${report.aggregateOpsPerSecond} ops/s`, 'accent');
                for (const [index, item] of report.jobs.entries()) add(result, `Worker ${index + 1}: ${item.iterations} iterations in ${item.elapsed.toFixed(2)} ms (${item.opsPerSecond} ops/s)`, 'output');
            } catch (error) { result.failure('Worker benchmark failed.').addError(error?.message || error, 'Worker benchmark failure.'); }
            return result;
        }
        if (action === 'run') {
            const task = String(args[1] || '').trim();
            if (!task) return result.failure('Usage: munitos worker run <task> [JSON payload]');
            const raw = args.slice(2).join(' ').trim();
            let payload = {};
            if (raw) { try { payload = JSON.parse(raw); } catch { payload = raw; } }
            try {
                const value = await worker.run(task, payload, { timeout: 30000 });
                add(result, JSON.stringify(value), 'accent');
            } catch (error) { result.failure(`Worker task ${task} failed.`).addError(error?.message || error, 'Worker task failure.'); }
            return result;
        }
        if (action !== 'status') return result.failure('Usage: munitos worker [start|stop|status|benchmark|run]');
        const status = worker.status();
        add(result, 'MUNITOS Worker Pool', 'accent');
        add(result, `Status: ${status.status} | supported: ${booleanLabel(status.supported)} | strategy: ${status.strategy || 'none'}`);
        add(result, `Workers: ${status.workers ?? 0} | recovering: ${status.recovering ?? 0} | busy: ${status.busy ?? 0} | queued: ${status.queued ?? 0} | pending: ${status.pending ?? 0} | pending bytes: ${status.pendingBytes ?? 0}/${status.pendingBytesLimit ?? 0}`);
        add(result, `Tasks: ${status.completed ?? 0} | failures: ${status.failures ?? 0} | cancelled: ${status.cancelled ?? 0} | restarts: ${status.totalRestarts ?? status.restarts ?? 0} | created: ${status.createdTotal ?? 0} | rejected: ${status.rejectedTotal ?? 0}`);
        const cache = status.cache || {};
        add(result, `Result cache: ${cache.entries ?? 0}/${cache.limitEntries ?? 0} entries | ${cache.bytes ?? 0}/${cache.limitBytes ?? 0} bytes | hits ${cache.hits ?? 0} | misses ${cache.misses ?? 0} | evictions ${cache.evictions ?? 0} | hit rate ${cache.hitRate ?? 0}%`);
        add(result, `Workload flags: ${Object.entries(controller.workloads?.() || {}).map(([name, item]) => `${name}:${item.priority}`).join(' | ') || 'unavailable'}`, 'muted');
        for (const attempt of status.attempts || []) add(result, `${attempt.strategy}: ${runtimeDetail(attempt.error || attempt.state || 'ready')}`, 'muted');
        return result;
    };
    const runSelftest = async result => {
        const checks = [];
        const check = (name, ok, detail = '') => checks.push({ name, status: ok ? 'PASS' : 'FAIL', detail });
        const skip = (name, reason) => checks.push({ name, status: 'SKIP', detail: reason });
        const snap = optimizer()?.snapshot?.() || {};
        const uiRuntimeAvailable = typeof snap.version === 'string' && snap.version.length > 0;
        if (uiRuntimeAvailable) {
            check('version', snap.version === VERSION, snap.version);
            check('optimizer-boot', snap.phase === 'ready', snap.phase || 'unknown');
            check('capability-scanner', Object.keys(snap.capabilities || {}).length >= 20, `${Object.keys(snap.capabilities || {}).length} checks`);
            check('runtime-profiler', Boolean(snap.profiler?.running), 'requestAnimationFrame sampler');
            check('render-optimizer', Boolean(snap.render?.enabled), snap.render?.mode || 'disabled');
            check('transcript-windowingEngine', Boolean(snap.contentWindowing?.enabled), snap.contentWindowing?.mode || 'disabled');
            check('network-optimizer', Boolean(snap.network?.enabled), `${snap.network?.preconnects ?? 0} hints`);
            const cacheStatus = optimizer()?.cache?.status?.() || {};
            check('ttl-lru-cache', Number.isFinite(cacheStatus.entries) && Number.isFinite(cacheStatus.limit), 'cache API and numeric status');
            const resourceStatus = snap.resources || {};
            check('resource-governor', Number.isFinite(resourceStatus.targetWorkers) && Number.isFinite(resourceStatus.activeWorkers), 'adaptive worker budget');
        } else {
            const reason = 'UI optimizer diagnostics are not attached in this runtime context.';
            for (const name of ['version', 'optimizer-boot', 'capability-scanner', 'runtime-profiler', 'render-optimizer', 'transcript-windowingEngine', 'network-optimizer', 'ttl-lru-cache', 'resource-governor']) skip(name, reason);
        }
        const worker = workerStatus();
        if (!worker.supported) skip('worker-pool', 'No managed worker pool is active in this runtime configuration.');
        else {
            try { const reply = await globalThis.MUNITOSWorkerAPI.run('sum', { values: [19, 23] }, { timeout: 8000 }); check('worker-sum', reply?.total === 42, JSON.stringify(reply)); }
            catch (error) { check('worker-sum', false, error?.message || 'worker request failed'); }
        }
        check('central-package-api', typeof services.package?.ensureLoaded === 'function', 'shared direct package runtime bridge');
        check('fs-service', Boolean(filesystem?.stats?.()), 'managed filesystem service');
        const pass = checks.filter(item => item.status === 'PASS').length;
        const fail = checks.filter(item => item.status === 'FAIL').length;
        const skipped = checks.filter(item => item.status === 'SKIP').length;
        for (const item of checks) add(result, `${item.status} ${item.name}${item.detail ? ` — ${item.detail}` : ''}`, item.status === 'PASS' ? 'output' : item.status === 'FAIL' ? 'danger' : 'muted');
        add(result, `Self-test: ${pass} passed, ${fail} failed, ${skipped} skipped.`, fail ? 'danger' : 'accent');
        if (fail) result.failure(`munitos selftest: ${fail} check(s) failed.`);
        return result;
    };
    const help = result => {
        add(result, `MUNITOS ${VERSION} runtime command`, 'accent');
        add(result, 'munitos status | profile | boot | probe | scan | capabilities | experimental | gpu | memory | scheduler | network | resources | isolation | cache');
        add(result, 'munitos worker start|stop|status|benchmark|run <task> [JSON]');
        add(result, 'munitos optimize | tune | benchmark | clean | selftest | version');
        add(result, 'Package commands are managed with pkg install, update, inspect and list.');
        add(result, 'Alias: lkernel', 'muted');
        return result;
    };
    cD['munitos'] = {
        d: 'Inspect, tune, and manage the MUNITOS runtime.',
        u: 'munitos <subcommand>',
        a: ['lkernel'],
        e: rgp
    };
                                                                                  
                                                                            
                                                                            
                                                                                  
                                                                               
                                                                                    
    const rewriteAliasPrefix = (value, canonicalName, invokedName) => {
        if (typeof value !== 'string' || !canonicalName || !invokedName || canonicalName === invokedName) return value;
        const escaped = canonicalName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const plainPattern = new RegExp(`^(\\s*(?:Usage:\\s*)?)${escaped}(?=[:\\s]|$)`, 'i');
        const htmlPattern = new RegExp(`^(<span\\b[^>]*>\\s*(?:Usage:\\s*)?)${escaped}(?=[:\\s]|&lt;|$)`, 'i');
        return value.replace(htmlPattern, `$1${invokedName}`).replace(plainPattern, `$1${invokedName}`);
    };
    const rewriteAliasPresentation = (value, canonicalName, invokedName) => {
        if (!value || !invokedName || canonicalName === invokedName) return value;
        if (typeof value === 'string') return rewriteAliasPrefix(value, canonicalName, invokedName);
        if (Array.isArray(value)) return value.map(item => rewriteAliasPresentation(item, canonicalName, invokedName));
        if (typeof value !== 'object') return value;
        for (const key of ['text', 'html', 'message', 'diagnostic']) {
            if (typeof value[key] === 'string') value[key] = rewriteAliasPrefix(value[key], canonicalName, invokedName);
        }
        for (const key of ['stdout', 'stderr', 'entries', 'changes']) {
            if (Array.isArray(value[key])) value[key] = rewriteAliasPresentation(value[key], canonicalName, invokedName);
        }
        if (value.result && typeof value.result === 'object') value.result = rewriteAliasPresentation(value.result, canonicalName, invokedName);
        return value;
    };
    const wrapAliasedRunner = (runner, canonicalName) => {
        if (typeof runner !== 'function') return runner;
        return async function(input = {}) {
            const result = await runner.call(this, input);
            const invokedName = String(input?.name || input?.ctx?.invokedAs || '').toLowerCase();
            return invokedName && invokedName !== canonicalName
                ? rewriteAliasPresentation(result, canonicalName, invokedName)
                : result;
        };
    };
    const registerCommand = core.commands.registerCommand.bind(core.commands);
    const M = false;
    const MANAGEMENT_COMMANDS = new Set([
        'bind', 'builtin', 'caller', 'compgen', 'complete', 'compopt', 'eval', 'fc', 'trap', 'ulimit', 'wait',
        'mknod', 'shopt', 'bg', 'chage', 'chattr', 'chpasswd', 'chroot', 'disown', 'exec', 'fg', 'history', 'jobs',
        'lsattr', 'lsblk', 'lscpu', 'lsmem', 'lsusb', 'lsns', 'battery', 'browserinfo', 'gpuinfo', 'networkinfo',
        'screeninfo', 'storageinfo', 'mapfile', 'mount', 'umount', 'renice', 'setfacl', 'setpriv', 'setsid',
        'stty', 'times', 'umask', 'unshare', 'watch'
    ]);
    const expandCommandDefinition = entry => {
        const definition = { description: entry.d, usage: entry.u, executor: entry.c || entry.e };
        if (entry.a) definition.aliases = entry.a;
        if (entry.s) {
            definition.status = entry.s;
            if (entry.s === CMD_STATUS.BLOCKED) definition.capability = CAPABILITY.BLOCKED;
        }
        if (entry.p) definition.forbiddenPatterns = entry.p;
        if (entry.m ?? M) definition.mutatesJobs = true;
        if (entry.f) definition.mutatesFilesystem = true;
        if (entry.v) definition.mutatesUsers = true;
        if (entry.t) definition.mutatesMounts = true;
        if (entry.q) definition.mutatesSecurity = true;
        return definition;
    };
    for (const entry of Object.values(cD)) {
        if (entry.a) Object.freeze(entry.a);
        if (entry.p) Object.freeze(entry.p);
        Object.freeze(entry);
    }
    Object.freeze(cD);
    for (const [name, entry] of Object.entries(cD)) {
        const definition = expandCommandDefinition(entry);
        if (definition.aliases?.length && typeof definition.executor === 'function')
            definition.executor = wrapAliasedRunner(definition.executor, name.toLowerCase());
        shellRegisterSimple(name, {
            ...definition,
            group: MANAGEMENT_COMMANDS.has(name) ? 'munitos' : 'general'
        });
    }
    registershellBridgeCommands();
    registerCoreCommands();
                                                                                   
    for (const command of commandList()) {
        if (!command?.aliases?.length || command.bridge || command.source !== 'core') continue;
        const liveCommand = session.commands?.get?.(command.name);
        if (!liveCommand || liveCommand.__aliasPresentationWrapped) continue;
        for (const method of ['run', 'begin', 'next', 'resume']) {
            if (typeof liveCommand[method] === 'function') {
                liveCommand[method] = wrapAliasedRunner(liveCommand[method], String(command.name).toLowerCase());
            }
        }
        liveCommand.__aliasPresentationWrapped = true;
    }
    window.MUNITOSCommandsReady = true;
    window.dispatchEvent(new Event('MUNITOSCommandsReady'));
})();
