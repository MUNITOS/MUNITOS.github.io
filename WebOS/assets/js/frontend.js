(() => {
  'use strict';

  const script = document.currentScript;
  if (!script || !script.src || window.__MUNITOS_PRIVACY_NOTICE_V4__) return;

  const configuredApi = script.getAttribute('data-api');
  if (!configuredApi) return;

  let apiURL;
  try {
    const parsed = new URL(configuredApi, location.href);
    if (parsed.protocol !== 'https:' || parsed.pathname.replace(/\/+$/, '') !== '/api' || parsed.search || parsed.hash) return;
    apiURL = parsed.href;
  } catch (_) {
    return;
  }

  window.__MUNITOS_PRIVACY_NOTICE_V4__ = true;

  const STORAGE_KEY = 'munitos:privacy-notice:v2';
  const NOTICE_VERSION = 'munitos-privacy-notice-v2';
  const MAX_ATTEMPTS = 3;
  const RETRY_DELAYS = [0, 1000, 3000];
  let memoryState = null;
  let submitting = false;

  function readState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return memoryState;
      const value = JSON.parse(raw);
      return value && typeof value === 'object' ? value : memoryState;
    } catch (_) {
      return memoryState;
    }
  }

  function writeState(value) {
    memoryState = value;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch (_) {
      // In-memory fallback keeps this page functional when storage is disabled.
    }
  }

  function wait(ms) {
    return new Promise(resolve => window.setTimeout(resolve, ms));
  }

  function createNotice() {
    const host = document.createElement('div');
    host.setAttribute('data-munitos-notice', '');
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:block;';

    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        :host { all: initial; }
        *, *::before, *::after { box-sizing: border-box; }
        .screen {
          position: fixed; inset: 0; width: 100%; height: 100%;
          display: grid; place-items: center; overflow: hidden;
          padding: 18px; background: #f3f5f8; color: #172033;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;
        }
        .panel {
          width: min(100%, 438px); max-height: calc(100dvh - 36px);
          padding: 27px; overflow-x: hidden; overflow-y: auto;
          scrollbar-width: none; overscroll-behavior: contain;
          background: #fff; border: 1px solid #e5e9ef; border-radius: 10px;
          box-shadow: 0 16px 54px rgba(20, 32, 54, .075);
        }
        .panel::-webkit-scrollbar { display: none; width: 0; height: 0; }
        h1 {
          margin: 0 0 11px; color: #172033;
          font-size: clamp(22px, 5vw, 27px); line-height: 1.2;
          letter-spacing: -.035em; font-weight: 690;
        }
        .intro {
          margin: 0; color: #606c7d; font-size: 13.5px; line-height: 1.72;
        }
        details {
          margin-top: 21px; border-top: 1px solid #edf0f4;
          border-bottom: 1px solid #edf0f4;
        }
        summary {
          min-height: 48px; display: flex; align-items: center;
          justify-content: space-between; gap: 12px; cursor: pointer;
          list-style: none; color: #263248; font-size: 13px;
          font-weight: 620; outline: none;
        }
        summary::-webkit-details-marker { display: none; }
        summary::after { content: '+'; color: #788396; font-size: 19px; font-weight: 400; }
        details[open] summary::after { content: '−'; }
        .details-copy {
          padding: 0 0 15px; color: #657084;
          font-size: 12px; line-height: 1.72;
        }
        .details-copy p { margin: 0 0 9px; }
        .details-copy p:last-child { margin-bottom: 0; }
        .notice-note {
          margin: 16px 0 18px; color: #788396;
          font-size: 11px; line-height: 1.6;
        }
        button {
          width: 100%; min-height: 48px; display: inline-flex;
          align-items: center; justify-content: center; gap: 9px;
          border: 0; border-radius: 7px; padding: 0 18px;
          background: #1769e8; color: #fff; font: inherit;
          font-size: 14px; font-weight: 650; cursor: pointer;
          transition: background .16s ease, transform .16s ease;
        }
        button:hover:not(:disabled) { background: #105bd0; }
        button:active:not(:disabled) { transform: translateY(1px); }
        button:focus-visible, summary:focus-visible {
          outline: 3px solid rgba(23, 105, 232, .24); outline-offset: 3px;
        }
        button:disabled { cursor: wait; opacity: .92; }
        .status {
          min-height: 18px; margin: 12px 0 0; color: #8992a0;
          text-align: center; font-size: 11px; line-height: 1.5;
        }
        .spinner {
          width: 14px; height: 14px; flex: 0 0 14px;
          border: 2px solid rgba(255,255,255,.4); border-top-color: #fff;
          border-radius: 50%; animation: spin .7s linear infinite;
        }
        .success button { background: #159760; }
        .success .status { color: #168353; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 420px) {
          .screen { padding: 12px; }
          .panel { padding: 22px 19px; max-height: calc(100dvh - 24px); }
          details { margin-top: 17px; }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
        }
      </style>
      <div class="screen">
        <section class="panel" role="dialog" aria-modal="true" aria-labelledby="notice-title" aria-describedby="notice-intro">
          <h1 id="notice-title">A quick privacy notice.</h1>
          <p class="intro" id="notice-intro">This site uses limited visitor analytics to count returning browser and network combinations. The analytics service stores keyed hashes rather than raw IP addresses or browser details.</p>
          <details>
            <summary>How visitor counting works</summary>
            <div class="details-copy">
              <p>After you continue, Cloudflare supplies the request IP address and browser User-Agent header to the Worker. The Worker converts each value into a separate keyed HMAC-SHA-256 hash.</p>
              <p>The analytics database stores only those two hashes and the first-registration timestamp. It does not store raw IP addresses, raw User-Agent values, page URLs, referrers, cookies, or precise location.</p>
              <p>The hashes are pseudonymous, not anonymous. This pair is an approximate browser/network identifier, not a physical-device ID. A changed IP or browser profile may be counted again, while multiple devices sharing both values may be grouped together.</p>
              <p>A small Local Storage entry remembers that this notice was acknowledged and prevents repeat submissions from this browser. Cloudflare also processes request metadata to deliver the Worker.</p>
              <p>Visitor statistics are processed on the site operator's documented legitimate-interest basis, not on the basis of this button being GDPR consent. You may object using the privacy contact published by the site operator.</p>
            </div>
          </details>
          <p class="notice-note">This is a privacy notice, not a consent request. Continuing acknowledges that you have been shown this information.</p>
          <button type="button" class="continue"><span class="button-label">I understand — continue</span></button>
          <p class="status" role="status" aria-live="polite"></p>
        </section>
      </div>`;

    const html = document.documentElement;
    const body = document.body;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    const inerted = [];

    body.appendChild(host);
    for (const child of Array.from(body.children)) {
      if (child === host) continue;
      inerted.push({
        node: child,
        inert: Boolean(child.inert),
        ariaHidden: child.getAttribute('aria-hidden')
      });
      child.inert = true;
      child.setAttribute('aria-hidden', 'true');
    }
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';

    const button = shadow.querySelector('.continue');
    const label = shadow.querySelector('.button-label');
    const status = shadow.querySelector('.status');
    const panel = shadow.querySelector('.panel');
    const summary = shadow.querySelector('summary');

    function restore() {
      html.style.overflow = previousHtmlOverflow;
      body.style.overflow = previousBodyOverflow;
      for (const item of inerted) {
        if (!item.node.isConnected) continue;
        item.node.inert = item.inert;
        if (item.ariaHidden === null) item.node.removeAttribute('aria-hidden');
        else item.node.setAttribute('aria-hidden', item.ariaHidden);
      }
      document.removeEventListener('keydown', trapKeys, true);
      document.removeEventListener('focusin', trapFocus, true);
      host.remove();
    }

    function trapKeys(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (event.key === 'Tab') {
        const focusables = [summary, button].filter(node => node && !node.disabled && node.offsetParent !== null);
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && shadow.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && shadow.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      if (!event.composedPath().includes(host)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }

    function trapFocus(event) {
      if (!host.contains(event.target)) button.focus({ preventScroll: true });
    }

    document.addEventListener('keydown', trapKeys, true);
    document.addEventListener('focusin', trapFocus, true);
    button.focus({ preventScroll: true });

    return {
      host,
      onContinue(callback) {
        button.addEventListener('click', callback);
      },
      setBusy(message) {
        button.disabled = true;
        label.textContent = 'Sending…';
        if (!button.querySelector('.spinner')) {
          const spinner = document.createElement('span');
          spinner.className = 'spinner';
          spinner.setAttribute('aria-hidden', 'true');
          button.prepend(spinner);
        }
        status.textContent = message || 'Waiting for server confirmation.';
      },
      setRetry(message) {
        button.disabled = false;
        const spinner = button.querySelector('.spinner');
        if (spinner) spinner.remove();
        label.textContent = 'Retry';
        status.textContent = message;
      },
      setSuccess() {
        panel.classList.add('success');
        button.disabled = true;
        const spinner = button.querySelector('.spinner');
        if (spinner) spinner.remove();
        label.textContent = 'Confirmed';
        status.textContent = 'The server confirmed the visit record.';
      },
      close: restore
    };
  }

  async function submitAcknowledgement(ui, state) {
    ui?.setBusy('Sending the minimal visitor record.');
    let lastError = 'The server could not confirm the request.';

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      if (RETRY_DELAYS[attempt]) await wait(RETRY_DELAYS[attempt]);
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 8000);

      try {
        const response = await fetch(apiURL, {
          method: 'POST',
          mode: 'cors',
          credentials: 'omit',
          cache: 'no-store',
          keepalive: true,
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: JSON.stringify({ noticeAcknowledged: NOTICE_VERSION }),
          signal: controller.signal
        });

        let result = null;
        try { result = await response.json(); } catch (_) {}

        if (response.ok && result && result.ok === true && result.acknowledged === true) {
          writeState({
            version: 2,
            notice: NOTICE_VERSION,
            status: 'recorded',
            acknowledgedAt: state.acknowledgedAt,
            confirmedAt: new Date().toISOString()
          });
          ui?.setSuccess();
          if (ui) await wait(1000);
          ui?.close();
          return;
        }

        lastError = result && result.error
          ? 'The server returned: ' + result.error
          : 'The server could not confirm the request.';
      } catch (_) {
        lastError = 'Connection unavailable. Check your internet connection and retry.';
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    writeState({
      version: 2,
      notice: NOTICE_VERSION,
      status: 'pending',
      acknowledgedAt: state.acknowledgedAt
    });
    // The user already acknowledged the notice; an analytics outage must not
    // trap them on this screen. Entry is allowed and reporting retries
    // silently (without this notice) on a later visit.
    ui?.close();
  }

  const saved = readState();
  if (saved && saved.version === 2 && saved.notice === NOTICE_VERSION && saved.status === 'recorded') return;

  if (saved && saved.version === 2 && saved.notice === NOTICE_VERSION && saved.status === 'pending' && saved.acknowledgedAt) {
    // Already acknowledged on a previous visit: retry reporting in the
    // background and never show the blocking notice again.
    submitting = true;
    void submitAcknowledgement(null, saved).finally(() => { submitting = false; });
    return;
  }

  const ui = createNotice();

  async function continueToSite() {
    if (submitting) return;
    submitting = true;

    const existing = readState();
    const state = existing && existing.notice === NOTICE_VERSION && existing.acknowledgedAt
      ? existing
      : {
          version: 2,
          notice: NOTICE_VERSION,
          status: 'pending',
          acknowledgedAt: new Date().toISOString()
        };

    writeState(state);
    await submitAcknowledgement(ui, state);
    submitting = false;
  }

  ui.onContinue(continueToSite);

  window.addEventListener('online', () => {
    const current = readState();
    if (!submitting && current && current.status === 'pending' && ui.host.isConnected) {
      continueToSite();
    }
  });
})();
