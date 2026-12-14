(() => {
  'use strict';

  const script = document.currentScript;
  if (!script || !script.src || window.__MUNITOS_CONSENT_TRACKER_V3__) return;
  window.__MUNITOS_CONSENT_TRACKER_V3__ = true;

  const configuredApi = script.getAttribute('data-api');
  if (!configuredApi) return;
  let apiURL;
  try {
    const parsedApi = new URL(configuredApi, location.href);
    if (parsedApi.protocol !== 'https:' || parsedApi.pathname.replace(/\/+$/, '') !== '/api') return;
    apiURL = parsedApi.href;
  } catch (_) { return; }
  const storageKey = 'munitos:analytics-consent:v1';
  const consentVersion = 'munitos-visitor-analytics-v1';
  const maxAttempts = 3;
  let memoryState = null;

  function readState() {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : memoryState;
    } catch (_) {
      return memoryState;
    }
  }

  function writeState(state) {
    memoryState = state;
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch (_) {}
  }

  function delay(ms) {
    return new Promise(resolve => window.setTimeout(resolve, ms));
  }

  function createConsentUI() {
    const host = document.createElement('div');
    host.setAttribute('data-munitos-consent', '');
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:block;';

    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        :host { all: initial; }
        *, *::before, *::after { box-sizing: border-box; }
        .screen {
          position: fixed; inset: 0; width: 100%; height: 100%;
          display: grid; place-items: center; overflow: hidden;
          padding: 20px; background: #f4f6fa; color: #172033;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;
        }
        .panel {
          width: min(100%, 430px); max-height: calc(100dvh - 40px);
          padding: 28px; overflow-x: hidden; overflow-y: auto; scrollbar-width: none; overscroll-behavior: contain; background: #fff;
          border: 1px solid #e6eaf0; border-radius: 14px;
          box-shadow: 0 18px 60px rgba(20, 32, 54, .08);
        }
        .panel::-webkit-scrollbar { width: 0; height: 0; display: none; }
        .eyebrow {
          display: flex; align-items: center; gap: 9px; margin: 0 0 22px;
          color: #6b7485; font-size: 11px; font-weight: 700;
          letter-spacing: .13em; text-transform: uppercase;
        }
        .mark { width: 8px; height: 8px; border-radius: 2px; background: #1769e8; }
        h1 { margin: 0 0 11px; font-size: clamp(22px, 5vw, 26px); line-height: 1.2; letter-spacing: -.04em; font-weight: 690; }
        .intro { margin: 0; color: #626d7e; font-size: 14px; line-height: 1.7; }
        details { margin-top: 22px; border-top: 1px solid #edf0f4; border-bottom: 1px solid #edf0f4; }
        summary {
          min-height: 48px; display: flex; align-items: center; justify-content: space-between;
          gap: 12px; cursor: pointer; list-style: none; color: #263248;
          font-size: 13px; font-weight: 620; outline: none;
        }
        summary::-webkit-details-marker { display: none; }
        summary::after { content: '+'; color: #738096; font-size: 19px; font-weight: 400; }
        details[open] summary::after { content: '−'; }
        .details-copy { padding: 0 0 15px; color: #657084; font-size: 12px; line-height: 1.7; }
        .details-copy p { margin: 0 0 8px; }
        .details-copy p:last-child { margin-bottom: 0; }
        .note { margin: 16px 0 20px; color: #8a93a2; font-size: 11px; line-height: 1.55; }
        button {
          width: 100%; min-height: 48px; display: inline-flex; align-items: center;
          justify-content: center; gap: 9px; border: 0; border-radius: 8px;
          padding: 0 18px; background: #1769e8; color: #fff;
          font: inherit; font-size: 14px; font-weight: 650; cursor: pointer;
          transition: background .16s ease, transform .16s ease;
        }
        button:hover:not(:disabled) { background: #105bd0; }
        button:active:not(:disabled) { transform: translateY(1px); }
        button:focus-visible, summary:focus-visible { outline: 3px solid rgba(23, 105, 232, .25); outline-offset: 3px; }
        button:disabled { cursor: wait; opacity: .9; }
        .skip-wrap { margin: 13px 0 0; text-align: center; line-height: 1.4; }
        .skip { color: #737e90; font-size: 12px; text-decoration: underline; text-underline-offset: 3px; }
        .skip:hover { color: #27364d; }
        .status { min-height: 18px; margin: 12px 0 0; color: #8992a0; text-align: center; font-size: 11px; line-height: 1.5; }
        .spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.38); border-top-color: #fff; border-radius: 50%; animation: spin .7s linear infinite; }
        .success .mark { background: #19a56b; }
        .success button { background: #159760; }
        .success .status { color: #168353; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 420px) {
          .screen { padding: 14px; }
          .panel { padding: 23px 20px; max-height: calc(100dvh - 28px); }
          .eyebrow { margin-bottom: 18px; }
          details { margin-top: 17px; }
          .note { margin-bottom: 16px; }
        }
        @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
      </style>
      <div class="screen">
        <section class="panel" role="dialog" aria-modal="true" aria-labelledby="title" aria-describedby="intro">
          <p class="eyebrow"><span class="mark"></span> MUNITOS · PRIVACY</p>
          <h1 id="title">A more transparent visit.</h1>
          <p class="intro" id="intro">MUNITOS uses a minimal, privacy-focused visitor count to understand how many unique browser and network combinations visit this site.</p>
          <details>
            <summary>What information is processed?</summary>
            <div class="details-copy">
              <p>Your network IP address and the browser's User-Agent header are processed in memory and converted into separate keyed SHA-256 HMAC hashes.</p>
              <p>Only the two hashes and the time of the first recorded visit are stored. Raw IP addresses, raw User-Agent values, cookies, page URLs, referrers, and precise location are not stored by this analytics service.</p>
              <p>A small Local Storage entry remembers your choice on this browser and prevents repeat submissions. The hashes are used only to avoid counting the same IP/User-Agent pair more than once.</p>
              <p>These hashes are pseudonymous identifiers, not anonymous data. Clearing browser storage may show this notice again.</p>
            </div>
          </details>
          <p class="note">Selecting “Accept &amp; continue” allows this limited processing for visitor statistics.</p>
          <button class="accept" type="button"><span class="button-label">Accept &amp; continue</span></button>
          <p class="skip-wrap"><a class="skip" href="#">Continue without analytics</a></p>
          <p class="status" role="status" aria-live="polite"></p>
        </section>
      </div>`;

    const html = document.documentElement;
    const body = document.body;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    const previousChildren = [];

    body.appendChild(host);
    for (const child of Array.from(body.children)) {
      if (child === host) continue;
      previousChildren.push({ node: child, inert: child.inert, ariaHidden: child.getAttribute('aria-hidden') });
      child.inert = true;
      child.setAttribute('aria-hidden', 'true');
    }
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';

    const button = shadow.querySelector('button');
    const label = shadow.querySelector('.button-label');
    const status = shadow.querySelector('.status');
    const skip = shadow.querySelector('.skip');
    const skipWrap = shadow.querySelector('.skip-wrap');
    const panel = shadow.querySelector('.panel');
    const details = shadow.querySelector('details');

    function restore() {
      html.style.overflow = previousHtmlOverflow;
      body.style.overflow = previousBodyOverflow;
      for (const entry of previousChildren) {
        if (!entry.node.isConnected) continue;
        entry.node.inert = entry.inert;
        if (entry.ariaHidden === null) entry.node.removeAttribute('aria-hidden');
        else entry.node.setAttribute('aria-hidden', entry.ariaHidden);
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
        const focusables = [details.querySelector('summary'), button, skip].filter(node => !node.hidden && !node.disabled && node.offsetParent !== null);
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && shadow.activeElement === first) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && shadow.activeElement === last) {
          event.preventDefault(); first.focus();
        }
      }
      if (!event.composedPath().includes(host)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }

    function trapFocus(event) {
      if (!host.contains(event.target)) button.focus();
    }

    document.addEventListener('keydown', trapKeys, true);
    document.addEventListener('focusin', trapFocus, true);
    button.focus({ preventScroll: true });

    return {
      host,
      setBusy(message) {
        skipWrap.hidden = true;
        button.disabled = true;
        label.textContent = 'Sending securely…';
        button.insertAdjacentHTML('afterbegin', '<span class="spinner" aria-hidden="true"></span>');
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
        skipWrap.hidden = true;
        panel.classList.add('success');
        button.disabled = true;
        const spinner = button.querySelector('.spinner');
        if (spinner) spinner.remove();
        label.textContent = 'Accepted';
        status.textContent = 'Your choice has been recorded. Thank you.';
      },
      onAccept(callback) {
        button.addEventListener('click', callback);
      },
      onSkip(callback) {
        skip.addEventListener('click', event => { event.preventDefault(); callback(); });
      },
      close: restore
    };
  }

  async function submitConsent(ui, state) {
    ui.setBusy('Sending the two privacy-preserving identifiers.');
    const retryDelays = [0, 1200, 3500];
    let lastError = 'The server could not confirm your request.';

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      if (retryDelays[attempt]) await delay(retryDelays[attempt]);
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch(apiURL, {
          method: 'POST',
          mode: 'cors',
          credentials: 'omit',
          cache: 'no-store',
          keepalive: true,
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: JSON.stringify({ consent: consentVersion }),
          signal: controller.signal
        });
        let result = null;
        try { result = await response.json(); } catch (_) {}
        if (response.ok && result && result.ok === true && result.accepted === true) {
          writeState({ version: 1, consent: consentVersion, status: 'sent', acceptedAt: state.acceptedAt, confirmedAt: new Date().toISOString() });
          ui.setSuccess();
          await delay(1000);
          ui.close();
          return;
        }
        lastError = result && result.error ? 'The server returned: ' + result.error : 'The server could not confirm your request.';
      } catch (_) {
        lastError = 'Connection unavailable. Check your internet connection and retry.';
      } finally {
        window.clearTimeout(timeout);
      }
    }

    writeState({ version: 1, consent: consentVersion, status: 'pending', acceptedAt: state.acceptedAt });
    ui.setRetry(lastError);
  }

  const saved = readState();
  if (saved && saved.version === 1 && saved.consent === consentVersion && (saved.status === 'sent' || saved.status === 'skipped')) return;

  const ui = createConsentUI();
  let submitting = false;

  async function accept() {
    if (submitting) return;
    submitting = true;
    const existing = readState();
    const state = existing && existing.consent === consentVersion && existing.acceptedAt
      ? existing
      : { version: 1, consent: consentVersion, status: 'pending', acceptedAt: new Date().toISOString() };
    writeState(state);
    await submitConsent(ui, state);
    submitting = false;
  }

  ui.onAccept(accept);
  ui.onSkip(() => {
    writeState({ version: 1, consent: consentVersion, status: 'skipped', skippedAt: new Date().toISOString() });
    ui.close();
  });
  if (saved && saved.version === 1 && saved.consent === consentVersion && saved.status === 'pending') {
    accept();
  }
  window.addEventListener('online', () => {
    const current = readState();
    if (!submitting && current && current.status === 'pending' && ui.host.isConnected) accept();
  });
})();
