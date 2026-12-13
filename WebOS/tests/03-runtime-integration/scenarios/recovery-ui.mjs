import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { QADocument, QAEvent, QAMutationObserver } from '../../_shared/headless-dom.mjs';
import { result } from '../../_shared/assertions.mjs';

class Storage {
  #items = new Map();
  getItem(key) { return this.#items.has(String(key)) ? this.#items.get(String(key)) : null; }
  setItem(key, value) { this.#items.set(String(key), String(value)); }
  removeItem(key) { this.#items.delete(String(key)); }
  clear() { this.#items.clear(); }
}

function makeEventTarget(target) {
  const listeners = new Map();
  target.addEventListener = (type, listener, options = {}) => {
    const bucket = listeners.get(type) || new Set();
    if (options?.signal?.aborted) return;
    const entry = { listener, once: options?.once === true };
    bucket.add(entry); listeners.set(type, bucket);
    options?.signal?.addEventListener?.('abort', () => target.removeEventListener(type, listener), { once: true });
  };
  target.removeEventListener = (type, listener) => {
    const bucket = listeners.get(type); if (!bucket) return;
    for (const entry of [...bucket]) if (entry.listener === listener) bucket.delete(entry);
  };
  target.dispatchEvent = event => {
    event.target ||= target; event.currentTarget = target;
    for (const entry of [...(listeners.get(event.type) || [])]) {
      typeof entry.listener === 'function' ? entry.listener.call(target, event) : entry.listener?.handleEvent?.(event);
      if (entry.once) target.removeEventListener(event.type, entry.listener);
    }
    return !event.defaultPrevented;
  };
  return target;
}

async function createRecoveryContext(root, entrypoint) {
  const document = new QADocument(`http://munitos-qa.invalid/${entrypoint}`);
  const localStorage = new Storage();
  const sessionStorage = new Storage();
  const consoleRecords = [];
  const eventRecords = [];
  const windowTarget = makeEventTarget({
    document,
    location: new URL(`http://munitos-qa.invalid/${entrypoint}`),
    navigator: { userAgent: 'MUNITOS headless DOM integration', platform: 'Linux x86_64', language: 'en-US', languages: ['en-US'], hardwareConcurrency: 4, deviceMemory: 8 },
    screen: { width: 1280, height: 800, availWidth: 1280, availHeight: 760 },
    stop() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  });
  windowTarget.top = windowTarget;
  windowTarget.self = windowTarget;
  windowTarget.parent = windowTarget;
  const globalAddEventListener = windowTarget.addEventListener.bind(windowTarget);
  const globalRemoveEventListener = windowTarget.removeEventListener.bind(windowTarget);
  const globalDispatchEvent = windowTarget.dispatchEvent.bind(windowTarget);
  const timers = new Map();
  let timerSerial = 0;
  const setTimeoutFake = callback => { const id = ++timerSerial; timers.set(id, callback); return id; };
  const clearTimeoutFake = id => timers.delete(id);
  const fetch = async input => {
    const url = new URL(String(input), document.baseURI);
    const match = url.pathname.match(/\/assets\/js\/system\/bios\/(COUNTRIES|PROFILES)\.json$/);
    if (!match) throw new Error(`QA_FETCH_DENIED:${url.pathname}`);
    const source = await fs.readFile(path.join(root, `assets/js/system/bios/${match[1]}.json`), 'utf8');
    return { ok: true, status: 200, async json() { return JSON.parse(source); }, async text() { return source; } };
  };
  const virtualFiles = new Map();
  const mockFileSystem = {
    read(filePath) { return virtualFiles.get(String(filePath)) || ''; },
    write(filePath, content) { virtualFiles.set(String(filePath), String(content)); return true; }
  };
  const sandbox = {
    window: windowTarget,
    document,
    MUNITOSCoreAPI: {
      lifecycle: { boot: async () => ({ status: 'ready' }) },
      filesystem: mockFileSystem
    },
    addEventListener: globalAddEventListener,
    removeEventListener: globalRemoveEventListener,
    dispatchEvent: globalDispatchEvent,
    location: windowTarget.location,
    navigator: windowTarget.navigator,
    screen: windowTarget.screen,
    localStorage,
    sessionStorage,
    fetch,
    URL,
    URLSearchParams,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Map,
    Set,
    WeakMap,
    WeakSet,
    Promise,
    Symbol,
    Reflect,
    Proxy,
    Error,
    TypeError,
    RangeError,
    Intl,
    Intl: globalThis.Intl,
    crypto: webcrypto,
    performance: { now: () => Date.now() },
    MutationObserver: QAMutationObserver,
    CustomEvent: QAEvent,
    Event: QAEvent,
    DOMException,
    Blob,
    TextEncoder,
    TextDecoder,
    AbortController,
    console: Object.fromEntries(['log','info','warn','error','debug'].map(level => [level, (...args) => consoleRecords.push({ level, text: args.map(String).join(' ') })])),
    setTimeout: setTimeoutFake,
    clearTimeout: clearTimeoutFake,
    setInterval: setTimeoutFake,
    clearInterval: clearTimeoutFake,
    requestAnimationFrame: callback => setTimeoutFake(callback),
    cancelAnimationFrame: clearTimeoutFake,
    queueMicrotask,
    atob: value => Buffer.from(String(value), 'base64').toString('binary'),
    btoa: value => Buffer.from(String(value), 'binary').toString('base64')
  };
  Object.assign(windowTarget, sandbox);
  windowTarget.window = windowTarget;
  windowTarget.globalThis = windowTarget;
  vm.createContext(sandbox, { name: `munitos-${entrypoint}-recovery-dom` });
  const source = await fs.readFile(path.join(root, 'assets/js/system/bios/bios.js'), 'utf8');
  vm.runInContext(source, sandbox, { filename: 'assets/js/system/bios/bios.js', timeout: 15000 });

  const deadline = Date.now() + 7000;
  while (!document.querySelector('#munitos-recovery-runtime') && Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 5));
  }
  if (!document.querySelector('#munitos-recovery-runtime')) {
    throw new Error(`Recovery DOM did not mount for ${entrypoint}: ${consoleRecords.map(item => item.text).join('\n')}`);
  }
  const onLaunch = event => eventRecords.push({ type: event.type, detail: event.detail });
  windowTarget.addEventListener('munitos-recovery-launch', onLaunch);
  return { document, window: windowTarget, eventRecords, consoleRecords, timers, close() { for (const id of timers.keys()) clearTimeoutFake(id); windowTarget.removeEventListener('munitos-recovery-launch', onLaunch); } };
}

async function testRecoveryEntry(root, entrypoint) {
  const context = await createRecoveryContext(root, entrypoint);
  try {
    const { document } = context;
    const recovery = document.querySelector('#munitos-recovery-runtime');
    const mainScreen = recovery?.querySelector('.lk-screen[data-route="main"].active');
    const firstAction = recovery?.querySelector('button.lk-tile[aria-label="Run MUNITOS"]');
    const secondAction = recovery?.querySelector('button.lk-action-link');
    if (!recovery || !mainScreen || !firstAction || !secondAction) throw new Error(`Recovery generated markup is incomplete for ${entrypoint}: ${JSON.stringify({ recovery: Boolean(recovery), mainScreen: Boolean(mainScreen), firstAction: Boolean(firstAction), secondAction: Boolean(secondAction), routes: recovery?.querySelectorAll(".lk-screen").map(item => ({ route: item.dataset.route, active: item.classList.contains("active") })), buttons: recovery?.querySelectorAll("button").map(item => ({ className: item.className, aria: item.getAttribute("aria-label"), text: item.textContent.slice(0, 80) })) })}`);
    firstAction.click();
    const runScreen = recovery.querySelector('.lk-screen[data-route="run-light-munitos"].active');
    if (!runScreen) throw new Error(`First Recovery action did not navigate to the run screen for ${entrypoint}.`);
    secondAction.click();
    const launch = context.eventRecords.find(item => item.type === 'munitos-recovery-launch');
    if (!launch || launch.detail?.state !== 'RUNNING') throw new Error(`Second Recovery action did not emit RUNNING launch event for ${entrypoint}.`);
    if (document.querySelector('#munitos-recovery-runtime')) throw new Error(`Recovery root remained mounted after launch for ${entrypoint}.`);
    const uncaughtConsoleErrors = context.consoleRecords.filter(item => item.level === 'error');
    if (uncaughtConsoleErrors.length) throw new Error(`Recovery emitted unexpected console errors: ${uncaughtConsoleErrors.map(item => item.text).join(' | ')}`);
    return {
      entrypoint,
      initialRoute: mainScreen.dataset.route,
      firstActionRoute: runScreen.dataset.route,
      launchState: launch.detail.state,
      profile: launch.detail.profile,
      country: launch.detail.country,
      recoveryCleaned: true,
      uncaughtConsoleErrors
    };
  } finally { context.close(); }
}


async function testProfileSelectorAndIcons(root) {
  const context = await createRecoveryContext(root, 'index.html');
  try {
    const { document } = context;
    const recovery = document.querySelector('#munitos-recovery-runtime');
    const countryGrid = recovery?.querySelector('[data-component="country-grid"]');
    const profileScreen = recovery?.querySelector('.lk-screen[data-route="profile-select"]');
    const profileGrid = profileScreen?.querySelector('[data-component="profile-grid"]');
    const profiles = JSON.parse(await fs.readFile(path.join(root, 'assets/js/system/bios/PROFILES.json'), 'utf8')).profiles;
    if (!countryGrid || !profileGrid) throw new Error('BIOS_COUNTRY_OR_PROFILE_GRID_MISSING');
    if (!profileGrid.classList.contains('munitos-country-grid')) throw new Error('BIOS_PROFILE_GRID_DOES_NOT_SHARE_LANGUAGE_SELECTOR_LAYOUT');
    const profileItems = profileGrid.querySelectorAll('[data-profile-id]');
    if (profileItems.length !== Object.keys(profiles).length) throw new Error(`BIOS_PROFILE_CHOICE_COUNT_MISMATCH:${profileItems.length}/${Object.keys(profiles).length}`);
    const emptyIcons = profileItems.filter(item => !item.querySelector('svg') || item.querySelector('svg').children.length === 0);
    if (emptyIcons.length) throw new Error(`BIOS_PROFILE_ICONS_EMPTY:${emptyIcons.map(item => item.dataset.profileId).join(',')}`);

    const countryItems = countryGrid.querySelectorAll('.munitos-country-item');
    const featureGrid = recovery.querySelector('[data-component="feature-grid"]');
    const featureItems = featureGrid?.querySelectorAll('.munitos-feature-item') || [];
    if (!countryItems.length || !featureItems.length) throw new Error('BIOS_COUNTRY_OR_FEATURE_CONTROLS_MISSING');
    const buttons = recovery.querySelectorAll('button');
    const buttonsWithoutSvg = buttons.filter(button => {
      const icon = button.querySelector('svg');
      return !icon || icon.children.length === 0;
    });
    if (buttonsWithoutSvg.length) {
      const names = buttonsWithoutSvg.map(button => button.getAttribute('aria-label') || button.textContent.trim().slice(0, 60));
      throw new Error(`BIOS_BUTTONS_WITHOUT_VALID_SVG:${names.join(',')}`);
    }

    recovery.querySelector('.lk-screen[data-route="main"] .lk-tile[aria-label="System Recovery"]')?.click();
    recovery.querySelector('.lk-screen[data-route="system-recovery"] .lk-tile[data-component="profile"]')?.click();
    const liveProfileItems = profileGrid.querySelectorAll('[data-profile-id]');
    const originalProfile = liveProfileItems.find(item => item.classList.contains('selected'));
    const alternateProfile = liveProfileItems.find(item => item !== originalProfile);
    alternateProfile?.dispatchEvent(new QAEvent('click', { bubbles: true, cancelable: true }));
    const activeSelection = profileGrid.querySelectorAll('[data-profile-id]').find(item => item.dataset.profileId === alternateProfile?.dataset?.profileId);
    if (!activeSelection?.classList.contains('selected') || activeSelection.getAttribute('aria-pressed') !== 'true') {
      throw new Error(`BIOS_PROFILE_SELECTION_CLICK_DID_NOT_UPDATE_STATE:${JSON.stringify({ original: originalProfile?.dataset?.profileId, alternate: alternateProfile?.dataset?.profileId, selected: profileGrid.querySelectorAll('[data-profile-id]').filter(item => item.classList.contains('selected')).map(item => ({ id: item.dataset.profileId, pressed: item.getAttribute('aria-pressed') })), alternatePressed: activeSelection?.getAttribute('aria-pressed') })}`);
    }
    recovery.querySelector('.lk-screen[data-route="main"] .lk-tile[aria-label="Run MUNITOS"]')?.click();
    recovery.querySelector('.lk-screen[data-route="run-light-munitos"] .lk-action-link')?.click();
    const restartModal = recovery.querySelector('.munitos-modal-layer');
    const restartButtons = restartModal?.querySelectorAll('button') || [];
    if (!restartModal || restartButtons.length !== 2 || restartButtons.some(button => !button.querySelector('svg') || button.querySelector('svg').children.length === 0)) {
      throw new Error('BIOS_DYNAMIC_RESTART_MODAL_BUTTON_ICON_MISSING');
    }

    const actionSelectors = ['.lk-more-link', '.lk-screen[data-route="run-light-munitos"] .lk-action-link', '.lk-screen[data-route="online-help"] .lk-action-link', '.lk-screen[data-route="reinstall-confirm"] .munitos-modal-btn.primary'];
    const missingActionIcons = actionSelectors.filter(selector => {
      const button = recovery.querySelector(selector);
      return !button || !button.querySelector('svg') || button.querySelector('svg').children.length === 0;
    });
    if (missingActionIcons.length) throw new Error(`BIOS_ACTION_BUTTON_ICONS_MISSING:${missingActionIcons.join(',')}`);

    const css = await fs.readFile(path.join(root, 'assets/css/x.css'), 'utf8');
    if (!/@media\s*\(max-width:\s*700px\)[\s\S]*?\.munitos-country-grid[\s\S]*?grid-template-columns:\s*1fr/.test(css)) {
      throw new Error('BIOS_LANGUAGE_SELECTOR_MOBILE_RULE_MISSING');
    }
    const styleCss = await fs.readFile(path.join(root, 'assets/css/style.css'), 'utf8');
    if (!/#start-button\s+img\s*\{[^}]*filter:\s*none/i.test(styleCss)) throw new Error('DESKTOP_START_BRAND_FILTER_NOT_FIXED');

    return {
      countryAndProfileUseSameResponsiveGrid: true,
      profiles: profileItems.length,
      countryChoicesWithIcons: countryItems.length,
      featureChoicesWithIcons: featureItems.length,
      allButtonsWithValidSvg: buttons.length,
      profileSelectionInteraction: true,
      dynamicRestartModalButtonsWithIcons: restartButtons.length,
      actionButtonsWithIcons: actionSelectors.length,
      startLogoFilterDisabled: true
    };
  } finally {
    context.close();
  }
}

export async function runRecoveryUiIntegration(root) {
  const results = [];
  for (const entrypoint of ['index.html', 'terminal.html']) {
    try {
      const evidence = await testRecoveryEntry(root, entrypoint);
      results.push(result(`ui:${entrypoint}:recovery-visible`, 'PASS', `Actual BIOS source constructed the Recovery UI for ${entrypoint} in an isolated DOM.`, evidence));
      results.push(result(`ui:${entrypoint}:first-run-action`, 'PASS', `The real first Recovery button handler navigated to run-light-munitos for ${entrypoint}.`, evidence));
      results.push(result(`ui:${entrypoint}:second-run-action`, 'PASS', `The real second Recovery action dispatched the boot event and removed Recovery for ${entrypoint}.`, evidence));
    } catch (error) {
      results.push(result(`ui:${entrypoint}:recovery-flow`, 'FAIL', `Headless DOM execution of the actual BIOS Recovery flow failed for ${entrypoint}.`, { error: error.message, stack: error.stack }));
    }
  }
  try {
    const evidence = await testProfileSelectorAndIcons(root);
    results.push(result('ui:bios-profile-icons-responsive-parity', 'PASS', 'Profile selection uses the same responsive choice-grid as Country / Region; all profile and action SVGs exist and Start branding is theme-invariant.', evidence));
  } catch (error) {
    results.push(result('ui:bios-profile-icons-responsive-parity', 'FAIL', 'BIOS profile rendering, SVG completeness, responsive parity or Start logo theme invariance failed.', { error: error.message, stack: error.stack }));
  }
  return results;
}
