
(() => {
  'use strict';

  const RESIZE_EDGES = ['n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw'];
  const byId = id => document.getElementById(id);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const formatBytesForPopup = value => { const bytes = Math.max(0, Number(value) || 0); if (bytes < 1024) return `${bytes} B`; if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`; return `${(bytes / 1024 ** 2).toFixed(2)} MB`; };
  const fileMatchesAccept = (file, accept) => accept.split(',').map(item => item.trim().toLowerCase()).filter(Boolean).some(rule => rule.startsWith('.') ? file.name.toLowerCase().endsWith(rule) : rule.endsWith('/*') ? String(file.type || '').toLowerCase().startsWith(rule.slice(0, -1)) : String(file.type || '').toLowerCase() === rule);
  const DEFAULT_WINDOW = Object.freeze({ width: 860, height: 570, minWidth: 360, minHeight: 250 });
  const applicationModuleMounts = new Map();
  const applicationModuleInitializers = new Map();
  const initializedApplicationModules = new Set();
  window.addEventListener('munitos-internal:application-module-ready', event => {
    const id = String(event?.detail?.id || '').trim();
    const mount = event?.detail?.mount;
    const initialize = event?.detail?.initialize;
    if (!/^[a-z0-9-]{1,48}$/.test(id) || typeof mount !== 'function' || (initialize != null && typeof initialize !== 'function')) {
      console.error('Invalid Desktop application module registration.');
      return;
    }
    if (applicationModuleMounts.has(id)) {
      console.error(`Duplicate Desktop application module registration: ${id}`);
      return;
    }
    applicationModuleMounts.set(id, mount);
    if (typeof initialize === 'function') applicationModuleInitializers.set(id, initialize);
  });
  const imageColorCache = new Map();
  const averageImageColor = source => {
    const key = String(source || '');
    if (!key) return Promise.resolve(null);
    if (imageColorCache.has(key)) return imageColorCache.get(key);
    const result = new Promise(resolve => {
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 32;
          canvas.height = 32;
          const context = canvas.getContext('2d', { willReadFrequently: true });
          if (!context || !image.naturalWidth || !image.naturalHeight) return resolve(null);
          context.clearRect(0, 0, 32, 32);
          context.drawImage(image, 0, 0, 32, 32);
          const pixels = context.getImageData(0, 0, 32, 32).data;
          let red = 0, green = 0, blue = 0, weight = 0;
          for (let index = 0; index < pixels.length; index += 4) {
            const alpha = pixels[index + 3] / 255;
            if (alpha < .12) continue;
            red += pixels[index] * alpha;
            green += pixels[index + 1] * alpha;
            blue += pixels[index + 2] * alpha;
            weight += alpha;
          }
          if (!weight) return resolve(null);
          resolve({
            r: Math.round(red / weight),
            g: Math.round(green / weight),
            b: Math.round(blue / weight)
          });
        } catch {
          resolve(null);
        }
      };
      image.onerror = () => resolve(null);
      image.src = key;
    });
    imageColorCache.set(key, result);
    return result;
  };

  const SVG = Object.freeze({
    minimize: '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2 8.5H10"/></svg>',
    maximize: '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><rect x="2" y="2" width="8" height="8"/></svg>',
    restore: '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M4 2H10V8M8 4H2V10H8V4Z"/></svg>',
    close: '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5"/></svg>'
  });

  class ApplicationRegistry {
    #items = new Map();

    register(definition) {
      if (!definition || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(definition.id || '')) {
        throw new TypeError('Application id must use lowercase letters, numbers, or hyphens.');
      }
      if (this.#items.has(definition.id)) throw new Error(`Application already registered: ${definition.id}`);
      if (typeof definition.name !== 'string' || !definition.name.trim()) throw new TypeError('Application name is required.');
      if (typeof definition.icon !== 'string' || !definition.icon.trim()) throw new TypeError('Application icon path is required.');
      if (definition.mount != null && typeof definition.mount !== 'function') throw new TypeError('Application mount must be a function.');
      if (Object.prototype.hasOwnProperty.call(definition, 'window')) throw new TypeError('Application window geometry is managed centrally by the Desktop shell.');
      const loading = definition.loading == null ? 'on-open' : definition.loading;
      if (loading !== 'eager' && loading !== 'on-open') throw new TypeError('Application loading must be "eager" or "on-open".');
      const script = definition.script == null ? null : String(definition.script).trim();
      const css = definition.css == null ? null : String(definition.css).trim();
      for (const [label, resource] of [['script', script], ['stylesheet', css]]) {
        if (!resource) continue;
        let parsed;
        try { parsed = new URL(resource, document.baseURI); } catch { throw new TypeError(`Application ${label} URL is invalid.`); }
        if (parsed.origin !== location.origin || !/^https?:$/.test(parsed.protocol)) throw new TypeError(`Application ${label} must remain on the MUNITOS origin.`);
      }
      const fileAssociations = Array.isArray(definition.fileAssociations) ? [...new Set(definition.fileAssociations.map(value => String(value || '').replace(/^\./, '').toLowerCase()))] : [];
      if (fileAssociations.some(value => value !== '*' && !/^[a-z0-9][a-z0-9+-]{0,15}$/.test(value))) throw new TypeError('Application file associations are invalid.');
      const fileHandlerApi = definition.fileHandlerApi == null ? '' : String(definition.fileHandlerApi);
      if (fileHandlerApi && !/^MUNITOS[A-Za-z0-9]+API$/.test(fileHandlerApi)) throw new TypeError('Application file handler API name is invalid.');
      if (fileAssociations.length && !fileHandlerApi) throw new TypeError('Application file associations require a file handler API.');
      const app = Object.freeze({
        id: definition.id, name: definition.name.trim(), version: String(definition.version || '1.0.0'),
        description: String(definition.description || ''), icon: definition.icon, screenshots: Object.freeze([...(definition.screenshots || [])]),
        css, script, defaultInstalled: definition.defaultInstalled === true, loading,
        fileAssociations: Object.freeze(fileAssociations), fileHandlerApi, mount: definition.mount || null
      });
      this.#items.set(app.id, app);
      return app;
    }

    get(id) { return this.#items.get(id) || null; }
    list() { return [...this.#items.values()]; }
  }

  class ApplicationModuleLoader {
    constructor() { this.requests = new Map(); this.styles = new Map(); }

    loadStyle(app) {
      if (!app.css) return Promise.resolve();
      if (this.styles.has(app.id)) return this.styles.get(app.id);
      const request = new Promise((resolve, reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = app.css;
        link.dataset.munitosAppStyle = app.id;
        link.addEventListener('load', resolve, { once: true });
        link.addEventListener('error', () => { link.remove(); reject(new Error(`Unable to load application stylesheet: ${app.name}`)); }, { once: true });
        document.head.append(link);
      }).catch(error => { this.styles.delete(app.id); throw error; });
      this.styles.set(app.id, request);
      return request;
    }

    load(app) {
      if (app.mount) return Promise.resolve(app.mount);
      if (!['eager', 'on-open'].includes(app.loading) || !app.script) return Promise.resolve(null);
      if (this.requests.has(app.id)) return this.requests.get(app.id);
      const request = this.loadStyle(app).then(() => new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.type = 'module';
        script.src = app.script;
        script.async = true;
        script.dataset.munitosApp = app.id;
        const removeScript = () => script.remove();
        script.addEventListener('load', () => {
          const mount = applicationModuleMounts.get(app.id) || null;
          removeScript();
          resolve(mount);
        }, { once: true });
        script.addEventListener('error', () => { removeScript(); reject(new Error(`Unable to load application script: ${app.name}`)); }, { once: true });
        document.head.append(script);
      })).catch(error => { this.requests.delete(app.id); throw error; });
      this.requests.set(app.id, request);
      return request;
    }
  }

  class WindowManager {
    constructor({ desktop, layer, registry, moduleLoader, onChange }) {
      this.desktop = desktop;
      this.layer = layer;
      this.registry = registry;
      this.moduleLoader = moduleLoader;
      this.onChange = onChange;
      this.windows = new Map();
      this.focusedId = null;
      this.zSequence = 20;
      this.pointerSession = null;
      this.showDesktopSnapshot = null;
      this.popupSequence = 0;
      this.popupDedupe = new Map();
      this.pointerFrame = 0;
      this.abort = new AbortController();
      this.bindPointerEvents();
    }

    bindPointerEvents() {
      const { signal } = this.abort;
      this.layer.addEventListener('pointerdown', event => {
        const element = event.target.closest('.app-window[data-window-id]');
        if (!element) return;
        const id = element.dataset.windowId;
        const resize = event.target.closest('[data-resize]');
        if (resize) this.beginResize(event, id, resize.dataset.resize);
        else if (event.target.closest('[data-drag-handle]')) this.beginDrag(event, id);
        else this.focus(id);
      }, { signal });

      this.layer.addEventListener('dblclick', event => {
        const titlebar = event.target.closest('[data-drag-handle]');
        if (!titlebar || event.target.closest('.window-controls')) return;
        const element = titlebar.closest('.app-window');
        if (element) this.toggleMaximize(element.dataset.windowId);
      }, { signal });

      document.addEventListener('pointermove', event => this.movePointer(event), { passive: true, signal });
      document.addEventListener('pointerup', event => this.endPointer(event), { signal });
      document.addEventListener('pointercancel', event => this.endPointer(event), { signal });
      document.addEventListener('lostpointercapture', event => this.endPointer(event), { signal });

      this.layer.addEventListener('click', event => {
        const control = event.target.closest('[data-window-action]');
        if (!control) return;
        const element = control.closest('.app-window[data-window-id]');
        if (!element) return;
        const id = element.dataset.windowId;
        switch (control.dataset.windowAction) {
          case 'minimize': this.minimize(id); break;
          case 'maximize': this.toggleMaximize(id); break;
          case 'close': this.close(id); break;
          default: break;
        }
      }, { signal });
    }

    open(id) {
      const app = this.registry.get(id);
      if (!app) throw new Error(`Unknown application: ${id}`);
      const existing = this.windows.get(id);
      if (existing) {
        this.restore(id);
        return existing;
      }

      const bounds = this.desktop.getBoundingClientRect();
      const maxWidth = Math.max(1, bounds.width - 16);
      const maxHeight = Math.max(1, bounds.height - 16);
      const minWidth = Math.min(DEFAULT_WINDOW.minWidth, maxWidth);
      const minHeight = Math.min(DEFAULT_WINDOW.minHeight, maxHeight);
      const width = clamp(DEFAULT_WINDOW.width, minWidth, maxWidth);
      const height = clamp(DEFAULT_WINDOW.height, minHeight, maxHeight);
      const offset = this.windows.size % 4;
      const left = clamp(Math.round((bounds.width - width) * 0.28) + offset * 22, 0, Math.max(0, bounds.width - width));
      const top = clamp(Math.round((bounds.height - height) * 0.16) + offset * 20, 0, Math.max(0, bounds.height - height));
      const element = this.createWindowElement(app, { left, top, width, height });
      const state = {
        id: app.id,
        name: app.name,
        icon: app.icon,
        element,
        content: element.querySelector('.window-content'),
        status: 'normal',
        restoreRect: { left, top, width, height },
        minWidth,
        minHeight,
        cleanup: null,
        isChild: false,
        modalChildCount: 0
      };

      this.windows.set(id, state);
      this.layer.append(element);
      void this.mountApplication(state, app);
      this.focus(id, false);
      this.emit();
      return state;
    }

    async mountApplication(state, app) {
      const isCurrent = () => this.windows.get(state.id) === state;
      try {
        const mount = app.mount || await this.moduleLoader.load(app);
        if (!isCurrent()) return;
        if (!mount) {
          this.renderPreviewApplication(state, app);
          return;
        }
        const cleanup = await mount({ root: state.content, app, window: state });
        if (typeof cleanup === 'function') {
          if (isCurrent()) state.cleanup = cleanup;
          else cleanup();
        }
      } catch (error) {
        if (!isCurrent()) return;
        console.error(`Failed to load or mount ${app.name}:`, error);
        const message = String(error?.message || error || 'Unknown application error');
        const panel = document.createElement('section');
        panel.className = 'desktop-app-error-panel';
        panel.setAttribute('role', 'alert');
        const heading = document.createElement('h2');
        heading.textContent = `${app.name} could not be loaded`;
        const detail = document.createElement('p');
        detail.textContent = message;
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'desktop-app-error-retry';
        retry.textContent = 'Retry';
        retry.addEventListener('click', () => {
          retry.disabled = true;
          state.content.replaceChildren();
          void this.mountApplication(state, app);
        }, { once: true });
        panel.append(heading, detail, retry);
        state.content.replaceChildren(panel);
      }
    }

    renderPreviewApplication(state, app) {
      const panel = document.createElement('section');
      panel.className = 'desktop-app-preview';
      panel.style.cssText = 'height:100%;overflow:auto;box-sizing:border-box;padding:28px;display:grid;align-content:start;gap:14px;font:inherit';
      const title = document.createElement('h1');
      title.textContent = app.name;
      title.style.cssText = 'margin:0;font-size:clamp(22px,3vw,34px);letter-spacing:-.04em';
      const description = document.createElement('p');
      description.textContent = app.description || 'This application is a visual preview and does not include functional tools yet.';
      description.style.cssText = 'margin:0;max-width:680px;opacity:.72;line-height:1.6';
      const marker = document.createElement('span');
      marker.textContent = 'PREVIEW BUILD · NOT FUNCTIONAL';
      marker.style.cssText = 'font-size:10px;letter-spacing:.14em;opacity:.6';
      panel.append(marker, title, description);
      if (app.screenshots.length) {
        const gallery = document.createElement('div');
        gallery.style.cssText = 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;max-width:760px';
        for (const source of app.screenshots.slice(0, 3)) {
          const image = document.createElement('img');
          image.src = source;
          image.alt = `${app.name} screenshot`;
          image.loading = 'lazy';
          image.style.cssText = 'width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:10px;border:1px solid currentColor;opacity:.9';
          gallery.append(image);
        }
        panel.append(gallery);
      }
      state.content.replaceChildren(panel);
    }

    createWindowElement(app, rect) {
      const element = document.createElement('section');
      element.className = 'app-window';
      element.dataset.windowId = app.id;
      element.setAttribute('role', 'dialog');
      element.setAttribute('aria-label', app.name);
      Object.assign(element.style, {
        left: `${rect.left}px`, top: `${rect.top}px`,
        width: `${rect.width}px`, height: `${rect.height}px`
      });

      const titlebar = document.createElement('header');
      titlebar.className = 'window-titlebar';
      titlebar.dataset.dragHandle = 'true';
      const icon = document.createElement('img');
      icon.className = 'window-app-icon';
      icon.src = app.icon;
      icon.alt = '';
      const title = document.createElement('span');
      title.className = 'window-title';
      title.textContent = app.name;
      const controls = document.createElement('div');
      controls.className = 'window-controls';

      for (const [action, label, className] of [
        ['minimize', 'Minimize', 'window-control'],
        ['maximize', 'Maximize', 'window-control maximize-control'],
        ['close', 'Close', 'window-control close']
      ]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = className;
        button.dataset.windowAction = action;
        button.setAttribute('aria-label', label);
        button.title = label;
        button.innerHTML = SVG[action];
        controls.append(button);
      }
      titlebar.append(icon, title, controls);

      const content = document.createElement('div');
      content.className = 'window-content';
      content.setAttribute('role', 'region');
      content.setAttribute('aria-label', `${app.name} content`);
      if (app.id !== 'terminal') {
        const light = document.documentElement.dataset.theme === 'light';
        content.style.backgroundColor = light ? '#FFFFFF' : '#000000';
        content.style.color = light ? '#111111' : '#F5F5F5';
      }
      const handles = RESIZE_EDGES.map(edge => {
        const handle = document.createElement('div');
        handle.className = `resize-handle resize-${edge}`;
        handle.dataset.resize = edge;
        handle.setAttribute('aria-hidden', 'true');
        return handle;
      });
      element.append(titlebar, content, ...handles);
      return element;
    }

    focus(id, notify = true) {
      let state = this.windows.get(id);
      if (!state || state.status === 'minimized') return;
      const visited = new Set();
      while (state && !visited.has(state.id) && state.modalChildCount > 0) {
        visited.add(state.id);
        const modalChild = [...this.windows.values()]
          .filter(item => item.isChild && item.lockOwnerWindowId === state.id && item.modal)
          .sort((a, b) => Number(b.element.style.zIndex || 0) - Number(a.element.style.zIndex || 0))[0];
        if (!modalChild) break;
        if (modalChild.status === 'minimized') this.restore(modalChild.id);
        state = modalChild;
      }
      for (const item of this.windows.values()) {
        if (item.id === state.id && !item.isChild) item.element.classList.add('is-active');
        else item.element.classList.remove('is-active');
      }
      state.element.style.zIndex = String(this.nextZIndex());
      this.focusedId = state.id;
      if (notify) this.emit();
    }

    releasePopupOwnerLock(popup, detach = false) {
      if (!popup?.isChild) return;
      const ownerId = popup.lockOwnerWindowId;
      popup.modalShield?.remove();
      popup.modalShield = null;
      if (ownerId) {
        const owner = this.windows.get(ownerId);
        if (owner) {
          owner.modalChildCount = Math.max(0, Number(owner.modalChildCount || 0) - 1);
          if (owner.modalChildCount === 0) {
            owner.element.inert = false;
            owner.element.style.pointerEvents = '';
            owner.element.removeAttribute('aria-disabled');
            owner.element.classList.remove('has-modal-child');
          }
        }
      }
      popup.lockOwnerWindowId = null;
      if (detach) {
        popup.openedFromWindowId = null;
        popup.modal = false;
        popup.element.setAttribute('aria-modal', 'false');
        for (const action of ['minimize', 'maximize']) {
          const control = popup.element.querySelector(`[data-window-action="${action}"]`);
          if (control) control.hidden = false;
        }
      }
      popup.parentWindowId = null;
      popup.element.dataset.parentWindowId = '';
      popup.element.dataset.ownerWindowId = '';
    }

    openPopup(options = {}) {
      const identityAppId = String(options.appId || '').trim();
      const identity = this.registry.get(identityAppId);
      if (!identity) throw new Error('POPUP_APPLICATION_IDENTITY_INVALID');
      const ownerWindowId = String(options.ownerWindowId || options.parentWindowId || '').trim();
      const owner = ownerWindowId ? this.windows.get(ownerWindowId) : null;
      if (ownerWindowId && !owner) throw new Error('POPUP_OWNER_WINDOW_NOT_OPEN');
      const requestedMode = String(options.mode || 'mandatory').toLowerCase();
      const mode = requestedMode === 'optional' || requestedMode === 'modeless' ? 'modeless' : 'modal';
      const suffix = String(options.titleSuffix || '').trim().slice(0, 96);
      const title = suffix ? `${identity.name} — ${suffix}` : identity.name;
      const kind = String(options.kind || 'content').toLowerCase();
      const message = String(options.message ?? options.description ?? '');
      const dedupeKey = String(options.dedupeKey || [identityAppId, ownerWindowId, mode, kind, suffix, message].join('::'));
      const existingId = this.popupDedupe.get(dedupeKey);
      const existing = existingId ? this.windows.get(existingId) : null;
      if (existing) {
        this.restore(existing.id);
        return existing.resultPromise;
      }
      if (existingId) this.popupDedupe.delete(dedupeKey);
      const id = `popup-${identityAppId}-${++this.popupSequence}`;
      const bounds = this.desktop.getBoundingClientRect();
      const width = clamp(Number(options.width) || (kind === 'content' ? 560 : 420), 260, Math.max(260, bounds.width - 16));
      const defaultHeight = kind === 'content' ? 220 : kind === 'upload' ? 190 : 150;
      const height = clamp(Number(options.height) || defaultHeight, 120, Math.max(120, bounds.height - 8));
      const offset = (this.popupSequence - 1) % 5;
      const left = clamp(Math.round((bounds.width - width) / 2) + offset * 18, 0, Math.max(0, bounds.width - width));
      const top = clamp(Math.round((bounds.height - height) / 2) + offset * 16, 0, Math.max(0, bounds.height - height));
      const rect = {
        left, top,
        width: Math.min(width, Math.max(1, bounds.width - 8)),
        height: Math.min(height, Math.max(1, bounds.height - 8))
      };
      const element = this.createWindowElement({ id, name: title, icon: identity.icon }, rect);
      element.classList.add('is-child-window');
      if (mode === 'modal') {
        for (const control of element.querySelectorAll('[data-window-action="minimize"],[data-window-action="maximize"]')) control.hidden = true;
      }
      element.dataset.popupId = id;
      element.dataset.identityAppId = identityAppId;
      element.dataset.parentWindowId = owner?.id || '';
      element.dataset.ownerWindowId = owner?.id || '';
      element.setAttribute('aria-modal', String(mode === 'modal'));
      const content = element.querySelector('.window-content');
      const state = {
        id, name: title, icon: identity.icon, appId: identityAppId, element, content, dedupeKey,
        status: 'normal', restoreRect: { ...rect }, minWidth: Math.min(Math.max(220, Number(options.minWidth) || 260), rect.width),
        minHeight: Math.min(Math.max(96, Number(options.minHeight) || 112), rect.height), cleanup: null, isChild: true, modalChildCount: 0,
        modal: mode === 'modal', parentWindowId: owner?.id || null, openedFromWindowId: owner?.id || null,
        lockOwnerWindowId: mode === 'modal' ? (owner?.id || null) : null, resolve: null, modalShield: null,
        closeOnEscape: options.closeOnEscape !== false
      };
      const resultPromise = new Promise(resolve => { state.resolve = resolve; });
      state.resultPromise = resultPromise;
      this.windows.set(id, state);
      this.popupDedupe.set(dedupeKey, id);
      if (state.modal && owner) {
        const parentRect = this.readRect(owner.element);
        const shield = document.createElement('div');
        shield.className = 'window-modal-shield';
        Object.assign(shield.style, { left: `${parentRect.left}px`, top: `${parentRect.top}px`, width: `${parentRect.width}px`, height: `${parentRect.height}px`, zIndex: String(this.nextZIndex()) });
        shield.dataset.modalParent = owner.id;
        shield.dataset.modalOwner = owner.id;
        state.modalShield = shield;
        this.layer.append(shield);
        owner.modalChildCount = (owner.modalChildCount || 0) + 1;
        owner.element.inert = true;
        owner.element.style.pointerEvents = 'none';
        owner.element.setAttribute('aria-disabled', 'true');
        owner.element.classList.add('has-modal-child');
      }
      this.layer.append(element);
      this.focus(id, false);
      this.emit();

      const close = result => this.close(id, true, result);
      const render = typeof options.render === 'function'
        ? Promise.resolve().then(() => options.render({ root: content, close, id, app: this.registry.get(identityAppId) }))
        : Promise.resolve(this.renderPopupControls(content, options, close));
      render.then(cleanup => {
        if (this.windows.get(id) === state) {
          if (typeof cleanup === 'function') state.cleanup = cleanup;
          this.fitPopupHeight(state);
        } else if (typeof cleanup === 'function') {
          try { cleanup(); } catch (error) { console.error('Late popup cleanup failed:', error); }
        }
      }).catch(error => {
        if (this.windows.get(id) !== state) return;
        console.error('Popup content rendering failed:', error);
        const panel = document.createElement('section');
        panel.className = 'munitos-popup-error';
        const message = document.createElement('p');
        message.textContent = String(error?.message || error || 'Popup content could not be rendered.');
        panel.append(message);
        content.replaceChildren(panel);
      });

      element.addEventListener('keydown', event => {
        if (event.key === 'Escape' && state.closeOnEscape) {
          event.preventDefault();
          close(null);
          return;
        }
        if (event.key !== 'Tab' || !state.modal) return;
        const focusable = [...element.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])')]
          .filter(node => !node.hidden && node.getAttribute('aria-hidden') !== 'true');
        if (!focusable.length) { event.preventDefault(); element.focus(); return; }
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      });
      return resultPromise;
    }

    fitPopupHeight(state) {
      if (!state?.isChild || this.windows.get(state.id) !== state || state.status !== 'normal' || state.element.classList.contains('is-maximized')) return;
      const element = state.element;
      const content = state.content;
      const titlebar = element.querySelector('.window-titlebar');
      if (!content || !titlebar) return;
      const bounds = this.desktop.getBoundingClientRect();
      const previous = this.readRect(element);
      const originalStyles = {
        height: content.style.height, flex: content.style.flex, minHeight: content.style.minHeight,
        overflow: content.style.overflow, elementHeight: element.style.height
      };
      content.style.height = 'auto';
      content.style.flex = '0 0 auto';
      content.style.minHeight = '0';
      content.style.overflow = 'visible';
      element.style.height = 'auto';
      const measuredContent = Math.max(content.scrollHeight || 0, content.getBoundingClientRect().height || 0, content.offsetHeight || 0);
      const titleHeight = Math.max(titlebar.offsetHeight || 0, titlebar.getBoundingClientRect().height || 34);
      const desired = clamp(Math.ceil(titleHeight + measuredContent + 2), state.minHeight, Math.max(state.minHeight, bounds.height - 8));
      content.style.height = originalStyles.height;
      content.style.flex = originalStyles.flex;
      content.style.minHeight = originalStyles.minHeight;
      content.style.overflow = originalStyles.overflow;
      element.style.height = `${desired}px`;
      const centerY = (previous.top || 0) + ((previous.height || desired) / 2);
      const nextTop = clamp(Math.round(centerY - desired / 2), 0, Math.max(0, bounds.height - desired));
      element.style.top = `${nextTop}px`;
      state.restoreRect = { ...state.restoreRect, top: nextTop, height: desired };
    }

    renderPopupControls(root, options, close) {
      root.replaceChildren();
      const panel = document.createElement('section');
      panel.className = 'munitos-popup-panel';
      const kind = String(options.kind || 'content').toLowerCase();
      const message = String(options.message ?? options.description ?? '');
      if (message) {
        const paragraph = document.createElement('p');
        paragraph.className = 'munitos-popup-message';
        paragraph.textContent = message;
        panel.append(paragraph);
      }

      let input = null;
      let select = null;
      let fileInput = null;
      let validationError = null;
      const errorNode = () => {
        if (validationError) return validationError;
        validationError = document.createElement('p');
        validationError.className = 'munitos-popup-error';
        validationError.hidden = true;
        validationError.setAttribute('role', 'alert');
        panel.append(validationError);
        return validationError;
      };
      const setError = message => {
        const node = errorNode();
        node.textContent = String(message || '');
        node.hidden = !message;
      };

      if (kind === 'prompt' || options.input) {
        const config = typeof options.input === 'object' && options.input ? options.input : {};
        const label = document.createElement('label');
        label.className = 'munitos-popup-label';
        label.textContent = String(config.label || options.inputLabel || 'Value');
        input = document.createElement('input');
        input.className = 'munitos-popup-input';
        input.type = String(config.type || 'text');
        input.value = String(config.value ?? options.initialValue ?? '');
        input.placeholder = String(config.placeholder || '');
        input.maxLength = Number(config.maxLength) > 0 ? Math.min(4096, Number(config.maxLength)) : 1024;
        input.autocomplete = 'off';
        label.append(input);
        panel.append(label);
      } else if (kind === 'select') {
        const config = typeof options.select === 'object' && options.select ? options.select : {};
        const label = document.createElement('label');
        label.className = 'munitos-popup-label';
        label.textContent = String(config.label || options.selectLabel || 'Choose an option');
        select = document.createElement('select');
        select.className = 'munitos-popup-select';
        select.setAttribute('aria-label', label.textContent);
        for (const item of (Array.isArray(config.options) ? config.options : Array.isArray(options.options) ? options.options : [])) {
          const option = document.createElement('option');
          const value = typeof item === 'object' && item !== null ? item.value : item;
          const labelText = typeof item === 'object' && item !== null ? item.label : item;
          option.value = String(value ?? '');
          option.textContent = String(labelText ?? value ?? '');
          option.disabled = typeof item === 'object' && item?.disabled === true;
          if (String(config.value ?? options.value ?? '') === option.value) option.selected = true;
          select.append(option);
        }
        label.append(select);
        panel.append(label);
        validationError = document.createElement('p');
        validationError.className = 'munitos-popup-error';
        validationError.hidden = true;
        validationError.setAttribute('role', 'alert');
        panel.append(validationError);
      } else if (kind === 'upload') {
        const config = typeof options.upload === 'object' && options.upload ? options.upload : {};
        const label = document.createElement('label');
        label.className = 'munitos-popup-label';
        label.textContent = String(config.label || options.uploadLabel || 'Choose file');
        fileInput = document.createElement('input');
        fileInput.className = 'munitos-popup-file';
        fileInput.type = 'file';
        fileInput.accept = String(config.accept ?? options.accept ?? '');
        fileInput.multiple = config.multiple === true || options.multiple === true;
        if (config.capture || options.capture) fileInput.setAttribute('capture', String(config.capture || options.capture));
        const fileSummary = document.createElement('p');
        fileSummary.className = 'munitos-popup-file-summary';
        fileSummary.textContent = 'No file selected.';
        fileInput.addEventListener('change', () => {
          const files = Array.from(fileInput.files || []);
          fileSummary.textContent = files.length ? files.map(file => `${file.name} (${formatBytesForPopup(file.size)})`).join(' · ') : 'No file selected.';
          setError('');
        });
        label.append(fileInput);
        panel.append(label, fileSummary);
        validationError = document.createElement('p');
        validationError.className = 'munitos-popup-error';
        validationError.hidden = true;
        validationError.setAttribute('role', 'alert');
        panel.append(validationError);
      }

      const actionRow = document.createElement('div');
      actionRow.className = 'munitos-popup-actions';
      let buttons = Array.isArray(options.buttons) ? options.buttons.slice(0, kind === 'actions' ? 3 : 8) : [];
      if (!buttons.length && kind === 'confirm') buttons = [
        { label: options.cancelLabel || 'Cancel', value: false },
        { label: options.confirmLabel || 'Confirm', value: true, primary: true, danger: options.danger === true }
      ];
      if (!buttons.length && kind === 'prompt') buttons = [
        { label: options.cancelLabel || 'Cancel', value: null },
        { label: options.submitLabel || 'Submit', value: 'submit', primary: true }
      ];
      if (!buttons.length && kind === 'select') buttons = [
        { label: options.cancelLabel || 'Cancel', value: null },
        { label: options.submitLabel || 'Select', value: 'submit', primary: true }
      ];
      if (!buttons.length && kind === 'upload') buttons = [
        { label: options.cancelLabel || 'Cancel', value: null },
        { label: options.submitLabel || 'Upload', value: 'upload', primary: true }
      ];
      if (kind === 'actions') {
        buttons = buttons.filter(item => item && item.value !== 'cancel');
        buttons.push({ label: options.cancelLabel || 'Cancel', value: null });
      }
      if (!buttons.length) buttons = [{ label: 'Close', value: null, primary: true }];

      for (const definition of buttons) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `munitos-popup-button${definition.primary ? ' is-primary' : ''}${definition.danger ? ' is-danger' : ''}`;
        button.textContent = String(definition.label || 'OK');
        button.addEventListener('click', async () => {
          let value = definition.value;
          if (kind === 'prompt' && value === 'submit') {
            const submitted = input?.value ?? '';
            if (typeof options.validate === 'function') {
              try {
                const validation = await options.validate(submitted);
                if (typeof validation === 'string' && validation.trim()) { setError(validation); input?.focus(); return; }
              } catch (error) { setError(error?.message || error); input?.focus(); return; }
            }
            value = { confirmed: true, value: submitted };
          } else if (kind === 'select' && value === 'submit') {
            if (!select || !select.value) { setError('Choose an option first.'); select?.focus(); return; }
            value = { confirmed: true, value: select.value };
          } else if (kind === 'upload' && value === 'upload') {
            const files = Array.from(fileInput?.files || []);
            if (!files.length) { setError('Choose at least one file.'); fileInput?.focus(); return; }
            const maxBytes = Math.max(0, Number(options.maxBytes ?? options.upload?.maxBytes) || 0);
            const invalid = files.find(file => maxBytes > 0 && file.size > maxBytes);
            if (invalid) { setError(`${invalid.name} exceeds the ${formatBytesForPopup(maxBytes)} limit.`); fileInput?.focus(); return; }
            const accept = String(fileInput?.accept || '').trim();
            if (accept && !files.every(file => fileMatchesAccept(file, accept))) { setError('One or more selected files do not match the allowed file types.'); fileInput?.focus(); return; }
            value = { confirmed: true, files };
          } else if (kind === 'actions' && value !== null && typeof options.onAction === 'function') {
            try {
              const keepOpen = await options.onAction(value, { root, close });
              if (keepOpen === false) return;
            } catch (error) { setError(error?.message || error); return; }
          }
          close(value);
        });
        actionRow.append(button);
      }
      panel.append(actionRow);
      root.append(panel);
      queueMicrotask(() => {
        if (input?.isConnected) { input.focus(); input.select?.(); }
        else if (select?.isConnected) select.focus();
        else if (fileInput?.isConnected) fileInput.focus();
        else actionRow.querySelector('button')?.focus();
      });
      return null;
    }

    closePopup(id, result = null) { this.close(id, true, result); }

    nextZIndex() {
      if (this.zSequence > 100000) {
        const ordered = [...this.windows.values()].sort((a, b) => Number(a.element.style.zIndex || 0) - Number(b.element.style.zIndex || 0));
        ordered.forEach((state, index) => { state.element.style.zIndex = String(index + 1); });
        this.zSequence = ordered.length + 1;
      }
      return ++this.zSequence;
    }

    minimize(id) {
      const state = this.windows.get(id);
      if (!state || state.status === 'minimized') return;
      state.status = 'minimized';
      state.element.hidden = true;
      if (this.focusedId === id) this.focusedId = null;
      this.focusTopmost(false);
      this.emit();
    }

    restore(id) {
      const state = this.windows.get(id);
      if (!state) return null;
      state.element.hidden = false;
      if (state.status === 'minimized') state.status = state.element.classList.contains('is-maximized') ? 'maximized' : 'normal';
      this.showDesktopSnapshot = null;
      this.focus(id);
      return state;
    }

    toggleFromTaskbar(id) {
      const state = this.windows.get(id);
      if (!state) return;
      this.showDesktopSnapshot = null;
      if (state.status === 'minimized') this.restore(id);
      else if (this.focusedId === id) this.minimize(id);
      else this.focus(id);
    }

    toggleMaximize(id) {
      const state = this.windows.get(id);
      if (!state || state.status === 'minimized') return;
      if (state.status === 'maximized') {
        const rect = this.constrainRect(state.restoreRect, state);
        this.applyRect(state, rect);
        state.status = 'normal';
        state.element.classList.remove('is-maximized');
      } else {
        state.restoreRect = this.readRect(state.element);
        state.status = 'maximized';
        state.element.classList.add('is-maximized');
      }
      this.updateMaximizeControl(state);
      this.focus(id);
    }

    updateMaximizeControl(state) {
      const button = state.element.querySelector('[data-window-action="maximize"]');
      if (!button) return;
      const maximized = state.status === 'maximized';
      button.innerHTML = SVG[maximized ? 'restore' : 'maximize'];
      button.setAttribute('aria-label', maximized ? 'Restore' : 'Maximize');
      button.title = maximized ? 'Restore' : 'Maximize';
    }

    close(id, notify = true, result = null) {
      const state = this.windows.get(id);
      if (!state) return;
      for (const child of [...this.windows.values()]) {
        if (child.isChild && (child.openedFromWindowId === id || child.lockOwnerWindowId === id)) this.releasePopupOwnerLock(child, true);
      }
      if (state.isChild) this.releasePopupOwnerLock(state, false);
      try { state.cleanup?.(); } catch (error) { console.error('Application cleanup failed:', error); }
      state.element.remove();
      this.windows.delete(id);
      if (state.isChild) {
        if (this.popupDedupe.get(state.dedupeKey) === id) this.popupDedupe.delete(state.dedupeKey);
        try { state.resolve?.(result); } catch { }
      }
      if (this.focusedId === id) this.focusedId = null;
      this.focusTopmost(false);
      if (notify) this.emit();
    }

    closeAll() {
      for (const id of [...this.windows.keys()]) this.close(id, false);
      this.focusedId = null;
      this.showDesktopSnapshot = null;
      this.emit();
    }

    showDesktop() {
      const visible = [...this.windows.values()].filter(state => state.status !== 'minimized');
      if (visible.length) {
        this.showDesktopSnapshot = visible.map(state => state.id);
        visible.forEach(state => this.minimize(state.id));
      } else if (this.showDesktopSnapshot?.length) {
        const ids = this.showDesktopSnapshot.filter(id => this.windows.has(id));
        this.showDesktopSnapshot = null;
        ids.forEach(id => {
          const state = this.windows.get(id);
          state.element.hidden = false;
          state.status = state.element.classList.contains('is-maximized') ? 'maximized' : 'normal';
        });
        if (ids.length) this.focus(ids[ids.length - 1], false);
      }
      this.emit();
    }

    focusTopmost(notify = true) {
      const top = [...this.windows.values()]
        .filter(state => state.status !== 'minimized')
        .sort((a, b) => Number(b.element.style.zIndex || 0) - Number(a.element.style.zIndex || 0))[0];
      this.focusedId = null;
      if (top) this.focus(top.id, false);
      if (notify) this.emit();
    }

    readRect(element) {
      return { left: element.offsetLeft, top: element.offsetTop, width: element.offsetWidth, height: element.offsetHeight };
    }

    syncModalShields(state) {
      if (!state?.modalChildCount) return;
      const bounds = this.desktop.getBoundingClientRect();
      const rect = state.element.classList.contains('is-maximized')
        ? { left: 0, top: 0, width: bounds.width, height: bounds.height }
        : this.readRect(state.element);
      for (const child of this.windows.values()) {
        if (!child.isChild || !child.modal || child.lockOwnerWindowId !== state.id || !child.modalShield) continue;
        Object.assign(child.modalShield.style, {
          left: `${rect.left}px`, top: `${rect.top}px`,
          width: `${rect.width}px`, height: `${rect.height}px`
        });
      }
    }

    applyRect(state, rect) {
      Object.assign(state.element.style, {
        left: `${rect.left}px`, top: `${rect.top}px`,
        width: `${rect.width}px`, height: `${rect.height}px`
      });
      state.restoreRect = { ...rect };
      this.syncModalShields(state);
    }

    constrainRect(rect, state) {
      const bounds = this.desktop.getBoundingClientRect();
      const maxWidth = Math.max(1, bounds.width - 8);
      const maxHeight = Math.max(1, bounds.height - 8);
      const width = clamp(rect.width, Math.min(state.minWidth, maxWidth), maxWidth);
      const height = clamp(rect.height, Math.min(state.minHeight, maxHeight), maxHeight);
      return {
        left: clamp(rect.left, 0, Math.max(0, bounds.width - width)),
        top: clamp(rect.top, 0, Math.max(0, bounds.height - Math.min(42, height))),
        width,
        height
      };
    }

    beginDrag(event, id) {
      if (event.button !== 0 || event.target.closest('.window-controls')) return;
      const state = this.windows.get(id);
      if (!state || state.status === 'minimized') return;
      this.focus(id, false);
      const bounds = this.desktop.getBoundingClientRect();

      if (state.status === 'maximized') {
        const old = state.restoreRect;
        const ratio = clamp((event.clientX - bounds.left) / Math.max(1, bounds.width), 0.08, 0.92);
        const width = Math.min(old.width, Math.max(1, bounds.width - 8));
        const height = Math.min(old.height, Math.max(1, bounds.height - 8));
        const left = clamp(event.clientX - bounds.left - width * ratio, 0, Math.max(0, bounds.width - width));
        const top = clamp(event.clientY - bounds.top - 12, 0, Math.max(0, bounds.height - 42));
        state.status = 'normal';
        state.element.classList.remove('is-maximized');
        this.applyRect(state, { left, top, width, height });
        this.updateMaximizeControl(state);
      }

      this.pointerSession = {
        kind: 'drag', id, pointerId: event.pointerId,
        startX: event.clientX, startY: event.clientY,
        rect: this.readRect(state.element), bounds,
        dx: 0, dy: 0, latest: null
      };
      state.element.style.willChange = 'transform';
      event.currentTarget?.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    }

    beginResize(event, id, edges) {
      if (event.button !== 0) return;
      const state = this.windows.get(id);
      if (!state || state.status !== 'normal') return;
      this.focus(id, false);
      this.pointerSession = {
        kind: 'resize', id, pointerId: event.pointerId,
        startX: event.clientX, startY: event.clientY,
        rect: this.readRect(state.element), bounds: this.desktop.getBoundingClientRect(), edges,
        latest: null
      };
      state.element.style.willChange = 'left,top,width,height';
      event.preventDefault();
      event.stopPropagation();
    }

    movePointer(event) {
      const session = this.pointerSession;
      if (!session || session.pointerId !== event.pointerId) return;
      session.latest = { clientX: event.clientX, clientY: event.clientY };
      if (this.pointerFrame) return;
      const schedule = globalThis.requestAnimationFrame || (callback => globalThis.setTimeout(callback, 16));
      this.pointerFrame = schedule(() => {
        this.pointerFrame = 0;
        this.applyPointerFrame();
      });
    }

    applyPointerFrame() {
      const session = this.pointerSession;
      if (!session || !session.latest) return;
      const state = this.windows.get(session.id);
      if (!state) return;
      const dx = session.latest.clientX - session.startX;
      const dy = session.latest.clientY - session.startY;
      session.dx = dx;
      session.dy = dy;
      const bounds = session.bounds;

      if (session.kind === 'drag') {
        const left = clamp(session.rect.left + dx, 0, Math.max(0, bounds.width - session.rect.width));
        const top = clamp(session.rect.top + dy, 0, Math.max(0, bounds.height - Math.min(42, session.rect.height)));
        session.nextLeft = left;
        session.nextTop = top;
        state.element.style.transform = `translate3d(${left - session.rect.left}px, ${top - session.rect.top}px, 0)`;
        return;
      }

      let { left, top, width, height } = session.rect;
      const minWidth = Math.min(state.minWidth, Math.max(1, bounds.width - 8));
      const minHeight = Math.min(state.minHeight, Math.max(1, bounds.height - 8));
      const { edges } = session;
      if (edges.includes('e')) width = clamp(session.rect.width + dx, minWidth, Math.max(minWidth, bounds.width - left));
      if (edges.includes('s')) height = clamp(session.rect.height + dy, minHeight, Math.max(minHeight, bounds.height - top));
      if (edges.includes('w')) {
        const nextLeft = clamp(session.rect.left + dx, 0, session.rect.left + session.rect.width - minWidth);
        width = session.rect.width + session.rect.left - nextLeft;
        left = nextLeft;
      }
      if (edges.includes('n')) {
        const nextTop = clamp(session.rect.top + dy, 0, session.rect.top + session.rect.height - minHeight);
        height = session.rect.height + session.rect.top - nextTop;
        top = nextTop;
      }
      this.applyRect(state, { left, top, width, height });
    }

    flushPointerFrame() {
      if (this.pointerFrame) {
        const cancel = globalThis.cancelAnimationFrame || globalThis.clearTimeout;
        cancel?.(this.pointerFrame);
        this.pointerFrame = 0;
      }
      this.applyPointerFrame();
    }

    endPointer(event) {
      const session = this.pointerSession;
      if (!session || session.pointerId !== event.pointerId) return;
      this.flushPointerFrame();
      const state = this.windows.get(session.id);
      if (state) {
        if (session.kind === 'drag') {
          state.element.style.transform = '';
          this.applyRect(state, {
            ...session.rect,
            left: session.nextLeft ?? session.rect.left,
            top: session.nextTop ?? session.rect.top
          });
        }
        state.element.style.willChange = '';
      }
      this.pointerSession = null;
    }

    constrainWindows() {
      for (const state of this.windows.values()) {
        if (state.status === 'maximized' || state.element.classList.contains('is-maximized')) {
          this.syncModalShields(state);
          continue;
        }
        if (state.status !== 'normal') continue;
        this.applyRect(state, this.constrainRect(this.readRect(state.element), state));
      }
      this.pointerSession = null;
    }

    list() { return [...this.windows.values()].filter(state => !state.isChild); }
    taskbarList() { return [...this.windows.values()]; }
    all() { return this.taskbarList(); }
    get(id) { return this.windows.get(id) || null; }
    emit() { this.onChange(this.taskbarList(), this.focusedId); }
    destroy() {
      this.abort.abort();
      for (const id of [...this.windows.keys()]) this.close(id, false);
    }
  }

  class DesktopShell {
    constructor(manifest) {
      this.desktop = byId('desktop');
      this.iconRoot = byId('desktop-icons');
      this.windowLayer = byId('window-layer');
      this.startMenu = byId('start-menu');
      this.startButton = byId('start-button');
      this.taskbarApps = byId('taskbar-apps');
      this.tiles = byId('start-tiles');
      this.clockTime = byId('clock-time');
      this.clockDate = byId('clock-date');
      const missing = [
        ['desktop', this.desktop],
        ['desktop-icons', this.iconRoot],
        ['window-layer', this.windowLayer],
        ['taskbar-apps', this.taskbarApps]
      ].filter(([, element]) => !element).map(([id]) => id);
      if (missing.length) throw new Error(`DESKTOP_DOM_REQUIRED_ELEMENTS_MISSING:${missing.join(',')}`);
      this.startButton?.setAttribute('aria-controls', 'start-menu');
      this.startButton?.setAttribute('aria-expanded', 'false');
      this.abort = new AbortController();
      this.clockTimer = 0;
      this.resizeObserver = null;
      this.themeObserver = new MutationObserver(() => this.applyApplicationTheme());
      this.themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

      this.registry = new ApplicationRegistry();
      this.moduleLoader = new ApplicationModuleLoader();
      this.filesystem = manifest.filesystem;
      this.home = manifest.home || '/home/munitos';
      this.installed = new Set(manifest.installedApplicationIds || manifest.applications.filter(app => app.defaultInstalled).map(app => app.id));
      this.desktopShortcutIds = new Set(manifest.desktopShortcutIds || this.installed);
      this.desktopConfig = manifest.desktopConfig && typeof manifest.desktopConfig === 'object' ? { ...manifest.desktopConfig } : { schemaVersion: 1, iconSize: 'medium', sortMode: 'name' };
      this.desktopConfigStorageHandler = event => {
        if (event?.key !== DESKTOP_CONFIG_STORAGE_KEY) return;
        this.desktopConfig = readDesktopConfig();
        this.renderDesktopIcons();
      };
      globalThis.addEventListener?.('storage', this.desktopConfigStorageHandler);
      this.iconObjectURLs = new Set();
      this.applicationListeners = new Set();
      for (const definition of manifest.applications) this.registry.register(definition);
      this.publishApplicationAPI();
      this.windows = new WindowManager({
        desktop: this.desktop,
        layer: this.windowLayer,
        registry: this.registry,
        moduleLoader: this.moduleLoader,
        onChange: (states, focusedId) => {
          this.renderTaskbar(states, focusedId);
        }
      });

      this.renderDesktopIcons();
      this.renderStartMenu();
      this.hydrateVfsIcons();
      this.bindEvents();
      this.updateClock();
      this.scheduleClock();
      this.observeDesktop();
      window.addEventListener('pagehide', () => this.destroy(), { once: true });


    }

    async preloadEagerApplications() {
      const eagerApps = this.registry.list().filter(app => app.loading === 'eager');
      const results = await Promise.allSettled(eagerApps.map(async app => {
        await this.moduleLoader.load(app);
        const initialize = applicationModuleInitializers.get(app.id);
        if (initialize && !initializedApplicationModules.has(app.id)) {
          await initialize();
          initializedApplicationModules.add(app.id);
        }
        return app.id;
      }));
      results.forEach((result, index) => {
        if (result.status === 'rejected') {
          console.error(`Unable to preload application ${eagerApps[index].id}:`, result.reason);
        }
      });
      return results;
    }

    publishApplicationAPI() {
      const api = Object.freeze({
        list: () => this.registry.list().map(app => this.publicApplication(app)),
        get: id => { const app = this.registry.get(String(id || '').trim()); return app ? this.publicApplication(app) : null; },
        isInstalled: id => this.installed.has(String(id || '').trim()),
        install: id => this.installApplication(id),
        uninstall: id => this.uninstallApplication(id),
        launch: id => this.launch(id),
        prepare: id => this.prepareApplication(id),
        openFile: (id, filePath) => this.openFile(id, filePath),
        popup: Object.freeze({
          open: options => this.windows.openPopup(options || {}),
          confirm: options => this.windows.openPopup({ ...(options || {}), kind: 'confirm', mode: options?.mode || 'mandatory' }),
          prompt: options => this.windows.openPopup({ ...(options || {}), kind: 'prompt', mode: options?.mode || 'mandatory' }),
          choice: options => this.windows.openPopup({ ...(options || {}), kind: 'choice', mode: options?.mode || 'mandatory' }),
          select: options => this.windows.openPopup({ ...(options || {}), kind: 'select', mode: options?.mode || 'mandatory' }),
          upload: options => this.windows.openPopup({ ...(options || {}), kind: 'upload', mode: options?.mode || 'optional' }),
          close: (id, result = null) => this.windows.closePopup(String(id || ''), result)
        }),
        subscribe: callback => { if (typeof callback !== 'function') throw new TypeError('Application subscriber must be a function.'); this.applicationListeners.add(callback); return () => this.applicationListeners.delete(callback); }
      });
      Object.defineProperty(globalThis, 'MUNITOSApplicationsAPI', { value: api, writable: false, configurable: true, enumerable: true });
    }

    applyApplicationTheme() {
      const light = document.documentElement.dataset.theme === 'light';
      for (const state of this.windows.all()) {
        if (state.id === 'terminal') continue;
        state.content.style.backgroundColor = light ? '#FFFFFF' : '#000000';
        state.content.style.color = light ? '#111111' : '#F5F5F5';
        const store = state.content.querySelector('.munitos-store');
        if (store) store.dataset.theme = light ? 'light' : 'dark';
      }
    }

    publicApplication(app) {
      return Object.freeze({ id: app.id, name: app.name, version: app.version, description: app.description, icon: app.icon, screenshots: app.screenshots, fileAssociations: app.fileAssociations, installed: this.installed.has(app.id), defaultInstalled: app.defaultInstalled });
    }

    notifyApplicationChange() {
      this.renderDesktopIcons();
      this.renderStartMenu();
      const snapshot = this.registry.list().map(app => this.publicApplication(app));
      for (const callback of [...this.applicationListeners]) { try { callback(snapshot); } catch (error) { console.error('Application store subscriber failed:', error); } }
      try { window.dispatchEvent(new CustomEvent('munitos:apps-changed', { detail: snapshot })); } catch { }
    }

    async verifyApplicationAssets(app) {
      const resources = [app.script, app.css, app.icon, ...app.screenshots].filter(Boolean);
      for (const resource of resources) {
        const response = await fetch(resource, { method: 'GET', cache: 'no-cache', credentials: 'same-origin' });
        if (!response.ok) throw new Error(`APP_ASSET_MISSING:${new URL(resource).pathname}`);
        if (resource === app.script) {
          const source = await response.text();
          if (source.length > 1500000) throw new Error('APP_SCRIPT_TOO_LARGE');
        } else if (resource === app.icon || app.screenshots.includes(resource)) {
          const type = String(response.headers.get('content-type') || '');
          if (type && !/^(?:image\/(?:png|svg\+xml|jpeg|webp)|application\/octet-stream)/i.test(type)) throw new Error('APP_IMAGE_RESOURCE_INVALID');
          await response.blob();
        } else {
          await response.text();
        }
      }
      return true;
    }

    async prepareApplication(id) {
      const key = String(id || '').trim();
      const app = this.registry.get(key);
      if (!app || !this.installed.has(key)) throw new Error('APP_NOT_AVAILABLE');
      await this.moduleLoader.load(app);
      return true;
    }

    async openFile(id, filePath) {
      const key = String(id || '').trim();
      const app = this.registry.get(key);
      if (!app || !this.installed.has(key)) throw new Error('APP_NOT_AVAILABLE');
      const target = String(filePath || '');
      if (!target || target.length > 4096 || /[\u0000-\u001f\u007f]/.test(target)) throw new TypeError('APP_FILE_PATH_INVALID');
      const extension = target.match(/\.([^.\/]+)$/)?.[1]?.toLowerCase() || '';
      if (!app.fileAssociations.includes('*') && !app.fileAssociations.includes(extension)) throw new Error('APP_FILE_TYPE_UNSUPPORTED');
      if (!app.fileHandlerApi) throw new Error('APP_FILE_HANDLER_UNAVAILABLE');
      await this.prepareApplication(key);
      const handler = globalThis[app.fileHandlerApi];
      if (typeof handler?.open !== 'function') throw new Error('APP_FILE_HANDLER_NOT_READY');
      return await handler.open(target);
    }

    async installApplication(id) {
      const key = String(id || '').trim();
      const app = this.registry.get(key);
      if (!app) throw new Error('APP_NOT_FOUND');
      if (this.installed.has(key)) return this.publicApplication(app);
      await this.verifyApplicationAssets(app);
      this.installed.add(key);
      writeInstalledApplicationIds(this.installed);
      syncApplicationLauncherShortcuts(this.filesystem, this.registry.list(), this.installed);
      this.desktopShortcutIds.add(key);
      writeDesktopShortcut(this.filesystem, this.home, app);
      this.notifyApplicationChange();
      return this.publicApplication(app);
    }

    uninstallApplication(id) {
      const key = String(id || '').trim();
      const app = this.registry.get(key);
      if (!app) throw new Error('APP_NOT_FOUND');
      if (app.defaultInstalled || key === 'munitos') throw new Error('APP_SYSTEM_APPLICATION');
      if (!this.installed.has(key)) return false;
      this.installed.delete(key);
      writeInstalledApplicationIds(this.installed);
      syncApplicationLauncherShortcuts(this.filesystem, this.registry.list(), this.installed);
      this.desktopShortcutIds.delete(key);
      removeUserDesktopShortcut(this.filesystem, this.home, app);
      if (this.windows.get(key)) this.windows.close(key);
      this.notifyApplicationChange();
      return true;
    }

    registerApplication(definition) {
      const app = this.registry.register(definition);
      this.installed.add(app.id);
      writeInstalledApplicationIds(this.installed);
      syncApplicationLauncherShortcuts(this.filesystem, this.registry.list(), this.installed);
      this.desktopShortcutIds.add(app.id);
      writeDesktopShortcut(this.filesystem, this.home, app);
      this.notifyApplicationChange();
      return app;
    }

    launch(id) {
      const app = this.registry.get(id);
      if (!app || !this.installed.has(app.id)) return null;
      this.closeOverlays();
      this.closeStartMenu();
      const state = this.windows.open(id);
      return state;
    }

    createAppButton(app, className = 'start-app-item') {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = className;
      if (className === 'desktop-icon') button.dataset.appId = app.id;
      else button.dataset.launchApp = app.id;
      button.setAttribute('aria-label', `Open ${app.name}`);
      const image = document.createElement('img');
      image.alt = '';
      image.addEventListener('error', () => {
        if (image.dataset.munitosFallback) { image.hidden = true; return; }
        image.dataset.munitosFallback = '1';
        image.src = 'assets/js/apps/munitos/logo.png';
      }, { once: true });
      image.src = app.icon;
      if (app.vfsIconPath) image.dataset.vfsIconPath = app.vfsIconPath;
      const label = document.createElement('span');
      label.textContent = app.name;
      button.append(image, label);
      return button;
    }

    hydrateVfsIcons() {
      if (!this.filesystem?.readBytes) return;
      const roots = [this.iconRoot, this.tiles].filter(Boolean);
      const images = roots.flatMap(root => Array.from(root.querySelectorAll('img[data-vfs-icon-path]')));
      for (const image of images) {
        if (image.dataset.vfsIconLoaded === '1' || image.dataset.vfsIconLoading === '1') continue;
        image.dataset.vfsIconLoading = '1';
        const path = image.dataset.vfsIconPath;
        try {
          const bytes = this.filesystem.readBytes(path);
          if (!bytes || !bytes.byteLength) throw new Error('VFS_ICON_EMPTY');
          const type = /\.svg$/i.test(path) ? 'image/svg+xml' : /\.png$/i.test(path) ? 'image/png' : /\.jpe?g$/i.test(path) ? 'image/jpeg' : /\.webp$/i.test(path) ? 'image/webp' : /\.ico$/i.test(path) ? 'image/x-icon' : 'application/octet-stream';
          const url = URL.createObjectURL(new Blob([bytes], { type }));
          this.iconObjectURLs.add(url);
          image.addEventListener('load', () => { image.dataset.vfsIconLoaded = '1'; delete image.dataset.vfsIconLoading; }, { once: true });
          image.addEventListener('error', () => { delete image.dataset.vfsIconLoading; URL.revokeObjectURL(url); this.iconObjectURLs.delete(url); }, { once: true });
          image.src = url;
        } catch { delete image.dataset.vfsIconLoading; }
      }
    }

    renderDesktopIcons() {
      const fragment = document.createDocumentFragment();
      const config = this.desktopConfig || {};
      const iconSize = ['small','medium','large'].includes(config.iconSize) ? config.iconSize : 'medium';
      const sortMode = ['name','id','manual'].includes(config.sortMode) ? config.sortMode : 'name';
      this.iconRoot.dataset.iconSize = iconSize;
      this.iconRoot.dataset.sortMode = sortMode;
      const apps = this.registry.list().filter(item => this.installed.has(item.id) && this.desktopShortcutIds.has(item.id));
      if (sortMode === 'name') apps.sort((a, b) => a.name.localeCompare(b.name));
      else if (sortMode === 'id') apps.sort((a, b) => a.id.localeCompare(b.id));
      for (const app of apps) {
        const button = this.createAppButton(app, 'desktop-icon');
        button.classList.remove('start-app-item');
        button.setAttribute('aria-label', app.name);
        const label = button.querySelector('span');
        label.className = 'desktop-icon-label';
        fragment.append(button);
      }
      this.iconRoot.replaceChildren(fragment);
    }

    renderTiles() {
      if (!this.tiles) return;
      const apps = this.registry.list().filter(item => this.installed.has(item.id)).slice().sort((a, b) => a.name.localeCompare(b.name));
      const fragment = document.createDocumentFragment();
      let pairIndex = 0;
      for (let index = 0; index < apps.length; index += 2) {
        const pair = document.createElement('div');
        const reversed = pairIndex % 2 === 1;
        pair.className = `start-tile-pair${reversed ? ' is-reversed' : ''}`;
        const tileRow = pairIndex % 4;
        const tileColumn = Math.floor(pairIndex / 4);
        pair.dataset.tileRow = String(tileRow);
        pair.dataset.tileColumn = String(tileColumn);
        pair.style.gridRow = String(tileRow + 1);
        pair.style.gridColumn = String(tileColumn + 1);

        const first = apps[index];
        const second = apps[index + 1];
        const firstShape = reversed ? 'square' : 'wide';
        const firstTile = this.createAppButton(first, `start-tile start-tile-${firstShape}`);
        firstTile.querySelector('span').className = 'start-tile-label';
        pair.append(firstTile);

        if (second) {
          const secondShape = reversed ? 'wide' : 'square';
          const secondTile = this.createAppButton(second, `start-tile start-tile-${secondShape}`);
          secondTile.querySelector('span').className = 'start-tile-label';
          pair.append(secondTile);
        }
        fragment.append(pair);
        pairIndex++;
      }

      const rowCount = Math.max(1, Math.min(4, pairIndex));
      const columnCount = Math.max(1, Math.ceil(pairIndex / 4));
      this.tiles.style.setProperty('--start-tile-rows', String(rowCount));
      this.tiles.style.gridTemplateRows = `repeat(${rowCount}, var(--start-tile-unit))`;
      this.tiles.style.gridTemplateColumns = `repeat(${columnCount}, var(--start-pair-width))`;
      this.tiles.style.gridAutoFlow = 'row';
      this.tiles.dataset.tileRows = String(rowCount);
      this.tiles.dataset.tileColumns = String(columnCount);
      this.tiles.replaceChildren(fragment);
      this.applyTileAccents();
    }

    async applyTileAccents() {
      if (!this.tiles) return;
      const tiles = [...this.tiles.querySelectorAll('.start-tile')];
      await Promise.all(tiles.map(async tile => {
        const image = tile.querySelector('img');
        if (!image) return;
        try {
          const color = await averageImageColor(image.currentSrc || image.src);
          if (!color || !tile.isConnected) return;
          tile.style.setProperty('--tile-accent-rgb', `${color.r}, ${color.g}, ${color.b}`);
        } catch { }
      }));
    }

    renderStartMenu() {
      this.renderTiles();
    }

    renderTaskbar(states = this.windows.taskbarList(), focusedId = this.windows.focusedId) {
      const fragment = document.createDocumentFragment();
      for (const state of states) {
        const active = state.id === focusedId && state.status !== 'minimized';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = active ? 'taskbar-app-button is-active' : 'taskbar-app-button';
        button.title = state.name;
        button.setAttribute('aria-label', `${state.name}${active ? ', active' : state.status === 'minimized' ? ', minimized' : ', open'}`);
        button.setAttribute('aria-pressed', String(active));
        button.dataset.windowActive = String(active);
        button.dataset.windowToggle = state.id;
        const image = document.createElement('img');
        image.alt = '';
        image.addEventListener('error', () => {
          if (image.dataset.munitosFallback) { image.hidden = true; return; }
          image.dataset.munitosFallback = '1';
          image.src = 'assets/js/apps/munitos/logo.png';
        }, { once: true });
        image.src = state.icon;
        button.append(image);
        fragment.append(button);
      }
      this.taskbarApps.replaceChildren(fragment);
    }

    refreshDesktop() {
      this.renderDesktopIcons();
    }

    closeStartMenu() {
      if (this.startMenu) this.startMenu.hidden = true;
      this.startButton?.setAttribute('aria-expanded', 'false');
    }

    toggleStartMenu() {
      if (!this.startMenu) return;
      const open = this.startMenu.hidden;
      this.closeOverlays();
      if (open) {
        this.startMenu.hidden = false;
        this.startButton?.setAttribute('aria-expanded', 'true');
      } else this.closeStartMenu();
    }

    closeOverlays() {
      this.closeStartMenu();
    }

    updateClock() {
      const now = new Date();
      if (this.clockTime) this.clockTime.textContent = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(now);
      if (this.clockDate) this.clockDate.textContent = new Intl.DateTimeFormat(undefined, { month: 'numeric', day: 'numeric', year: 'numeric' }).format(now);
    }

    scheduleClock() {
      clearTimeout(this.clockTimer);
      const now = new Date();
      const delay = 60000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 20;
      this.clockTimer = window.setTimeout(() => {
        this.updateClock();
        if (!document.hidden) this.scheduleClock();
      }, delay);
    }

    observeDesktop() {
      if ('ResizeObserver' in window) {
        this.resizeObserver = new ResizeObserver(() => this.windows.constrainWindows());
        this.resizeObserver.observe(this.desktop);
      } else {
        window.addEventListener('resize', () => this.windows.constrainWindows(), { signal: this.abort.signal, passive: true });
      }
    }

    bindEvents() {
      const { signal } = this.abort;
      let tilePan = null;
      let suppressTileClick = false;
      let suppressTileClickUntil = 0;
      this.tiles?.addEventListener('pointerdown', event => {
        if (event.pointerType === 'touch' || (event.button !== undefined && event.button !== 0)) return;
        if (!event.target.closest('.start-tile')) return;
        tilePan = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, scrollLeft: this.tiles.scrollLeft, moved: false };
      }, { signal, passive: true });
      document.addEventListener('pointermove', event => {
        if (!tilePan || tilePan.pointerId !== event.pointerId) return;
        const dx = event.clientX - tilePan.startX;
        const dy = event.clientY - tilePan.startY;
        if (!tilePan.moved && Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(dy)) {
          tilePan.moved = true;
          this.tiles?.classList.add('is-dragging');
        }
        if (tilePan.moved) {
          if (this.tiles) this.tiles.scrollLeft = tilePan.scrollLeft - dx;
          if (event.cancelable) event.preventDefault();
        }
      }, { signal, passive: false });
      const finishTilePan = event => {
        if (!tilePan || (event?.pointerId != null && tilePan.pointerId !== event.pointerId)) return;
        if (tilePan.moved) {
          suppressTileClick = true;
          suppressTileClickUntil = Date.now() + 250;
        }
        tilePan = null;
        this.tiles?.classList.remove('is-dragging');
      };
      document.addEventListener('pointerup', finishTilePan, { signal });
      document.addEventListener('pointercancel', finishTilePan, { signal });
      this.tiles?.addEventListener('click', event => {
        if (!suppressTileClick) return;
        const shouldSuppress = Date.now() <= suppressTileClickUntil;
        suppressTileClick = false;
        suppressTileClickUntil = 0;
        if (!shouldSuppress) return;
        event.preventDefault();
        event.stopPropagation();
      }, { signal, capture: true });

      this.desktop.addEventListener('click', event => {
        const icon = event.target.closest('.desktop-icon[data-app-id]');
        if (icon) {
          event.stopPropagation();
          if (matchMedia('(pointer: coarse)').matches) this.launch(icon.dataset.appId);
          return;
        }
        if (event.target === this.desktop || event.target === this.windowLayer) {
          this.closeStartMenu();
        }
      }, { signal });

      this.desktop.addEventListener('dblclick', event => {
        const icon = event.target.closest('.desktop-icon[data-app-id]');
        if (!icon) return;
        event.preventDefault();
        this.launch(icon.dataset.appId);
      }, { signal });

      document.addEventListener('click', event => this.handleAction(event), { signal });
      document.addEventListener('pointerdown', event => {
        if (!this.startMenu?.contains(event.target) && !this.startButton?.contains(event.target)) {
          if (this.startMenu && !this.startMenu.hidden) this.closeStartMenu();
        }
      }, { signal });
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape') this.closeStartMenu();
      }, { signal });
      document.addEventListener('visibilitychange', () => {
        clearTimeout(this.clockTimer);
        if (!document.hidden) {
          this.updateClock();
          this.scheduleClock();
        }
      }, { signal });
    }

    handleAction(event) {
      const button = event.target.closest('[data-action], [data-launch-app], [data-window-toggle]');
      if (!button) return;
      if (button.dataset.launchApp) {
        this.launch(button.dataset.launchApp);
        return;
      }
      if (button.dataset.windowToggle) {
        this.windows.toggleFromTaskbar(button.dataset.windowToggle);
        return;
      }
      switch (button.dataset.action) {
        case 'toggle-start': this.toggleStartMenu(); break;
        case 'show-desktop': this.closeOverlays(); this.closeStartMenu(); this.windows.showDesktop(); break;
        default: break;
      }
    }

    destroy() {
      clearTimeout(this.clockTimer);
      this.resizeObserver?.disconnect();
      this.themeObserver?.disconnect();
      this.desktopConfigWatch?.();
      if (this.desktopConfigEventHandler) globalThis.removeEventListener?.('munitos:filesystem-change', this.desktopConfigEventHandler);
      this.windows.destroy();
      for (const url of this.iconObjectURLs) { try { URL.revokeObjectURL(url); } catch { } }
      this.iconObjectURLs.clear();
      this.abort.abort();
    }
  }

  const APP_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,47}$/;
  const APP_INSTALLED_STORAGE_KEY = 'munitos.applications.installed.v1';
  const APP_REGISTRY_STORAGE_KEY = 'munitos.applications.custom-registry.v1';
  const DESKTOP_CONFIG_STORAGE_KEY = 'munitos.desktop.preferences.v1';
  const PACKAGE_SHORTCUT_DIRECTORY = '/Program Files (x86)';
  const APPLICATION_SHORTCUT_DIRECTORY = '/Program Files';
  const appScript = document.currentScript || Array.from(document.scripts || []).find(item => item.hasAttribute?.('data-apps-root') || /(?:^|\/)script\.mjs(?:[?#]|$)/i.test(item.src || ''));
  const configuredAppsRoot = String(appScript?.dataset?.appsRoot || '').trim();
  const APPS_ROOT_URL = configuredAppsRoot ? new URL(configuredAppsRoot, appScript?.src || document.baseURI) : null;
  const safeRelativeAsset = value => {
    const path = String(value || '').trim();
    if (!path || path.startsWith('/') || path.includes('\\') || /^(?:[a-z]+:)?\/\//i.test(path) || path.split('/').some(part => part === '..' || part === '.')) throw new TypeError('APP_ASSET_PATH_INVALID');
    return path;
  };
  const readJsonStorage = (key, fallback) => {
    try { const value = JSON.parse(globalThis.localStorage?.getItem(key) || 'null'); return value && typeof value === 'object' && !Array.isArray(value) ? value : fallback; }
    catch { return fallback; }
  };
  const writeJsonStorage = (key, value) => {
    if (!globalThis.localStorage) throw new Error('APPLICATION_STORAGE_UNAVAILABLE');
    globalThis.localStorage.setItem(key, JSON.stringify(value));
    return true;
  };
  const writeInstalledApplicationIds = installed => writeJsonStorage(APP_INSTALLED_STORAGE_KEY, { schemaVersion: 1, applications: [...installed].sort() });
  const readInstalledApplicationIds = defaults => {
    const stored = readJsonStorage(APP_INSTALLED_STORAGE_KEY, null);
    return Array.isArray(stored?.applications) ? stored.applications.filter(value => typeof value === 'string') : defaults;
  };
  const desktopEntryContent = app => [
    '[Desktop Entry]', 'Version=1.0', 'Type=Application', `Name=${String(app.name || app.id)}`,
    `Comment=${String(app.description || '').replace(/[\r\n]/g, ' ')}`,
    `Icon=${String(app.vfsIconPath || '')}`, `ApplicationId=${app.id}`,
    `Exec=munitos-launch ${app.id}`, 'Terminal=false', ''
  ].join('\n');
  const writeDesktopShortcut = (filesystem, home, app) => {
    if (!filesystem?.createFile || !filesystem?.exists) throw new Error('VFS_FILESYSTEM_UNAVAILABLE');
    const path = `${home}/Desktop/${String(app.id || 'application').replace(/[^a-z0-9-]/gi, '_')}.desktop`;
    const content = desktopEntryContent(app);
    if (!filesystem.exists(path)) filesystem.createFile(path, content, { contentType: 'application/x-desktop' });
    else if (typeof filesystem.read === 'function' && !String(filesystem.read(path) || '').split(/\r?\n/).some(line => line.trim() === `ApplicationId=${app.id}`)) filesystem.write(path, content, { replace: true });
    return path;
  };
  const removeUserDesktopShortcut = (filesystem, home, app) => {
    if (!filesystem?.list || !filesystem?.remove) return false;
    const entries = filesystem.list(`${home}/Desktop`);
    for (const entry of entries) {
      if (!String(entry.name || '').endsWith('.desktop')) continue;
      const path = `${home}/Desktop/${entry.name}`;
      const content = String(filesystem.read(path) || '');
      const belongsToApplication = content.split(/\r?\n/).some(line => line.trim() === `ApplicationId=${app.id}`);
      if (belongsToApplication && entry.protected !== true) { filesystem.remove(path); return true; }
    }
    return false;
  };
  const writeLauncherShortcut = (filesystem, directory, fileName, payload) => {
    if (!filesystem?.write || !filesystem?.exists) throw new Error('VFS_FILESYSTEM_UNAVAILABLE');
    const path = `${directory}/${fileName}`;
    const content = JSON.stringify({ format: 'MUNITOS.LauncherShortcut', version: 1, ...payload }, null, 2) + '\n';
    if (filesystem.exists(path)) filesystem.write(path, content, { replace: true });
    else filesystem.createFile(path, content, { contentType: 'application/x-munitos-launcher' });
    return path;
  };
  const syncApplicationLauncherShortcuts = (filesystem, applications, installedIds) => {
    const installed = new Set(installedIds);
    const desired = new Set();
    for (const app of applications) {
      if (!installed.has(app.id)) continue;
      const file = `${app.id}.lnk`; desired.add(file);
      writeLauncherShortcut(filesystem, APPLICATION_SHORTCUT_DIRECTORY, file, { targetType: 'application', applicationId: app.id, name: app.name, description: app.description });
    }
    for (const entry of filesystem.list(APPLICATION_SHORTCUT_DIRECTORY)) {
      if (!String(entry.name || '').endsWith('.lnk') || desired.has(entry.name) || entry.protected === true) continue;
      try { const value = JSON.parse(String(filesystem.read(`${APPLICATION_SHORTCUT_DIRECTORY}/${entry.name}`) || '{}')); if (value?.format === 'MUNITOS.LauncherShortcut' && value.targetType === 'application') filesystem.remove(`${APPLICATION_SHORTCUT_DIRECTORY}/${entry.name}`); } catch { }
    }
  };
  const syncPackageLauncherShortcuts = (filesystem, packages) => {
    const desired = new Set();
    for (const item of packages) {
      const name = String(item?.packageName || '').toLowerCase();
      if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(name) || item?.installed !== true) continue;
      const file = `${name}.lnk`; desired.add(file);
      writeLauncherShortcut(filesystem, PACKAGE_SHORTCUT_DIRECTORY, file, { targetType: 'package', packageName: name, command: String(item.command || name), name, description: String(item.description || '') });
    }
    for (const entry of filesystem.list(PACKAGE_SHORTCUT_DIRECTORY)) {
      if (!String(entry.name || '').endsWith('.lnk') || desired.has(entry.name) || entry.protected === true) continue;
      try { const value = JSON.parse(String(filesystem.read(`${PACKAGE_SHORTCUT_DIRECTORY}/${entry.name}`) || '{}')); if (value?.format === 'MUNITOS.LauncherShortcut' && value.targetType === 'package') filesystem.remove(`${PACKAGE_SHORTCUT_DIRECTORY}/${entry.name}`); } catch { }
    }
  };
  const readDesktopShortcutIds = (filesystem, home) => {
    const ids = new Set();
    for (const entry of filesystem.list(`${home}/Desktop`)) {
      if (entry.kind !== 'file' || !String(entry.name || '').endsWith('.desktop')) continue;
      const content = String(filesystem.read(`${home}/Desktop/${entry.name}`) || '');
      const id = content.match(/^ApplicationId=([a-z0-9][a-z0-9-]{0,47})\s*$/m)?.[1];
      if (id) ids.add(id);
    }
    return [...ids];
  };
  const readDesktopConfig = () => {
    const defaults = { schemaVersion: 1, iconSize: 'medium', sortMode: 'name' };
    const value = readJsonStorage(DESKTOP_CONFIG_STORAGE_KEY, defaults);
    return { schemaVersion: 1, iconSize: ['small','medium','large'].includes(value.iconSize) ? value.iconSize : defaults.iconSize, sortMode: ['name','id','manual'].includes(value.sortMode) ? value.sortMode : defaults.sortMode };
  };
  const getVfsContext = async () => {
    const core = globalThis.MUNITOSCoreAPI;
    if (!core?.filesystem || !core?.lifecycle) throw new Error('MUNITOS_CORE_FILESYSTEM_UNAVAILABLE');
    const status = core.lifecycle.status?.();
    if (status?.state !== 'ready') await core.lifecycle.boot();
    const filesystem = core.filesystem;
    const session = core.session?.current?.();
    const home = String(session?.environment?.HOME || '/home/munitos');
    return { core, filesystem, home };
  };
  const loadApplicationCatalog = async () => {
    if (!APPS_ROOT_URL) throw new Error('APP_ROOT_NOT_CONFIGURED');
    const { filesystem, home } = await getVfsContext();
    const indexURL = new URL('index.json', APPS_ROOT_URL);
    const indexResponse = await fetch(indexURL.href, { cache: 'no-cache', credentials: 'same-origin' });
    if (!indexResponse.ok) throw new Error(`APP_INDEX_UNAVAILABLE:${indexResponse.status}`);
    const index = await indexResponse.json();
    if (!index || Number(index.schemaVersion) !== 1 || !Array.isArray(index.applications) || !index.applications.length || index.applications.length > 100) throw new Error('APP_INDEX_INVALID');
    const defaultInstalled = [];
    const loaded = [];
    const failures = [];
    const seen = new Set();
    for (const entry of index.applications) {
      try {
        const relativeManifestPath = safeRelativeAsset(entry);
        const parts = relativeManifestPath.split('/');
        if (parts.length !== 2 || !APP_ID_PATTERN.test(parts[0]) || parts[1] !== `${parts[0]}.json`) throw new Error('APP_MANIFEST_PATH_INVALID');
        const id = parts[0];
        if (seen.has(id)) throw new Error('APP_MANIFEST_DUPLICATE');
        seen.add(id);
        const manifestURL = new URL(relativeManifestPath, APPS_ROOT_URL);
        const response = await fetch(manifestURL.href, { cache: 'no-cache', credentials: 'same-origin' });
        if (!response.ok) throw new Error(`APP_MANIFEST_UNAVAILABLE:${response.status}`);
        const manifest = await response.json();
        if (!manifest || manifest.id !== id || typeof manifest.name !== 'string' || !manifest.name.trim() || typeof manifest.version !== 'string' || !/^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?$/.test(manifest.version) || typeof manifest.description !== 'string' || typeof manifest.icon !== 'string' || typeof manifest.css !== 'string' || typeof manifest.mjs !== 'string' || !manifest.mjs.trim() || !manifest.mjs.toLowerCase().endsWith('.mjs')) throw new Error('APP_MANIFEST_INVALID');
        const screenshotList = manifest.screenshots == null ? [] : manifest.screenshots;
        if (!Array.isArray(screenshotList) || screenshotList.length > 3 || screenshotList.some(value => typeof value !== 'string')) throw new Error('APP_SCREENSHOT_LIST_INVALID');
        const loading = manifest.loading == null ? 'on-open' : manifest.loading;
        if (!['eager', 'on-open'].includes(loading)) throw new Error('APP_LOADING_MODE_INVALID');
        const fileAssociations = manifest.fileAssociations == null ? [] : manifest.fileAssociations;
        if (!Array.isArray(fileAssociations) || fileAssociations.length > 64 || fileAssociations.some(value => typeof value !== 'string' || (value !== '*' && !/^[a-z0-9][a-z0-9+-]{0,15}$/i.test(value)))) throw new Error('APP_FILE_ASSOCIATIONS_INVALID');
        const fileHandlerApi = manifest.fileHandlerApi == null ? '' : String(manifest.fileHandlerApi);
        if (fileHandlerApi && !/^MUNITOS[A-Za-z0-9]+API$/.test(fileHandlerApi)) throw new Error('APP_FILE_HANDLER_API_INVALID');
        if (fileAssociations.length && !fileHandlerApi) throw new Error('APP_FILE_HANDLER_API_REQUIRED');
        const resolveAsset = value => new URL(safeRelativeAsset(value), manifestURL).href;
        const app = { id, name: manifest.name.trim(), version: manifest.version, description: manifest.description.trim(), icon: resolveAsset(manifest.icon), vfsIconPath: '', css: resolveAsset(manifest.css), script: resolveAsset(manifest.mjs), screenshots: screenshotList.map(resolveAsset), fileAssociations, fileHandlerApi, defaultInstalled: manifest.defaultInstalled === true, loading };
        if (app.defaultInstalled) defaultInstalled.push(id);
        loaded.push(app);
      } catch (error) { failures.push(`${String(entry || 'unknown')}: ${String(error?.message || error)}`); }
    }
    if (!loaded.length) throw new Error(`APP_CATALOG_EMPTY:${failures.join('; ')}`);
    if (failures.length) console.warn('Some application manifests were ignored after validation:', failures);
    const allowed = new Set(loaded.map(app => app.id));
    const installedIds = [...new Set(readInstalledApplicationIds(defaultInstalled).map(String).filter(id => APP_ID_PATTERN.test(id) && allowed.has(id)))];
    for (const app of loaded) if (app.defaultInstalled && !installedIds.includes(app.id)) installedIds.push(app.id);
    syncApplicationLauncherShortcuts(filesystem, loaded, installedIds);
    const installedSet = new Set(installedIds);
    for (const app of loaded) if (installedSet.has(app.id)) writeDesktopShortcut(filesystem, home, app);
    const kernelPackages = globalThis.MUNITOSKernelAPI?.packages;
    if (typeof kernelPackages?.list === 'function') syncPackageLauncherShortcuts(filesystem, kernelPackages.list());
    if (typeof kernelPackages?.subscribe === 'function') {
      const refresh = () => { try { syncPackageLauncherShortcuts(filesystem, kernelPackages.list()); } catch (error) { console.warn('Package shortcut synchronization failed:', error); } };
      kernelPackages.subscribe(refresh);
    }
    return { applications: loaded, installedApplicationIds: installedIds, desktopShortcutIds: readDesktopShortcutIds(filesystem, home).filter(id => allowed.has(id)), desktopConfig: readDesktopConfig(), filesystem, home };
  };
  let desktopInstance = null;
  const start = async () => {
    if (desktopInstance) return;
    try {
      const biosBootstrap = window.__MUNITOS_BIOS_BOOTSTRAP__;
      if (biosBootstrap && await biosBootstrap !== true) return;
      if (window.__MUNITOS_BIOS_FAILED__ || !byId('shell')?.isConnected) return;

      let manifest;
      try {
        manifest = await loadApplicationCatalog();
      } catch (error) {
        console.error('MUNITOS application catalog loading failed:', error);
        const root = byId('desktop-icons');
        if (root) { const status = document.createElement('div'); status.textContent = 'MUNITOS application catalog could not be loaded.'; root.append(status); }
        return;
      }
      if (window.__MUNITOS_BIOS_FAILED__ || !byId('shell')?.isConnected) return;
      const applications = manifest.applications;
      try {
        desktopInstance = new DesktopShell(manifest);
        await desktopInstance.preloadEagerApplications();
      } catch (error) {
        console.error('MUNITOS desktop shell initialization failed:', error);
        return;
      }
      window.dispatchEvent(new CustomEvent('munitos:desktop-ready', { detail: { count: applications.length } }));
    } catch (error) {
      console.error('MUNITOS desktop startup failed:', error);
    }
  };
  if (document.readyState === 'complete') void start();
  else document.addEventListener('DOMContentLoaded', () => { void start(); }, { once: true });
})();
