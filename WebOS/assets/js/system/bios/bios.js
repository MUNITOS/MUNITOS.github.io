(() => {
    'use strict';
    if (location.protocol === 'file:') {
        try { document.documentElement.innerHTML = '<h1 class="munitos-runtime-error">MUNITOS does not support file:// protocol</h1><p class="munitos-runtime-error-note">Please serve this application over HTTP/HTTPS.</p>'; } catch { }
        try { window.stop(); } catch { }
        return;
    }
    try {
        if (window.top !== window.self) {
            document.documentElement.innerHTML = '<h1 class="munitos-frame-error">MUNITOS cannot run inside a frame.</h1>';
            try { window.top.location = window.location.href; } catch { }
            return;
        }
    } catch { }
    ['dragover', 'drop'].forEach(type => document.addEventListener(type, event => event.preventDefault()));
    document.addEventListener('click', event => {
        const anchor = event.target?.closest?.('a[target="_blank"]');
        if (!anchor) return;
        const rel = (anchor.getAttribute('rel') || '').split(/\s+/).filter(Boolean);
        if (!rel.includes('noopener')) rel.push('noopener');
        if (!rel.includes('noreferrer')) rel.push('noreferrer');
        anchor.setAttribute('rel', rel.join(' '));
    }, true);
})();

(() => {
    'use strict';
    if (typeof window === 'undefined' || typeof document === 'undefined' || !document.createElement) return;
    if (window.__MUNITOS_BOOT__) return;
    window.__MUNITOS_BOOT__ = true;

    const MIN_VISIBLE_MS = 1000;
    const EXIT_MS = 460;
    const FAILURE_MS = 12000;
    const clock = () => globalThis.performance?.now?.() ?? Date.now();
    const startedAt = clock();
    let visibleAt = null;
    const requestFrame = typeof globalThis.requestAnimationFrame === 'function' ? globalThis.requestAnimationFrame.bind(globalThis) : callback => setTimeout(callback, 16);
    const enqueueMicrotask = typeof globalThis.queueMicrotask === 'function' ? globalThis.queueMicrotask.bind(globalThis) : callback => Promise.resolve().then(callback);
    const Observer = typeof globalThis.MutationObserver === 'function' ? globalThis.MutationObserver : null;
    const criticalSelector = '[data-munitos-critical]';
    let mountObserver = null;
    const boot = document.createElement('main');
    boot.className = 'munitos-boot';
    boot.setAttribute('role', 'status');
    boot.setAttribute('aria-label', 'MUNITOS loading');
    boot.setAttribute('aria-live', 'polite');
    boot.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:#050607;color:#f3f4f6;';
    boot.style.setProperty('--munitos-boot-exit-time', `${EXIT_MS}ms`);

    const shell = document.createElement('div');
    shell.className = 'munitos-boot-shell';
    const stage = document.createElement('div');
    stage.className = 'munitos-boot-stage';
    stage.setAttribute('aria-hidden', 'true');
    const glow = document.createElement('div');
    glow.className = 'munitos-boot-glow';
    const logo = document.createElement('div');
    logo.className = 'munitos-boot-logo';
    logo.setAttribute('aria-hidden', 'true');
    const status = document.createElement('div');
    status.className = 'munitos-boot-status';
    const errorBox = document.createElement('div');
    errorBox.className = 'munitos-boot-error';
    const errorTitle = document.createElement('div');
    errorTitle.className = 'munitos-boot-error-title';
    errorTitle.textContent = 'MUNITOS boot failed';
    const errorText = document.createElement('div');
    errorText.className = 'munitos-boot-error-text';
    const actions = document.createElement('div');
    actions.className = 'munitos-boot-actions';
    const refreshButton = document.createElement('button');
    refreshButton.type = 'button';
    refreshButton.className = 'munitos-boot-button munitos-boot-button-primary';
    refreshButton.textContent = 'Refresh';
    const continueButton = document.createElement('button');
    continueButton.type = 'button';
    continueButton.className = 'munitos-boot-button';
    continueButton.textContent = 'Continue Anyway';
    actions.append(refreshButton, continueButton);
    errorBox.append(errorTitle, errorText, actions);
    stage.append(glow, logo);
    shell.append(stage, status, errorBox);
    boot.append(shell);

    const mount = () => {
        if (document.body) {
            if (!boot.isConnected) {
                document.body.append(boot);
                if (visibleAt === null) visibleAt = clock();
            }
            return true;
        }
        return false;
    };
    if (!mount()) {
        if (Observer) {
            mountObserver = new Observer(() => {
                if (mount()) { mountObserver.disconnect(); mountObserver = null; }
            });
            mountObserver.observe(document.documentElement || document, { childList: true, subtree: true });
        }
        document.addEventListener('DOMContentLoaded', () => { mount(); mountObserver?.disconnect(); mountObserver = null; }, { once: true });
    }

    const phrases = ['Loading MUNITOS'];
    let charIndex = 0;
    let deleting = false;
    let typingTimer = 0;
    let minTimer = 0;
    let failTimer = 0;
    let removeTimer = 0;
    let continueTimer = 0;
    let finished = false;
    let failed = false;
    let removing = false;
    let stopped = false;
    let observer = null;

    const typeLoop = () => {
        if (stopped) return;
        const word = phrases[0];
        if (!deleting) {
            charIndex = Math.min(word.length, charIndex + 1);
            status.textContent = word.slice(0, charIndex);
            if (charIndex >= word.length) {
                deleting = true;
                typingTimer = setTimeout(typeLoop, 760);
            } else typingTimer = setTimeout(typeLoop, 62);
            return;
        }
        charIndex = Math.max(0, charIndex - 1);
        status.textContent = word.slice(0, charIndex);
        if (charIndex <= 0) {
            deleting = false;
            typingTimer = setTimeout(typeLoop, 120);
        } else typingTimer = setTimeout(typeLoop, 34);
    };
    const stopTyping = text => {
        stopped = true;
        if (typingTimer) clearTimeout(typingTimer);
        typingTimer = 0;
        if (text) status.textContent = text;
    };
    typeLoop();

    const isCritical = element => element?.nodeType === 1 && element.matches?.(criticalSelector) &&
        (element.tagName === 'SCRIPT' && Boolean(element.src) ||
         element.tagName === 'LINK' && String(element.rel || '').toLowerCase().split(/\s+/).includes('stylesheet'));
    const resourceState = element => {
        const recorded = element?.dataset?.munitosLoadState;
        if (recorded) return recorded;
        if (element?.tagName === 'LINK') {
            try { if (element.sheet) return 'loaded'; } catch { }
        }
        if (element?.tagName === 'SCRIPT' && ['loaded', 'complete'].includes(String(element.readyState || '').toLowerCase())) return 'loaded';
        if (document.readyState === 'complete' && element?.tagName === 'SCRIPT') return 'loaded';
        return 'pending';
    };
    const markResource = (element, value) => {
        if (!isCritical(element)) return;
        element.dataset.munitosLoadState = value;
        checkResources();
    };
    const watchResource = element => {
        if (!isCritical(element) || element.dataset.munitosObserved === '1') return;
        element.dataset.munitosObserved = '1';
        element.addEventListener('load', () => markResource(element, 'loaded'), { once: true });
        element.addEventListener('error', () => markResource(element, 'failed'), { once: true });
        if (resourceState(element) === 'loaded') enqueueMicrotask(checkResources);
    };
    const trackedResources = () => {
        const resources = Array.from(document.querySelectorAll(criticalSelector)).filter(isCritical);
        resources.forEach(watchResource);
        return resources;
    };
    const cleanup = () => {
        clearTimeout(typingTimer);
        clearTimeout(minTimer);
        clearTimeout(failTimer);
        clearTimeout(removeTimer);
        clearTimeout(continueTimer);
        observer?.disconnect();
        mountObserver?.disconnect();
        observer = null;
        mountObserver = null;
        document.removeEventListener('load', onResourceEvent, true);
        document.removeEventListener('error', onResourceEvent, true);
        window.removeEventListener('load', checkResources);
        document.removeEventListener('DOMContentLoaded', checkResources);
        boot.remove();
        window.__MUNITOS_BOOT__ = false;
    };
    const fadeAndRemove = () => {
        if (removing) return;
        removing = true;
        stopTyping('');
        clearTimeout(minTimer);
        clearTimeout(failTimer);
        const active = document.activeElement;
        if (active && boot.contains(active) && typeof active.blur === 'function') active.blur();
        boot.inert = true;
        boot.setAttribute('aria-hidden', 'true');
        requestFrame(() => {
            requestFrame(() => {
                if (!boot.isConnected) return cleanup();
                boot.classList.add('is-leaving');
                removeTimer = setTimeout(cleanup, EXIT_MS + 100);
            });
        });
    };
    const finish = () => {
        if (finished || failed || removing) return;
        finished = true;
        const wait = Math.max(0, MIN_VISIBLE_MS - (clock() - (visibleAt ?? startedAt)));
        if (wait) minTimer = setTimeout(fadeAndRemove, wait);
        else fadeAndRemove();
    };
    const showFailure = message => {
        if (finished || failed || removing) return;
        failed = true;
        clearTimeout(failTimer);
        stopTyping('Boot failed');
        errorText.textContent = message;
        errorBox.classList.add('is-visible');
    };
    const checkResources = () => {
        if (finished || failed || removing) return;
        const resources = trackedResources();
        const pending = resources.filter(element => resourceState(element) === 'pending').length;
        const rejected = resources.filter(element => resourceState(element) === 'failed');
        if (rejected.length) {
            showFailure(`MUNITOS could not load ${rejected.length} critical JS/CSS resource${rejected.length === 1 ? '' : 's'}.`);
            return;
        }
        if (!pending && document.readyState !== 'loading') finish();
    };
    const onResourceEvent = event => {
        const element = event.target;
        if (!isCritical(element)) return;
        markResource(element, event.type === 'error' ? 'failed' : 'loaded');
    };
    document.addEventListener('load', onResourceEvent, true);
    document.addEventListener('error', onResourceEvent, true);
    if (Observer) {
        observer = new Observer(mutations => {
            for (const mutation of mutations) for (const node of mutation.addedNodes) {
                if (node.nodeType !== 1) continue;
                if (isCritical(node)) watchResource(node);
                node.querySelectorAll?.(criticalSelector).forEach(watchResource);
            }
            checkResources();
        });
        observer.observe(document.documentElement || document, { childList: true, subtree: true });
    }

    const refresh = () => location.reload();
    const continueAnyway = () => {
        if (removing) return;
        stopTyping('Continuing...');
        continueTimer = setTimeout(fadeAndRemove, 100);
    };
    refreshButton.addEventListener('click', refresh);
    continueButton.addEventListener('click', continueAnyway);
    failTimer = setTimeout(() => showFailure('Critical JS/CSS resources did not finish within 12 seconds.'), FAILURE_MS);
    window.addEventListener('load', checkResources, { once: true });
    document.addEventListener('DOMContentLoaded', checkResources, { once: true });
    checkResources();
})();


(function () {
    "use strict";
    const FILE_VERSION = '2.9.1';
    if (document.documentElement?.getAttribute('data-munitos-bios-initialized') === '1') return;
    document.documentElement?.setAttribute('data-munitos-bios-initialized', '1');
    const NS = "http://www.w3.org/2000/svg";
    const STORE = Object.freeze({
        CONFIG: 'munitos_recovery_config_v1',
        REVISION: 'munitos_recovery_revision_v1',
        RESTART: 'munitos_recovery_restart_v1',
        SEED: 'munitos_recovery_session_seed_v1'
    });
    const ROUTES = Object.freeze([
        "main",
        "run-light-munitos",
        "system-recovery",
        "country-select",
        "feature-settings",
        "profile-select",
        "online-help",
        "reinstall-confirm",
    ]);
    const STATES = Object.freeze({
        IDLE: "IDLE",
        CONFIG_CHANGED: "CONFIG_CHANGED",
        RESTART_REQUIRED: "RESTART_REQUIRED",
        RESTART_REQUESTED: "RESTART_REQUESTED",
        READY_AFTER_RESTART: "READY_AFTER_RESTART",
        RUNNING: "RUNNING"
    });
    const DEFAULT_CONFIG = Object.freeze({
        enabled: false,
        profile: "munitos",
        country: "US",
        features: Object.freeze({
            webRTCBlock: true,
            canvasSpoof: true,
            audioSpoof: true,
            fontSpoof: true,
            timezoneSpoof: true,
            permissionsSpoof: true,
            mediaDevicesSpoof: true,
            webGPUSpoof: true,
            themeSpoof: true,
            hdrSpoof: true,
            colorGamutSpoof: true,
            pwaSpoof: true,
            referrerSpoof: true,
            touchSpoof: true,
            webdriverBlock: true,
            privateMode: false,
            batterySpoof: true,
            geoSpoof: true,
            workerSpoof: true,
            orientationSpoof: true,
            speechSpoof: true,
            bluetoothSpoof: true,
            usbSpoof: true,
            storageSpoof: true
        })
    });
    let COUNTRIES = Object.create(null);
    let PROFILES = Object.create(null);
    const FEATURE_LABELS = Object.freeze({
        webRTCBlock: "Block WebRTC Leaks",
        canvasSpoof: "Canvas Protection",
        audioSpoof: "Audio Protection",
        fontSpoof: "Font Spoofing",
        timezoneSpoof: "Timezone Spoofing",
        permissionsSpoof: "Permissions API Spoof",
        mediaDevicesSpoof: "MediaDevices Spoof",
        webGPUSpoof: "WebGPU Spoof",
        themeSpoof: "Theme Spoof",
        hdrSpoof: "HDR Detection Spoof",
        colorGamutSpoof: "Color Gamut Spoof",
        pwaSpoof: "PWA Mode Spoof",
        referrerSpoof: "Referrer Spoof",
        touchSpoof: "Touch Events Spoof",
        webdriverBlock: "Webdriver Block",
        privateMode: "Private Mode Evasion",
        batterySpoof: "Battery Spoof",
        geoSpoof: "Geolocation Spoof",
        workerSpoof: "Worker Spoof",
        orientationSpoof: "Orientation Spoof",
        speechSpoof: "Speech Synthesis Spoof",
        bluetoothSpoof: "Bluetooth Block",
        usbSpoof: "USB Block",
        storageSpoof: "Storage Quota Spoof"
    });
    const SVG_PATHS = Object.freeze({
        back: '<circle cx="12" cy="12" r="10"/><path d="M13.5 8L9.5 12l4 4" stroke-linecap="round" stroke-linejoin="round"/>',
        run: '<path d="M12 2L2 19h20L12 2z" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linejoin="round"/><circle cx="12" cy="15" r="1.3" fill="currentColor"/><path d="M12 10v-2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>',
        recovery: '<path d="M4 4h16v12H4V4z" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linejoin="round"/><path d="M8 20h8M12 16v4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="12" cy="10" r="3" fill="currentColor" opacity=".9"/>',
        spoof: '<path d="M12 2v20M2 12h20" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
        country: '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.3" fill="none"/><path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9z" stroke="currentColor" stroke-width="1.1" fill="none"/>',
        feature: '<path d="M4 6h10M4 12h16M4 18h10" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><circle cx="17" cy="6" r="2.5" fill="currentColor"/><circle cx="20" cy="12" r="2.5" fill="currentColor"/><circle cx="17" cy="18" r="2.5" fill="currentColor"/>',
        profile: '<path d="M12 3l7 4v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V7l7-4z" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
        reset: '<path d="M4 4l16 16M20 4L4 20" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.2" fill="none"/>',
        reinstall: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
        munitos: '<path d="M12 2L4 6v6c0 5 4 9 8 11 4-2 8-6 8-11V6l-8-4z" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"/>',
        windows: '<path d="M3 5.2 10.7 4v7H3V5.2ZM12.2 3.8 21 2.5V11h-8.8V3.8ZM3 12.4h7.7v7L3 18.2v-5.8ZM12.2 12.4H21v8.5l-8.8-1.3v-7.2Z" fill="currentColor" stroke="none"/>',
        linux: '<path d="M12 2.5c-3.1 0-4.8 2.6-4.8 5.9 0 1.5.3 2.5-.4 3.7l-2.1 3.7c-.8 1.4-.1 2.7 1.3 2.7h1.2c.4 1.7 1.9 2.9 4.8 2.9s4.4-1.2 4.8-2.9H18c1.4 0 2.1-1.3 1.3-2.7l-2.1-3.7c-.7-1.2-.4-2.2-.4-3.7 0-3.3-1.7-5.9-4.8-5.9Z" fill="currentColor"/><path d="M9.3 8.3h.1m5.2 0h.1M10 11.2c1.2.8 2.9.1 4 0" stroke="var(--lk-icon-inverse,currentColor)" stroke-width="1.3" stroke-linecap="round"/><path d="m8 17-2 2m10-2 2 2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
        phone: '<rect x="4" y="1" width="16" height="22" rx="2.5" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M9 4h6M10 20h4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><circle cx="12" cy="17.5" r=".7" fill="currentColor"/>',
        help: '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.5"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.7c-1.2 1.1-1.9 1.5-1.9 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="12" cy="17.2" r=".8" fill="currentColor"/>',
        play: '<path d="M7 4.8v14.4L19 12 7 4.8Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/>',
        support: '<path d="M4 13v-2a8 8 0 0 1 16 0v2" stroke="currentColor" stroke-width="1.5"/><rect x="3" y="12" width="4" height="7" rx="1.5" stroke="currentColor" stroke-width="1.3"/><rect x="17" y="12" width="4" height="7" rx="1.5" stroke="currentColor" stroke-width="1.3"/><path d="M19 19c-.7 1.4-2 2-4 2h-1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
        install: '<path d="M12 3v11m-4-4 4 4 4-4M4 17v4h16v-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
        restart: '<path d="M20 7v5h-5M4 17v-5h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.1 9a6.5 6.5 0 0 1 11-2L20 12M4 12l2.9 5a6.5 6.5 0 0 0 11-2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
        generic: '<rect x="3" y="4" width="18" height="13" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M8 21h8m-4-4v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    });

    let resolveBiosBootstrapReady;
    let biosBootstrapResolved = false;
    const biosBootstrapReady = new Promise(resolve => { resolveBiosBootstrapReady = resolve; });
    const markBiosBootstrapReady = () => {
        if (biosBootstrapResolved) return;
        biosBootstrapResolved = true;
        resolveBiosBootstrapReady(true);
    };
    const state = {
        config: null,
        revision: 0,
        lifecycle: STATES.IDLE,
        route: "main",
        root: null,
        app: null,
        screens: new Map(),
        modal: null,
        cleanupFns: new Set(),
        rootObserver: null,
        timers: new Set(),
        frames: new Set(),
        observers: new Set(),
        listeners: new Set(),
        overrides: new Map(),
        applied: false,
        currentProfile: null,
        currentCountry: null,
        launchLock: false,
        destroyed: false
    };
    function deepClone(value) {
        if (value === null || typeof value !== "object")
            return value;
        if (Array.isArray(value))
            return value.map(deepClone);
        const output = {};
        Object.keys(value).forEach(function (key) {
            output[key] = deepClone(value[key]);
        });
        return output;
    }
    function deepMerge(target, source) {
        const result = deepClone(target);
        if (!source || typeof source !== "object")
            return result;
        Object.keys(source).forEach(function (key) {
            const sourceValue = source[key];
            const resultValue = result[key];
            if (sourceValue && typeof sourceValue === "object" && !Array.isArray(sourceValue) && resultValue && typeof resultValue === "object" && !Array.isArray(resultValue)) {
                result[key] = deepMerge(resultValue, sourceValue);
            }
            else {
                result[key] = deepClone(sourceValue);
            }
        });
        return result;
    }
    function safeStorageGet(storage, key, fallback) {
        try {
            const value = storage.getItem(key);
            return value === null ? fallback : value;
        }
        catch (e) {
            return fallback;
        }
    }
    function safeStorageSet(storage, key, value) {
        try {
            storage.setItem(key, value);
            return true;
        }
        catch (e) {
            return false;
        }
    }
    function safeStorageRemove(storage, key) {
        try {
            storage.removeItem(key);
        }
        catch (e) { }
    }
    const readCookieNames = () => {
        try {
            return document.cookie.split(';').map(value => value.trim()).filter(Boolean).map(row => {
                const index = row.indexOf('=');
                return index > 0 ? row.slice(0, index) : row;
            }).filter(Boolean);
        } catch { return []; }
    };
    const cookiePathCandidates = () => {
        const paths = new Set(['/']);
        let path = String(globalThis.location?.pathname || '/');
        if (!path.startsWith('/')) path = `/${path}`;
        while (path && path !== '/') {
            paths.add(path);
            path = path.replace(/\/[^/]*$/, '') || '/';
        }
        return Array.from(paths);
    };
    const cookieDomainCandidates = () => {
        const host = String(globalThis.location?.hostname || '').trim().toLowerCase().replace(/^\.+|\.+$/g, '');
        if (!host) return [];
        const labels = host.split('.');
        const domains = [];
        for (let index = 0; index < labels.length; index++) {
            const candidate = labels.slice(index).join('.');
            if (candidate && !domains.includes(candidate)) domains.push(candidate);
        }
        return domains;
    };
    const deleteOriginCookies = async () => {
        const errors = [];
        const names = new Set(readCookieNames());
        const store = globalThis.cookieStore;
        if (typeof store?.getAll === 'function') {
            try {
                const records = await store.getAll();
                for (const record of records || []) if (record?.name) names.add(String(record.name));
                for (const record of records || []) {
                    if (!record?.name || typeof store.delete !== 'function') continue;
                    try {
                        const descriptor = { name: String(record.name), path: String(record.path || '/') };
                        if (record.domain) descriptor.domain = String(record.domain);
                        await store.delete(descriptor);
                    } catch (error) {
                        errors.push(`Cookie Store:${record.name}:${error?.message || error}`);
                    }
                }
            } catch (error) {
                errors.push(`Cookie Store:enumeration:${error?.message || error}`);
            }
        }
        const paths = cookiePathCandidates();
        const domains = cookieDomainCandidates();
        const secure = globalThis.location?.protocol === 'https:' ? '; Secure' : '';
        const expiry = 'Thu, 01 Jan 1970 00:00:00 GMT';
        for (const name of names) {
            const hostOnlyPaths = name.startsWith('__Host-') ? ['/'] : paths;
            for (const path of hostOnlyPaths) {
                try {
                    document.cookie = `${name}=; Max-Age=0; Expires=${expiry}; Path=${path}; SameSite=Lax${secure}`;
                } catch (error) {
                    errors.push(`Cookie:${name}:${error?.message || error}`);
                }
            }
            if (!name.startsWith('__Host-')) {
                for (const domain of domains) for (const path of paths) {
                    try {
                        document.cookie = `${name}=; Max-Age=0; Expires=${expiry}; Path=${path}; Domain=${domain}; SameSite=Lax${secure}`;
                    } catch (error) {
                        errors.push(`Cookie:${name}:${domain}:${error?.message || error}`);
                    }
                }
            }
        }
        const remaining = readCookieNames();
        if (remaining.length) errors.push(`Cookies: ${remaining.length} script-readable cookie(s) remain`);
        return { deleted: names.size - new Set(remaining).size, remaining: remaining.length, cookieStoreSupported: typeof store?.getAll === 'function', errors };
    };
    const clearStorageArea = kind => {
        try {
            const storage = kind === 'sessionStorage' ? globalThis.sessionStorage : globalThis.localStorage;
            if (!storage || typeof storage.clear !== 'function') return { supported: false, deleted: 0, remaining: null, errors: [] };
            const deleted = Number(storage.length) || 0;
            storage.clear();
            const remaining = Number(storage.length) || 0;
            const errors = remaining ? [`${kind}: ${remaining} item(s) remain after clear`] : [];
            return { supported: true, deleted: Math.max(0, deleted - remaining), remaining, errors };
        } catch (error) {
            return { supported: false, deleted: 0, remaining: null, errors: [`${kind}:${error?.message || error}`] };
        }
    };
    const deleteOriginIndexedDB = async () => {
        const databaseFactory = globalThis.indexedDB;
        if (typeof databaseFactory?.deleteDatabase !== 'function') return { supported: false, enumerated: false, deleted: 0, remaining: null, errors: [] };
        const errors = [];
        const canEnumerate = typeof databaseFactory.databases === 'function';
        let names = [];
        if (canEnumerate) {
            try {
                names = (await databaseFactory.databases()).map(item => item?.name).filter(name => typeof name === 'string' && name);
            } catch (error) {
                errors.push(`IndexedDB:enumeration:${error?.message || error}`);
            }
        } else {
            names = ['munitos-vfs-v1'];
        }
        let deleted = 0;
        for (const name of Array.from(new Set(names))) {
            const result = await new Promise(resolve => {
                let settled = false;
                let blocked = false;
                const finish = value => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timeout);
                    resolve(Boolean(value));
                };
                const timeout = setTimeout(() => finish(false), 5000);
                try {
                    const request = databaseFactory.deleteDatabase(name);
                    request.onsuccess = () => finish(true);
                    request.onerror = () => finish(false);
                    request.onblocked = () => { blocked = true; };
                } catch { finish(false); }
                void blocked;
            });
            if (result) deleted++;
            else errors.push(`IndexedDB:${name}:delete failed, blocked, or timed out`);
        }
        let remaining = null;
        if (canEnumerate) {
            try {
                remaining = (await databaseFactory.databases()).filter(item => item?.name).length;
                if (remaining) errors.push(`IndexedDB: ${remaining} database(s) remain`);
            } catch (error) {
                errors.push(`IndexedDB:verification:${error?.message || error}`);
            }
        }
        return { supported: true, enumerated: canEnumerate, deleted, remaining, errors };
    };
    const deleteOriginCaches = async () => {
        if (typeof globalThis.caches?.keys !== 'function' || typeof globalThis.caches?.delete !== 'function') return { supported: false, deleted: 0, remaining: null, errors: [] };
        const errors = [];
        let names = [];
        try { names = await globalThis.caches.keys(); }
        catch (error) { return { supported: true, deleted: 0, remaining: null, errors: [`Cache Storage:enumeration:${error?.message || error}`] }; }
        let deleted = 0;
        for (const name of names) {
            try { if (await globalThis.caches.delete(name)) deleted++; }
            catch (error) { errors.push(`Cache Storage:${name}:${error?.message || error}`); }
        }
        let remaining = null;
        try {
            remaining = (await globalThis.caches.keys()).length;
            if (remaining) errors.push(`Cache Storage: ${remaining} cache(s) remain`);
        } catch (error) { errors.push(`Cache Storage:verification:${error?.message || error}`); }
        return { supported: true, deleted, remaining, errors };
    };
    const unregisterOriginServiceWorkers = async () => {
        const serviceWorker = globalThis.navigator?.serviceWorker;
        if (typeof serviceWorker?.getRegistrations !== 'function') return { supported: false, unregistered: 0, remaining: null, errors: [] };
        const errors = [];
        let registrations = [];
        try { registrations = await serviceWorker.getRegistrations(); }
        catch (error) { return { supported: true, unregistered: 0, remaining: null, errors: [`Service Workers:enumeration:${error?.message || error}`] }; }
        let unregistered = 0;
        for (const registration of registrations) {
            try { if (await registration.unregister()) unregistered++; }
            catch (error) { errors.push(`Service Workers:unregister:${error?.message || error}`); }
        }
        let remaining = null;
        try {
            remaining = (await serviceWorker.getRegistrations()).length;
            if (remaining) errors.push(`Service Workers: ${remaining} registration(s) remain`);
        } catch (error) { errors.push(`Service Workers:verification:${error?.message || error}`); }
        return { supported: true, unregistered, remaining, errors };
    };
    const clearOriginPrivateFiles = async () => {
        const getDirectory = globalThis.navigator?.storage?.getDirectory;
        if (typeof getDirectory !== 'function') return { supported: false, deleted: 0, errors: [] };
        let deleted = 0;
        const errors = [];
        const removeContents = async directory => {
            const entries = [];
            for await (const [name, handle] of directory.entries()) entries.push([name, handle]);
            for (const [name, handle] of entries) {
                if (handle.kind === 'directory') await removeContents(handle);
                await directory.removeEntry(name, { recursive: true });
                deleted++;
            }
        };
        try {
            const directory = await getDirectory.call(globalThis.navigator.storage);
            await removeContents(directory);
        } catch (error) { errors.push(`Origin Private File System:${error?.message || error}`); }
        return { supported: true, deleted, errors };
    };
    const deleteNamedStorageBuckets = async () => {
        const buckets = globalThis.navigator?.storageBuckets;
        if (typeof buckets?.keys !== 'function' || typeof buckets?.delete !== 'function') return { supported: false, deleted: 0, errors: [] };
        const errors = [];
        let deleted = 0;
        try {
            const names = await buckets.keys();
            for (const name of names) {
                try { if (await buckets.delete(name)) deleted++; }
                catch (error) { errors.push(`Storage Bucket:${name}:${error?.message || error}`); }
            }
        } catch (error) { errors.push(`Storage Buckets:enumeration:${error?.message || error}`); }
        return { supported: true, deleted, errors };
    };
    async function resetOriginData() {
        const workers = await unregisterOriginServiceWorkers();
        const [local, session, cookies, indexedDBResult, opfs, buckets] = await Promise.all([
            Promise.resolve(clearStorageArea('localStorage')),
            Promise.resolve(clearStorageArea('sessionStorage')),
            deleteOriginCookies(),
            deleteOriginIndexedDB(),
            clearOriginPrivateFiles(),
            deleteNamedStorageBuckets()
        ]);
        const cachesResult = await deleteOriginCaches();
        const errors = [local, session, cookies, indexedDBResult, cachesResult, workers, opfs, buckets].flatMap(result => result.errors || []);
        const limitations = [
            'HttpOnly cookies cannot be read or deleted by page JavaScript.',
            'The browser-managed HTTP disk cache is not exposed to page JavaScript.',
            'Session Storage in other tabs is isolated and cannot be cleared from this tab.'
        ];
        if (!cookies.cookieStoreSupported) limitations.push('Cookie Store is unavailable; document.cookie can only enumerate cookies visible to the current document path, so cookies scoped exclusively to other paths may remain.');
        if (!indexedDBResult.supported) limitations.push('IndexedDB deletion is unavailable in this browser context.');
        else if (!indexedDBResult.enumerated) limitations.push('This browser cannot enumerate every IndexedDB database; only the known MUNITOS VFS database was attempted.');
        if (!cachesResult.supported) limitations.push('Cache Storage is unavailable in this browser context.');
        if (!workers.supported) limitations.push('Service Worker registration management is unavailable in this browser context.');
        if (!opfs.supported) limitations.push('Origin Private File System access is unavailable in this browser context.');
        if (!buckets.supported) limitations.push('Named Storage Buckets are unavailable in this browser context.');
        if (!local.supported) limitations.push('Local Storage is unavailable in this browser context.');
        if (!session.supported) limitations.push('Session Storage is unavailable in this browser context.');
        return {
            localStorage: local.deleted,
            sessionStorage: session.deleted,
            cookies: cookies.deleted,
            indexedDB: indexedDBResult.deleted,
            caches: cachesResult.deleted,
            serviceWorkers: workers.unregistered,
            opfs: opfs.deleted,
            storageBuckets: buckets.deleted,
            errors,
            limitations
        };
    }
    const deepFreezeCatalog = value => {
        if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
        Object.freeze(value);
        Object.values(value).forEach(deepFreezeCatalog);
        return value;
    };
    async function loadBiosCatalogs() {
        const load = async (filename, expectedFormat) => {
            const url = new URL(`assets/js/system/bios/${filename}?v=${FILE_VERSION}`, document.baseURI);
            const response = await fetch(url.href, { credentials: 'same-origin', cache: 'force-cache' });
            if (!response || !response.ok) throw new Error(`BIOS_CATALOG_HTTP_${filename}:${Number(response?.status) || 0}`);
            const payload = await response.json();
            if (!payload || payload.schema !== 1 || payload.format !== expectedFormat || payload.version !== FILE_VERSION)
                throw new Error(`BIOS_CATALOG_SCHEMA_INVALID:${filename}`);
            return payload;
        };
        const [countriesDocument, profilesDocument] = await Promise.all([
            load('COUNTRIES.json', 'MUNITOS.BIOS.Countries'),
            load('PROFILES.json', 'MUNITOS.BIOS.Profiles')
        ]);
        const countryRows = countriesDocument.countries;
        const profileRows = profilesDocument.profiles;
        if (!countryRows || typeof countryRows !== 'object' || Array.isArray(countryRows) || Object.keys(countryRows).length < 200 || !countryRows.US)
            throw new Error('BIOS_COUNTRY_CATALOG_INVALID');
        if (!profileRows || typeof profileRows !== 'object' || Array.isArray(profileRows) || !profileRows.munitos)
            throw new Error('BIOS_PROFILE_CATALOG_INVALID');
        const countries = Object.create(null);
        for (const [code, row] of Object.entries(countryRows)) {
            if (!/^[A-Z]{2}$/.test(code) || !row || typeof row.name !== 'string' || !row.name.trim() || typeof row.locale !== 'string' || typeof row.language !== 'string' || typeof row.timeZone !== 'string' || !Array.isArray(row.languages) || !row.languages.length)
                throw new Error(`BIOS_COUNTRY_ENTRY_INVALID:${code}`);
            if (row.geo !== null && row.geo !== undefined && (!Number.isFinite(Number(row.geo.latitude)) || !Number.isFinite(Number(row.geo.longitude)) || !Number.isFinite(Number(row.geo.accuracyMeters))))
                throw new Error(`BIOS_COUNTRY_GEO_INVALID:${code}`);
            countries[code] = row;
        }
        const profiles = Object.create(null);
        for (const [id, row] of Object.entries(profileRows)) {
            if (!/^[a-z0-9_-]+$/.test(id) || !row || typeof row.name !== 'string' || typeof row.badge !== 'string' || typeof row.description !== 'string' || typeof row.icon !== 'string' || !row.fingerprint || typeof row.fingerprint.ua !== 'string' || typeof row.fingerprint.platform !== 'string')
                throw new Error(`BIOS_PROFILE_ENTRY_INVALID:${id}`);
            const fingerprint = row.fingerprint;
            if (fingerprint.battery) {
                for (const key of ['chargingTime', 'dischargingTime']) {
                    if (fingerprint.battery[key] === 'Infinity') fingerprint.battery[key] = Infinity;
                    else if (fingerprint.battery[key] === '-Infinity') fingerprint.battery[key] = -Infinity;
                }
            }
            profiles[id] = row;
        }
        if (!profiles.munitos || !countries.US) throw new Error('BIOS_DEFAULT_CATALOG_ENTRY_MISSING');
        COUNTRIES = deepFreezeCatalog(countries);
        PROFILES = deepFreezeCatalog(profiles);
        return true;
    }
    const BIOS_VFS_PATH = '/etc/munitos/bios.json';
    const SYSTEM_STATE_VFS_PATH = '/var/lib/munitos/system/State.json';
    const recordRuntimeBoot = filesystem => {
        if (!filesystem?.read || !filesystem?.write) return false;
        let current = {};
        try {
            const raw = filesystem.read(SYSTEM_STATE_VFS_PATH);
            const parsed = raw ? JSON.parse(String(raw)) : null;
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) current = parsed;
        } catch { }
        const now = new Date().toISOString();
        const next = {
            schemaVersion: 1,
            initialized: true,
            bootCount: Math.max(0, Number(current.bootCount) || 0) + 1,
            firstBootAt: typeof current.firstBootAt === 'string' ? current.firstBootAt : now,
            lastBootAt: now,
            runtimeVersion: FILE_VERSION,
            runtime: 'browser',
            storage: 'managed-vfs'
        };
        try {
            filesystem.write(SYSTEM_STATE_VFS_PATH, JSON.stringify(next, null, 2) + '\n');
            return true;
        } catch { return false; }
    };
    const getBiosVfsRecord = () => {
        try {
            const raw = globalThis.MUNITOSCoreAPI?.filesystem?.read?.(BIOS_VFS_PATH);
            const value = raw ? JSON.parse(String(raw)) : null;
            return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
        } catch { return null; }
    };
    const writeBiosVfsRecord = patch => {
        const filesystem = globalThis.MUNITOSCoreAPI?.filesystem;
        if (!filesystem?.write) return false;
        const current = getBiosVfsRecord() || { schemaVersion: 1, storageState: 'native', revision: state.revision || 0, config: deepClone(DEFAULT_CONFIG) };
        filesystem.write(BIOS_VFS_PATH, JSON.stringify({ ...current, ...patch, schemaVersion: 1, storageState: 'native', updatedAt: Date.now() }, null, 2) + '\n');
        return true;
    };
    function loadConfig() {
        const vfsRecord = getBiosVfsRecord();
        if (vfsRecord && vfsRecord.storageState !== 'seeded' && vfsRecord.config && typeof vfsRecord.config === 'object') {
            const parsed = vfsRecord.config;
            const merged = deepMerge(DEFAULT_CONFIG, parsed);
            return merged;
        }
        const raw = safeStorageGet(localStorage, STORE.CONFIG, null);
        if (!raw) return deepClone(vfsRecord?.config && typeof vfsRecord.config === 'object' ? deepMerge(DEFAULT_CONFIG, vfsRecord.config) : DEFAULT_CONFIG);
        try {
            const parsed = JSON.parse(raw);
            const merged = deepMerge(DEFAULT_CONFIG, parsed);
            const legacyProfileAliases = Object.freeze({
                's25': 'android', 'samsung-galaxy-s25': 'android', 'android14': 'android',
                'win11': 'windows11', 'windows_11': 'windows11', 'windows 11': 'windows11',
                'win10': 'windows10', 'windows_10': 'windows10', 'windows 10': 'windows10',
                'windows8.1': 'windows81', 'windows_8_1': 'windows81', 'win81': 'windows81',
                'win8': 'windows8', 'windows_8': 'windows8', 'win7': 'windows7', 'windows_7': 'windows7',
                'kali-linux': 'kalilinux', 'kali linux': 'kalilinux',
                'iphone-ios': 'iphone', 'ios': 'iphone', 'munitos-webos': 'munitos', 'munitos linux': 'munitos'
            });
            const savedProfile = String(merged.profile ?? '').trim();
            const normalizedProfile = savedProfile.toLowerCase();
            const migratedProfile = legacyProfileAliases[normalizedProfile] || normalizedProfile;
            if (PROFILES[migratedProfile]) merged.profile = migratedProfile;
            else if (!PROFILES[merged.profile]) merged.profile = DEFAULT_CONFIG.profile;
            if (!COUNTRIES[merged.country])
                merged.country = DEFAULT_CONFIG.country;
            const validFeatures = Object.keys(DEFAULT_CONFIG.features);
            const cleanFeatures = {};
            validFeatures.forEach(function (key) {
                cleanFeatures[key] = Boolean(merged.features && Object.prototype.hasOwnProperty.call(merged.features, key) ? merged.features[key] : DEFAULT_CONFIG.features[key]);
            });
            merged.features = cleanFeatures;
            merged.enabled = Boolean(merged.enabled);
            const normalized = JSON.stringify(merged);
            if (normalized !== raw) safeStorageSet(localStorage, STORE.CONFIG, normalized);
            return merged;
        }
        catch (e) {
            return deepClone(DEFAULT_CONFIG);
        }
    }
    function saveConfig() {
        if (writeBiosVfsRecord({ config: deepClone(state.config), revision: Number(state.revision) || 0 })) return true;
        return safeStorageSet(localStorage, STORE.CONFIG, JSON.stringify(state.config));
    }
    function loadRevision() {
        const record = getBiosVfsRecord();
        if (record && record.storageState !== 'seeded') {
            const value = Number.parseInt(record.revision, 10);
            if (Number.isFinite(value) && value >= 0) return value;
        }
        const raw = safeStorageGet(localStorage, STORE.REVISION, "0");
        const revision = Number.parseInt(raw, 10);
        return Number.isFinite(revision) && revision >= 0 ? revision : 0;
    }
    function saveRevision() {
        if (writeBiosVfsRecord({ config: deepClone(state.config || DEFAULT_CONFIG), revision: Number(state.revision) || 0 })) {
            try { safeStorageRemove(localStorage, STORE.CONFIG); safeStorageRemove(localStorage, STORE.REVISION); } catch { }
            return true;
        }
        return safeStorageSet(localStorage, STORE.REVISION, String(state.revision));
    }
    const migrateBiosStorageToVfs = async filesystem => {
        await biosBootstrapReady;
        if (!filesystem?.read || !filesystem?.write) return false;
        let record = null;
        try { record = JSON.parse(String(filesystem.read(BIOS_VFS_PATH) || '{}')); } catch { }
        if (!record || record.storageState === 'seeded') {
            const migratedConfig = state.config && typeof state.config === 'object' ? deepClone(state.config) : deepClone(DEFAULT_CONFIG);
            const migratedRevision = Number(state.revision) || 0;
            filesystem.write(BIOS_VFS_PATH, JSON.stringify({ schemaVersion: 1, storageState: 'native', revision: migratedRevision, config: migratedConfig, migratedAt: Date.now() }, null, 2) + '\n');
        } else {
            state.config = deepMerge(DEFAULT_CONFIG, record.config || {});
            const revision = Number.parseInt(record.revision, 10);
            state.revision = Number.isFinite(revision) && revision >= 0 ? revision : 0;
        }
        try { safeStorageRemove(localStorage, STORE.CONFIG); safeStorageRemove(localStorage, STORE.REVISION); } catch { }
        if (state.config?.enabled) applySpoofing(state.config.profile);
        return true;
    };
    function loadRestartMarker() {
        const raw = safeStorageGet(sessionStorage, STORE.RESTART, null);
        if (!raw)
            return null;
        try {
            const marker = JSON.parse(raw);
            if (!marker || !Number.isFinite(Number(marker.revision)))
                return null;
            return {
                revision: Number(marker.revision),
                requestedAt: Number.isFinite(Number(marker.requestedAt)) ? Number(marker.requestedAt) : 0
            };
        }
        catch (e) {
            return null;
        }
    }
    function saveRestartMarker() {
        safeStorageSet(sessionStorage, STORE.RESTART, JSON.stringify({
            revision: state.revision,
            requestedAt: Date.now()
        }));
    }
    function clearRestartMarker() {
        safeStorageRemove(sessionStorage, STORE.RESTART);
    }
    function loadSeed() {
        const saved = safeStorageGet(sessionStorage, STORE.SEED, null);
        const parsed = Number.parseInt(saved, 10);
        if (Number.isFinite(parsed))
            return parsed;
        const seed = Math.floor(Math.random() * 0xFFFFFFFF);
        safeStorageSet(sessionStorage, STORE.SEED, String(seed));
        return seed;
    }
    function hasPendingRestart() {
        return state.lifecycle === STATES.CONFIG_CHANGED || state.lifecycle === STATES.RESTART_REQUIRED || state.lifecycle === STATES.RESTART_REQUESTED;
    }
    function snapshotConfig() {
        return JSON.stringify(state.config);
    }
    function createRevision() {
        state.revision += 1;
        saveRevision();
        state.lifecycle = STATES.RESTART_REQUIRED;
        clearRestartMarker();
    }
    function safeDefine(target, property, descriptor, key) {
        if (!target)
            return;
        const overrideKey = key || String(property);
        if (!state.overrides.has(overrideKey)) {
            let owner = target;
            let original;
            try {
                let cursor = target;
                while (cursor) {
                    const candidate = Object.getOwnPropertyDescriptor(cursor, property);
                    if (candidate) {
                        owner = cursor;
                        original = candidate;
                        break;
                    }
                    cursor = Object.getPrototypeOf(cursor);
                }
            }
            catch (e) { }
            if (original) {
                state.overrides.set(overrideKey, {
                    target: owner,
                    property: property,
                    descriptor: original
                });
            }
            else {
                state.overrides.set(overrideKey, {
                    target: target,
                    property: property,
                    descriptor: {
                        value: undefined,
                        configurable: true,
                        enumerable: true,
                        writable: true
                    }
                });
            }
        }
        try {
            const finalDescriptor = {
                configurable: descriptor && descriptor.configurable !== undefined ? descriptor.configurable : true,
                enumerable: descriptor && descriptor.enumerable !== undefined ? descriptor.enumerable : true
            };
            if (descriptor && Object.prototype.hasOwnProperty.call(descriptor, "value"))
                finalDescriptor.value = descriptor.value;
            if (descriptor && Object.prototype.hasOwnProperty.call(descriptor, "writable"))
                finalDescriptor.writable = descriptor.writable;
            if (descriptor && Object.prototype.hasOwnProperty.call(descriptor, "get"))
                finalDescriptor.get = descriptor.get;
            if (descriptor && Object.prototype.hasOwnProperty.call(descriptor, "set"))
                finalDescriptor.set = descriptor.set;
            Object.defineProperty(target, property, finalDescriptor);
        }
        catch (e) { }
    }
    function restoreAll() {
        state.overrides.forEach(function (record) {
            if (!record || !record.target || !record.property || !record.descriptor)
                return;
            try {
                Object.defineProperty(record.target, record.property, record.descriptor);
            }
            catch (e) { }
        });
        state.overrides.clear();
        state.applied = false;
        state.currentProfile = null;
        state.currentCountry = null;
    }
    function nativeToString() {
        return "function " + (this.name || "") + "() { [native code] }";
    }
    function maskNative(fn, name) {
        const wrapped = function () {
            return fn.apply(this, arguments);
        };
        try {
            Object.defineProperty(wrapped, "toString", {
                value: nativeToString,
                configurable: true
            });
        }
        catch (e) {
            wrapped.toString = nativeToString;
        }
        if (name) {
            try {
                Object.defineProperty(wrapped, "name", {
                    value: name,
                    configurable: true
                });
            }
            catch (e) { }
        }
        return wrapped;
    }
    function pixelHash(x, y, channel, seed) {
        let h = seed ^ (x * 374761393) ^ (y * 668265263) ^ (channel * 1013904223);
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
        h ^= h >>> 16;
        return (h >>> 0) % 7 - 3;
    }
    function getTimezoneOffsetForTZ(tz, date) {
        try {
            const d = date || new Date();
            const fmt = new Intl.DateTimeFormat("en-US", {
                timeZone: tz,
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false
            });
            const parts = fmt.formatToParts(d);
            const get = function (type) {
                const item = parts.find(function (p) {
                    return p.type === type;
                });
                return item ? Number.parseInt(item.value, 10) : 0;
            };
            const inTZ = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") === 24 ? 0 : get("hour"), get("minute"), get("second"));
            const utc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds());
            return (utc - inTZ) / 60000;
        }
        catch (e) {
            return new Date().getTimezoneOffset();
        }
    }
    function applySpoofing(profileName) {
        restoreAll();
        const profile = (PROFILES[profileName] || PROFILES.munitos).fingerprint;
        const country = COUNTRIES[state.config.country] || COUNTRIES.US;
        const f = state.config.features;
        const seed = loadSeed();
        state.applied = true;
        state.currentProfile = profile;
        state.currentCountry = country;
        const d = {
            ...profile,
            lang: country.language,
            langs: country.languages,
            tz: country.timeZone,
            geo: country.geo ? { lat: country.geo.latitude, lon: country.geo.longitude, acc: country.geo.accuracyMeters } : null,
            locale: country.locale,
            currency: country.currency,
            cc: country.countryCode
        };
        if (typeof Navigator !== "undefined" && Navigator.prototype) {
            safeDefine(Navigator.prototype, "userAgent", { get: function () { return d.ua; } }, "Navigator.userAgent");
            safeDefine(Navigator.prototype, "appVersion", { get: function () { return d.ua.replace("Mozilla/", ""); } }, "Navigator.appVersion");
            safeDefine(Navigator.prototype, "platform", { get: function () { return d.platform; } }, "Navigator.platform");
            safeDefine(Navigator.prototype, "language", { get: function () { return d.lang; } }, "Navigator.language");
            safeDefine(Navigator.prototype, "languages", { get: function () { return Object.freeze(d.langs.slice()); } }, "Navigator.languages");
            safeDefine(Navigator.prototype, "hardwareConcurrency", { get: function () { return d.cores; } }, "Navigator.hardwareConcurrency");
            safeDefine(Navigator.prototype, "deviceMemory", { get: function () { return d.memory; } }, "Navigator.deviceMemory");
            safeDefine(Navigator.prototype, "maxTouchPoints", { get: function () { return d.touch; } }, "Navigator.maxTouchPoints");
            safeDefine(Navigator.prototype, "vendor", { get: function () { return "Google Inc."; } }, "Navigator.vendor");
            safeDefine(Navigator.prototype, "vendorSub", { get: function () { return ""; } }, "Navigator.vendorSub");
            safeDefine(Navigator.prototype, "productSub", { get: function () { return "20030107"; } }, "Navigator.productSub");
            safeDefine(Navigator.prototype, "product", { get: function () { return "Gecko"; } }, "Navigator.product");
            safeDefine(Navigator.prototype, "appCodeName", { get: function () { return "Mozilla"; } }, "Navigator.appCodeName");
            safeDefine(Navigator.prototype, "appName", { get: function () { return "Netscape"; } }, "Navigator.appName");
            safeDefine(Navigator.prototype, "pdfViewerEnabled", { get: function () { return true; } }, "Navigator.pdfViewerEnabled");
            safeDefine(Navigator.prototype, "onLine", { get: function () { return true; } }, "Navigator.onLine");
            safeDefine(Navigator.prototype, "cookieEnabled", { get: function () { return true; } }, "Navigator.cookieEnabled");
            safeDefine(Navigator.prototype, "doNotTrack", { get: function () { return null; } }, "Navigator.doNotTrack");
            try {
                const PluginArrayProto = window.PluginArray ? window.PluginArray.prototype : Object.prototype;
                const MimeTypeArrayProto = window.MimeTypeArray ? window.MimeTypeArray.prototype : Object.prototype;
                const emptyPlugins = Object.create(PluginArrayProto);
                Object.defineProperty(emptyPlugins, "length", { get: function () { return 0; }, enumerable: true });
                emptyPlugins.item = function () { return null; };
                emptyPlugins.namedItem = function () { return null; };
                emptyPlugins.refresh = function () { };
                emptyPlugins[Symbol.iterator] = function* () { };
                const emptyMimeTypes = Object.create(MimeTypeArrayProto);
                Object.defineProperty(emptyMimeTypes, "length", { get: function () { return 0; }, enumerable: true });
                emptyMimeTypes.item = function () { return null; };
                emptyMimeTypes.namedItem = function () { return null; };
                emptyMimeTypes[Symbol.iterator] = function* () { };
                safeDefine(Navigator.prototype, "plugins", { get: function () { return emptyPlugins; } }, "Navigator.plugins");
                safeDefine(Navigator.prototype, "mimeTypes", { get: function () { return emptyMimeTypes; } }, "Navigator.mimeTypes");
            }
            catch (e) { }
            if (f.webdriverBlock) {
                safeDefine(Navigator.prototype, "webdriver", { get: function () { return false; } }, "Navigator.webdriver");
                try {
                    [
                        "cdc_adoQpoasnfa76pfcZLmcfl_Array",
                        "cdc_adoQpoasnfa76pfcZLmcfl_Promise",
                        "cdc_adoQpoasnfa76pfcZLmcfl_Symbol",
                        "_phantom",
                        "__nightmare",
                        "callPhantom",
                        "__selenium_unwrapped",
                        "__webdriver_evaluate",
                        "__driver_evaluate",
                        "__webdriver_unwrapped",
                        "__driver_unwrapped",
                        "_Selenium_IDE_Recorder",
                        "__fxdriver_evaluate",
                        "__fxdriver_unwrapped",
                        "webdriver"
                    ].forEach(function (key) {
                        try {
                            if (key in window)
                                delete window[key];
                        }
                        catch (e) { }
                    });
                }
                catch (e) { }
                try {
                    if (window.chrome && !window.chrome.runtime) {
                        const runtime = Object.create(null);
                        runtime.connect = maskNative(function () { }, "connect");
                        runtime.sendMessage = maskNative(function () { }, "sendMessage");
                        runtime.onConnect = {
                            addListener: maskNative(function () { }, "addListener"),
                            removeListener: maskNative(function () { }, "removeListener")
                        };
                        runtime.onMessage = {
                            addListener: maskNative(function () { }, "addListener"),
                            removeListener: maskNative(function () { }, "removeListener")
                        };
                        Object.defineProperty(window.chrome, "runtime", {
                            value: runtime,
                            configurable: true,
                            enumerable: true
                        });
                    }
                }
                catch (e) { }
            }
        }
        try {
            if (navigator.connection) {
                safeDefine(navigator.connection, "effectiveType", { get: function () { return d.conn.type; } }, "NetInfo.effectiveType");
                safeDefine(navigator.connection, "rtt", { get: function () { return d.conn.rtt; } }, "NetInfo.rtt");
                safeDefine(navigator.connection, "downlink", { get: function () { return d.conn.down; } }, "NetInfo.downlink");
                safeDefine(navigator.connection, "saveData", { get: function () { return d.conn.save; } }, "NetInfo.saveData");
            }
        }
        catch (e) { }
        if (typeof Screen !== "undefined" && Screen.prototype) {
            safeDefine(Screen.prototype, "width", { get: function () { return d.screen.w; } }, "Screen.width");
            safeDefine(Screen.prototype, "height", { get: function () { return d.screen.h; } }, "Screen.height");
            safeDefine(Screen.prototype, "availWidth", { get: function () { return d.screen.aw; } }, "Screen.availWidth");
            safeDefine(Screen.prototype, "availHeight", { get: function () { return d.screen.ah; } }, "Screen.availHeight");
            safeDefine(Screen.prototype, "colorDepth", { get: function () { return d.screen.cd; } }, "Screen.colorDepth");
            safeDefine(Screen.prototype, "pixelDepth", { get: function () { return d.screen.pd; } }, "Screen.pixelDepth");
            try {
                safeDefine(Screen.prototype, "orientation", {
                    get: function () {
                        return {
                            type: d.orientation.type,
                            angle: d.orientation.angle,
                            onchange: null,
                            addEventListener: maskNative(function () { }, "addEventListener"),
                            removeEventListener: maskNative(function () { }, "removeEventListener"),
                            lock: maskNative(function () { return Promise.resolve(); }, "lock"),
                            unlock: maskNative(function () { }, "unlock")
                        };
                    }
                }, "Screen.orientation");
            }
            catch (e) { }
        }
        try {
            safeDefine(window, "outerWidth", { get: function () { return d.window.ow; } }, "Window.outerWidth");
            safeDefine(window, "outerHeight", { get: function () { return d.window.oh; } }, "Window.outerHeight");
            safeDefine(window, "innerWidth", { get: function () { return d.window.iw; } }, "Window.innerWidth");
            safeDefine(window, "innerHeight", { get: function () { return d.window.ih; } }, "Window.innerHeight");
            safeDefine(window, "screenX", { get: function () { return d.window.sx; } }, "Window.screenX");
            safeDefine(window, "screenY", { get: function () { return d.window.sy; } }, "Window.screenY");
            safeDefine(window, "devicePixelRatio", { get: function () { return d.window.dpr; } }, "Window.devicePixelRatio");
        }
        catch (e) { }
        if (f.timezoneSpoof) {
            try {
                safeDefine(Date.prototype, "getTimezoneOffset", {
                    value: maskNative(function () {
                        return getTimezoneOffsetForTZ(d.tz, this);
                    }, "getTimezoneOffset"),
                    writable: true
                }, "Date.getTimezoneOffset");
            }
            catch (e) { }
            try {
                if (typeof Intl !== "undefined" && Intl.DateTimeFormat) {
                    const OrigDTF = Intl.DateTimeFormat;
                    const SpoofedDTF = function (locales, options) {
                        const opts = { ...(options || {}), timeZone: d.tz };
                        return new OrigDTF(locales || d.locale, opts);
                    };
                    SpoofedDTF.prototype = OrigDTF.prototype;
                    SpoofedDTF.supportedLocalesOf = OrigDTF.supportedLocalesOf;
                    safeDefine(Intl, "DateTimeFormat", { value: SpoofedDTF }, "Intl.DateTimeFormat");
                }
            }
            catch (e) { }
            try {
                if (typeof Intl !== "undefined" && Intl.NumberFormat) {
                    const OrigNF = Intl.NumberFormat;
                    const SpoofedNF = function (locales, options) {
                        return new OrigNF(locales || d.locale, options);
                    };
                    SpoofedNF.prototype = OrigNF.prototype;
                    SpoofedNF.supportedLocalesOf = OrigNF.supportedLocalesOf;
                    safeDefine(Intl, "NumberFormat", { value: SpoofedNF }, "Intl.NumberFormat");
                }
            }
            catch (e) { }
        }
        try {
            if (typeof WebGLRenderingContext !== "undefined" && WebGLRenderingContext.prototype) {
                const origGetParam = WebGLRenderingContext.prototype.getParameter;
                safeDefine(WebGLRenderingContext.prototype, "getParameter", {
                    value: maskNative(function (p) {
                        if (p === 37445)
                            return d.webgl.vendor;
                        if (p === 37446)
                            return d.webgl.renderer;
                        return origGetParam.call(this, p);
                    }, "getParameter")
                }, "WebGLRenderingContext.getParameter");
            }
        }
        catch (e) { }
        try {
            if (typeof WebGL2RenderingContext !== "undefined" && WebGL2RenderingContext.prototype) {
                const origGetParam2 = WebGL2RenderingContext.prototype.getParameter;
                safeDefine(WebGL2RenderingContext.prototype, "getParameter", {
                    value: maskNative(function (p) {
                        if (p === 37445)
                            return d.webgl.vendor;
                        if (p === 37446)
                            return d.webgl.renderer;
                        return origGetParam2.call(this, p);
                    }, "getParameter")
                }, "WebGL2RenderingContext.getParameter");
            }
        }
        catch (e) { }
        if (f.canvasSpoof) {
            try {
                const origToDataURL = HTMLCanvasElement.prototype.toDataURL;
                const origToBlob = HTMLCanvasElement.prototype.toBlob;
                const injectNoise = function (canvas) {
                    try {
                        const ctx = canvas.getContext("2d");
                        if (!ctx || canvas.width === 0 || canvas.height === 0)
                            return;
                        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
                        const data = img.data;
                        const w = canvas.width;
                        for (let y = 0; y < canvas.height; y++) {
                            for (let x = 0; x < w; x++) {
                                const i = (y * w + x) * 4;
                                data[i] = Math.min(255, Math.max(0, data[i] + pixelHash(x, y, 0, seed)));
                                data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + pixelHash(x, y, 1, seed)));
                                data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + pixelHash(x, y, 2, seed)));
                            }
                        }
                        ctx.putImageData(img, 0, 0);
                    }
                    catch (e) { }
                };
                safeDefine(HTMLCanvasElement.prototype, "toDataURL", {
                    value: maskNative(function () {
                        injectNoise(this);
                        return origToDataURL.apply(this, arguments);
                    }, "toDataURL")
                }, "HTMLCanvasElement.toDataURL");
                safeDefine(HTMLCanvasElement.prototype, "toBlob", {
                    value: maskNative(function (cb) {
                        injectNoise(this);
                        return origToBlob.call(this, cb, ...Array.prototype.slice.call(arguments, 1));
                    }, "toBlob")
                }, "HTMLCanvasElement.toBlob");
                const origMeasure = CanvasRenderingContext2D.prototype.measureText;
                safeDefine(CanvasRenderingContext2D.prototype, "measureText", {
                    value: maskNative(function (text) {
                        const m = origMeasure.call(this, text);
                        const font = this.font || "";
                        const isSpoofed = d.fonts.some(function (ff) {
                            return font.includes(ff);
                        });
                        if (isSpoofed && text) {
                            const w = m.width;
                            const hashVal = pixelHash(text.length, text.charCodeAt(0) || 0, 0, seed);
                            try {
                                Object.defineProperty(m, "width", {
                                    get: function () {
                                        return w * (1 + hashVal / 50000);
                                    },
                                    configurable: true,
                                    enumerable: true
                                });
                            }
                            catch (e) { }
                        }
                        return m;
                    }, "measureText")
                }, "CanvasRenderingContext2D.measureText");
                const origGetImageData = CanvasRenderingContext2D.prototype.getImageData;
                safeDefine(CanvasRenderingContext2D.prototype, "getImageData", {
                    value: maskNative(function (sx, sy, sw, sh, settings) {
                        const img = origGetImageData.call(this, sx, sy, sw, sh, settings);
                        const data = img.data;
                        for (let y = 0; y < sh; y++) {
                            for (let x = 0; x < sw; x++) {
                                const i = (y * sw + x) * 4;
                                data[i] = Math.min(255, Math.max(0, data[i] + pixelHash(sx + x, sy + y, 0, seed)));
                                data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + pixelHash(sx + x, sy + y, 1, seed)));
                                data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + pixelHash(sx + x, sy + y, 2, seed)));
                            }
                        }
                        return img;
                    }, "getImageData")
                }, "CanvasRenderingContext2D.getImageData");
            }
            catch (e) { }
        }
        if (f.fontSpoof) {
            try {
                const fontSet = d.fonts;
                const OrigFontFaceSet = typeof FontFaceSet !== "undefined" ? FontFaceSet : EventTarget;
                const OrigFontFace = typeof FontFace !== "undefined" ? FontFace : function () { };
                const makeFontFace = function (family) {
                    try {
                        const ff = new OrigFontFace(family, 'local("' + family + '")');
                        try {
                            Object.defineProperty(ff, "status", { get: function () { return "loaded"; }, enumerable: true });
                            Object.defineProperty(ff, "loaded", { value: Promise.resolve(ff), enumerable: true });
                        }
                        catch (e) { }
                        return ff;
                    }
                    catch (e) {
                        return {
                            family: family,
                            style: "normal",
                            weight: "400",
                            stretch: "normal",
                            unicodeRange: "U+0-10FFFF",
                            variant: "normal",
                            featureSettings: "normal",
                            display: "auto",
                            status: "loaded",
                            loaded: Promise.resolve(null),
                            load: function () { return Promise.resolve(this); }
                        };
                    }
                };
                const faceCache = fontSet.map(makeFontFace);
                const spoofedSet = Object.create(OrigFontFaceSet.prototype);
                Object.defineProperty(spoofedSet, "size", { get: function () { return faceCache.length; }, enumerable: true });
                Object.defineProperty(spoofedSet, "ready", { value: Promise.resolve(spoofedSet), enumerable: true });
                Object.defineProperty(spoofedSet, "status", { value: "loaded", enumerable: true });
                Object.defineProperty(spoofedSet, "onloading", { value: null, writable: true, enumerable: true });
                Object.defineProperty(spoofedSet, "onloadingdone", { value: null, writable: true, enumerable: true });
                Object.defineProperty(spoofedSet, "onloadingerror", { value: null, writable: true, enumerable: true });
                spoofedSet.check = maskNative(function (font) {
                    const families = String(font || "").split(",").map(function (f) {
                        return f.trim().replace(/['"]/g, "").split(/\s+/).pop();
                    });
                    return families.some(function (f) {
                        return fontSet.includes(f);
                    });
                }, "check");
                spoofedSet.load = maskNative(function () {
                    return Promise.resolve([]);
                }, "load");
                spoofedSet.add = maskNative(function () {
                    return spoofedSet;
                }, "add");
                spoofedSet.delete = maskNative(function () {
                    return true;
                }, "delete");
                spoofedSet.clear = maskNative(function () { }, "clear");
                spoofedSet.has = maskNative(function (font) {
                    return fontSet.includes(font);
                }, "has");
                spoofedSet.forEach = maskNative(function (cb, thisArg) {
                    faceCache.forEach(function (f) {
                        cb.call(thisArg, f, f, spoofedSet);
                    });
                }, "forEach");
                spoofedSet.values = function () {
                    return faceCache[Symbol.iterator]();
                };
                spoofedSet.entries = function () {
                    return faceCache.map(function (f) { return [f, f]; })[Symbol.iterator]();
                };
                spoofedSet.keys = function () {
                    return faceCache[Symbol.iterator]();
                };
                spoofedSet[Symbol.iterator] = function () {
                    return faceCache[Symbol.iterator]();
                };
                if (typeof Document !== "undefined" && Document.prototype) {
                    safeDefine(Document.prototype, "fonts", { get: function () { return spoofedSet; }, configurable: true }, "Document.fonts");
                }
            }
            catch (e) { }
        }
        if (f.audioSpoof) {
            try {
                const origOffline = window.OfflineAudioContext;
                if (origOffline) {
                    safeDefine(window, "OfflineAudioContext", {
                        value: maskNative(function (ch, len, sr) {
                            const ctx = new origOffline(ch, len, sr);
                            const origRender = ctx.startRendering.bind(ctx);
                            ctx.startRendering = maskNative(function () {
                                return origRender().then(function (buffer) {
                                    for (let i = 0; i < buffer.numberOfChannels; i++) {
                                        const chData = buffer.getChannelData(i);
                                        for (let j = 0; j < chData.length; j++) {
                                            chData[j] += pixelHash(i, j, 0, seed) * 0.000001;
                                        }
                                    }
                                    return buffer;
                                });
                            }, "startRendering");
                            return ctx;
                        }, "OfflineAudioContext")
                    }, "OfflineAudioContext.window");
                }
            }
            catch (e) { }
        }
        if (f.batterySpoof) {
            try {
                if (navigator.getBattery) {
                    const origGetBattery = navigator.getBattery;
                    safeDefine(navigator, "getBattery", {
                        value: maskNative(function () {
                            return origGetBattery.call(this).then(function (b) {
                                const BatteryCtor = globalThis["BatteryManager"];
                                const BatteryProto = typeof BatteryCtor === "function" ? BatteryCtor.prototype : Object.getPrototypeOf(b);
                                safeDefine(BatteryProto, "level", { get: function () { return d.battery.level; }, enumerable: true }, "BatteryManager.level");
                                safeDefine(BatteryProto, "charging", { get: function () { return d.battery.charging; }, enumerable: true }, "BatteryManager.charging");
                                safeDefine(BatteryProto, "chargingTime", { get: function () { return d.battery.chargingTime; }, enumerable: true }, "BatteryManager.chargingTime");
                                safeDefine(BatteryProto, "dischargingTime", { get: function () { return d.battery.dischargingTime; }, enumerable: true }, "BatteryManager.dischargingTime");
                                return b;
                            });
                        }, "getBattery")
                    }, "navigator.getBattery");
                }
            }
            catch (e) { }
        }
        if (f.webRTCBlock) {
            try {
                const OrigRTC = window.RTCPeerConnection || window.webkitRTCPeerConnection;
                if (OrigRTC) {
                    const NewRTC = maskNative(function (cfg, constraints) {
                        const safeCfg = { ...(cfg || {}) };
                        if (Array.isArray(safeCfg.iceServers))
                            safeCfg.iceServers = [];
                        const pc = new OrigRTC(safeCfg, constraints);
                        const origCreateOffer = pc.createOffer.bind(pc);
                        const origCreateAnswer = pc.createAnswer.bind(pc);
                        const replaceSDP = function (sdp) {
                            if (!sdp) return sdp;
                            return String(sdp).split(/\r?\n/).map(line => {
                                if (/^a=candidate:/i.test(line)) {
                                    const parts = line.split(/\s+/);
                                    if (parts.length > 6) parts[4] = '0.0.0.0';
                                    return parts.join(' ').replace(/[a-f0-9-]+\.local/gi, 'redacted.local');
                                }
                                if (/^o=-\s+\d+\s+\d+\s+IN\s+IP4\s+/i.test(line)) return line.replace(/\s+[^\s]+$/, ' 0.0.0.0');
                                if (/^c=IN\s+IP4\s+/i.test(line)) return line.replace(/\s+[^\s]+$/, ' 0.0.0.0');
                                return line.replace(/[a-f0-9-]+\.local/gi, 'redacted.local');
                            }).join('\r\n');
                        };
                        pc.createOffer = maskNative(async function () {
                            const offer = await origCreateOffer.apply(pc, arguments);
                            offer.sdp = replaceSDP(offer.sdp);
                            return offer;
                        }, "createOffer");
                        pc.createAnswer = maskNative(async function () {
                            const answer = await origCreateAnswer.apply(pc, arguments);
                            answer.sdp = replaceSDP(answer.sdp);
                            return answer;
                        }, "createAnswer");
                        const origGetStats = pc.getStats.bind(pc);
                        pc.getStats = maskNative(async function () {
                            const stats = await origGetStats.apply(pc, arguments);
                            if (stats && typeof stats.forEach === "function") {
                                stats.forEach(function (report) {
                                    if (report.type === "candidate-pair" || report.type === "local-candidate" || report.type === "remote-candidate") {
                                        try {
                                            if (report.address)
                                                report.address = '0.0.0.0';
                                            if (report.ip)
                                                report.ip = '0.0.0.0';
                                            if (report.candidateType)
                                                report.candidateType = "host";
                                        }
                                        catch (e) { }
                                    }
                                });
                            }
                            return stats;
                        }, "getStats");
                        return pc;
                    }, "RTCPeerConnection");
                    NewRTC.prototype = OrigRTC.prototype;
                    try {
                        Object.setPrototypeOf(NewRTC, OrigRTC);
                    }
                    catch (e) { }
                    safeDefine(window, "RTCPeerConnection", { value: NewRTC }, "RTCPeerConnection.window");
                    safeDefine(window, "webkitRTCPeerConnection", { value: NewRTC }, "webkitRTCPeerConnection.window");
                }
            }
            catch (e) { }
        }
        if (f.themeSpoof || f.hdrSpoof || f.colorGamutSpoof || f.pwaSpoof) {
            try {
                const origMatch = window.matchMedia;
                safeDefine(window, "matchMedia", {
                    value: maskNative(function (query) {
                        const result = origMatch.call(window, query);
                        const spoofed = Object.create(Object.getPrototypeOf(result));
                        try {
                            Object.getOwnPropertyNames(result).forEach(function (key) {
                                try {
                                    const descriptor = Object.getOwnPropertyDescriptor(result, key);
                                    if (descriptor)
                                        Object.defineProperty(spoofed, key, descriptor);
                                }
                                catch (e) { }
                            });
                        }
                        catch (e) { }
                        let matchVal = result.matches;
                        if (query.includes("prefers-color-scheme") && f.themeSpoof) {
                            matchVal = query.includes(d.theme);
                        }
                        else if (query.includes("dynamic-range") && f.hdrSpoof) {
                            matchVal = d.hdr && query.includes("high");
                        }
                        else if (query.includes("color-gamut") && f.colorGamutSpoof) {
                            const order = ["srgb", "p3", "rec2020"];
                            const si = order.indexOf(d.gamut);
                            const qi = query.includes("rec2020") ? 2 : query.includes("p3") ? 1 : 0;
                            matchVal = qi <= si;
                        }
                        else if (query.includes("display-mode") && f.pwaSpoof) {
                            matchVal = d.pwa && query.includes("standalone");
                        }
                        try {
                            Object.defineProperty(spoofed, "matches", {
                                get: function () { return matchVal; },
                                enumerable: true,
                                configurable: true
                            });
                            Object.defineProperty(spoofed, "media", {
                                get: function () { return result.media; },
                                enumerable: true
                            });
                        }
                        catch (e) { }
                        spoofed.addEventListener = maskNative(function (type, listener, opts) {
                            if (typeof result.addEventListener === "function")
                                result.addEventListener(type, listener, opts);
                        }, "addEventListener");
                        spoofed.removeEventListener = maskNative(function (type, listener, opts) {
                            if (typeof result.removeEventListener === "function")
                                result.removeEventListener(type, listener, opts);
                        }, "removeEventListener");
                        spoofed.dispatchEvent = maskNative(function (ev) {
                            if (typeof result.dispatchEvent === "function")
                                return result.dispatchEvent(ev);
                            return true;
                        }, "dispatchEvent");
                        if (result.addListener)
                            spoofed.addListener = maskNative(function () { }, "addListener");
                        if (result.removeListener)
                            spoofed.removeListener = maskNative(function () { }, "removeListener");
                        return spoofed;
                    }, "matchMedia")
                }, "matchMedia.window");
            }
            catch (e) { }
        }
        if (f.permissionsSpoof) {
            try {
                if (navigator.permissions && typeof Permissions !== "undefined") {
                    safeDefine(Permissions.prototype, "query", {
                        value: maskNative(function (descriptor) {
                            const name = descriptor && descriptor.name;
                            const permissionMap = d.perms || {};
                            const permissionState = permissionMap[name] || "denied";
                            const PermissionStatusProto = typeof PermissionStatus !== "undefined" ? PermissionStatus.prototype : EventTarget.prototype;
                            const status = Object.create(PermissionStatusProto);
                            Object.defineProperty(status, "state", { get: function () { return permissionState; }, enumerable: true });
                            Object.defineProperty(status, "name", { get: function () { return name; }, enumerable: true });
                            Object.defineProperty(status, "onchange", { value: null, writable: true, enumerable: true });
                            return Promise.resolve(status);
                        }, "query")
                    }, "Permissions.query");
                }
            }
            catch (e) { }
        }
        if (f.mediaDevicesSpoof) {
            try {
                if (navigator.mediaDevices && typeof MediaDevices !== "undefined") {
                    safeDefine(MediaDevices.prototype, "enumerateDevices", {
                        value: maskNative(function () {
                            const devices = [];
                            const MediaInfoProto = typeof MediaDeviceInfo !== "undefined" ? MediaDeviceInfo.prototype : Object.prototype;
                            const createDevice = function (kind, id) {
                                const dev = Object.create(MediaInfoProto);
                                Object.defineProperties(dev, {
                                    deviceId: { value: id, enumerable: true, configurable: true },
                                    groupId: { value: "group-" + id, enumerable: true, configurable: true },
                                    kind: { value: kind, enumerable: true, configurable: true },
                                    label: { value: "", enumerable: true, configurable: true }
                                });
                                dev.toJSON = maskNative(function () {
                                    return {
                                        deviceId: this.deviceId,
                                        groupId: this.groupId,
                                        kind: this.kind,
                                        label: this.label
                                    };
                                }, "toJSON");
                                return dev;
                            };
                            for (let i = 0; i < d.media.ai; i++)
                                devices.push(createDevice("audioinput", "ai-" + i + "-" + seed));
                            for (let i = 0; i < d.media.ao; i++)
                                devices.push(createDevice("audiooutput", "ao-" + i + "-" + seed));
                            for (let i = 0; i < d.media.vi; i++)
                                devices.push(createDevice("videoinput", "vi-" + i + "-" + seed));
                            return Promise.resolve(devices);
                        }, "enumerateDevices")
                    }, "MediaDevices.enumerateDevices");
                    if (navigator.mediaDevices.getUserMedia) {
                        safeDefine(MediaDevices.prototype, "getUserMedia", {
                            value: maskNative(function () {
                                return Promise.reject(new DOMException("Permission denied", "NotAllowedError"));
                            }, "getUserMedia")
                        }, "MediaDevices.getUserMedia");
                    }
                    if (navigator.mediaDevices.getDisplayMedia) {
                        safeDefine(MediaDevices.prototype, "getDisplayMedia", {
                            value: maskNative(function () {
                                return Promise.reject(new DOMException("Permission denied", "NotAllowedError"));
                            }, "getDisplayMedia")
                        }, "MediaDevices.getDisplayMedia");
                    }
                }
            }
            catch (e) { }
        }
        if (f.webGPUSpoof) {
            try {
                if (typeof Navigator !== "undefined" && Navigator.prototype) {
                    if (d.webgpu) {
                        safeDefine(Navigator.prototype, "gpu", {
                            get: function () {
                                return {
                                    requestAdapter: maskNative(async function () {
                                        return {
                                            requestDevice: maskNative(async function () {
                                                return {
                                                    queue: { submit: maskNative(function () { }, "submit") },
                                                    features: new Set(["texture-compression-bc", "depth-clip-control"]),
                                                    limits: { maxTextureDimension2D: 16384, maxBindGroups: 4 },
                                                    destroy: maskNative(function () { }, "destroy"),
                                                    createShaderModule: maskNative(function () { return {}; }, "createShaderModule")
                                                };
                                            }, "requestDevice"),
                                            features: new Set(["texture-compression-bc"]),
                                            limits: { maxTextureDimension2D: 16384 },
                                            requestAdapterInfo: maskNative(async function () {
                                                return { vendor: "nvidia", architecture: "ampere", device: "NVIDIA GeForce RTX 4070", description: "" };
                                            }, "requestAdapterInfo"),
                                            isFallbackAdapter: false
                                        };
                                    }, "requestAdapter")
                                };
                            },
                            configurable: true
                        }, "Navigator.gpu");
                    }
                    else {
                        safeDefine(Navigator.prototype, "gpu", { get: function () { return undefined; }, configurable: true }, "Navigator.gpu");
                    }
                }
            }
            catch (e) { }
        }
        if (f.referrerSpoof) {
            try {
                if (typeof Document !== "undefined" && Document.prototype) {
                    safeDefine(Document.prototype, "referrer", { get: function () { return d.referrer; }, configurable: true }, "Document.referrer");
                }
            }
            catch (e) { }
        }
        if (f.pwaSpoof) {
            try {
                if (typeof Navigator !== "undefined" && Navigator.prototype) {
                    safeDefine(Navigator.prototype, "standalone", { get: function () { return d.pwa; }, configurable: true }, "Navigator.standalone");
                }
            }
            catch (e) { }
        }
        if (f.touchSpoof && d.touch === 0) {
            try {
                safeDefine(window, "ontouchstart", { get: function () { return undefined; }, configurable: true }, "Window.ontouchstart");
                safeDefine(window, "ontouchend", { get: function () { return undefined; }, configurable: true }, "Window.ontouchend");
                safeDefine(window, "ontouchmove", { get: function () { return undefined; }, configurable: true }, "Window.ontouchmove");
                safeDefine(window, "ontouchcancel", { get: function () { return undefined; }, configurable: true }, "Window.ontouchcancel");
                if (typeof Document !== "undefined" && Document.prototype) {
                    safeDefine(Document.prototype, "ontouchstart", { get: function () { return undefined; }, configurable: true }, "Document.ontouchstart");
                    safeDefine(Document.prototype, "ontouchend", { get: function () { return undefined; }, configurable: true }, "Document.ontouchend");
                    safeDefine(Document.prototype, "ontouchmove", { get: function () { return undefined; }, configurable: true }, "Document.ontouchmove");
                    safeDefine(Document.prototype, "ontouchcancel", { get: function () { return undefined; }, configurable: true }, "Document.ontouchcancel");
                }
            }
            catch (e) { }
        }
        if (f.orientationSpoof) {
            try {
                if (typeof ScreenOrientation !== "undefined" && screen.orientation) {
                    safeDefine(ScreenOrientation.prototype, "type", { get: function () { return d.orientation.type; }, enumerable: true }, "ScreenOrientation.type");
                    safeDefine(ScreenOrientation.prototype, "angle", { get: function () { return d.orientation.angle; }, enumerable: true }, "ScreenOrientation.angle");
                }
            }
            catch (e) { }
        }
        if (f.geoSpoof) {
            try {
                if (navigator.geolocation && typeof Navigator !== "undefined" && Navigator.prototype) {
                    safeDefine(Navigator.prototype, "geolocation", {
                        get: function () {
                            return {
                                getCurrentPosition: maskNative(function (success, error) {
                                    if (d.geo && typeof success === "function") {
                                        success({
                                            coords: {
                                                latitude: d.geo.lat,
                                                longitude: d.geo.lon,
                                                accuracy: d.geo.acc,
                                                altitude: null,
                                                altitudeAccuracy: null,
                                                heading: null,
                                                speed: null
                                            },
                                            timestamp: Date.now()
                                        });
                                    }
                                    else if (typeof error === "function") {
                                        error(new DOMException("User denied geolocation", "PermissionDeniedError"));
                                    }
                                }, "getCurrentPosition"),
                                watchPosition: maskNative(function (success, error) {
                                    if (d.geo && typeof success === "function") {
                                        success({
                                            coords: {
                                                latitude: d.geo.lat,
                                                longitude: d.geo.lon,
                                                accuracy: d.geo.acc,
                                                altitude: null,
                                                altitudeAccuracy: null,
                                                heading: null,
                                                speed: null
                                            },
                                            timestamp: Date.now()
                                        });
                                    }
                                    else if (typeof error === "function") {
                                        error(new DOMException("User denied geolocation", "PermissionDeniedError"));
                                    }
                                    return Math.floor(Math.random() * 1000000);
                                }, "watchPosition"),
                                clearWatch: maskNative(function () { }, "clearWatch")
                            };
                        },
                        configurable: true
                    }, "Navigator.geolocation");
                }
            }
            catch (e) { }
        }
        if (f.speechSpoof) {
            try {
                if (typeof speechSynthesis !== "undefined" && typeof SpeechSynthesis !== "undefined") {
                    safeDefine(SpeechSynthesis.prototype, "getVoices", {
                        value: maskNative(function () {
                            if (d.speech && d.speech.voices && d.speech.voices.length) {
                                const SpeechVoiceProto = typeof SpeechSynthesisVoice !== "undefined" ? SpeechSynthesisVoice.prototype : Object.prototype;
                                return d.speech.voices.map(function (name, i) {
                                    const v = Object.create(SpeechVoiceProto);
                                    Object.defineProperties(v, {
                                        name: { value: name, enumerable: true },
                                        lang: { value: d.lang, enumerable: true },
                                        voiceURI: { value: name, enumerable: true },
                                        default: { value: i === 0, enumerable: true },
                                        localService: { value: true, enumerable: true }
                                    });
                                    return v;
                                });
                            }
                            return [];
                        }, "getVoices")
                    }, "SpeechSynthesis.getVoices");
                }
            }
            catch (e) { }
        }
        if (f.bluetoothSpoof) {
            try {
                const BluetoothCtor = globalThis["Bluetooth"];
                if (navigator.bluetooth && typeof BluetoothCtor === "function") {
                    safeDefine(BluetoothCtor.prototype, "requestDevice", {
                        value: maskNative(function () {
                            return Promise.reject(new DOMException("User denied", "NotFoundError"));
                        }, "requestDevice")
                    }, "Bluetooth.requestDevice");
                }
            }
            catch (e) { }
        }
        if (f.usbSpoof) {
            try {
                const USBCtor = globalThis["USB"];
                if (navigator.usb && typeof USBCtor === "function") {
                    safeDefine(USBCtor.prototype, "requestDevice", {
                        value: maskNative(function () {
                            return Promise.reject(new DOMException("User denied", "NotFoundError"));
                        }, "requestDevice")
                    }, "USB.requestDevice");
                }
            }
            catch (e) { }
        }
        if (f.storageSpoof) {
            try {
                if (navigator.storage && navigator.storage.estimate && typeof StorageManager !== "undefined") {
                    safeDefine(StorageManager.prototype, "estimate", {
                        value: maskNative(function () {
                            return Promise.resolve({
                                quota: d.storage.quota,
                                usage: d.storage.usage,
                                usageDetails: {}
                            });
                        }, "estimate")
                    }, "StorageManager.estimate");
                    if (StorageManager.prototype.persisted) {
                        safeDefine(StorageManager.prototype, "persisted", {
                            value: maskNative(function () {
                                return Promise.resolve(d.storage.persisted);
                            }, "persisted")
                        }, "StorageManager.persisted");
                    }
                }
            }
            catch (e) { }
        }
    }
    function computeLifecycle() {
        const marker = loadRestartMarker();
        if (marker && marker.revision === state.revision) {
            clearRestartMarker();
            state.lifecycle = STATES.READY_AFTER_RESTART;
            return {
                launch: false,
                validRestart: true
            };
        }
        if (marker && marker.revision !== state.revision) {
            clearRestartMarker();
            state.lifecycle = STATES.RESTART_REQUIRED;
            return {
                launch: false,
                validRestart: false
            };
        }
        state.lifecycle = STATES.IDLE;
        return {
            launch: false,
            validRestart: false
        };
    }
    function registerListener(target, type, handler, options) {
        if (!target || typeof target.addEventListener !== "function")
            return;
        target.addEventListener(type, handler, options);
        const disposer = function () {
            try {
                target.removeEventListener(type, handler, options);
            }
            catch (e) { }
        };
        state.listeners.add(disposer);
        return disposer;
    }
    function registerTimer(id, clearFn) {
        state.timers.add(function () {
            try {
                clearFn(id);
            }
            catch (e) { }
        });
        return id;
    }
    function registerFrame(id) {
        state.frames.add(id);
        return id;
    }
    function cancelAllRuntimeTasks() {
        state.listeners.forEach(function (dispose) {
            try {
                dispose();
            }
            catch (e) { }
        });
        state.listeners.clear();
        state.timers.forEach(function (clear) {
            try {
                clear();
            }
            catch (e) { }
        });
        state.timers.clear();
        state.frames.forEach(function (id) {
            try {
                cancelAnimationFrame(id);
            }
            catch (e) { }
        });
        state.frames.clear();
        state.observers.forEach(function (observer) {
            try {
                observer.disconnect();
            }
            catch (e) { }
        });
        state.observers.clear();
    }
    function createSVG(content, viewBox, extra) {
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", viewBox || "0 0 24 24");
        svg.setAttribute("fill", "none");
        if (extra) {
            Object.keys(extra).forEach(function (key) {
                svg.setAttribute(key, extra[key]);
            });
        }
        const wrapper = document.createElementNS(NS, "g");
        wrapper.innerHTML = content;
        while (wrapper.firstChild)
            svg.appendChild(wrapper.firstChild);
        return svg;
    }
    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className)
            node.className = className;
        if (text !== undefined)
            node.textContent = text;
        return node;
    }
    function iconBox(icon) {
        const box = el("div", "lk-icon-box");
        box.setAttribute("aria-hidden", "true");
        const path = SVG_PATHS[icon] || SVG_PATHS.generic;
        box.appendChild(createSVG(path, "0 0 24 24", { "focusable": "false", "aria-hidden": "true" }));
        return box;
    }
    function appendActionIcon(button, icon) {
        const svg = createSVG(SVG_PATHS[icon] || SVG_PATHS.generic, "0 0 24 24", { "focusable": "false", "aria-hidden": "true" });
        svg.classList.add("lk-inline-action-icon");
        button.prepend(svg);
        button.classList.add("has-icon");
        return button;
    }
    function makeTile(title, description, icon, action, ariaLabel) {
        const button = el("button", "lk-tile");
        button.type = "button";
        button.tabIndex = 0;
        button.setAttribute("aria-label", ariaLabel || title);
        button.appendChild(iconBox(icon));
        const text = el("div", "munitos-tile-text");
        text.appendChild(el("h3", "", title));
        if (description)
            text.appendChild(el("p", "", description));
        button.appendChild(text);
        registerListener(button, "click", action);
        registerListener(button, "keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                action(event);
            }
        });
        return button;
    }
    function makeHeader(title, backRoute) {
        const header = el("div", "lk-header");
        const back = el("button", "lk-back-btn" + (backRoute ? " show" : ""));
        back.type = "button";
        back.setAttribute("aria-label", "Back");
        back.title = "Back";
        back.appendChild(createSVG(SVG_PATHS.back, "0 0 24 24", {
            "stroke": "currentColor",
            "stroke-width": "1.4"
        }));
        if (backRoute) {
            registerListener(back, "click", function () {
                navigate(backRoute);
            });
            registerListener(back, "keydown", function (event) {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    navigate(backRoute);
                }
            });
        }
        header.appendChild(back);
        header.appendChild(el("h1", "lk-title", title));
        return header;
    }
    function createScreen(id, title, backRoute) {
        const screen = el("section", "lk-screen");
        screen.dataset.route = id;
        screen.setAttribute("aria-labelledby", "lk-title-" + id);
        const header = makeHeader(title, backRoute);
        const titleNode = header.querySelector(".lk-title");
        if (titleNode)
            titleNode.id = "lk-title-" + id;
        screen.appendChild(header);
        state.screens.set(id, screen);
        return screen;
    }
    function createMainScreen() {
        const screen = createScreen("main", "MUNITOS Recovery", null);
        const grid = el("div", "lk-grid");
        grid.appendChild(makeTile("Run MUNITOS", "Start the MUNITOS environment", "run", function () {
            navigate("run-light-munitos");
        }));
        grid.appendChild(makeTile("System Recovery", "Repair and restore system tools", "recovery", function () {
            navigate("system-recovery");
        }));
        screen.appendChild(grid);
        const more = appendActionIcon(el("button", "lk-more-link", "Online Help"), "help");
        more.type = "button";
        more.setAttribute("aria-label", "Open Online Help");
        registerListener(more, "click", function () {
            navigate("online-help");
        });
        registerListener(more, "keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                navigate("online-help");
            }
        });
        screen.appendChild(more);
        return screen;
    }
    function createRunScreen() {
        const screen = createScreen("run-light-munitos", "Run MUNITOS", "main");
        const content = el("div", "lk-sub-content");
        const p1 = el("p", "", "Start the MUNITOS environment and continue to the secure desktop.");
        const p2 = el("p", "");
        const badge = el("span", "munitos-status-badge ready", "Environment Ready");
        p2.appendChild(badge);
        const action = appendActionIcon(el("button", "lk-action-link", "Run MUNITOS"), "play");
        action.type = "button";
        registerListener(action, "click", function () {
            runMUNITOS();
        });
        registerListener(action, "keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                runMUNITOS();
            }
        });
        content.appendChild(p1);
        content.appendChild(p2);
        content.appendChild(action);
        screen.appendChild(content);
        return screen;
    }
    function createSystemRecoveryScreen() {
        const screen = createScreen("system-recovery", "System Recovery", "main");
        const grid = el("div", "lk-grid");
        const spoofTile = makeTile("Enable Spoofing", "Fingerprint protection is currently OFF", "spoof", toggleFingerprintSpoof);
        spoofTile.dataset.component = "spoof-toggle";
        const iconTile = makeTile("Country / Region", "Current: United States", "country", function () {
            navigate("country-select");
        });
        iconTile.dataset.component = "country";
        const featureTile = makeTile("Browser Features", "Configure fingerprint protection features", "feature", function () {
            navigate("feature-settings");
        });
        featureTile.dataset.component = "features";
        const profileTile = makeTile("Profile Selection", "Current: MUNITOS Linux", "profile", function () {
            navigate("profile-select");
        });
        profileTile.dataset.component = "profile";
        const resetTile = makeTile("Reset Factory Defaults", "Restore all spoofing settings to defaults", "reset", resetFingerprintSpoof);
        const reinstallTile = makeTile("Reinstall MUNITOS", "Review and confirm a full site-data reset", "reinstall", function () { navigate("reinstall-confirm"); });
        grid.appendChild(spoofTile);
        grid.appendChild(iconTile);
        grid.appendChild(featureTile);
        grid.appendChild(profileTile);
        grid.appendChild(resetTile);
        grid.appendChild(reinstallTile);
        screen.appendChild(grid);
        return screen;
    }
    function createReinstallScreen() {
        const screen = createScreen("reinstall-confirm", "Reinstall MUNITOS", "system-recovery");
        const content = el("div", "lk-sub-content");
        content.appendChild(el("p", "", "This will permanently erase data stored for this site in the current browser profile, then reload MUNITOS with a clean local state."));
        content.appendChild(el("p", "", "The reset attempts to clear localStorage, sessionStorage, all script-accessible cookies, every IndexedDB database, Cache Storage, Service Worker registrations, Origin Private File System files, and named Storage Buckets."));
        content.appendChild(el("p", "", "Browser security does not allow a web page to remove HttpOnly cookies or the browser-managed HTTP disk cache. Session Storage in other tabs is isolated and cannot be cleared from this tab."));
        const actions = el("div", "munitos-modal-actions");
        const confirm = appendActionIcon(el("button", "munitos-modal-btn primary", "Confirm Reinstall"), "install");
        confirm.type = "button";
        confirm.dataset.reinstallConfirm = "1";
        const status = el("p", "", "Nothing will be deleted until you confirm.");
        status.dataset.reinstallStatus = "1";
        status.setAttribute("role", "status");
        status.setAttribute("aria-live", "polite");
        actions.appendChild(confirm);
        content.appendChild(actions);
        content.appendChild(status);
        registerListener(confirm, "click", function () {
            reinstallMUNITOS(confirm, status);
        });
        screen.appendChild(content);
        return screen;
    }
    function createOnlineHelpScreen() {
        const screen = createScreen("online-help", "Online Help", "main");
        const content = el("div", "lk-sub-content");
        content.appendChild(el("p", "", "Get help, documentation, recovery guides, and troubleshooting information online."));
        const action = appendActionIcon(el("button", "lk-action-link", "Open MUNITOS Support"), "support");
        action.type = "button";
        registerListener(action, "click", openSupport);
        registerListener(action, "keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openSupport();
            }
        });
        content.appendChild(action);
        screen.appendChild(content);
        return screen;
    }
    function createCountryScreen() {
        const screen = createScreen("country-select", "Country / Region", "system-recovery");
        const grid = el("div", "munitos-country-grid");
        grid.dataset.component = "country-grid";
        screen.appendChild(grid);
        return screen;
    }
    function createFeatureScreen() {
        const screen = createScreen("feature-settings", "Browser Features", "system-recovery");
        const grid = el("div", "munitos-feature-grid");
        grid.dataset.component = "feature-grid";
        screen.appendChild(grid);
        return screen;
    }
    function createProfileScreen() {
        const screen = createScreen("profile-select", "Profile Selection", "system-recovery");
        const grid = el("div", "munitos-country-grid mun-profile-choice-grid");
        grid.classList.remove("mun-");
        grid.dataset.component = "profile-grid";
        screen.appendChild(grid);
        return screen;
    }
    function buildUI() {
        state.root = el("div", "");
        state.root.id = "munitos-recovery-runtime";
        state.root.setAttribute("role", "application");
        state.root.setAttribute("aria-label", "MUNITOS Recovery");
        const bgWrap = el("div", "lk-bg-wrap");
        bgWrap.setAttribute("aria-hidden", "true");
        const bgLogo = el("div", "lk-bg");
        const logoURL = new URL(`assets/js/apps/munitos/logo.svg?v=${FILE_VERSION}`, document.baseURI).href;
        bgLogo.style.backgroundImage = "url(\"" + logoURL.replace(/\"/g, "%22") + "\")";
        bgWrap.appendChild(bgLogo);
        bgWrap.appendChild(el("div", "lk-bg-vignette"));
        state.root.appendChild(bgWrap);
        state.app = el("div", "lk-app");
        const screens = [
            createMainScreen(),
            createRunScreen(),
            createSystemRecoveryScreen(),
            createOnlineHelpScreen(),
            createCountryScreen(),
            createFeatureScreen(),
            createProfileScreen(),
            createReinstallScreen()
        ];
        screens.forEach(function (screen) {
            state.app.appendChild(screen);
        });
        state.root.appendChild(state.app);
        document.documentElement.appendChild(state.root);
        if (typeof MutationObserver === 'function' && !state.rootObserver) {
            state.rootObserver = new MutationObserver(() => {
                if (!state.destroyed && state.lifecycle !== STATES.RUNNING && state.root && !state.root.isConnected) {
                    try { document.documentElement.appendChild(state.root); } catch { }
                }
            });
            state.rootObserver.observe(document.documentElement, { childList: true });
        }
        renderCountries();
        renderFeatures();
        renderProfiles();
        updateUI();
        navigate(state.route, true);
    }
    function updateUI() {
        if (!state.root)
            return;
        const recovery = state.screens.get("system-recovery");
        if (recovery) {
            const spoofTile = recovery.querySelector('[data-component="spoof-toggle"]');
            const countryTile = recovery.querySelector('[data-component="country"]');
            const profileTile = recovery.querySelector('[data-component="profile"]');
            if (spoofTile) {
                const text = spoofTile.querySelector(".munitos-tile-text");
                if (text) {
                    const h3 = text.querySelector("h3");
                    const p = text.querySelector("p");
                    let badge = text.querySelector("[data-spoof-badge]");
                    if (!badge) {
                        badge = el("span", "munitos-status-badge", "");
                        badge.dataset.spoofBadge = "true";
                        text.appendChild(badge);
                    }
                    if (state.config.enabled) {
                        if (h3)
                            h3.textContent = "Disable Spoofing";
                        if (p)
                            p.textContent = "Fingerprint protection is currently ON";
                        badge.textContent = "ON";
                        badge.className = "munitos-status-badge on";
                        badge.hidden = false;
                    }
                    else {
                        if (h3)
                            h3.textContent = "Enable Spoofing";
                        if (p)
                            p.textContent = "Fingerprint protection is currently OFF";
                        badge.textContent = "OFF";
                        badge.className = "munitos-status-badge off";
                        badge.hidden = false;
                    }
                }
            }
            if (countryTile) {
                const text = countryTile.querySelector(".munitos-tile-text");
                const country = COUNTRIES[state.config.country] || COUNTRIES.US;
                if (text) {
                    const p = text.querySelector("p");
                    if (p)
                        p.textContent = "Current: " + country.name;
                    let badge = text.querySelector("[data-country-badge]");
                    if (!badge) {
                        badge = el("span", "munitos-status-badge current", "");
                        badge.dataset.countryBadge = "true";
                        text.appendChild(badge);
                    }
                    badge.textContent = state.config.country;
                }
            }
            if (profileTile) {
                const text = profileTile.querySelector(".munitos-tile-text");
                const profileName = PROFILES[state.config.profile]?.name || state.config.profile;
                if (text) {
                    const p = text.querySelector("p");
                    if (p)
                        p.textContent = "Current: " + profileName;
                    let badge = text.querySelector("[data-profile-current]");
                    if (!badge) {
                        badge = el("span", "munitos-status-badge current", "");
                        badge.dataset.profileCurrent = "true";
                        text.appendChild(badge);
                    }
                    badge.textContent = PROFILES[state.config.profile]?.badge || String(state.config.profile).toUpperCase();
                }
            }
        }
        const profileScreen = state.screens.get("profile-select");
        if (profileScreen) {
            profileScreen.querySelectorAll("[data-profile-badge]").forEach(function (badge) {
                badge.hidden = badge.dataset.profileBadge !== state.config.profile;
            });
        }
    }
    function renderCountries() {
        if (!state.root)
            return;
        const grid = state.root.querySelector('[data-component="country-grid"]');
        if (!grid)
            return;
        const fragment = document.createDocumentFragment();
        Object.entries(COUNTRIES).forEach(function (entry) {
            const code = entry[0];
            const data = entry[1];
            const item = el("button", "munitos-country-item" + (code === state.config.country ? " selected" : ""));
            item.type = "button";
            item.tabIndex = 0;
            item.setAttribute("aria-label", code + " - " + data.name);
            appendActionIcon(item, "country");
            const label = el("span", "", code + " - " + data.name + " - " + data.language);
            item.appendChild(label);
            if (code === state.config.country) {
                item.appendChild(el("span", "munitos-status-badge current", "CURRENT"));
            }
            registerListener(item, "click", function () {
                setCountry(code);
            });
            registerListener(item, "keydown", function (event) {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setCountry(code);
                }
            });
            fragment.appendChild(item);
        });
        grid.replaceChildren(fragment);
    }
    function renderFeatures() {
        if (!state.root)
            return;
        const grid = state.root.querySelector('[data-component="feature-grid"]');
        if (!grid)
            return;
        const fragment = document.createDocumentFragment();
        Object.keys(DEFAULT_CONFIG.features).forEach(function (key) {
            const isOn = Boolean(state.config.features[key]);
            const item = el("button", "munitos-feature-item");
            item.type = "button";
            item.tabIndex = 0;
            item.setAttribute("aria-label", FEATURE_LABELS[key] || key);
            item.setAttribute("aria-pressed", String(isOn));
            appendActionIcon(item, "feature");
            item.appendChild(el("span", "", FEATURE_LABELS[key] || key));
            item.appendChild(el("span", "munitos-status-badge " + (isOn ? "on" : "off"), isOn ? "ON" : "OFF"));
            registerListener(item, "click", function () {
                toggleFeature(key);
            });
            registerListener(item, "keydown", function (event) {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    toggleFeature(key);
                }
            });
            fragment.appendChild(item);
        });
        grid.replaceChildren(fragment);
    }
    function renderProfiles() {
        if (!state.root) return;
        const grid = state.root.querySelector('[data-component="profile-grid"]');
        if (!grid) return;
        const fragment = document.createDocumentFragment();
        Object.entries(PROFILES).sort((a, b) => a[1].name.localeCompare(b[1].name)).forEach(function ([id, profile]) {
            const selected = id === state.config.profile;
            const item = el("button", "munitos-country-item mun-profile-item" + (selected ? " selected" : ""));
            item.type = "button";
            item.dataset.profileId = id;
            item.setAttribute("aria-label", profile.name + " - " + profile.description);
            item.setAttribute("aria-pressed", String(selected));
            const choice = el("span", "mun-profile-choice");
            choice.appendChild(iconBox(profile.icon));
            const copy = el("span", "mun-profile-copy");
            copy.appendChild(el("strong", "", profile.name));
            copy.appendChild(el("small", "", profile.description));
            choice.appendChild(copy);
            item.appendChild(choice);
            const badge = el("span", "munitos-status-badge current", "CURRENT");
            badge.dataset.profileBadge = id;
            badge.hidden = !selected;
            item.appendChild(badge);
            registerListener(item, "click", function () { setProfile(id); });
            registerListener(item, "keydown", function (event) {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setProfile(id);
                }
            });
            fragment.appendChild(item);
        });
        grid.replaceChildren(fragment);
    }
    function navigate(route, immediate) {
        if (!ROUTES.includes(route) || state.destroyed)
            return;
        const previous = state.screens.get(state.route);
        const target = state.screens.get(route);
        if (!target)
            return;
        const activeEl = document.activeElement;
        if (activeEl && activeEl !== document.body && activeEl !== document.documentElement) {
            if (activeEl.blur)
                activeEl.blur();
        }
        state.route = route;
        state.screens.forEach(function (screen) {
            screen.classList.remove("active");
            screen.setAttribute("aria-hidden", "true");
            screen.inert = true;
        });
        target.classList.add("active");
        target.setAttribute("aria-hidden", "false");
        target.inert = false;
        updateUI();
    }
    function showModal() {
        if (!state.root || state.modal)
            return;
        const layer = el("div", "munitos-modal-layer");
        layer.setAttribute("role", "presentation");
        const modal = el("div", "lk-modal");
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        modal.setAttribute("aria-labelledby", "lk-restart-title");
        const title = el("h2", "", "Restart required");
        title.id = "lk-restart-title";
        const message = el("p", "", "This profile was just applied.\n\nFor the new profile to take effect correctly, this page must be restarted at least once.");
        const actions = el("div", "munitos-modal-actions");
        const back = appendActionIcon(el("button", "munitos-modal-btn", "Back"), "back");
        back.type = "button";
        const restart = appendActionIcon(el("button", "munitos-modal-btn primary", "Restart and Run"), "restart");
        restart.type = "button";
        actions.appendChild(back);
        actions.appendChild(restart);
        modal.appendChild(title);
        modal.appendChild(message);
        modal.appendChild(actions);
        layer.appendChild(modal);
        state.root.appendChild(layer);
        state.modal = {
            layer: layer,
            modal: modal,
            back: back,
            restart: restart
        };
        registerListener(back, "click", function () {
            closeModal();
        });
        registerListener(restart, "click", function () {
            restartAndRun();
        });
        registerListener(layer, "mousedown", function (event) {
            if (event.target === layer)
                closeModal();
        });
        registerListener(restart, "keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                restartAndRun();
            }
        });
        try {
            restart.focus({ preventScroll: true });
        }
        catch (e) {
            restart.focus();
        }
    }
    function closeModal() {
        if (!state.modal)
            return;
        const layer = state.modal.layer;
        state.modal = null;
        if (layer && layer.parentNode)
            layer.parentNode.removeChild(layer);
    }
    function runMUNITOS() {
        if (state.launchLock || state.destroyed)
            return;
        if (hasPendingRestart()) {
            showModal();
            return;
        }
        launchMUNITOS();
    }
    function restartAndRun() {
        if (state.launchLock || !state.modal)
            return;
        state.launchLock = true;
        const button = state.modal.restart;
        if (button)
            button.disabled = true;
        state.lifecycle = STATES.RESTART_REQUESTED;
        saveRevision();
        saveRestartMarker();
        launchAfterReloadFlag();
        try {
            window.dispatchEvent(new CustomEvent("munitos-recovery-restart-requested", {
                detail: { revision: state.revision }
            }));
        }
        catch (e) { }
        window.location.reload();
    }
    function launchAfterReloadFlag() {
        safeStorageSet(sessionStorage, STORE.RESTART, JSON.stringify({
            revision: state.revision,
            requestedAt: Date.now()
        }));
    }
    function launchMUNITOS() {
        if (state.launchLock || state.destroyed)
            return;
        state.launchLock = true;
        state.lifecycle = STATES.RUNNING;
        try {
            restoreAll();
        }
        catch (e) { }
        try {
            window.dispatchEvent(new CustomEvent("munitos-recovery-launch", {
                detail: {
                    profile: state.config.profile,
                    country: state.config.country,
                    enabled: state.config.enabled,
                    revision: state.revision,
                    state: STATES.RUNNING
                }
            }));
        }
        catch (e) { }
        cleanupRecoveryRuntime({ force: true });
    }
    function toggleFingerprintSpoof() {
        if (state.destroyed)
            return;
        const before = snapshotConfig();
        state.config.enabled = !state.config.enabled;
        if (before === snapshotConfig())
            return;
        saveConfig();
        createRevision();
        state.lifecycle = STATES.CONFIG_CHANGED;
        if (state.config.enabled) {
            applySpoofing(state.config.profile);
        }
        else {
            restoreAll();
        }
        updateUI();
    }
    function resetFingerprintSpoof() {
        if (state.destroyed)
            return;
        const before = snapshotConfig();
        state.config = deepClone(DEFAULT_CONFIG);
        if (before === snapshotConfig()) {
            updateUI();
            return;
        }
        saveConfig();
        createRevision();
        state.lifecycle = STATES.CONFIG_CHANGED;
        restoreAll();
        updateUI();
        renderCountries();
        renderFeatures();
        renderProfiles();
    }
    function setProfile(name) {
        if (!PROFILES[name])
            return;
        const before = snapshotConfig();
        state.config.profile = name;
        state.config.enabled = true;
        if (before === snapshotConfig()) {
            updateUI();
            return;
        }
        saveConfig();
        createRevision();
        state.lifecycle = STATES.CONFIG_CHANGED;
        applySpoofing(name);
        updateUI();
        renderProfiles();
    }
    function setCountry(code) {
        if (!COUNTRIES[code])
            return;
        const before = snapshotConfig();
        state.config.country = code;
        if (before === snapshotConfig()) {
            renderCountries();
            updateUI();
            return;
        }
        saveConfig();
        createRevision();
        state.lifecycle = STATES.CONFIG_CHANGED;
        clearRestartMarker();
        if (state.config.enabled)
            applySpoofing(state.config.profile);
        renderCountries();
        updateUI();
    }
    function toggleFeature(key) {
        if (!Object.prototype.hasOwnProperty.call(DEFAULT_CONFIG.features, key))
            return;
        const before = snapshotConfig();
        state.config.features[key] = !Boolean(state.config.features[key]);
        if (before === snapshotConfig()) {
            renderFeatures();
            return;
        }
        saveConfig();
        createRevision();
        state.lifecycle = STATES.CONFIG_CHANGED;
        if (state.config.enabled)
            applySpoofing(state.config.profile);
        renderFeatures();
        updateUI();
    }
    function openSupport() {
        window.location.href = "https://munitos.github.io/support";
    }
    async function reinstallMUNITOS(button, status) {
        if (state.destroyed || state.launchLock) return;
        state.launchLock = true;
        if (button) {
            button.disabled = true;
            button.textContent = "Clearing site data…";
        }
        if (status) status.textContent = "Clearing browser data for this site…";
        try {
            const result = await resetOriginData();
            if (result.errors.length) {
                state.launchLock = false;
                if (button) {
                    button.disabled = false;
                    button.textContent = "Retry Reinstall";
                }
                if (status) status.textContent = `Some site data could not be cleared. Close other MUNITOS tabs, then retry. ${result.errors.slice(0, 3).join("; ")}`;
                console.error("[MUNITOS] Reinstall reset was incomplete:", result);
                return;
            }
            console.info("[MUNITOS] Reinstall reset completed for browser-accessible origin data.", result);
            window.location.reload();
        } catch (error) {
            state.launchLock = false;
            if (button) {
                button.disabled = false;
                button.textContent = "Retry Reinstall";
            }
            if (status) status.textContent = `Reinstall could not complete: ${error?.message || error}`;
            console.error("[MUNITOS] Reinstall reset failed:", error);
        }
    }
    async function waitForCoreApi() {
        if (globalThis.MUNITOSCoreAPI) return globalThis.MUNITOSCoreAPI;
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => { globalThis.removeEventListener('MUNITOSCoreReady', onReady); reject(new Error('MUNITOS_CORE_NOT_READY')); }, 15000);
            const onReady = () => { clearTimeout(timer); globalThis.removeEventListener('MUNITOSCoreReady', onReady); resolve(); };
            globalThis.addEventListener('MUNITOSCoreReady', onReady, { once: true });
        });
        return globalThis.MUNITOSCoreAPI;
    }
    async function boot() {
        await loadBiosCatalogs();
        state.config = loadConfig();
        state.revision = loadRevision();
        markBiosBootstrapReady();
        const core = await waitForCoreApi();
        await core.lifecycle.boot();
        recordRuntimeBoot(core.filesystem);
        state.config = loadConfig();
        state.revision = loadRevision();
        const lifecycleResult = computeLifecycle();
        if (state.config.enabled && !lifecycleResult.launch) {
            applySpoofing(state.config.profile);
        }
        if (lifecycleResult.launch) {
            state.config = loadConfig();
            state.revision = loadRevision();
            applySpoofing(state.config.profile);
            launchMUNITOS();
            return;
        }
        buildUI();
    }
    function cleanupRecoveryRuntime(options = {}) {
        if (state.destroyed)
            return false;
        if (options.force !== true && state.lifecycle !== STATES.RUNNING) return false;
        state.destroyed = true;
        closeModal();
        cancelAllRuntimeTasks();
        try { state.rootObserver?.disconnect(); } catch { }
        state.rootObserver = null;
        state.cleanupFns.forEach(function (dispose) {
            try {
                dispose();
            }
            catch (e) { }
        });
        state.cleanupFns.clear();
        if (state.root && state.root.parentNode) {
            try {
                state.root.parentNode.removeChild(state.root);
            }
            catch (e) { }
        }
        state.screens.clear();
        state.root = null;
        state.app = null;
        state.modal = null;
        return true;
    }
    try { Object.defineProperty(globalThis, 'MUNITOSBIOSStorageBridge', { value: Object.freeze({ migrateToVfs: migrateBiosStorageToVfs, snapshot: () => Object.freeze({ config: deepClone(state.config || DEFAULT_CONFIG), revision: Number(state.revision) || 0 }) }), writable: false, configurable: true, enumerable: false }); } catch { }
    boot().catch(error => {
        console.error('[MUNITOS BIOS] Required catalog failed to load:', error);
        const failure = document.createElement('div');
        failure.setAttribute('role', 'alert');
        failure.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:24px;background:#101318;color:#fff;font:16px/1.6 system-ui,sans-serif;text-align:center';
        failure.textContent = `MUNITOS BIOS could not start because its required country/profile catalog is unavailable or invalid. ${error?.message || error}`;
        document.documentElement.appendChild(failure);
    });
})();
