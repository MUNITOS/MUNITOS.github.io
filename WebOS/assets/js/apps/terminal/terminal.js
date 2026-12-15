(() => {
  'use strict';

  const MANIFEST = Object.freeze({ name: 'Terminal', version: '2.9.1', stylesheet: 'assets/js/apps/terminal/terminal.css' });
  const STYLE_PATH = `${MANIFEST.stylesheet}?v=${MANIFEST.version}`;
  const parking = document.createDocumentFragment();
  let terminalHost = null;
  let styleRequest = null;

  const ensureHost = root => {
    if (!(root instanceof HTMLElement) || !root.classList.contains('window-content')) {
      throw new TypeError('Terminal app requires the desktop window-content root.');
    }
    if (root.childElementCount && (root.childElementCount !== 1 || root.firstElementChild !== terminalHost)) {
      throw new Error('Terminal app root must be empty before mounting.');
    }
    if (!terminalHost) {
      terminalHost = parking.firstElementChild || document.createElement('div');
      terminalHost.id = 'TerminalCMD';
      terminalHost.setAttribute('aria-label', 'MUNITOS terminal');
    }
    root.replaceChildren(terminalHost);
    return terminalHost;
  };

  const loadStylesheet = () => {
    if (document.querySelector('link[data-munitos-terminal-styles="1"], link[data-munitos-app-style="terminal"]')) return Promise.resolve();
    if (styleRequest) return styleRequest;
    styleRequest = new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = new URL(STYLE_PATH, document.baseURI).href;
      link.dataset.munitosTerminalStyles = '1';
      link.addEventListener('load', resolve, { once: true });
      link.addEventListener('error', () => {
        link.remove();
        styleRequest = null;
        reject(new Error(`Unable to load ${MANIFEST.name} stylesheet: ${STYLE_PATH}`));
      }, { once: true });
      document.head.append(link);
    });
    return styleRequest;
  };

  const mount = async ({ root }) => {
    const host = ensureHost(root);
    await loadStylesheet();

    const uiAPI = globalThis.MUNITOSUIAPI;
    if (!uiAPI || typeof uiAPI.initialize !== 'function') {
      throw new Error('MUNITOSUIAPI.initialize is unavailable. Load the system runtime from index.html.');
    }
    if (!uiAPI.initialize()) throw new Error('MUNITOS UI did not attach to the Desktop terminal host.');

    return () => {
      if (terminalHost === host && host.parentElement === root) parking.append(host);
    };
  };

  window.dispatchEvent(new CustomEvent('munitos-internal:application-module-ready', {
    detail: Object.freeze({ id: 'terminal', mount })
  }));
})();
