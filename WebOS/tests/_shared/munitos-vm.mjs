import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { TextEncoder, TextDecoder } from 'node:util';
import { Blob } from 'node:buffer';
import { MessageChannel, MessagePort } from 'node:worker_threads';
import { CompressionStream, DecompressionStream, ReadableStream, TransformStream, WritableStream } from 'node:stream/web';
import { QADocument, QAElement, QAEvent, QAMutationObserver } from './headless-dom.mjs';

class MemoryStorage {
  #values = new Map();
  constructor(seed = null) {
    if (seed && typeof seed === 'object') {
      for (const [key, value] of Object.entries(seed)) this.setItem(key, value);
    }
  }
  get length() { return this.#values.size; }
  key(index) { return [...this.#values.keys()][index] ?? null; }
  getItem(key) { return this.#values.has(String(key)) ? this.#values.get(String(key)) : null; }
  setItem(key, value) { this.#values.set(String(key), String(value)); }
  removeItem(key) { this.#values.delete(String(key)); }
  clear() { this.#values.clear(); }
}

class HarnessEvent {
  constructor(type, init = {}) {
    this.type = String(type);
    this.detail = init.detail;
    this.bubbles = init.bubbles === true;
    this.cancelable = init.cancelable === true;
    this.defaultPrevented = false;
    this.target = null;
  }
  preventDefault() { if (this.cancelable) this.defaultPrevented = true; }
}

function createWorkerShim(root, blobRegistry = new Map(), URLImpl = URL) {
  return class QAWorker {
    constructor(scriptUrl) {
      this.listeners = new Map();
      this.terminated = false;
      let onWorkerMessage = null;
      const workerTimers = new Set();
      const schedule = (fn, delay, interval = false) => {
        const timer = (interval ? setInterval : setTimeout)(() => {
          if (!interval) workerTimers.delete(timer);
          if (!this.terminated) fn();
        }, delay);
        workerTimers.add(timer);
        return timer;
      };
      const workerGlobal = {
                                                                        
                                                                          
                                                                    
        console, URL: URLImpl, URLSearchParams,
        TextEncoder, TextDecoder, Blob,
        CompressionStream, DecompressionStream, ReadableStream, TransformStream, WritableStream,
        Response, Headers, Request, FormData, AbortController, DOMException, MessageChannel,
        crypto: webcrypto, performance: { now: () => performance.now() },
        setTimeout: (fn, delay = 0) => schedule(fn, delay),
        clearTimeout: timer => { clearTimeout(timer); workerTimers.delete(timer); },
        setInterval: (fn, delay = 0) => schedule(fn, delay, true),
        clearInterval: timer => { clearInterval(timer); workerTimers.delete(timer); },
        queueMicrotask, structuredClone,
        atob: value => Buffer.from(String(value), 'base64').toString('binary'),
        btoa: value => Buffer.from(String(value), 'binary').toString('base64'),
        addEventListener(type, listener) { if (type === 'message') onWorkerMessage = listener; },
        removeEventListener(type, listener) { if (type === 'message' && onWorkerMessage === listener) onWorkerMessage = null; },
        postMessage(data) { queueMicrotask(() => thisHost.dispatch('message', { data })); },
        close() { thisHost.terminate(); }
      };
      const thisHost = this;
      workerGlobal.self = workerGlobal;
      workerGlobal.globalThis = workerGlobal;
      vm.createContext(workerGlobal, { name: 'munitos-worker-qa' });
      vm.runInContext('self = globalThis;', workerGlobal);
      this.workerGlobal = workerGlobal;
      this.postMessage = (data, transfer = []) => {
        if (this.terminated) return;
        this.ready.then(() => queueMicrotask(() => {
          if (this.terminated) return;
          if (typeof onWorkerMessage !== 'function') {
            this.dispatch('error', { message: 'QA_WORKER_MESSAGE_HANDLER_NOT_REGISTERED' });
            return;
          }
          try { onWorkerMessage({ data, ports: transfer.filter(item => item instanceof MessagePort) }); }
          catch (error) { this.dispatch('error', { message: error.message, error }); }
        })).catch(error => this.dispatch('error', { message: error.message, error }));
      };
      this.addEventListener = (type, listener, options = {}) => {
        const set = this.listeners.get(type) || new Set();
        set.add({ listener, once: options?.once === true });
        this.listeners.set(type, set);
      };
      this.removeEventListener = (type, listener) => {
        const set = this.listeners.get(type);
        if (!set) return;
        for (const item of [...set]) if (item.listener === listener) set.delete(item);
      };
      this.dispatch = (type, event) => {
        if (this.terminated) return;
        const set = this.listeners.get(type);
        if (!set) return;
        for (const item of [...set]) {
          try { item.listener.call(this, event); } catch (error) { queueMicrotask(() => { throw error; }); }
          if (item.once) set.delete(item);
        }
      };
      this.terminate = () => {
        if (this.terminated) return;
        this.terminated = true;
        for (const timer of workerTimers) { clearTimeout(timer); clearInterval(timer); }
        workerTimers.clear();
        this.listeners.clear();
      };
      const url = String(scriptUrl);
      const load = async () => {
        let source;
        if (url.startsWith('data:text/javascript;base64,')) source = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64').toString('utf8');
        else if (blobRegistry.has(url)) source = await blobRegistry.get(url).text();
        else if (/worker\.js(?:[?#]|$)/i.test(url)) source = await fs.readFile(path.join(root, 'assets/js/system/worker.js'), 'utf8');
        else throw new Error(`QA_WORKER_SCRIPT_DENIED:${url}`);
        vm.runInContext(source, workerGlobal, { filename: 'assets/js/system/worker.js', timeout: 20000 });
      };
      this.ready = load().catch(error => { this.dispatch('error', { message: error.message, error }); });
    }
  };
}

function createDocument() {
  const listeners = new Map();
  const cookies = new Map();
  const document = {
    baseURI: 'http://munitos-qa.invalid/',
    currentScript: { src: 'http://munitos-qa.invalid/assets/js/system/fs.js?v=2.9.1' },
    get cookie() { return [...cookies].map(([name, value]) => `${name}=${value}`).join('; '); },
    set cookie(value) {
      const parts = String(value || '').split(';');
      const raw = parts.shift() || '';
      const index = raw.indexOf('=');
      if (index < 0) return;
      const name = raw.slice(0, index).trim();
      const content = raw.slice(index + 1).trim();
      const attributes = parts.map(item => item.trim().toLowerCase());
      const expired = attributes.some(item => item === 'max-age=0' || item.startsWith('expires=thu, 01 jan 1970'));
      if (!name) return;
      if (expired || content === '') cookies.delete(name);
      else cookies.set(name, content);
    },
    __qaClearCookies() { cookies.clear(); },
    createElement(name) {
      const tag = String(name).toLowerCase();
      if (tag === 'canvas') return { width: 1, height: 1, getContext: () => null };
      if (tag === 'input' || tag === 'textarea') return { value: '', type: 'text', focus() {}, click() {}, setAttribute() {}, removeAttribute() {} };
      return {
        style: {}, dataset: {}, children: [],
        setAttribute() {}, getAttribute() { return null; }, removeAttribute() {},
        appendChild(child) { this.children.push(child); child?.__qaAppend?.(); return child; },
        remove() {}, addEventListener() {}, removeEventListener() {},
        classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} }
      };
    },
    getElementById() { return null; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(type, listener) {
      const bucket = listeners.get(type) || new Set();
      bucket.add(listener);
      listeners.set(type, bucket);
    },
    removeEventListener(type, listener) { listeners.get(type)?.delete(listener); },
    dispatchEvent(event) {
      for (const listener of listeners.get(event.type) || []) listener.call(document, event);
      return true;
    },
    documentElement: { style: {}, classList: { add() {}, remove() {} } },
    body: { appendChild(child) { child?.__qaAppend?.(); return child; }, removeChild(child) { child?.remove?.(); } },
  };
  return document;
}

function createQAURL(blobRegistry) {
  return class QAURL extends URL {
    static createObjectURL(blob) {
      const key = `blob:munitos-qa/${webcrypto.randomUUID()}`;
      blobRegistry.set(key, blob);
      return key;
    }
    static revokeObjectURL(key) { blobRegistry.delete(String(key)); }
  };
}

export async function createMunitosRuntime(root, options = {}) {
  const blobRegistry = new Map();
  const URLImpl = createQAURL(blobRegistry);
  let sandbox;
  const document = options.richDom === true ? new QADocument() : createDocument();
  const localStorage = new MemoryStorage(options.localStorageSeed);
  const sessionStorage = new MemoryStorage(options.sessionStorageSeed);
  const listeners = new Map();
  const activeTimers = new Map();
  const scheduleTimeout = (callback, delay = 0, ...args) => {
    let handle;
    handle = setTimeout(() => { activeTimers.delete(handle); callback(...args); }, delay);
    activeTimers.set(handle, 'timeout');
    return handle;
  };
  const scheduleInterval = (callback, delay = 0, ...args) => {
    const handle = setInterval(callback, delay, ...args);
    activeTimers.set(handle, 'interval');
    return handle;
  };
  const clearTrackedTimer = handle => {
    clearTimeout(handle);
    clearInterval(handle);
    activeTimers.delete(handle);
  };
  const clearAllTrackedTimers = () => {
    for (const [handle, kind] of activeTimers) {
      if (kind === 'interval') clearInterval(handle);
      else clearTimeout(handle);
    }
    activeTimers.clear();
  };
  const performanceOrigin = Date.now();
  const WorkerFactory = createWorkerShim(root, blobRegistry, URLImpl);
  const cacheEntries = new Map();
  const caches = {
    async open(name) { cacheEntries.set(String(name), true); return { async add() {}, async put() {}, async match() { return undefined; } }; },
    async keys() { return [...cacheEntries.keys()]; },
    async delete(name) { return cacheEntries.delete(String(name)); }
  };
  const idbEntries = new Map();
  const indexedDB = {
    open(name) { idbEntries.set(String(name), true); const request = {}; queueMicrotask(() => request.onsuccess?.({ target: request })); return request; },
    async databases() { return [...idbEntries.keys()].map(name => ({ name })); },
    deleteDatabase(name) {
      const request = {};
      setTimeout(() => { idbEntries.delete(String(name)); request.onsuccess?.({ target: request }); }, 0);
      return request;
    }
  };
  const registrations = new Set();
  const serviceWorker = {
    async getRegistrations() { return [...registrations]; },
    __qaAddRegistration() {
      const registration = { active: { scriptURL: 'http://munitos-qa.invalid/sw.js' }, async unregister() { registrations.delete(registration); return true; } };
      registrations.add(registration);
      return registration;
    }
  };
  const opfsEntries = new Map();
  const opfsRoot = {
    async *entries() { for (const [name, value] of opfsEntries) yield [name, value]; },
    async removeEntry(name) { return opfsEntries.delete(String(name)); },
    async getDirectoryHandle(name, options = {}) {
      if (!opfsEntries.has(String(name)) && options.create) opfsEntries.set(String(name), new Map());
      if (!opfsEntries.has(String(name))) throw new DOMException('Not found', 'NotFoundError');
      return opfsEntries.get(String(name));
    }
  };
  const storage = { async getDirectory() { return opfsRoot; }, __qaSetEntry(name, value = new Map()) { opfsEntries.set(String(name), value); } };
  sandbox = {
    console: options.console || console,
    Worker: WorkerFactory,
    URL: URLImpl, URLSearchParams, Date, Map, Set, WeakMap, WeakSet, Promise,
    Object, Array, String, Number, Boolean, RegExp, Error, TypeError, RangeError,
    Math, JSON, BigInt, Symbol, Reflect, Proxy,
    Uint8Array, Uint8ClampedArray, Uint16Array, Uint32Array,
    Int8Array, Int16Array, Int32Array, Float32Array, Float64Array,
    ArrayBuffer, DataView, TextEncoder, TextDecoder, Blob,
    CompressionStream, DecompressionStream, ReadableStream, TransformStream, WritableStream,
    Response, Headers, Request, FormData, AbortController, DOMException, MessageChannel, MessagePort,
    crypto: webcrypto,
    localStorage, sessionStorage, caches,
    navigator: {
      hardwareConcurrency: 4, deviceMemory: 8, userAgent: 'MUNITOS isolated automation runtime',
      language: 'en-US', languages: ['en-US'], onLine: true,
      storage: null, gpu: undefined
    },
    location: { href: 'http://munitos-qa.invalid/index.html', origin: 'http://munitos-qa.invalid', protocol: 'http:', hostname: 'munitos-qa.invalid', pathname: '/index.html' },
    document,
    fetch: async input => {
      const url = String(input);
      const appResource = url.match(/\/assets\/js\/apps\/(index\.json|([a-z0-9-]+)\/([a-z0-9.-]+))(?:[?#].*)?$/i);
      if (appResource) {
        const relative = appResource[1] === 'index.json' ? 'assets/js/apps/index.json' : `assets/js/apps/${appResource[2]}/${appResource[3]}`;
        const absolute = path.resolve(root, relative);
        if (!absolute.startsWith(path.resolve(root, 'assets/js/apps') + path.sep) && absolute !== path.resolve(root, 'assets/js/apps/index.json')) throw new Error('QA_APP_RESOURCE_PATH_DENIED');
        const source = await fs.readFile(absolute);
        const extension = path.extname(relative).toLowerCase();
        const mime = ({ '.json': 'application/json', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' })[extension] || 'application/octet-stream';
        const bytes = Buffer.from(source);
        return {
          ok: true, status: 200,
          text: async () => bytes.toString('utf8'),
          json: async () => JSON.parse(bytes.toString('utf8')),
          blob: async () => new Blob([bytes], { type: mime }),
          headers: { get: name => String(name).toLowerCase() === 'content-type' ? mime : null }
        };
      }
      const biosCatalog = url.match(/\/assets\/js\/system\/bios\/(COUNTRIES|PROFILES)\.json(?:[?#].*)?$/i);
      if (biosCatalog) {
        const source = await fs.readFile(path.join(root, `assets/js/system/bios/${biosCatalog[1]}.json`), 'utf8');
        return { ok: true, status: 200, text: async () => source, json: async () => JSON.parse(source), headers: { get: () => 'application/json' } };
      }
      const worker = url.match(/\/assets\/js\/system\/worker\.js(?:[?#].*)?$/i);
      if (worker) {
        const source = await fs.readFile(path.join(root, 'assets/js/system/worker.js'), 'utf8');
        return { ok: true, status: 200, text: async () => source, json: async () => { throw new Error('Worker source is JavaScript, not JSON.'); }, headers: { get: () => 'text/javascript' } };
      }
      const match = url.match(/\/assets\/js\/system\/vfs\.json(?:[?#].*)?$/);
      if (match) {
        const manifest = await fs.readFile(path.join(root, 'assets/js/system/vfs.json'), 'utf8');
        return { ok: true, status: 200, text: async () => manifest, json: async () => JSON.parse(manifest), headers: { get: () => 'application/json' } };
      }
      const pkg = url.match(/\/assets\/js\/pkg\/([a-z0-9_-]+)\/\1\.js(?:[?#].*)?$/i);
      if (pkg) {
        try {
          const source = await fs.readFile(path.join(root, `assets/js/pkg/${pkg[1]}/${pkg[1]}.js`), 'utf8');
          return { ok: true, status: 200, url, text: async () => source, json: async () => JSON.parse(source), headers: { get: () => 'text/javascript' } };
        } catch (error) {
          if (error?.code === 'ENOENT') return { ok: false, status: 404, url, text: async () => '', json: async () => null, headers: { get: () => null } };
          throw error;
        }
      }
      throw new Error(`QA_NETWORK_GUARD: outbound or unregistered request denied: ${url}`);
    },
    setTimeout: scheduleTimeout, clearTimeout: clearTrackedTimer,
    setInterval: scheduleInterval, clearInterval: clearTrackedTimer, queueMicrotask,
    requestAnimationFrame: callback => scheduleTimeout(() => callback(Date.now()), 0),
    cancelAnimationFrame: clearTrackedTimer,
    structuredClone,
    atob: value => Buffer.from(String(value), 'base64').toString('binary'),
    btoa: value => Buffer.from(String(value), 'binary').toString('base64'),
    performance: { timeOrigin: performanceOrigin, now: () => Math.max(0, Date.now() - performanceOrigin) },
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    visualViewport: options.richDom === true ? Object.assign({ width: 1280, height: 720 }, { addEventListener() {}, removeEventListener() {} }) : { width: 1280, height: 720 },
    addEventListener(type, listener) {
      const bucket = listeners.get(type) || new Set();
      bucket.add(listener);
      listeners.set(type, bucket);
    },
    removeEventListener(type, listener) { listeners.get(type)?.delete(listener); },
    dispatchEvent(event) {
      for (const listener of listeners.get(event.type) || []) {
        try { listener.call(sandbox, event); } catch (error) { console.error(`QA event listener ${event.type}:`, error); }
      }
      return true;
    },
    Event: options.richDom === true ? QAEvent : HarnessEvent,
    CustomEvent: options.richDom === true ? QAEvent : HarnessEvent,
    ...(options.richDom === true ? {
      HTMLElement: QAElement, Element: QAElement,
      Node: { ELEMENT_NODE: 1, TEXT_NODE: 3, DOCUMENT_NODE: 9, DOCUMENT_FRAGMENT_NODE: 11 },
      MutationObserver: QAMutationObserver,
      ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
      IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
      CSS: { supports: () => true },
      getComputedStyle: () => ({ direction: 'ltr', fontSize: '14px', lineHeight: '20px', color: 'rgb(255,255,255)', getPropertyValue: () => '' }),
      requestIdleCallback: callback => scheduleTimeout(() => callback({ didTimeout: false, timeRemaining: () => 10 }), 0),
      cancelIdleCallback: clearTrackedTimer,
      matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
    } : {})
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.top = sandbox;
  sandbox.parent = sandbox;

  vm.createContext(sandbox, { name: 'munitos-runtime-qa' });
  const scriptOrder = [
    'assets/js/system/fs.js',
    'assets/js/system/worker.js',
    'assets/js/system/Antivirus.js',
    'assets/js/system/kernel.js',
    'assets/js/system/core.js',
    'assets/js/system/commands.js'
  ];
  for (const relative of scriptOrder) {
    document.currentScript = { src: `http://munitos-qa.invalid/${relative}` };
    const source = await fs.readFile(path.join(root, relative), 'utf8');
    vm.runInContext(source, sandbox, { filename: relative, timeout: 20000 });
  }
  const publicApi = sandbox.MUNITOSCoreAPI;
  const internalApi = sandbox[Symbol.for('MUNITOS.core.internal')];
  if (!publicApi || !internalApi || (sandbox.MUNITOSCommandsReady !== true && options.allowMissingCommands !== true)) throw new Error('MUNITOS_CORE_BOOTSTRAP_FAILED');
  await publicApi.lifecycle.boot();
  if (publicApi.lifecycle.status().state !== 'ready') throw new Error('MUNITOS_CORE_LIFECYCLE_NOT_READY');
  const resetSession = internalApi.commands.session;
  const resetSessionDefaults = Object.freeze({
    aliases: [...resetSession.aliases],
    shellOptions: [...resetSession.shellOptions],
    readonly: [...resetSession.readonly],
    exported: [...resetSession.exported],
    variables: [...resetSession.variables]
  });
  const operationBlocks = new Map();
  const operationExitCodes = new Map();
  internalApi.ui.setBridge({
    createRequestBlock(operation, promptEntry) {
      const originalCommit = operation.commitExitCode.bind(operation);
      operation.commitExitCode = code => { operationExitCodes.set(operation.id, Number(code)); return originalCommit(code); };
      const block = { operationId: operation.id, entries: promptEntry ? [promptEntry] : [] };
      operationBlocks.set(operation.id, block);
      return block;
    },
    appendOperationEntries() {},
    appendTranscript(entries) { if (Array.isArray(entries)) operationBlocks.set('__transcript__', { entries: [...(operationBlocks.get('__transcript__')?.entries || []), ...entries] }); },
    clearTranscript() { operationBlocks.set('__transcript__', { entries: [] }); },
    updatePrompt() {}, updateCaret() {}, focusInput() {}, scrollToBottom() {},
    syncLiveEntries() {}
  });
  return {
    sandbox, publicApi, internalApi, document, localStorage, sessionStorage, operationBlocks, operationExitCodes,
    browserStorage: { indexedDB, caches, serviceWorker, storage, opfsEntries, cacheEntries, idbEntries, registrations },
    activeTimerCount: () => activeTimers.size,
    async reset() {
      await internalApi.lifecycle.reset();
      internalApi.commands.session.aliases.clear();
      internalApi.commands.session.shellOptions.clear();
      internalApi.commands.session.readonly.clear();
      internalApi.commands.session.exported.clear();
      internalApi.commands.session.variables.clear();
      localStorage.clear();
      sessionStorage.clear();
      document.__qaClearCookies?.();
      operationBlocks.clear();
      operationExitCodes.clear();
      if (!internalApi.commands.loginAs('munitos', { resetHome: true })) throw new Error('QA_SESSION_REINITIALIZATION_FAILED');
      for (const [key, value] of resetSessionDefaults.aliases) internalApi.commands.session.aliases.set(key, value);
      for (const [key, value] of resetSessionDefaults.shellOptions) internalApi.commands.session.shellOptions.set(key, value);
      for (const [key, value] of resetSessionDefaults.readonly) internalApi.commands.session.readonly.set(key, value);
      for (const key of resetSessionDefaults.exported) internalApi.commands.session.exported.add(key);
      for (const [key, value] of resetSessionDefaults.variables) internalApi.commands.session.variables.set(key, value);
    },
    async close() {
      try { await sandbox.MUNITOSWorkerAPI?.dispose?.(); } catch { }
      try { await publicApi.lifecycle.shutdown(); } catch { }
      clearAllTrackedTimers();
      try { localStorage.clear(); sessionStorage.clear(); blobRegistry.clear(); } catch { }
    }
  };
}

export function flattenOutput(entries) {
  if (typeof entries === 'string') return entries;
  if (!Array.isArray(entries)) return String(entries ?? '');
  return entries.map(entry => String(entry?.text ?? entry?.html ?? '')).join('\n');
}

export async function executeMunitosCommand(runtime, commandLine, options = {}) {
  const internal = runtime.internalApi.commands;
  const terminal = runtime.internalApi.ui.runtime;
  if (options.root === true && internal.currentUser() !== 'root') {
    const switched = internal.enterRoot({ resetHome: true });
    if (!switched) throw new Error('QA_ROOT_CONTEXT_UNAVAILABLE');
  }
  if (options.dispatch === 'registry') {
    let exitCode = null;
    const operation = { id: `qa-registry-${Date.now()}`, isActive: () => true, isCancelled: () => false, commitExitCode: value => { exitCode = Number(value); }, setStatus() {}, append() {}, canEmitOutput: () => true };
    const entries = await internal.run(commandLine, { operation });
    if (options.root === true) internal.enterUser({ resetHome: true });
    return { output: flattenOutput(Array.isArray(entries) ? entries : []), entries, exitCode, flow: null, dispatch: 'registry' };
  }

  const flowInputs = Array.isArray(options.flowInputs)
    ? options.flowInputs.map(String)
    : Object.hasOwn(options, 'flowInput') ? [String(options.flowInput)] : [];
  const timeoutMs = Number.isFinite(options.timeoutMs) ? Math.max(100, options.timeoutMs) : 30_000;
  const startedAt = Date.now();
  const transcriptBefore = (runtime.operationBlocks.get('__transcript__')?.entries || []).length;
  const initialPromise = terminal.submitInput(commandLine);
  let initialResolved = false;
  let initial;
  initialPromise.then(value => { initialResolved = true; initial = value; }, () => { initialResolved = true; });

  for (const input of flowInputs) {
    let active = false;
    while (Date.now() - startedAt < timeoutMs) {
      const status = terminal.getInputStatus();
      if (status?.active) { active = true; break; }
      if (initialResolved) break;
      await new Promise(resolve => setTimeout(resolve, 2));
    }
    if (!active) break;
    await terminal.submitInput(input);
  }
  if (!initialResolved) {
    const remaining = Math.max(1, timeoutMs - (Date.now() - startedAt));
    let timeoutHandle;
    try {
      initial = await Promise.race([
        initialPromise,
        new Promise((_, reject) => { timeoutHandle = setTimeout(() => reject(new Error(`QA_COMMAND_TIMEOUT:${commandLine}`)), remaining); })
      ]);
    } finally { if (timeoutHandle) clearTimeout(timeoutHandle); }
  } else if (!initial) {
    initial = await initialPromise;
  }
  if (!initial?.submitted) throw new Error(`QA_TERMINAL_SUBMIT_REJECTED:${commandLine}`);
  const operationId = initial.operationId;
  const flowStatus = initial.status;
  const block = operationId ? runtime.operationBlocks.get(operationId) : null;
  const entries = block?.entries || [];
  const outputEntries = entries.filter(entry => entry !== entries[0]);
  const transcriptEntries = (runtime.operationBlocks.get('__transcript__')?.entries || []).slice(transcriptBefore);
  const combinedEntries = [...outputEntries, ...transcriptEntries];
  const output = flattenOutput(combinedEntries.length ? combinedEntries : entries);
  const exitCode = operationId ? runtime.operationExitCodes.get(operationId) ?? null : null;
  if (options.root === true) internal.enterUser({ resetHome: true });
  return {
    output, entries: combinedEntries, transcriptEntries, exitCode,
    flow: flowStatus === 'waiting' ? { step: terminal.getInputStatus().step, status: terminal.getInputStatus() } : null,
    operationId, submitted: initial, finalStatus: flowStatus
  };
}
