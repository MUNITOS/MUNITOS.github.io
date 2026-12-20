(() => {
    'use strict';
    const UI_CONFIG = Object.freeze({ windowThreshold: 120 });
    const initializeTheme = () => {
        const root = globalThis.document?.documentElement;
        if (!root) return 'dark';
        root.dataset.theme = 'dark';
        const applyPreferences = () => {
            try {
                const visual = JSON.parse(globalThis.localStorage?.getItem('munitos.settings.visual.v1') || '{}');
                const terminal = JSON.parse(globalThis.localStorage?.getItem('munitos.terminal.preferences.v1') || '{}');
                root.dataset.theme = visual.theme === 'light' ? 'light' : 'dark';
                const fontSize = Number(terminal.fontSize);
                root.style.setProperty('--munitos-terminal-font-size', `${Number.isFinite(fontSize) ? Math.min(20, Math.max(10, fontSize)) : 13}px`);
                root.dataset.terminalCursorStyle = ['block','line','underline'].includes(terminal.cursorStyle) ? terminal.cursorStyle : 'block';
            } catch { root.dataset.theme = 'dark'; }
        };
        applyPreferences();
        globalThis.addEventListener?.('storage', event => {
            if (['munitos.settings.visual.v1', 'munitos.terminal.preferences.v1'].includes(event?.key)) applyPreferences();
        });
        return root.dataset.theme;
    };
    initializeTheme();
    const renderState = { enabled: false, mode: 'auto', observer: null, touched: new WeakMap() };
    const safe = (fn, fallback = undefined) => { try { return typeof fn === 'function' ? fn() : fallback; } catch { return fallback; } };
    const renderOptimizer = {
        apply(node) {
            if (!node?.style || node.dataset?.munitosRenderOptimized === '1') return false;
            renderState.touched.set(node, { contentVisibility: node.style.contentVisibility, contain: node.style.contain, containIntrinsicSize: node.style.containIntrinsicSize });
            node.style.contentVisibility = 'auto';
            node.style.contain = 'layout paint style';
            node.style.containIntrinsicSize = 'auto 76px';
            node.dataset.munitosRenderOptimized = '1';
            return true;
        },
        scan() {
            let count = 0;
            for (const node of document.querySelectorAll('.request-block')) if (renderOptimizer.apply(node)) count++;
            return count;
        },
        install() {
            renderState.enabled = true;
            renderState.mode = 'on';
            renderOptimizer.scan();
            if (!renderState.observer && typeof MutationObserver === 'function') {
                try {
                    renderState.observer = new MutationObserver(records => {
                        for (const record of records) for (const node of record.addedNodes) {
                            if (node.nodeType !== 1) continue;
                            if (node.matches?.('.request-block')) renderOptimizer.apply(node);
                            for (const child of node.querySelectorAll?.('.request-block') || []) renderOptimizer.apply(child);
                        }
                    });
                    renderState.observer.observe(document.documentElement, { childList: true, subtree: true });
                } catch { renderState.observer = null; }
            }
            return { enabled: renderState.enabled, optimized: renderOptimizer.scan() };
        },
        set(mode = 'auto') {
            const value = ['on', 'off', 'auto'].includes(String(mode).toLowerCase()) ? String(mode).toLowerCase() : 'auto';
            renderState.mode = value;
            if (value === 'off') {
                renderState.enabled = false;
                safe(() => renderState.observer?.disconnect());
                renderState.observer = null;
                for (const node of document.querySelectorAll('[data-munitos-render-optimized="1"]')) {
                    const previous = renderState.touched.get(node) || {};
                    node.style.contentVisibility = previous.contentVisibility || '';
                    node.style.contain = previous.contain || '';
                    node.style.containIntrinsicSize = previous.containIntrinsicSize || '';
                    delete node.dataset.munitosRenderOptimized;
                }
                return value;
            }
            renderOptimizer.install();
            return value;
        },
        status: () => ({ enabled: renderState.enabled, mode: renderState.mode, observed: Boolean(renderState.observer), optimized: document.querySelectorAll('[data-munitos-render-optimized="1"]').length })
    };
    const managedState = {
        enabled: false,
        mode: 'auto',
        root: null,
        observer: null,
        items: [],
        nodeItems: new WeakMap(),
        serial: 0,
        raf: 0,
        internal: false,
        scrollHandler: null,
        resizeHandler: null,
        threshold: Math.max(20, Number(UI_CONFIG.windowThreshold) || 120),
        overscan: 1.8
    }
    const uiRuntimeState = { render: renderState, managed: managedState, attached: false, attachedAt: 0, mountRoot: null };
    Object.defineProperty(globalThis, Symbol.for('MUNITOS.ui.state'), { value: uiRuntimeState, configurable: false, writable: false, enumerable: false });
    const transcript = () => document.getElementById('transcript');
    const windowingEngine = {
        defaultHeight(node) { return node?.classList?.contains('request-block') ? 34 : 22; },
        measure(item) {
            if (item.node?.isConnected) {
                const height = Math.max(1, item.node.getBoundingClientRect().height || 0);
                if (height > 0) item.height = height;
            }
            return item.height || windowingEngine.defaultHeight(item.node);
        },
        sync() {
            const runtime = managedState;
            const root = runtime.root || transcript();
            if (!root) return false;
            const current = new Set();
            for (const node of Array.from(root.children)) {
                if (node.id === 'commandLine' || node.dataset?.munitosManagedSpacer === '1') continue;
                let item = runtime.nodeItems.get(node);
                if (!item) {
                    item = { id: `mv-${++runtime.serial}`, node, height: windowingEngine.defaultHeight(node), mounted: true, spacer: null, removed: false };
                    runtime.nodeItems.set(node, item);
                    runtime.items.push(item);
                }
                item.mounted = true;
                current.add(node);
            }
            for (const item of runtime.items) {
                const nodeGone = item.node && !current.has(item.node) && !item.node.isConnected;
                const spacerGone = !item.mounted && item.spacer && !item.spacer.isConnected;
                if ((item.mounted && nodeGone && !item.spacer?.isConnected) || spacerGone) {
                    item.removed = true;
                    if (item.node) runtime.nodeItems.delete(item.node);
                }
            }
            runtime.items = runtime.items.filter(item => !item.removed && (item.node || item.spacer?.isConnected));
            return true;
        },
        makeSpacer(item) {
            if (item.spacer) return item.spacer;
            const spacer = document.createElement('div');
            spacer.className = 'munitos-managed-spacer';
            spacer.dataset.munitosManagedSpacer = '1';
            spacer.setAttribute('aria-hidden', 'true');
            spacer.style.setProperty('--munitos-managed-spacer-size', `${Math.max(1, item.height || windowingEngine.defaultHeight(item.node))}px`);
            item.spacer = spacer;
            return spacer;
        },
        mount(item) {
            if (item.mounted || !item.node || !item.spacer?.isConnected) return false;
            item.spacer.replaceWith(item.node);
            item.mounted = true;
            windowingEngine.measure(item);
            return true;
        },
        unmount(item) {
            if (!item.mounted || !item.node?.isConnected || item.node.id === 'commandLine') return false;
            windowingEngine.measure(item);
            const spacer = windowingEngine.makeSpacer(item);
            spacer.style.height = `${Math.max(1, item.height)}px`;
            spacer.style.minHeight = spacer.style.height;
            item.node.replaceWith(spacer);
            item.mounted = false;
            return true;
        },
        update() {
            const runtime = managedState;
            runtime.raf = 0;
            if (!runtime.enabled || !runtime.root?.isConnected) return false;
            runtime.internal = true;
            try {
                windowingEngine.sync();
                const top = runtime.root.scrollTop;
                const viewport = Math.max(1, runtime.root.clientHeight);
                const overscan = Math.max(480, viewport * runtime.overscan);
                const positions = new Float64Array(runtime.items.length + 1);
                for (let index = 0; index < runtime.items.length; index++) positions[index + 1] = positions[index] + Math.max(1, runtime.items[index].height || windowingEngine.defaultHeight(runtime.items[index].node));
                const startY = Math.max(0, top - overscan);
                const endY = top + viewport + overscan;
                let low = 0;
                let high = runtime.items.length;
                while (low < high) {
                    const middle = (low + high) >> 1;
                    if (positions[middle + 1] < startY) low = middle + 1;
                    else high = middle;
                }
                const start = low;
                low = 0;
                high = runtime.items.length;
                while (low < high) {
                    const middle = (low + high) >> 1;
                    if (positions[middle] <= endY) low = middle + 1;
                    else high = middle;
                }
                const end = Math.min(runtime.items.length, low + 1);
                const shouldWindow = runtime.mode === 'on' || runtime.items.length >= runtime.threshold;
                for (let index = 0; index < runtime.items.length; index++) {
                    const item = runtime.items[index];
                    if (!shouldWindow || (index >= start && index < end)) windowingEngine.mount(item);
                    else windowingEngine.unmount(item);
                }
            } finally {
                runtime.internal = false;
            }
            const result = windowingEngine.status();
            try { document.dispatchEvent(new CustomEvent('munitos:ui:windowingEngine-update', { detail: result })); } catch { }
            return result;
        },
        schedule() {
            const runtime = managedState;
            if (!runtime.enabled || runtime.raf) return false;
            runtime.raf = requestAnimationFrame(windowingEngine.update);
            return true;
        },
        install() {
            const runtime = managedState;
            const root = transcript();
            if (!root) return false;
            runtime.root = root;
            runtime.enabled = true;
            if (!runtime.observer && typeof MutationObserver === 'function') {
                try {
                    runtime.observer = new MutationObserver(() => { if (runtime.internal) return; windowingEngine.sync(); windowingEngine.schedule(); });
                    runtime.observer.observe(root, { childList: true });
                    runtime.scrollHandler = () => windowingEngine.schedule();
                    runtime.resizeHandler = () => windowingEngine.schedule();
                    root.addEventListener('scroll', runtime.scrollHandler, { passive: true });
                    window.addEventListener('resize', runtime.resizeHandler, { passive: true });
                } catch {
                    runtime.observer = null;
                    runtime.enabled = false;
                    return false;
                }
            }
            windowingEngine.sync();
            windowingEngine.schedule();
            return true;
        },
        uninstall() {
            const runtime = managedState;
            runtime.enabled = false;
            if (runtime.raf) cancelAnimationFrame(runtime.raf);
            runtime.raf = 0;
            safe(() => runtime.observer?.disconnect());
            runtime.observer = null;
            if (runtime.root && runtime.scrollHandler) runtime.root.removeEventListener('scroll', runtime.scrollHandler);
            if (runtime.resizeHandler) window.removeEventListener('resize', runtime.resizeHandler);
            for (const item of runtime.items) if (!item.mounted && item.node && item.spacer?.isConnected) item.spacer.replaceWith(item.node);
            runtime.items = [];
            runtime.nodeItems = new WeakMap();
            runtime.root = null;
            runtime.scrollHandler = null;
            runtime.resizeHandler = null;
            const result = windowingEngine.status();
            try { document.dispatchEvent(new CustomEvent('munitos:ui:windowingEngine-update', { detail: result })); } catch { }
            return true;
        },
        setMode(mode) {
            const value = ['on', 'off', 'auto'].includes(String(mode).toLowerCase()) ? String(mode).toLowerCase() : 'auto';
            managedState.mode = value;
            if (value === 'off') windowingEngine.uninstall();
            else windowingEngine.install();
            windowingEngine.schedule();
            return value;
        },
        refresh() {
            windowingEngine.sync();
            windowingEngine.schedule();
            return windowingEngine.status();
        },
        status() {
            const runtime = managedState;
            const mounted = runtime.items.filter(item => item.mounted).length;
            const detached = runtime.items.filter(item => !item.mounted).length;
            return { enabled: runtime.enabled, mode: runtime.mode, items: runtime.items.length, mounted, detached, domReduction: runtime.items.length ? Math.max(0, 1 - mounted / runtime.items.length) : 0, threshold: runtime.threshold };
        }
    };
    Object.defineProperty(globalThis, Symbol.for('MUNITOS.ui.optimizer'), { value: Object.freeze({ render: renderOptimizer, windowingEngine }), configurable: false, writable: false, enumerable: false });
})();



(() => {
    'use strict';
    const FILE_VERSION = '3.0.0';
    const attachedCores = new WeakSet();
    const UI_DOM_IDS = Object.freeze(['app', 'bgLayer', 'screen', 'transcript', 'screenStatus', 'promptTop', 'promptBottom', 'inputHolder', 'mirror', 'fakeCaret', 'termInput', 'commandLine']);
    const notifyOptimizer = (name, detail = null) => { try { document.dispatchEvent(new CustomEvent(`munitos:optimizer:${name}`, { detail })); } catch { } };
    const resolveMountRoot = () => {
        const hosts = document.querySelectorAll('#TerminalCMD');
        if (!hosts.length) throw new Error('MUNITOS_UI_HOST_NOT_FOUND');
        if (hosts.length !== 1 || !['DIV', 'MAIN'].includes(hosts[0].tagName)) throw new Error('MUNITOS_UI_HOST_INVALID');
        const host = hosts[0];
        if (host.childElementCount || host.textContent.trim()) throw new Error('MUNITOS_UI_HOST_MUST_BE_EMPTY');
        return host;
    };
    const makeElement = (tag, id, className, attributes = {}) => {
        const element = document.createElement(tag);
        if (id) element.id = id;
        if (className) element.className = className;
        for (const [name, value] of Object.entries(attributes)) {
            if (name === 'textContent') element.textContent = String(value);
            else if (name === 'disabled') element.disabled = Boolean(value);
            else if (value != null) element.setAttribute(name, String(value));
        }
        return element;
    };
    const buildTerminalDOM = host => {
        const conflicts = UI_DOM_IDS.filter(id => document.getElementById(id));
        if (conflicts.length) throw new Error(`MUNITOS_UI_DOM_ID_CONFLICT: ${conflicts.join(', ')}`);
        const app = makeElement('div', 'app', 'app', { role: 'region', 'aria-label': 'MUNITOS terminal interface' });
        app.dataset.munitosUiGenerated = '1';
        const background = makeElement('div', 'bgLayer', 'bg', { 'aria-hidden': 'true' });
        background.style.position = 'absolute';
        const screen = makeElement('section', 'screen', 'screen', { 'aria-label': 'Terminal transcript' });
        const transcript = makeElement('div', 'transcript', 'transcript', { role: 'log', 'aria-live': 'polite', 'aria-relevant': 'additions text' });
        const commandLine = makeElement('div', 'commandLine', 'command-line');
        const promptTop = makeElement('div', 'promptTop', 'prompt-top');
        const promptRow = makeElement('div', null, 'prompt-row');
        const promptBottom = makeElement('span', 'promptBottom', 'prompt-bottom', { textContent: 'munitos@munitos:/home/munitos$ ' });
        const inputHolder = makeElement('span', 'inputHolder', 'input-holder');
        const mirror = makeElement('span', 'mirror', 'mirror');
        const termInput = makeElement('input', 'termInput', 'term-input', {
            type: 'text', inputmode: 'text', 'aria-label': 'Terminal command input', enterkeyhint: 'send',
            autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false',
            disabled: true, 'aria-disabled': 'true'
        });
        const fakeCaret = makeElement('span', 'fakeCaret', 'fake-caret', { 'aria-hidden': 'true' });
        const screenStatus = makeElement('div', 'screenStatus', 'sr-only', { 'aria-live': 'polite' });
        inputHolder.append(mirror, termInput, fakeCaret);
        promptRow.append(promptBottom, inputHolder);
        commandLine.append(promptTop, promptRow);
        transcript.append(commandLine);
        screen.append(transcript, screenStatus);
        app.append(background, screen);
        host.append(app);
        host.setAttribute('data-munitos-ui-host', '1');
        return { host, app, background, screen, transcript, screenStatus, promptTop, promptBottom, inputHolder, mirror, fakeCaret, termInput, commandLine };
    };
    const attach = coreApi => {
        const core = coreApi;
        if (!core || !core.ui?.session || !core.ui?.runtime)
            return false;
        if (typeof core === 'object' && attachedCores.has(core))
            return true;
        if (window.__MUNITOS_BOOT_BLOCKED__) return false;
        if (window.location.protocol === 'file:') {
            const notice = document.createElement('main');
            notice.className = 'munitos-runtime-error';
            const heading = document.createElement('h1');
            heading.textContent = 'MUNITOS requires HTTP/HTTPS';
            const detail = document.createElement('p');
            detail.className = 'munitos-runtime-error-note';
            detail.textContent = 'Please serve this application over HTTP/HTTPS.';
            detail.setAttribute('role', 'alert');
            notice.append(heading, detail);
            document.body.replaceChildren(notice);
            return false;
        }
        const dom = buildTerminalDOM(resolveMountRoot());
        if (!dom?.transcript || !dom?.screenStatus || !dom?.termInput || !dom?.commandLine) throw new Error('MUNITOS_UI_DOM_INCOMPLETE');
        attachedCores.add(core);
        globalThis[Symbol.for('MUNITOS.ui.state')].attached = true;
        globalThis[Symbol.for('MUNITOS.ui.state')].attachedAt = Date.now();
        globalThis[Symbol.for('MUNITOS.ui.state')].mountRoot = dom.host;
        try { document.dispatchEvent(new CustomEvent('munitos:ui:mounted', { detail: { host: dom.host } })); } catch { }
        const state = core.ui.session;
        const MAX_TRANSCRIPT_RECORDS = 2200;
        const transcript = dom.transcript;
        const screenStatus = dom.screenStatus;
        const status = screenStatus;
        const promptTop = dom.promptTop;
        const promptBottom = dom.promptBottom;
        const inputHolder = dom.inputHolder;
        const mirror = dom.mirror;
        const fakeCaret = dom.fakeCaret;
        const termInput = dom.termInput;
        const commandLine = dom.commandLine;
        const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
        let cachedCaretH = '';
        const escHtml = str => String(str ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
        const normalizeUserInput = value => { let text = String(value ?? '').replace(/\r\n?/g, '\n'); try {
            text = text.normalize('NFC');
        }
        catch { } let output = ''; for (let i = 0; i < text.length; i++) {
            const code = text.charCodeAt(i);
            if (code >= 0xD800 && code <= 0xDBFF) {
                if (i + 1 < text.length) {
                    const next = text.charCodeAt(i + 1);
                    if (next >= 0xDC00 && next <= 0xDFFF) {
                        output += text[i] + text[++i];
                        continue;
                    }
                }
                output += '\uFFFD';
                continue;
            }
            if (code >= 0xDC00 && code <= 0xDFFF) {
                output += '\uFFFD';
                continue;
            }
            output += text[i];
        } return output; };
        const sanitizeHtml = html => { const template = document.createElement('template'); template.innerHTML = String(html ?? ''); const allowedTags = new Set(['SPAN', 'BR']); const walk = node => { if (node.nodeType === Node.ELEMENT_NODE) {
            const tag = node.tagName;
            if (!allowedTags.has(tag)) {
                const frag = document.createDocumentFragment();
                while (node.firstChild)
                    frag.appendChild(node.firstChild);
                node.replaceWith(frag);
                return;
            }
            for (const attr of [...node.attributes]) {
                if (attr.name === 'class')
                    node.setAttribute('class', String(attr.value).replace(/[^a-zA-Z0-9_\-\s]/g, ''));
                else if (attr.name === 'style' && tag === 'SPAN' && /^color\s*:\s*#[0-9a-f]{6}$/i.test(String(attr.value).trim()))
                    node.setAttribute('style', `color:${String(attr.value).split(':')[1].trim().toLowerCase()}`);
                else
                    node.removeAttribute(attr.name);
            }
            for (const child of [...node.childNodes])
                walk(child);
        } }; [...template.content.childNodes].forEach(walk); return template.innerHTML; };
        const safeClass = value => String(value || 'output').split(/\s+/).filter(Boolean).map(token => token.replace(/[^a-zA-Z0-9_-]/g, '')).filter(Boolean).join(' ') || 'output';
        let identityPresentation = null;
        const validIdentityColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
        const applyIdentity = identity => {
            if (!identity || !['user', 'root'].includes(String(identity.mode)) || !validIdentityColor(identity.color)) return false;
            const label = String(identity.label || '');
            const symbol = identity.symbol === '#' ? '#' : identity.symbol === '$' ? '$' : '';
            if (!label || !symbol) return false;
            const cwd = typeof identity.cwd === 'string' && identity.cwd.startsWith('/') ? identity.cwd : String(state.cwd || '/');
            identityPresentation = Object.freeze({ mode: identity.mode, label, user: String(identity.user || (identity.mode === 'root' ? 'root' : 'munitos')), host: String(identity.host || 'munitos').toLowerCase(), cwd, color: identity.color, symbol });
            updatePrompt();
            return true;
        };
        const renderEntry = entry => { const div = document.createElement('div'); if (!entry || typeof entry !== 'object') {
            div.className = 'line';
            div.textContent = '';
            return div;
        } if (entry.type === 'spacer') {
            div.className = 'line spacer';
            div.setAttribute('aria-hidden', 'true');
            return div;
        } if (entry.type === 'live') {
            div.className = 'line';
            const span = document.createElement('span');
            span.className = safeClass(entry.cls);
            span.dataset.liveKey = String(entry.liveKey ?? '');
            span._liveGetter = typeof entry.getText === 'function' ? entry.getText : null;
            span.textContent = String(typeof span._liveGetter === 'function' ? span._liveGetter() ?? '' : entry.text ?? '');
            div.appendChild(span);
            return div;
        }
        div.className = 'line';
        div.innerHTML = sanitizeHtml(entry.html ?? entry.text ?? '');
        const promptColor = entry.prompt?.color;
        if (validIdentityColor(promptColor)) {
            for (const span of div.querySelectorAll('span.identity-prompt')) {
                span.style.setProperty('color', promptColor, 'important');
                span.style.setProperty('transition', 'none', 'important');
            }
        }
        return div;
    };
        const isNearBottom = () => transcript.scrollHeight - transcript.scrollTop - transcript.clientHeight < 40;
        const scrollToBottom = () => { transcript.scrollTop = transcript.scrollHeight; };
        const maybeScrollToBottom = () => { if (isNearBottom())
            scrollToBottom(); };
        const syncLiveEntries = () => { for (const node of transcript.querySelectorAll('[data-live-key]'))
            if (typeof node._liveGetter === 'function') {
                try {
                    node.textContent = String(node._liveGetter() ?? '');
                }
                catch {
                    node.textContent = '';
                }
            } };
        const renderRequestBlock = block => {
            const wrapper = document.createElement('div');
            wrapper.className = 'request-block';
            wrapper.dataset.operationId = String(block?.id ?? '');
            const prompt = block?.promptEntry?.prompt;
            if (prompt) {
                wrapper.dataset.promptMode = String(prompt.mode || 'user');
                wrapper.dataset.promptType = String(prompt.type || '');
                wrapper.dataset.promptUser = String(prompt.label || prompt.user || '');
                wrapper.dataset.promptSnapshot = 'true';
                if (!validIdentityColor(prompt.color)) throw new Error('MUNITOS_PROMPT_COLOR_MISSING');
                wrapper.style.setProperty('--munitos-prompt-color', prompt.color);
            }
            wrapper.appendChild(renderEntry(block?.promptEntry));
            for (const entry of Array.isArray(block?.entries) ? block.entries : []) wrapper.appendChild(renderEntry(entry));
            return wrapper;
        };
        const trimTranscript = () => {
            if (!Array.isArray(state.transcript) || state.transcript.length <= MAX_TRANSCRIPT_RECORDS)
                return;
            const removeCount = state.transcript.length - MAX_TRANSCRIPT_RECORDS;
            const removed = state.transcript.splice(0, removeCount);
            for (const record of removed) {
                try {
                    const container = record?.block?.container;
                    if (container?.parentNode === transcript)
                        container.remove();
                    if (record?.block) {
                        record.block.detached = true;
                        record.block.container = null;
                    }
                }
                catch { }
            }
        };
        const createRequestBlock = (operation, promptEntry) => {
            if (!operation) return null;
            const frozenPrompt = promptEntry && typeof promptEntry === 'object'
                ? Object.freeze({ ...promptEntry, prompt: promptEntry.prompt ? Object.freeze({ ...promptEntry.prompt }) : undefined })
                : promptEntry;
            const block = { id: operation.id, entries: [], detached: false, container: null };
            Object.defineProperty(block, 'promptEntry', { value: frozenPrompt, enumerable: true, writable: false, configurable: false });
            state.transcript.push({ type: 'request', block });
            const wrapper = renderRequestBlock(block);
            block.container = wrapper;
            transcript.insertBefore(wrapper, commandLine);
            trimTranscript();
            notifyOptimizer('request-block', wrapper);
            scrollToBottom();
            return block;
        };
        const appendOperationEntries = (block, entries) => { if (!block || !Array.isArray(entries) || !entries.length)
            return; if (!block.detached && block.container?.isConnected) {
            const frag = document.createDocumentFragment();
            for (const entry of entries)
                frag.appendChild(renderEntry(entry));
            block.container.appendChild(frag);
            notifyOptimizer('transcript-append');
            maybeScrollToBottom();
        } };
        const appendTranscript = entries => { if (!Array.isArray(entries) || !entries.length)
            return; if (core.ui.runtime.isPackageLifecycleOutputBlocked?.())
            return; const accepted = []; const fragment = document.createDocumentFragment(); for (const entry of entries) {
            if (!entry || typeof entry !== 'object')
                continue;
            if (entry.operationId) {
                const operation = core.ui.runtime.getOperation?.(entry.operationId);
                if (!operation || !operation.isActive())
                    continue;
            }
            state.transcript.push(core.ui.runtime.createEntryRecord(entry));
            fragment.appendChild(renderEntry(entry));
            accepted.push(entry);
        } if (!accepted.length)
            return; transcript.insertBefore(fragment, commandLine); trimTranscript(); notifyOptimizer('transcript-append'); maybeScrollToBottom(); };
        const clearTranscript = () => { state.transcript = []; while (transcript.firstChild && transcript.firstChild !== commandLine)
            transcript.removeChild(transcript.firstChild); for (const op of core.ui.runtime.getOperations?.() || [])
            if (op.block) {
                op.block.detached = true;
                op.block.container = null;
            } notifyOptimizer('transcript-clear'); };
        const rebuildTranscript = () => { while (transcript.firstChild && transcript.firstChild !== commandLine)
            transcript.removeChild(transcript.firstChild); const frag = document.createDocumentFragment(); for (const record of Array.isArray(state.transcript) ? state.transcript : []) {
            if (record?.type === 'entry' && record.entry)
                frag.appendChild(renderEntry(record.entry));
            else if (record?.type === 'request' && record.block) {
                const wrapper = renderRequestBlock(record.block);
                record.block.container = wrapper;
                record.block.detached = false;
                frag.appendChild(wrapper);
            }
        } transcript.insertBefore(frag, commandLine); scrollToBottom(); };
        const normalizePosixPath = value => {
            const segments = [];
            for (const segment of String(value || '/').replaceAll('\\', '/').split('/')) {
                if (!segment || segment === '.') continue;
                if (segment === '..') segments.pop();
                else segments.push(segment);
            }
            return `/${segments.join('/')}`;
        };
        const updatePrompt = () => {
            if (!promptTop || !promptBottom || !termInput || !fakeCaret || !identityPresentation || !validIdentityColor(identityPresentation.color)) return;
            const { mode, color, symbol, user, host } = identityPresentation;
            const path = normalizePosixPath(identityPresentation.cwd || state.cwd || '/');
            promptTop.hidden = false;
            promptTop.innerHTML = `<span class="segment ${mode} identity-prompt">┌──(${escHtml(user)}㉿${escHtml(host)})-[</span><span class="segment path">${escHtml(path)}</span><span class="segment ${mode} identity-prompt">]</span>`;
            promptTop.style.setProperty('--munitos-prompt-color', color);
            promptBottom.className = `prompt-bottom ${mode}`;
            promptBottom.textContent = `└─${symbol} `;
            promptBottom.style.setProperty('color', color, 'important');
            termInput.className = 'term-input';
            fakeCaret.className = `fake-caret ${mode}`;
            fakeCaret.style.setProperty('color', color, 'important');
        };
        const isPasswordInput = () => {
            try { return runtime?.getInputStatus?.()?.inputType === 'password'; }
            catch { return false; }
        };
        const updateMirror = () => {
            if (!mirror || !termInput) return;
            const passwordMode = isPasswordInput();
            termInput.type = passwordMode ? 'password' : 'text';
            termInput.setAttribute('aria-label', passwordMode ? 'Password input' : 'Terminal command input');
            mirror.textContent = passwordMode ? '•'.repeat(Array.from(termInput.value).length) : (termInput.value || '');
        };
        const updateCaret = () => {
            if (!termInput || !inputHolder || !mirror || !fakeCaret) return;
            updateMirror();
            const selectionEnd = typeof termInput.selectionStart === 'number' ? termInput.selectionStart : termInput.value.length;
            mirror.textContent = isPasswordInput()
                ? '•'.repeat(Array.from(termInput.value.slice(0, selectionEnd)).length)
                : termInput.value.slice(0, selectionEnd);
            const inputRect = inputHolder.getBoundingClientRect();
            const mirrorRect = mirror.getBoundingClientRect();
            const scrollX = termInput.scrollLeft || 0;
            const x = clamp(mirrorRect.width - scrollX + 1, 0, Math.max(0, inputRect.width - 2));
            fakeCaret.style.transform = `translate3d(${x}px,-50%,0)`;
            if (cachedCaretH) fakeCaret.style.height = cachedCaretH;
        };
        const uiFocusInput = () => { if (document.activeElement !== termInput)
            termInput.focus({ preventScroll: true }); updateCaret(); };
        const buildPromptEcho = (cmd, identity) => {
            const snapshot = identity && typeof identity === 'object' ? identity : null;
            if (!snapshot || !validIdentityColor(snapshot.color) || !['user', 'root'].includes(snapshot.mode))
                throw new Error('MUNITOS_PROMPT_IDENTITY_UNAVAILABLE');
            const mode = snapshot.mode;
            const user = String(snapshot.user || (mode === 'root' ? 'root' : 'munitos'));
            const host = String(snapshot.host || 'munitos').toLowerCase();
            const cwd = normalizePosixPath(snapshot.cwd || '/');
            const prompt = Object.freeze({ mode, label: user, user, host, cwd, symbol: snapshot.symbol === '#' ? '#' : '$', color: snapshot.color });
            return core.ui.line ? {
                type: 'line',
                prompt,
                html: `<span class="segment ${mode} identity-prompt">┌──(${escHtml(prompt.user)}㉿${escHtml(prompt.host)})-[</span><span class="segment path">${escHtml(prompt.cwd)}</span><span class="segment ${mode} identity-prompt">]</span><br><span class="segment ${mode} identity-prompt">└─${prompt.symbol} </span><span class="${mode}">${escHtml(cmd)}</span>`
            } : { type: 'line', prompt, html: '' };
        };
        const uiBridge = {
            normalizeUserInput,
            renderEntry,
            appendOperationEntries,
            appendTranscript,
            clearTranscript,
            syncLiveEntries,
            updatePrompt,
            updateCaret,
            focusInput: uiFocusInput,
            stageInput: value => {
                if (!termInput || termInput.disabled || isPasswordInput()) return false;
                const text = normalizeUserInput(value);
                if (!text.trim() || text.length > 4096) return false;
                termInput.value = text;
                runtime.setDraft(text);
                updateCaret();
                uiFocusInput();
                return true;
            },
            scrollToBottom,
            rebuildTranscript,
            buildPromptEcho,
            createRequestBlock,
            applyIdentity,
            setStatus: (message, stateName) => setStatus(message, stateName)
        };
        core.ui.setBridge(uiBridge);
        core.ui.bindDiagnosticsProvider?.(() => ({
            optimizer: globalThis[Symbol.for('MUNITOS.performance.api')] || null,
            boot: globalThis[Symbol.for('MUNITOS.performance.boot')] || null
        }));
        Object.defineProperty(globalThis, Symbol.for('MUNITOS.ui.controller'), { value: Object.freeze(uiBridge), configurable: false, writable: false, enumerable: false });
        const runtime = Object.assign({}, core.ui.runtime, uiBridge);
        const submitCommand = async () => {
            const value = normalizeUserInput(termInput.value);
            termInput.value = '';
            termInput.scrollLeft = 0;
            runtime.setDraft('');
            updateCaret();
            if (!value.trim()) return;
            await runtime.submitInput(value);
            updateCaret();
        };
        const nextHistory = direction => {
            const result = runtime.navigateHistory(direction, termInput.value);
            if (!result?.changed) return;
            termInput.value = normalizeUserInput(result.value);
            updateCaret();
            scrollToBottom();
        };
        const autocomplete = () => {
            const value = runtime.autocompleteInput(termInput.value);
            if (typeof value !== 'string') return;
            termInput.value = normalizeUserInput(value);
            updateCaret();
        };
        const APP_STATE = Object.freeze({
            LOADING: 'loading',
            READY: 'ready',
            FAILED: 'failed'
        });
        const app = {
            state: APP_STATE.LOADING,
            eventsBound: false,
            started: false,
            readyAt: 0,
            resizeRaf: 0,
            caretRaf: 0,
            loadingTimer: 0,
            retryTimer: 0,
            destroyed: false,
            loadStartedAt: Date.now()
        };
        const CLEANUP = [];
        const addCleanup = fn => {
            if (typeof fn === 'function')
                CLEANUP.push(fn);
            return fn;
        };
        const safeCall = (fn, fallback = undefined) => {
            try {
                return typeof fn === 'function' ? fn() : fallback;
            }
            catch {
                return fallback;
            }
        };
        const safeAsync = async (fn, fallback = undefined) => {
            try {
                return typeof fn === 'function'
                    ? await fn()
                    : fallback;
            }
            catch {
                return fallback;
            }
        };
        const setStatus = (message, stateName = app.state) => {
            if (!status)
                return;
            status.textContent = String(message ?? '');
            status.dataset.state = String(stateName);
            status.setAttribute('aria-busy', stateName === APP_STATE.LOADING ? 'true' : 'false');
        };
        const setInputEnabled = enabled => {
            if (!termInput)
                return;
            const active = enabled === true && app.state === APP_STATE.READY;
            termInput.disabled = !active;
            termInput.setAttribute('aria-disabled', active ? 'false' : 'true');
            if (!active) {
                termInput.blur();
            }
        };
        const resetInput = () => {
            if (!termInput)
                return;
            termInput.value = '';
            runtime.setDraft('');
            safeCall(updateCaret);
        };
        const isInteractive = () => app.state === APP_STATE.READY &&
            !app.destroyed;
        const scheduleCaretUpdate = () => {
            if (app.destroyed)
                return;
            if (app.caretRaf) {
                cancelAnimationFrame(app.caretRaf);
            }
            app.caretRaf = requestAnimationFrame(() => {
                app.caretRaf = 0;
                if (!app.destroyed) {
                    safeCall(runtime.updateCaret);
                }
            });
        };
        const markReady = () => {
            if (app.state === APP_STATE.READY || app.destroyed || !identityPresentation) {
                return;
            }
            app.state = APP_STATE.READY;
            app.readyAt = Date.now();
            if (status) {
                status.dataset.state = APP_STATE.READY;
                status.setAttribute('aria-busy', 'false');
            }
            setInputEnabled(true);
            syncLiveEntries();
            updatePrompt();
            updateCaret();
            scrollToBottom();
        };
        const failInitialization = reason => {
            if (app.destroyed || app.state === APP_STATE.READY) {
                return;
            }
            app.state = APP_STATE.FAILED;
            setInputEnabled(false);
            const message = String(reason ||
                'MUNITOS could not complete system initialization.');
            setStatus(message, APP_STATE.FAILED);
            resetInput();
            if (status) {
                status.dataset.state = APP_STATE.FAILED;
                const existingButton = status.querySelector?.('[data-munitos-reload]');
                if (!existingButton) {
                    const wrapper = document.createElement('div');
                    wrapper.style.display = 'flex';
                    wrapper.style.alignItems = 'center';
                    wrapper.style.gap = '8px';
                    wrapper.style.marginTop = '6px';
                    const text = document.createElement('span');
                    text.textContent = 'Initialization failed.';
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.dataset.munitosReload = 'true';
                    button.textContent = 'Retry';
                    button.addEventListener('click', () => {
                        button.disabled = true;
                        app.state = APP_STATE.LOADING;
                        status.replaceChildren(document.createTextNode('Retrying Core initialization...'));
                        void initializeRuntime(true);
                    }, { once: true });
                    wrapper.append(text, button);
                    status.replaceChildren(document.createTextNode(message), wrapper);
                }
            }
        };
        const setupEvents = () => {
            if (app.eventsBound || app.destroyed) {
                return;
            }
            if (!termInput || !transcript || !commandLine || !promptTop || !promptBottom || !inputHolder || !mirror || !fakeCaret) {
                failInitialization('Terminal UI elements are unavailable.');
                return;
            }
            const onTermKeyDown = event => {
                if (!isInteractive()) {
                    event.preventDefault();
                    return;
                }
                const action = typeof runtime.getKeyAction === 'function' ? runtime.getKeyAction(event) : null;
                if (!action) { scheduleCaretUpdate(); return; }
                if (isPasswordInput() && ['history-previous', 'history-next', 'autocomplete'].includes(action)) {
                    event.preventDefault();
                    return;
                }
                switch (action) {
                    case 'submit':
                        event.preventDefault();
                        if (!termInput.value.trim()) { resetInput(); return; }
                        void safeAsync(() => submitCommand(), null);
                        return;
                    case 'clear':
                        event.preventDefault();
                        safeCall(runtime.clearTranscript);
                        return;
                    case 'cancel':
                        event.preventDefault();
                        if (event.ctrlKey && typeof runtime.dispatchManagedEvent === 'function')
                            void safeAsync(() => runtime.dispatchManagedEvent('INT'), null);
                        resetInput();
                        return;
                    case 'history-previous':
                        event.preventDefault();
                        safeCall(() => nextHistory(-1));
                        return;
                    case 'history-next':
                        event.preventDefault();
                        safeCall(() => nextHistory(1));
                        return;
                    case 'autocomplete':
                        event.preventDefault();
                        safeCall(autocomplete);
                        return;
                    default:
                        scheduleCaretUpdate();
                }
            };
            const onInput = () => {
                if (!isInteractive()) {
                    resetInput();
                    return;
                }
                runtime.setDraft(isPasswordInput() ? '' : termInput.value);
                updateCaret();
                scrollToBottom();
            };
            const onGlobalKeyDown = event => {
                if (!isInteractive()) {
                    return;
                }
                if (!event.ctrlKey ||
                    !event.altKey ||
                    !event.shiftKey) {
                    return;
                }
                const key = String(event.key || '').toLowerCase();
                if (key === 'c') {
                    event.preventDefault();
                    safeCall(runtime.clearTranscript);
                }
            };
            const onResize = () => {
                if (app.destroyed)
                    return;
                if (app.resizeRaf) {
                    cancelAnimationFrame(app.resizeRaf);
                }
                app.resizeRaf = requestAnimationFrame(() => {
                    app.resizeRaf = 0;
                    if (app.destroyed) {
                        return;
                    }
                    updatePrompt();
                    scheduleCaretUpdate();
                    if (isInteractive()) {
                        safeCall(runtime.scrollToBottom);
                    }
                });
            };
            const onTerminalSurfaceClick = event => {
                if (event.button !== 0 || !isInteractive() || termInput.disabled) return;
                if (event.target.closest('input,textarea,select,button,a,[contenteditable="true"],.line,.request-block')) return;
                if (window.getSelection?.().toString()) return;
                termInput.focus({ preventScroll: true });
                scheduleCaretUpdate();
            };
            dom.host.addEventListener('click', onTerminalSurfaceClick);
            addCleanup(() => dom.host.removeEventListener('click', onTerminalSurfaceClick));
            termInput.addEventListener('keydown', onTermKeyDown, { passive: false });
            termInput.addEventListener('input', onInput, { passive: true });
            termInput.addEventListener('click', scheduleCaretUpdate, { passive: true });
            termInput.addEventListener('keyup', scheduleCaretUpdate, { passive: true });
            termInput.addEventListener('select', scheduleCaretUpdate, { passive: true });
            termInput.addEventListener('scroll', scheduleCaretUpdate, { passive: true });
            window.addEventListener('keydown', onGlobalKeyDown, { passive: false });
            window.addEventListener('resize', onResize, { passive: true });
            window.visualViewport?.addEventListener('resize', onResize, { passive: true });
            addCleanup(() => {
                termInput.removeEventListener('keydown', onTermKeyDown);
                termInput.removeEventListener('input', onInput);
                termInput.removeEventListener('click', scheduleCaretUpdate);
                termInput.removeEventListener('keyup', scheduleCaretUpdate);
                termInput.removeEventListener('select', scheduleCaretUpdate);
                termInput.removeEventListener('scroll', scheduleCaretUpdate);
                window.removeEventListener('keydown', onGlobalKeyDown);
                window.removeEventListener('resize', onResize);
                window.visualViewport?.removeEventListener('resize', onResize);
            });
            app.eventsBound = true;
        };
        const startLoadingWatchdog = () => {
            if (app.loadingTimer) {
                clearInterval(app.loadingTimer);
            }
            const started = Date.now();
            app.loadingTimer = window.setInterval(() => {
                if (app.destroyed ||
                    app.state !== APP_STATE.LOADING) {
                    return;
                }
                const elapsed = Date.now() - started;
                if (elapsed < 3000) {
                    setStatus('Starting MUNITOS managed environment...', APP_STATE.LOADING);
                    return;
                }
                if (elapsed < 10000) {
                    setStatus(`Initializing system services... ${Math.floor(elapsed / 1000)}s`, APP_STATE.LOADING);
                    return;
                }
                if (elapsed < 20000) {
                    setStatus('Still initializing packages and managed filesystem...', APP_STATE.LOADING);
                    return;
                }
                failInitialization('MUNITOS initialization timed out.');
            }, 500);
            addCleanup(() => {
                if (app.loadingTimer) {
                    clearInterval(app.loadingTimer);
                    app.loadingTimer = 0;
                }
            });
        };
        const initializeRuntime = async (retry = false) => {
            setStatus('Starting MUNITOS managed environment...', APP_STATE.LOADING);
            setInputEnabled(false);
            startLoadingWatchdog();
            try {
                const operation = retry ? core.lifecycle.retry : core.lifecycle.initialize;
                if (typeof operation !== 'function') throw new Error('Core lifecycle retry is unavailable.');
                const result = await operation();
                if (app.destroyed) return;
                if (!Array.isArray(result?.transcript))
                    throw new Error('Core initialization returned an invalid terminal snapshot.');
                state.transcript = result.transcript.slice();
                rebuildTranscript();
                syncLiveEntries();
                updatePrompt();
                updateCaret();
                scrollToBottom();
                markReady();
            }
            catch (error) {
                const reason = error instanceof Error && error.message
                    ? `MUNITOS initialization failed: ${error.message}`
                    : 'MUNITOS initialization failed.';
                failInitialization(reason);
            }
        };
        const destroy = () => {
            if (app.destroyed) {
                return;
            }
            app.destroyed = true;
            app.state = APP_STATE.FAILED;
            if (app.resizeRaf) {
                cancelAnimationFrame(app.resizeRaf);
                app.resizeRaf = 0;
            }
            if (app.caretRaf) {
                cancelAnimationFrame(app.caretRaf);
                app.caretRaf = 0;
            }
            CLEANUP.splice(0).reverse().forEach(fn => {
                try {
                    fn();
                }
                catch { }
            });
            setInputEnabled(false);
        };
        const boot = async () => {
            if (app.started || app.destroyed) {
                return;
            }
            app.started = true;
            app.loadStartedAt = Date.now();
            setInputEnabled(false);
            setupEvents();
            await initializeRuntime();
        };
        addCleanup(() => {
            if (app.retryTimer) {
                clearTimeout(app.retryTimer);
                app.retryTimer = 0;
            }
        });
        window.addEventListener('beforeunload', destroy, { passive: true });
        addCleanup(() => {
            window.removeEventListener('beforeunload', destroy);
        });
        setInputEnabled(false);
        let bootRequested = false;
        const requestBoot = () => { if (bootRequested)
            return; bootRequested = true; void boot(); };
        if (window.MUNITOSCommandsReady === true) {
            requestBoot();
        } else {
            window.addEventListener('load', requestBoot, { once: true });
            window.addEventListener('MUNITOSCommandsReady', requestBoot, { once: true });
        }
        return true;
    };
    const uiApi = Object.freeze({
        initialize: () => { try { return attach(globalThis[Symbol.for('MUNITOS.core.internal')]) === true; } catch (error) { console.error('MUNITOS_UI_INITIALIZE_FAILED', error); return false; } },
        attach,
        render: entry => { const controller = globalThis[Symbol.for('MUNITOS.ui.controller')]; if (typeof controller?.renderEntry !== 'function') return false; controller.renderEntry(entry); return true; },
        clear: () => globalThis[Symbol.for('MUNITOS.ui.controller')]?.clearTranscript?.() ?? false,
        updatePrompt: () => globalThis[Symbol.for('MUNITOS.ui.controller')]?.updatePrompt?.() ?? false,
        updateCaret: () => globalThis[Symbol.for('MUNITOS.ui.controller')]?.updateCaret?.() ?? false,
        focusInput: () => globalThis[Symbol.for('MUNITOS.ui.controller')]?.focusInput?.() ?? false,
        stageInput: value => globalThis[Symbol.for('MUNITOS.ui.controller')]?.stageInput?.(value) === true,
        scrollToBottom: () => globalThis[Symbol.for('MUNITOS.ui.controller')]?.scrollToBottom?.() ?? false,
        setStatus: (message, status) => globalThis[Symbol.for('MUNITOS.ui.controller')]?.setStatus?.(message, status) ?? false,
        dispose: () => { try { globalThis[Symbol.for('MUNITOS.ui.controller')]?.dispose?.(); } catch {} return true; }
    });
    Object.defineProperty(globalThis, 'MUNITOSUIAPI', { value: uiApi, writable: false, configurable: false, enumerable: true });
    const attachCoreWhenReady = () => {
        const core = globalThis[Symbol.for('MUNITOS.core.internal')];
        if (!core || globalThis[Symbol.for('MUNITOS.ui.state')].attached || !document.querySelector('#TerminalCMD')) return false;
        try { return Boolean(attach(core)); } catch (error) { console.error('MUNITOS_UI_ATTACH_FAILED', error); return false; }
    };
    window.addEventListener('MUNITOSCommandsReady', attachCoreWhenReady, { once: true });
    if (window.MUNITOSCommandsReady === true) queueMicrotask(attachCoreWhenReady);
    globalThis[Symbol.for('MUNITOS.ui.state')].attached = false;
})();

 
(() => {
    'use strict';
    const safe = (fn, fallback = null) => { try { return typeof fn === 'function' ? fn() : fallback; } catch { return fallback; } };
    const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || min));
    const now = () => safe(() => globalThis.performance?.now?.(), Date.now());
    const VERSION = '3.0.0';
    const UI_CONFIG = Object.freeze({ cacheLimit: 192, cacheTtl: 300000, profileInterval: 2500, tuneInterval: 6000 });
    const bootState = { version: VERSION, phase: 'starting', startedAt: Date.now(), readyAt: 0, cleanup: { localStorage: 0, cookies: 0, caches: 0, indexedDB: 0, serviceWorkers: 0 }, actions: [] };
    const bootRecord = (phase, detail = '') => { bootState.phase = phase; bootState.actions.push(Object.freeze({ at: Date.now(), phase, detail: String(detail || '') })); if (bootState.actions.length > 48) bootState.actions.shift(); };
    const bootSnapshot = () => Object.freeze({ ...bootState, cleanup: Object.freeze({ ...bootState.cleanup }), actions: bootState.actions.slice() });
    let bootReady = null;
    const schedulerEngine = {
        yield() {
            try { if (typeof globalThis.scheduler?.yield === 'function') return globalThis.scheduler.yield().catch(() => undefined); } catch { }
            if (typeof globalThis.requestIdleCallback === 'function') return new Promise(resolve => globalThis.requestIdleCallback(() => resolve(), { timeout: 50 }));
            return new Promise(resolve => (typeof globalThis.requestAnimationFrame === 'function' ? globalThis.requestAnimationFrame.bind(globalThis) : callback => setTimeout(callback, 0))(() => resolve()));
        },
        post(callback, priority = 'background') {
            if (typeof callback !== 'function') return Promise.resolve(undefined);
            try { if (typeof globalThis.scheduler?.postTask === 'function') return globalThis.scheduler.postTask(callback, { priority }).catch(() => callback()); } catch { }
            if (priority === 'user-blocking') return Promise.resolve().then(callback);
            if (typeof globalThis.requestIdleCallback === 'function') return new Promise((resolve, reject) => globalThis.requestIdleCallback(() => { try { resolve(callback()); } catch (error) { reject(error); } }, { timeout: 100 }));
            return new Promise((resolve, reject) => (typeof globalThis.requestAnimationFrame === 'function' ? globalThis.requestAnimationFrame.bind(globalThis) : fn => setTimeout(fn, 0))(() => { try { resolve(callback()); } catch (error) { reject(error); } }));
        },
        idle(callback, timeout = 1500) {
            if (typeof globalThis.requestIdleCallback === 'function') {
                const id = globalThis.requestIdleCallback(() => safe(callback), { timeout: Math.max(1, Number(timeout) || 1500) });
                return () => safe(() => globalThis.cancelIdleCallback?.(id));
            }
            const id = setTimeout(() => safe(callback), Math.max(0, Number(timeout) || 0));
            return () => clearTimeout(id);
        }
    };

    (() => {
        'use strict';
    const encoder = new TextEncoder();
    const optimizerState = {
        enabled: true, phase: 'starting', profile: 'balanced', browser: null, highEntropy: null,
        capabilities: {}, experimental: {}, gpu: null,
        metrics: { fps: null, frameTime: null, longTasks: 0, longTaskTotal: 0, interactionLatency: null, domNodes: 0, requestBlocks: 0, visibleLines: 0, memory: null, heapPressure: 'unknown', responsiveness: 'unknown', score: null, samples: 0, windowedItems: 0, windowedMounted: 0, windowedDetached: 0, windowedDomReduction: 0, cpuTier: null },
        cache: new Map(), cacheHits: 0, cacheMisses: 0, cacheBytes: 0, actions: [], errors: [], startedAt: 0, readyAt: 0, lastTune: null, benchmark: null, optimizationPlan: null,
        network: { enabled: false, origins: 0, preconnects: 0, lastRun: 0, connection: null },
        resource: { targetWorkers: 0, activeWorkers: 0, pressure: 'unknown', memoryBudget: null, lastRebalance: 0 },
        profiler: { rafId: 0, lastFrame: 0, frameSamples: [], lastSampleAt: 0, longTaskObserver: null, eventTimingObserver: null, sampleTimer: 0 },
        networkObserver: null, tuneTimer: 0, scanPromise: null
    };
    const state = optimizerState;
    globalThis[Symbol.for('MUNITOS.ui.state')].optimizer = state;
    try { Object.defineProperty(globalThis[Symbol.for('MUNITOS.ui.state')], 'optimizer', { value: state, configurable: false, writable: false }); } catch { }
    const record = (type, payload = {}) => {
        const item = Object.freeze({ at: Date.now(), type: String(type), ...payload });
        state.actions.push(item);
        if (state.actions.length > 256) state.actions.splice(0, state.actions.length - 256);
        return item;
    };
    const recordError = (error, context = '') => {
        const item = Object.freeze({ at: Date.now(), context: String(context), error: String(error?.message || error || 'UNKNOWN_ERROR') });
        state.errors.push(item);
        if (state.errors.length > 64) state.errors.splice(0, state.errors.length - 64);
        return item;
    };
    document.addEventListener('munitos:ui:windowingEngine-update', event => {
        const metrics = event.detail || {};
        state.metrics.windowedItems = Number(metrics.items) || 0;
        state.metrics.windowedMounted = Number(metrics.mounted) || 0;
        state.metrics.windowedDetached = Number(metrics.detached) || 0;
        state.metrics.windowedDomReduction = Number(metrics.domReduction) || 0;
    });
    document.addEventListener('munitos:worker-runtime-event', event => {
        const detail = event.detail || {};
        const type = String(detail.type || 'worker-event');
        if (['worker-failure', 'worker-recovery-retry', 'worker-recovery-exhausted', 'worker-pool-start-failed'].includes(type)) recordError(detail.detail?.error || type, type);
        else record(type, detail.detail || {});
    });
    const capabilityFeature = (supported, detail, extra = {}) => ({ state: supported ? 'supported' : 'unsupported', detail, ...extra });
    const isSecureContext = () => safe(() => window.isSecureContext, location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1');
    const isCrossOriginIsolated = () => safe(() => window.crossOriginIsolated, false) === true;
    const getTranscript = () => document.getElementById('transcript');
    const format = (value, digits = 0) => Number.isFinite(Number(value)) ? Number(value).toLocaleString(undefined, { maximumFractionDigits: digits }) : 'n/a';
    const cache = {
        get(key) {
            const item = state.cache.get(String(key));
            if (!item) { state.cacheMisses++; return undefined; }
            if (item.expires <= now()) { cache.delete(key); state.cacheMisses++; return undefined; }
            item.at = now();
            state.cacheHits++;
            return item.value;
        },
        set(key, value, ttl = (Number(UI_CONFIG.cacheTtl) || 300000)) {
            const name = String(key);
            const bytes = Math.max(16, safe(() => encoder.encode(JSON.stringify(value)).byteLength, 128));
            const previous = state.cache.get(name);
            if (previous) state.cacheBytes = Math.max(0, state.cacheBytes - previous.bytes);
            state.cache.set(name, { value, bytes, expires: now() + Math.max(0, Number(ttl) || 0), at: now() });
            state.cacheBytes += bytes;
            while (state.cache.size > (Number(UI_CONFIG.cacheLimit) || 192)) cache.evictOldest();
            return value;
        },
        delete(key) {
            const name = String(key);
            const item = state.cache.get(name);
            if (!item) return false;
            state.cacheBytes = Math.max(0, state.cacheBytes - item.bytes);
            return state.cache.delete(name);
        },
        evictOldest() {
            let oldestKey = null;
            let oldestAt = Infinity;
            for (const [key, item] of state.cache) if (item.at < oldestAt) { oldestAt = item.at; oldestKey = key; }
            if (oldestKey !== null) cache.delete(oldestKey);
        },
        sweep() {
            const time = now();
            for (const [key, item] of state.cache) if (item.expires <= time) cache.delete(key);
            return cache.status();
        },
        clear() { state.cache.clear(); state.cacheHits = 0; state.cacheMisses = 0; state.cacheBytes = 0; return true; },
        status() {
            const total = state.cacheHits + state.cacheMisses;
            return { entries: state.cache.size, bytes: state.cacheBytes, hits: state.cacheHits, misses: state.cacheMisses, hitRate: total ? Math.round(state.cacheHits / total * 100) : 0, limit: (Number(UI_CONFIG.cacheLimit) || 192) };
        }
    };
    const getBrowser = () => {
        const ua = String(navigator.userAgent || '');
        let family = 'unknown';
        if (/Edg\//i.test(ua)) family = 'edge';
        else if (/OPR\//i.test(ua)) family = 'opera';
        else if (/SamsungBrowser\//i.test(ua)) family = 'samsung';
        else if (/Firefox\//i.test(ua)) family = 'firefox';
        else if (/Chrome\//i.test(ua)) family = 'chrome';
        else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) family = 'safari';
        else if (/AppleWebKit/i.test(ua)) family = 'webkit';
        const match = ua.match(/(?:Chrome|Firefox|Edg|OPR|Version)\/(\d+(?:\.\d+)?)/i);
        return state.browser = { family, version: match?.[1] || 'unknown', userAgent: ua, brands: Array.isArray(navigator.userAgentData?.brands) ? navigator.userAgentData.brands.map(item => `${item.brand} ${item.version}`).join(', ') : '', language: navigator.language || 'unknown', platform: navigator.userAgentData?.platform || navigator.platform || 'unknown', mobile: Boolean(navigator.userAgentData?.mobile || /Android|iPhone|iPad|Mobile/i.test(ua)), secure: isSecureContext() };
    };
    const detectHighEntropy = async () => {
        try {
            if (typeof navigator.userAgentData?.getHighEntropyValues !== 'function') return null;
            state.highEntropy = await navigator.userAgentData.getHighEntropyValues(['architecture', 'bitness', 'formFactors', 'fullVersionList', 'model', 'platformVersion', 'uaFullVersion', 'wow64']);
            return state.highEntropy;
        } catch { return null; }
    };
    const webglInfo = () => {
        const cached = cache.get('webgl-info');
        if (cached) return cached;
        let canvas = null;
        let context = null;
        try {
            canvas = document.createElement('canvas');
            context = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) || canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) || canvas.getContext('experimental-webgl');
            if (!context) return cache.set('webgl-info', { supported: false, webgl2: false, renderer: null, vendor: null, maxTextureSize: null }, 600000);
            let renderer = null;
            let vendor = null;
            try {
                const debug = context.getExtension('WEBGL_debug_renderer_info');
                renderer = debug ? context.getParameter(debug.UNMASKED_RENDERER_WEBGL) : context.getParameter(context.RENDERER);
                vendor = debug ? context.getParameter(debug.UNMASKED_VENDOR_WEBGL) : context.getParameter(context.VENDOR);
            } catch { }
            return cache.set('webgl-info', { supported: true, webgl2: typeof WebGL2RenderingContext !== 'undefined' && context instanceof WebGL2RenderingContext, renderer: String(renderer || 'Unknown'), vendor: String(vendor || 'Unknown'), maxTextureSize: safe(() => context.getParameter(context.MAX_TEXTURE_SIZE), null) }, 600000);
        } catch {
            return cache.set('webgl-info', { supported: false, webgl2: false, renderer: null, vendor: null, maxTextureSize: null }, 600000);
        } finally { canvas = null; context = null; }
    };
    const probeWebGPU = async () => {
        if (!navigator.gpu) return { state: 'unsupported', detail: 'Navigator.gpu unavailable' };
        if (!isSecureContext()) return { state: 'requires-secure-context', detail: 'WebGPU requires a secure context' };
        try {
            const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
            if (!adapter) return { state: 'unavailable', detail: 'WebGPU API exists but no adapter was exposed' };
            return { state: 'supported', detail: 'GPU adapter available', features: adapter.features ? Array.from(adapter.features).slice(0, 32) : [], limits: adapter.limits ? { maxTextureDimension2D: adapter.limits.maxTextureDimension2D, maxBindGroups: adapter.limits.maxBindGroups } : {} };
        } catch (error) { return { state: 'error', detail: String(error?.message || error || 'WEBGPU_PROBE_FAILED') }; }
    };
    const probeCPU = async () => {
        try {
            const cpu = performance.cpu || navigator.cpu;
            if (cpu) return { state: 'supported', detail: `CPU performance API exposed${cpu.tier != null ? `; tier=${cpu.tier}` : ''}`, tier: cpu.tier ?? null };
        } catch { }
        return { state: 'unavailable', detail: 'CPU Performance API is not exposed to this page', tier: null };
    };
    const scanCapabilities = async () => {
        if (state.scanPromise) return state.scanPromise;
        state.scanPromise = (async () => {
            const browser = getBrowser();
            const webgl = webglInfo();
            const webgpu = await probeWebGPU();
            const cpu = await probeCPU();
            const workerCapabilities = workerControl.capabilities();
            const perfObserver = typeof PerformanceObserver !== 'undefined';
            const supportedEntries = perfObserver && Array.isArray(PerformanceObserver.supportedEntryTypes) ? PerformanceObserver.supportedEntryTypes : [];
            const feature = capabilityFeature;
            const features = {
                webgl: feature(webgl.supported, webgl.renderer || 'WebGL context unavailable'),
                webgl2: feature(webgl.webgl2, 'WebGL2 context availability'),
                webgpu,
                worker: feature(workerCapabilities.dedicatedWorker, 'Dedicated Worker constructor availability'),
                blobWorker: feature(workerCapabilities.blobUrl, 'Blob URL Worker source availability'),
                sharedWorker: feature(workerCapabilities.sharedWorker, 'SharedWorker availability'),
                serviceWorker: { state: !navigator.serviceWorker ? 'unsupported' : !isSecureContext() ? 'requires-secure-context' : navigator.serviceWorker.controller ? 'controlled' : 'available', detail: !navigator.serviceWorker ? 'Service Worker API unavailable' : !isSecureContext() ? 'Secure context required' : navigator.serviceWorker.controller ? 'Page is currently controlled' : 'Registration API is available; not used for worker execution' },
                crossOriginIsolated: feature(isCrossOriginIsolated(), isCrossOriginIsolated() ? 'Cross-origin isolated' : 'COOP/COEP isolation not enabled'),
                sharedArrayBuffer: feature(typeof SharedArrayBuffer === 'function', 'SharedArrayBuffer exposure'),
                atomics: feature(typeof Atomics === 'object', 'Atomics API availability'),
                offscreenCanvas: feature(typeof OffscreenCanvas === 'function', 'OffscreenCanvas availability'),
                webCodecs: feature(typeof VideoDecoder === 'function' && typeof VideoEncoder === 'function', 'WebCodecs encode/decode APIs'),
                webTransport: { state: typeof WebTransport !== 'undefined' ? isSecureContext() ? 'supported' : 'requires-secure-context' : 'unsupported', detail: 'WebTransport API availability' },
                compressionStreams: feature(typeof CompressionStream === 'function' && typeof DecompressionStream === 'function', 'CompressionStream APIs'),
                fileSystemAccess: feature(typeof showOpenFilePicker === 'function' || typeof showSaveFilePicker === 'function' || typeof showDirectoryPicker === 'function', 'File System Access API'),
                cacheStorage: { state: 'caches' in window ? isSecureContext() ? 'supported' : 'requires-secure-context' : 'unsupported', detail: 'CacheStorage availability' },
                prefetch: feature(safe(() => document.createElement('link').relList.supports('prefetch'), false), 'Link rel=prefetch support'),
                speculationRules: feature(typeof HTMLScriptElement !== 'undefined' && typeof HTMLScriptElement.supports === 'function' && HTMLScriptElement.supports('speculationrules'), 'Speculation Rules support'),
                navigationApi: feature(typeof navigation !== 'undefined' && typeof navigation.navigate === 'function', 'Navigation API'),
                viewTransitions: feature(typeof document.startViewTransition === 'function', 'View Transitions API'),
                schedulerPostTask: feature(typeof globalThis.scheduler?.postTask === 'function', 'Prioritized Task Scheduling postTask'),
                schedulerYield: feature(typeof globalThis.scheduler?.yield === 'function', 'Prioritized Task Scheduling yield'),
                idleCallback: feature(typeof requestIdleCallback === 'function', 'requestIdleCallback availability'),
                performanceObserver: feature(perfObserver, 'PerformanceObserver API'),
                longTaskObserver: feature(supportedEntries.includes('longtask'), 'Long Task performance entries'),
                eventTiming: feature(supportedEntries.includes('event'), 'Event Timing performance entries'),
                memoryTelemetry: feature(Boolean(performance.memory), 'performance.memory availability'),
                memoryMeasure: { state: typeof performance.measureUserAgentSpecificMemory === 'function' ? isCrossOriginIsolated() ? 'supported' : 'requires-cross-origin-isolation' : 'unsupported', detail: 'User-agent-specific memory measurement' },
                cpuPerformance: cpu,
                abortController: feature(typeof AbortController === 'function', 'AbortController availability'),
                cryptoDigest: feature(Boolean(globalThis.crypto?.subtle), 'SubtleCrypto digest availability'),
                webAudio: feature(typeof (window.AudioContext || window.webkitAudioContext) === 'function', 'Web Audio API'),
                webRTC: feature(typeof (window.RTCPeerConnection || window.webkitRTCPeerConnection) === 'function', 'WebRTC peer connection API'),
                broadcastChannel: feature(typeof BroadcastChannel === 'function', 'BroadcastChannel API'),
                resizeObserver: feature(typeof ResizeObserver === 'function', 'ResizeObserver API'),
                intersectionObserver: feature(typeof IntersectionObserver === 'function', 'IntersectionObserver API'),
                mutationObserver: feature(typeof MutationObserver === 'function', 'MutationObserver API'),
                performanceNow: feature(typeof performance.now === 'function', 'High-resolution performance timer'),
                hardwareConcurrency: { state: Number.isFinite(navigator.hardwareConcurrency) ? 'supported' : 'unavailable', detail: Number.isFinite(navigator.hardwareConcurrency) ? `${navigator.hardwareConcurrency} logical cores reported` : 'Logical core count unavailable' },
                deviceMemory: { state: Number.isFinite(navigator.deviceMemory) ? 'supported' : 'unavailable', detail: Number.isFinite(navigator.deviceMemory) ? `${navigator.deviceMemory} GB reported` : 'deviceMemory unavailable' },
                userAgentData: feature(Boolean(navigator.userAgentData), 'User-Agent Client Hints availability'),
                visualViewport: feature(Boolean(window.visualViewport), 'Visual Viewport API'),
                requestIdleCallback: feature(typeof requestIdleCallback === 'function', 'requestIdleCallback support')
            };
            state.capabilities = features;
            state.gpu = { webgl, webgpu };
            state.metrics.cpuTier = cpu.tier ?? null;
            state.browser = browser;
            detectExperimental();
            state.optimizationPlan = buildOptimizationPlan();
            record('capability-scan', { browser: browser.family, features: Object.keys(features).length });
            return features;
        })().finally(() => { state.scanPromise = null; });
        return state.scanPromise;
    };
    const detectExperimental = () => {
        const browser = state.browser || getBrowser();
        const chromium = ['chrome', 'edge', 'opera'].includes(browser.family);
        const firefox = browser.family === 'firefox';
        const experimental = {
            experimentalWebPlatformFeatures: { title: 'Chromium experimental Web Platform features', state: chromium ? 'browser-level' : 'not-applicable', detail: chromium ? 'Chrome/Chromium feature flags are controlled by browser launch configuration or chrome://flags; page JavaScript cannot toggle them.' : 'Not a Chromium-based browser.' },
            originTrials: { title: 'Origin Trials', state: chromium ? 'available-path' : 'not-applicable', detail: 'Eligible origin trials require a valid browser-recognized token; this page does not synthesize one.' },
            chromeFlags: { title: 'Chrome flags', state: chromium ? 'browser-level' : 'not-applicable', detail: 'Flags are controlled outside page JavaScript.' },
            firefoxAboutConfig: { title: 'Firefox experimental preferences', state: firefox ? 'browser-level' : 'not-applicable', detail: 'about:config preferences cannot be changed by page JavaScript.' },
            devtoolsProtocol: { title: 'DevTools Protocol', state: chromium || firefox ? 'external-runtime' : 'not-applicable', detail: 'Browser-level automation requires an externally configured DevTools or WebDriver session.' },
            crossOriginIsolation: { title: 'Cross-origin isolation', state: isCrossOriginIsolated() ? 'enabled' : isSecureContext() ? 'page-configurable' : 'requires-secure-context', detail: isCrossOriginIsolated() ? 'Already enabled by response headers.' : 'Requires appropriate COOP and COEP response headers.' },
            sharedArrayBuffer: { title: 'SharedArrayBuffer', state: typeof SharedArrayBuffer === 'function' ? 'available' : 'requires-cross-origin-isolation', detail: 'Not exposed unless the browser security prerequisites are met.' },
            webGPU: { title: 'WebGPU', state: state.capabilities.webgpu?.state || 'not-probed', detail: state.capabilities.webgpu?.detail || 'Capability scan pending.' }
        };
        state.experimental = experimental;
        return experimental;
    };
    const capabilityCounts = () => {
        const entries = Object.values(state.capabilities);
        return { total: entries.length, supported: entries.filter(item => ['supported', 'controlled', 'available', 'enabled'].includes(String(item?.state))).length };
    };
    const buildOptimizationPlan = () => {
        const steps = [];
        const add = (id, priority, action, enabled = true) => steps.push({ id, priority, action, enabled });
        add('worker-pool', 'high', 'Use bounded background workers for independent compute tasks.', workerControl.capabilities().dedicatedWorker);
        add('render-containment', 'high', 'Apply content-visibility and containment to terminal request blocks.', typeof CSS !== 'undefined');
        add('transcript-contentWindowing', 'high', 'Mount only the transcript window while preserving all transcript records.', Boolean(getTranscript()));
        add('network-hints', 'normal', 'Preconnect to known external resource origins.', true);
        add('adaptive-governor', 'high', 'Reserve UI headroom and tune worker concurrency using runtime pressure.', true);
        add('scheduler-yield', 'normal', 'Yield long JavaScript work to browser scheduling primitives.', true);
        add('ttl-cache', 'normal', 'Use bounded TTL/LRU caching for repeatable runtime probes.', true);
        return { version: VERSION, profile: state.profile, generatedAt: Date.now(), steps };
    };
    const detectProfile = () => {
        const cores = Math.max(1, Number(navigator.hardwareConcurrency) || 2);
        const memory = Number(navigator.deviceMemory) || 0;
        const effectiveType = String(navigator.connection?.effectiveType || '').toLowerCase();
        if (effectiveType.includes('2g') || navigator.connection?.saveData) return 'economy';
        if (memory && memory <= 2) return cores >= 6 ? 'balanced' : 'economy';
        if (memory >= 8 && cores >= 8) return 'performance';
        if (cores >= 8) return 'balanced-plus';
        return 'balanced';
    };
    const getMemoryPressure = () => {
        const used = Number(performance.memory?.usedJSHeapSize);
        const limit = Number(performance.memory?.jsHeapSizeLimit);
        if (used > 0 && limit > 0) {
            const ratio = used / limit;
            state.metrics.heapPressure = ratio >= 0.88 ? 'critical' : ratio >= 0.72 ? 'high' : ratio >= 0.55 ? 'moderate' : 'normal';
            state.metrics.memory = { used, limit, ratio };
        } else {
            state.metrics.heapPressure = 'unknown';
            state.metrics.memory = null;
        }
        return state.metrics.heapPressure;
    };
    const calculateScore = () => {
        const metrics = state.metrics;
        const domNodes = Math.max(0, Number(metrics.domNodes) || 0);
        const fps = Number(metrics.fps);
        const longTasks = Number(metrics.longTasks) || 0;
        let score = 100;
        if (Number.isFinite(fps)) score -= fps < 30 ? 38 : fps < 45 ? 24 : fps < 55 ? 10 : 0;
        score -= Math.min(30, longTasks * 3);
        score -= domNodes > 3000 ? 24 : domNodes > 1500 ? 12 : domNodes > 800 ? 5 : 0;
        if (metrics.heapPressure === 'critical') score -= 25;
        else if (metrics.heapPressure === 'high') score -= 14;
        else if (metrics.heapPressure === 'moderate') score -= 5;
        const latency = Number(metrics.interactionLatency);
        if (Number.isFinite(latency)) score -= latency > 500 ? 18 : latency > 250 ? 10 : latency > 100 ? 4 : 0;
        metrics.score = clamp(Math.round(score), 0, 100);
        metrics.responsiveness = metrics.score < 45 ? 'critical' : metrics.score < 70 ? 'degraded' : metrics.score < 86 ? 'balanced' : 'responsive';
        return metrics.score;
    };
    const updateDomMetrics = () => {
        const root = getTranscript();
        if (!root) return state.metrics;
        state.metrics.domNodes = root.querySelectorAll('*').length;
        state.metrics.requestBlocks = root.querySelectorAll('.request-block').length;
        state.metrics.visibleLines = root.querySelectorAll('.line').length;
        return state.metrics;
    };
    const startProfiler = () => {
        const profiler = state.profiler;
        if (profiler.rafId || typeof requestAnimationFrame !== 'function') return false;
        profiler.lastFrame = 0;
        profiler.frameSamples = [];
        const sampleFrame = timestamp => {
            if (!state.enabled) { profiler.rafId = 0; return; }
            if (profiler.lastFrame > 0) {
                const frameTime = timestamp - profiler.lastFrame;
                if (frameTime > 0 && frameTime < 1000) {
                    profiler.frameSamples.push(frameTime);
                    if (profiler.frameSamples.length > 180) profiler.frameSamples.shift();
                }
            }
            profiler.lastFrame = timestamp;
            profiler.rafId = requestAnimationFrame(sampleFrame);
        };
        profiler.rafId = requestAnimationFrame(sampleFrame);
        if (typeof PerformanceObserver === 'function') {
            try {
                const observer = new PerformanceObserver(list => {
                    for (const entry of list.getEntries()) {
                        state.metrics.longTasks++;
                        state.metrics.longTaskTotal += Number(entry.duration) || 0;
                    }
                });
                observer.observe({ type: 'longtask', buffered: true });
                profiler.longTaskObserver = observer;
            } catch { profiler.longTaskObserver = null; }
            try {
                const observer = new PerformanceObserver(list => {
                    const entries = list.getEntries();
                    if (!entries.length) return;
                    const newest = entries[entries.length - 1];
                    state.metrics.interactionLatency = Number(newest.duration) || null;
                });
                observer.observe({ type: 'event', buffered: true, durationThreshold: 16 });
                profiler.eventTimingObserver = observer;
            } catch { profiler.eventTimingObserver = null; }
        }
        profiler.sampleTimer = setInterval(() => {
            const frames = profiler.frameSamples.splice(0);
            if (frames.length) {
                const average = frames.reduce((total, value) => total + value, 0) / frames.length;
                state.metrics.frameTime = average;
                state.metrics.fps = Math.min(240, Math.round(1000 / average));
                state.metrics.samples++;
            }
            updateDomMetrics();
            getMemoryPressure();
            calculateScore();
            state.metrics.longTasks = Math.max(0, state.metrics.longTasks - 1);
            record('profile-sample', { fps: state.metrics.fps, score: state.metrics.score });
        }, (Number(UI_CONFIG.profileInterval) || 2500));
        return true;
    };
    const stopProfiler = () => {
        const profiler = state.profiler;
        if (profiler.rafId) cancelAnimationFrame(profiler.rafId);
        if (profiler.sampleTimer) clearInterval(profiler.sampleTimer);
        safe(() => profiler.longTaskObserver?.disconnect());
        safe(() => profiler.eventTimingObserver?.disconnect());
        profiler.rafId = 0;
        profiler.sampleTimer = 0;
        profiler.longTaskObserver = null;
        profiler.eventTimingObserver = null;
        return true;
    };
    const uiOptimization = globalThis[Symbol.for('MUNITOS.ui.optimizer')] || {};
    const renderOptimizer = uiOptimization.render || Object.freeze({
        apply: () => false, scan: () => 0, install: () => ({ enabled: false, optimized: 0 }),
        set: mode => String(mode || 'off'), status: () => ({ enabled: false, mode: 'off', observed: false, optimized: 0 })
    });
    const windowingEngine = uiOptimization.windowingEngine || Object.freeze({
        sync: () => false, schedule: () => false, install: () => false, uninstall: () => false,
        setMode: mode => String(mode || 'off'), status: () => ({ enabled: false, mode: 'off', items: 0, mounted: 0, detached: 0, domReduction: 0, threshold: 0 }),
        refresh: () => ({ enabled: false, items: 0, mounted: 0, detached: 0, domReduction: 0 })
    });
    const networkOptimizer = {
        scan() {
            const origins = new Set();
            const nodes = document.querySelectorAll('script[src],link[href],img[src],source[src],video[src],audio[src],iframe[src]');
            for (const node of nodes) {
                const raw = node.src || node.href || '';
                if (!raw) continue;
                try {
                    const url = new URL(raw, document.baseURI);
                    if (/^https?:$/i.test(url.protocol) && url.origin !== location.origin) origins.add(url.origin);
                } catch { }
            }
            let added = 0;
            for (const origin of Array.from(origins).slice(0, 16)) {
                for (const rel of ['preconnect', 'dns-prefetch']) {
                    const exists = Array.from(document.head.querySelectorAll(`link[rel="${rel}"]`)).some(link => link.href === origin || link.href === `${origin}/`);
                    if (exists) continue;
                    const link = document.createElement('link');
                    link.rel = rel;
                    link.href = origin;
                    link.dataset.munitosNetwork = '1';
                    if (rel === 'preconnect') link.crossOrigin = 'anonymous';
                    document.head.appendChild(link);
                    added++;
                }
            }
            state.network.origins = origins.size;
            state.network.preconnects = document.head.querySelectorAll('link[data-munitosNetwork="1"]').length;
            state.network.lastRun = Date.now();
            const connection = navigator.connection;
            state.network.connection = connection ? { effectiveType: connection.effectiveType, downlink: connection.downlink, rtt: connection.rtt, saveData: connection.saveData } : null;
            return { origins: origins.size, added, preconnects: state.network.preconnects, connection: state.network.connection };
        },
        install() {
            state.network.enabled = true;
            const result = networkOptimizer.scan();
            if (!state.networkObserver && typeof MutationObserver === 'function') {
                try {
                    let timer = 0;
                    state.networkObserver = new MutationObserver(() => { if (!state.network.enabled) return; clearTimeout(timer); timer = setTimeout(() => networkOptimizer.scan(), 800); });
                    state.networkObserver.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'href'] });
                } catch { state.networkObserver = null; }
            }
            return result;
        },
        uninstall() {
            state.network.enabled = false;
            safe(() => state.networkObserver?.disconnect());
            state.networkObserver = null;
            for (const link of document.head.querySelectorAll('link[data-munitosNetwork="1"]')) link.remove();
            state.network.origins = 0;
            state.network.preconnects = 0;
            return true;
        },
        status() { return { ...state.network, ...networkOptimizer.scan() }; }
    };
    const workerAPI = globalThis.MUNITOSWorkerAPI;
    const workerControl = globalThis[Symbol.for('MUNITOS.worker.internal')];
    if (!workerAPI || typeof workerAPI.run !== 'function' || !workerControl) throw new Error('MUNITOS_WORKER_API_UNAVAILABLE');
    const resourceGovernor = {
        rebalance() {
            const desired = workerControl.recommendedCount();
            const score = state.metrics.score ?? 100;
            const responsiveness = state.metrics.responsiveness;
            let target = desired;
            if (responsiveness === 'critical' || score < 45 || state.metrics.heapPressure === 'critical') target = Math.max(1, Math.ceil(desired * 0.45));
            else if (responsiveness === 'degraded' || score < 70 || state.metrics.heapPressure === 'high') target = Math.max(1, Math.ceil(desired * 0.7));
            if (navigator.connection?.saveData) target = 1;
            state.resource.targetWorkers = target;
            state.resource.pressure = responsiveness;
            state.resource.memoryBudget = Number(navigator.deviceMemory) || null;
            state.resource.lastRebalance = Date.now();
            if (state.enabled && workerAPI.status().running) void workerControl.resize(target).then(() => { state.resource.activeWorkers = workerAPI.status().workers; });
            else state.resource.activeWorkers = workerAPI.status().workers;
            return { cores: Math.max(1, Number(navigator.hardwareConcurrency) || 2), targetWorkers: target, desiredWorkers: desired, activeWorkers: state.resource.activeWorkers, pressure: responsiveness, memoryGB: state.resource.memoryBudget };
        }
    };
    const applyAdaptiveTuning = () => {
        const score = state.metrics.score ?? 100;
        const before = workerAPI.status().workers;
        const allocation = resourceGovernor.rebalance();
        state.lastTune = { at: Date.now(), action: `workers ${before}->${allocation.targetWorkers}`, score, responsiveness: state.metrics.responsiveness };
        return state.lastTune;
    };
    const scheduler = Object.freeze({ yield: schedulerEngine.yield.bind(schedulerEngine), post: schedulerEngine.post.bind(schedulerEngine), idle: schedulerEngine.idle.bind(schedulerEngine) });
    const bytesOf = value => safe(() => value instanceof Blob ? value.size : value instanceof ArrayBuffer ? value.byteLength : ArrayBuffer.isView(value) ? value.byteLength : encoder.encode(String(value ?? '')).byteLength, String(value ?? '').length * 2);
    const exceedsWorkerComplexity = (root, threshold) => {
        if (typeof root === 'string') return root.length >= threshold;
        if (root == null || typeof root !== 'object') return false;
        const stack = [root];
        const seen = new WeakSet();
        let weight = 0;
        let nodes = 0;
        while (stack.length && weight < threshold) {
            const value = stack.pop();
            if (value == null) { weight += 4; continue; }
            if (typeof value === 'string') { weight += value.length; continue; }
            if (typeof value === 'number' || typeof value === 'boolean') { weight += 8; continue; }
            if (typeof value !== 'object' || seen.has(value)) continue;
            seen.add(value);
            if (ArrayBuffer.isView(value)) { weight += value.byteLength; continue; }
            if (value instanceof ArrayBuffer) { weight += value.byteLength; continue; }
            if (typeof Blob === 'function' && value instanceof Blob) { weight += value.size; continue; }
            nodes++;
            if (nodes > 50000) return true;
            const keys = Object.keys(value);
            weight += keys.length * 8;
            for (const key of keys) { weight += key.length; stack.push(value[key]); }
        }
        return weight >= threshold;
    };
    const serialize = async (value, options = {}) => {
        const threshold = clamp(options.workerThreshold ?? 32768, 1024, 1048576);
        if (options.forceWorker === true || exceedsWorkerComplexity(value, threshold)) {
            try { const result = await workerAPI.run('serialize', { value }, { flag: 'json', timeout: options.timeout || 12000, cache: options.cache !== false }); if (typeof result?.text === 'string') return result.text; } catch (error) { recordError(error, 'serialize-worker'); }
        }
        return JSON.stringify(value);
    };
    const parse = async (text, options = {}) => {
        const raw = String(text ?? '');
        if (raw.length >= clamp(options.workerThreshold ?? 32768, 1024, 1048576)) {
            try { const result = await workerAPI.run('parse', { text: raw }, { flag: 'json', timeout: options.timeout || 12000, cache: options.cache !== false }); if (Object.prototype.hasOwnProperty.call(result || {}, 'value')) return result.value; } catch (error) { recordError(error, 'parse-worker'); }
        }
        return JSON.parse(raw);
    };
    const runChunked = async (items, callback, options = {}) => {
        if (!Array.isArray(items) || typeof callback !== 'function') throw new TypeError('OPTIMIZER_ARGUMENTS_INVALID');
        const output = new Array(items.length);
        const signal = options.signal;
        let chunkSize = clamp(options.chunkSize ?? 96, 8, 2048);
        let cursor = 0;
        while (cursor < items.length) {
            if (signal?.aborted) throw new DOMException('Operation aborted', 'AbortError');
            const start = now();
            const end = Math.min(items.length, cursor + chunkSize);
            for (; cursor < end; cursor++) {
                if (signal?.aborted) throw new DOMException('Operation aborted', 'AbortError');
                output[cursor] = await callback(items[cursor], cursor);
            }
            const elapsed = now() - start;
            if (elapsed > 24) chunkSize = Math.max(8, Math.floor(chunkSize * 0.72));
            else if (elapsed < 6) chunkSize = Math.min(2048, Math.floor(chunkSize * 1.18));
            if (cursor < items.length) await schedulerEngine.yield();
        }
        return output;
    };
    const inspectStorage = async deep => {
        const result = { localStorageKeys: safe(() => localStorage.length, 0), sessionStorageKeys: safe(() => sessionStorage.length, 0), cookieBytes: safe(() => encoder.encode(document.cookie).byteLength, 0), indexedDB: [], caches: [] };
        if (deep) {
            try { if (typeof indexedDB.databases === 'function') result.indexedDB = await indexedDB.databases(); } catch (error) { recordError(error, 'indexeddb-inspect'); }
            try { if (typeof caches.keys === 'function') result.caches = await caches.keys(); } catch (error) { recordError(error, 'cache-inspect'); }
        }
        return Object.freeze(result);
    };
    const maintenance = async options => {
        cache.sweep();
        getMemoryPressure();
        updateDomMetrics();
        calculateScore();
        const report = await inspectStorage(options?.deep === true);
        record('maintenance', { deep: options?.deep === true, memoryPressure: state.metrics.heapPressure });
        return Object.freeze({ ...report, memoryPressure: state.metrics.heapPressure });
    };
    const optimize = async initial => {
        await scanCapabilities();
        updateDomMetrics();
        getMemoryPressure();
        calculateScore();
        renderOptimizer.install();
        windowingEngine.setMode('auto');
        networkOptimizer.install();
        if (!workerAPI.status().running) await workerControl.ensure(resourceGovernor.rebalance().targetWorkers);
        applyAdaptiveTuning();
        const result = Object.freeze({ score: state.metrics.score, responsiveness: state.metrics.responsiveness, plan: state.optimizationPlan, worker: workerAPI.status(), contentWindowing: windowingEngine.status(), render: renderOptimizer.status(), network: { ...state.network }, initial: Boolean(initial) });
        record('optimize', { initial: Boolean(initial), score: state.metrics.score });
        return result;
    };
    const startAdaptiveTuning = () => {
        if (state.tuneTimer) clearInterval(state.tuneTimer);
        state.tuneTimer = setInterval(() => {
            if (!state.enabled || document.visibilityState === 'hidden') return;
            try { updateDomMetrics(); getMemoryPressure(); calculateScore(); applyAdaptiveTuning(); cache.sweep(); } catch (error) { recordError(error, 'adaptive-tuning'); }
        }, (Number(UI_CONFIG.tuneInterval) || 6000));
    };
    const scan = async () => {
        const capabilities = await scanCapabilities();
        updateDomMetrics();
        getMemoryPressure();
        calculateScore();
        return { version: VERSION, browser: state.browser, capabilities, experimental: state.experimental, gpu: state.gpu, metrics: { ...state.metrics }, plan: state.optimizationPlan };
    };
    const benchmark = async () => {
        const iterations = 600000;
        const runChunk = (start, end, previous) => {
            let checksum = previous;
            for (let index = start; index < end; index++) checksum = (checksum + (((index * 17) ^ (index >>> 3)) & 0xffff)) % 1000003;
            return checksum;
        };
        const baselineStart = now();
        const baselineChecksum = runChunk(0, iterations, 0);
        const baselineMs = now() - baselineStart;
        const optimizedStart = now();
        let optimizedChecksum = 0;
        let cursor = 0;
        let yields = 0;
        while (cursor < iterations) {
            const end = Math.min(iterations, cursor + 12000);
            optimizedChecksum = runChunk(cursor, end, optimizedChecksum);
            cursor = end;
            if (cursor < iterations) { yields++; await schedulerEngine.yield(); }
        }
        const optimizedMs = now() - optimizedStart;
        let workerResult = null;
        try { workerResult = await workerAPI.run('benchmark', { iterations: Math.max(250000, iterations * 5) }, { timeout: 30000 }); } catch (error) { recordError(error, 'benchmark-worker'); }
        const report = { baseline: { iterations, elapsedMs: baselineMs, opsPerSecond: Math.round(iterations / Math.max(0.001, baselineMs) * 1000), checksum: baselineChecksum }, optimized: { iterations, elapsedMs: optimizedMs, opsPerSecond: Math.round(iterations / Math.max(0.001, optimizedMs) * 1000), checksum: optimizedChecksum, yields }, worker: workerResult, score: state.metrics.score, responsiveness: state.metrics.responsiveness };
        state.benchmark = report;
        record('benchmark', { baselineMs, optimizedMs, worker: Boolean(workerResult) });
        return report;
    };
    const boot = async () => {
        if (state.phase === 'ready') return snapshot();
        if (!state.startedAt) state.startedAt = Date.now();
        state.profile = detectProfile();
        state.phase = 'scanning';
        bootRecord('optimizer-scan', state.profile);
        await scanCapabilities();
        startProfiler();
        renderOptimizer.install();
        windowingEngine.setMode('auto');
        networkOptimizer.install();
        await workerControl.ensure(resourceGovernor.rebalance().targetWorkers);
        applyAdaptiveTuning();
        startAdaptiveTuning();
        state.phase = 'ready';
        state.readyAt = Date.now();
        bootState.readyAt = state.readyAt;
        bootRecord('ready', 'Optimizer and local scheduling services are ready.');
        bootRecord('optimizer-ready', `${workerAPI.status().workers} worker(s); ${Object.keys(state.capabilities).length} capability checks`);
        record('boot', { profile: state.profile, workerStrategy: workerAPI.status().strategy });
        return snapshot();
    };
    bootReady = Promise.resolve().then(() => boot());
    const cleanup = async options => {
        const report = await maintenance(options || {});
        return { cleanup: { ...bootSnapshot().cleanup }, maintenance: report, phase: state.phase };
    };
    const onRequestBlock = node => {
        if (!state.enabled) return false;
        const result = renderOptimizer.apply(node);
        windowingEngine.sync();
        windowingEngine.schedule();
        return result;
    };
    const onTranscriptAppend = () => {
        if (!state.enabled) return false;
        windowingEngine.sync();
        windowingEngine.schedule();
        updateDomMetrics();
        return true;
    };
    const onTranscriptClear = () => {
        if (!state.enabled) return false;
        windowingEngine.uninstall();
        windowingEngine.setMode('auto');
        state.metrics.domNodes = 0;
        state.metrics.requestBlocks = 0;
        state.metrics.visibleLines = 0;
        state.metrics.windowedItems = 0;
        state.metrics.windowedMounted = 0;
        state.metrics.windowedDetached = 0;
        state.metrics.windowedDomReduction = 0;
        return true;
    };
    const onNetworkActivity = () => {
        if (!state.enabled) return false;
        networkOptimizer.install();
        return true;
    };
    const snapshot = () => Object.freeze({ version: VERSION, phase: state.phase, startedAt: state.startedAt, readyAt: state.readyAt, profile: state.profile, browser: state.browser, metrics: Object.freeze({ ...state.metrics }), capabilities: state.capabilities, experimental: state.experimental, gpu: state.gpu, plan: state.optimizationPlan, worker: workerAPI.status(), profiler: { running: Boolean(state.profiler.rafId), longTaskObserver: Boolean(state.profiler.longTaskObserver), eventTimingObserver: Boolean(state.profiler.eventTimingObserver) }, render: renderOptimizer.status(), contentWindowing: windowingEngine.status(), network: { ...state.network }, resources: { ...state.resource }, cache: cache.status(), benchmark: state.benchmark, lastTune: state.lastTune, actions: state.actions.length, errors: state.errors.length });
    const api = Object.freeze({
        version: VERSION,
        boot,
        ready: bootReady,
        maintenance,
        cleanup,
        schedule: (callback, options = {}) => { const delay = Math.max(0, Number(options.delay) || 0); return schedulerEngine.idle(callback, delay); },
        idle: schedulerEngine.idle,
        yield: schedulerEngine.yield,
        runChunked,
        serialize,
        parse,
        byteLength: bytesOf,
        profile: () => state.profile,
        detectProfile,
        memoryPressure: getMemoryPressure,
        inspect: () => inspectStorage(true),
        status: snapshot,
        snapshot,
        state: () => ({ ...state, render: renderOptimizer.status(), windowingEngine: windowingEngine.status(), actions: state.actions.slice(), errors: state.errors.slice() }),
        scan,
        capabilities: () => state.capabilities,
        experimental: () => state.experimental,
        gpu: () => state.gpu,
        scheduler,
        isolation: () => ({ secureContext: isSecureContext(), crossOriginIsolated: isCrossOriginIsolated(), sharedArrayBuffer: typeof SharedArrayBuffer === 'function', serviceWorker: Boolean(navigator.serviceWorker) }),
        cache,
        render: Object.freeze({ set: mode => renderOptimizer.set(mode), status: () => renderOptimizer.status(), scan: () => renderOptimizer.scan() }),
        windowingEngine: Object.freeze({ setMode: mode => windowingEngine.setMode(mode), status: () => windowingEngine.status(), refresh: () => { windowingEngine.sync(); windowingEngine.schedule(); return windowingEngine.status(); } }),
        network: Object.freeze({ install: () => networkOptimizer.install(), scan: () => networkOptimizer.scan(), status: () => networkOptimizer.status() }),
        resources: Object.freeze({ rebalance: () => resourceGovernor.rebalance(), status: () => ({ ...state.resource }) }),
        optimize,
        tune: async () => { const before = state.lastTune; const result = await optimize(false); return { before, after: state.lastTune, result }; },
        benchmark,
        stop: () => { state.enabled = false; stopProfiler(); clearInterval(state.tuneTimer); state.tuneTimer = 0; windowingEngine.uninstall(); renderOptimizer.set('off'); networkOptimizer.uninstall(); safe(() => networkResourceObserver?.disconnect()); networkResourceObserver = null; return true; },
        enable: async () => { state.enabled = true; startProfiler(); return optimize(false); },
        disable: () => { state.enabled = false; stopProfiler(); windowingEngine.uninstall(); renderOptimizer.set('off'); networkOptimizer.uninstall(); safe(() => networkResourceObserver?.disconnect()); networkResourceObserver = null; return true; }
    });
    document.addEventListener('munitos:optimizer:request-block', event => onRequestBlock(event.detail));
    document.addEventListener('munitos:optimizer:transcript-append', () => onTranscriptAppend());
    document.addEventListener('munitos:optimizer:transcript-clear', () => onTranscriptClear());
    document.addEventListener('munitos:ui:mounted', () => {
        if (state.phase === 'ready' || state.phase === 'scanning') windowingEngine.setMode(windowingEngine.status().mode || 'auto');
    });
    Object.defineProperty(globalThis, Symbol.for('MUNITOS.performance.api'), { value: api, configurable: false, writable: false, enumerable: false });
    let networkActivityTimer = 0;
    const notifyNetworkActivity = () => {
        if (!state.enabled || networkActivityTimer) return;
        networkActivityTimer = setTimeout(() => { networkActivityTimer = 0; try { networkOptimizer.scan(); } catch (error) { recordError(error, 'network-activity'); } }, 180);
    };
    let networkResourceObserver = null;
    if (typeof PerformanceObserver === 'function' && PerformanceObserver.supportedEntryTypes?.includes('resource')) {
        try {
            networkResourceObserver = new PerformanceObserver(list => {
                if (list.getEntries().some(entry => ['fetch', 'xmlhttprequest'].includes(String(entry.initiatorType || '').toLowerCase())))
                    notifyNetworkActivity();
            });
            networkResourceObserver.observe({ type: 'resource', buffered: true });
        } catch { networkResourceObserver = null; }
    }
    Object.defineProperty(globalThis, Symbol.for('MUNITOS.performance.boot'), { value: Object.freeze({ version: VERSION, ready: bootReady, snapshot: bootSnapshot, cleanup }), configurable: false, writable: false, enumerable: false });
    void bootReady.catch(error => { state.phase = 'degraded'; recordError(error, 'boot'); bootRecord('degraded', String(error?.message || error)); });
})();
})();
