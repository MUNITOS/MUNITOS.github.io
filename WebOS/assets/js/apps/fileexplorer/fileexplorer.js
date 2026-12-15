(() => {
  'use strict';

  const APP_ID = 'fileexplorer';
  const core = globalThis.MUNITOSCoreAPI;
  const fs = core?.filesystem;
  const HOME = String(core?.session?.current?.()?.environment?.HOME || '/home/munitos');
  if (!fs) throw new Error('FILE_EXPLORER_CORE_API_UNAVAILABLE');

  const pendingPickers = [];
  let activeController = null;
  let iconId = 0;
  const fileIconCache = new Map();
  const FILE_ICON_CACHE_LIMIT = 96;
  let fileIconCacheClock = 0;

  const trimFileIconCache = () => {
    if (fileIconCache.size <= FILE_ICON_CACHE_LIMIT) return;
    const candidates = [...fileIconCache.entries()]
      .filter(([, entry]) => entry.references === 0)
      .sort((left, right) => left[1].lastUsed - right[1].lastUsed);
    while (fileIconCache.size > FILE_ICON_CACHE_LIMIT && candidates.length) {
      const [key, entry] = candidates.shift();
      try { URL.revokeObjectURL(entry.url); } catch { }
      fileIconCache.delete(key);
    }
  };

  const make = (tag, className = '', text = '') => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  };
  const escapePath = value => String(value || '/');
  const normalizePath = value => {
    let raw = String(value || '/');
    const drive = raw.match(/^([a-z]):(?:[\\/](.*))?$/i);
    if (drive) {
      const letter = drive[1].toLowerCase();
      const remainder = drive[2] ? `/${drive[2].replace(/\\/g, '/')}` : '';
      raw = letter === 'c' ? (remainder || '/') : `/mnt/${letter}${remainder}`;
    } else {
      raw = escapePath(raw);
      const legacyVolumeAlias = raw.match(/^\/mnt\/c:$/i);
      if (legacyVolumeAlias) raw = '/';
      else {
        const legacyDrive = raw.match(/^\/mnt\/c(?:[\\/](.*))?$/i);
        if (legacyDrive) raw = legacyDrive[1] ? `/${legacyDrive[1].replace(/\\/g, '/')}` : '/';
      }
    }
    const stack = [];
    for (const part of raw.split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') stack.pop();
      else stack.push(part);
    }
    return `/${stack.join('/')}`;
  };
  const parentPath = value => {
    const path = normalizePath(value);
    if (path === '/') return '/';
    const parent = path.slice(0, path.lastIndexOf('/'));
    return parent || '/';
  };
  const joinPath = (base, name) => `${normalizePath(base) === '/' ? '' : normalizePath(base)}/${String(name)}` || '/';
  const bytesText = value => {
    if (typeof value === 'string') return value;
    if (value instanceof Uint8Array) return new TextDecoder('utf-8').decode(value);
    if (value instanceof ArrayBuffer) return new TextDecoder('utf-8').decode(new Uint8Array(value));
    if (ArrayBuffer.isView(value)) return new TextDecoder('utf-8').decode(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
    return String(value ?? '');
  };
  const formatBytes = value => {
    const bytes = Number(value);
    if (!Number.isFinite(bytes) || bytes < 0) return 'Not reported';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
    return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  };
  const formatDate = value => {
    const date = new Date(Number(value) || 0);
    if (!Number.isFinite(date.getTime()) || !Number(value)) return 'Not available';
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  };
  const validName = (value, parentDirectory = '/') => {
    const name = String(value ?? '').normalize('NFC');
    if (!name) return 'Enter a name.';
    if (name.length > 255) return 'Names cannot exceed 255 characters.';
    if (name === '.' || name === '..') return 'This name is reserved.';
    const parent = normalizePath(parentDirectory);
    const windowsNamespaces = new Set(['Program Files', 'Program Files (x86)', 'ProgramData', 'Users', 'Windows']);
    const windowsPath = windowsNamespaces.has(parent.split('/').filter(Boolean)[0]);
    if (/[\/\0]/u.test(name) || /[\x00-\x1f]/u.test(name)) return windowsPath ? 'The name contains characters that Windows does not allow.' : 'The name contains a character that cannot be used in a POSIX filename.';
    if (windowsPath) {
      if (/[\\<>:"|?*]/u.test(name) || /[. ]$/u.test(name)) return 'The name contains characters that Windows does not allow.';
      if (/^(CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|COM[1-9¹²³]|LPT[1-9¹²³])(?:\..*)?$/iu.test(name)) return 'This name is reserved by Windows.';
    }
    return null;
  };

  const icons = {
    folder: () => {
      const id = `fe-folder-${++iconId}`;
      return `<svg viewBox="0 0 72 60" aria-hidden="true"><defs>
        <linearGradient id="${id}-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a1"/><stop offset=".35" stop-color="#ffd568"/><stop offset="1" stop-color="#e7a52f"/></linearGradient>
        <linearGradient id="${id}-tab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff5cb"/><stop offset="1" stop-color="#f2c65f"/></linearGradient>
        <linearGradient id="${id}-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe99a"/><stop offset=".24" stop-color="#ffdc75"/><stop offset=".7" stop-color="#f5c34e"/><stop offset="1" stop-color="#e8ab39"/></linearGradient>
        <linearGradient id="${id}-gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <filter id="${id}-shadow" x="-20%" y="-30%" width="140%" height="170%"><feGaussianBlur stdDeviation="1.7"/></filter>
      </defs>
      <ellipse cx="36" cy="53.3" rx="27" ry="4.2" fill="#775019" opacity=".17" filter="url(#${id}-shadow)"/>
      <path d="M7.5 16.8c0-2.7 2.2-4.9 4.9-4.9h15.1c1.45 0 2.82.65 3.74 1.77l3.25 3.95h25.13c2.7 0 4.9 2.2 4.9 4.9v24.3c0 2.7-2.2 4.9-4.9 4.9H12.4c-2.7 0-4.9-2.2-4.9-4.9z" fill="url(#${id}-body)" stroke="#c58b2b" stroke-width="1.05"/>
      <path d="M9.7 16.4c0-1.6 1.3-2.9 2.9-2.9h14.2c.86 0 1.68.38 2.24 1.03l2.54 3.1H12.6c-1.6 0-2.9 1.3-2.9 2.9z" fill="url(#${id}-tab)" stroke="#e1b550" stroke-width=".65"/>
      <path d="M5.2 26c0-2.45 1.99-4.44 4.44-4.44h52.72c2.8 0 4.9 2.55 4.32 5.29l-4.53 21.37a4.5 4.5 0 0 1-4.4 3.57H10.25a4.55 4.55 0 0 1-4.47-5.34z" fill="url(#${id}-face)" stroke="#d19a37" stroke-width="1.2"/>
      <path d="M7.8 26.4c.55-1.55 1.84-2.45 3.48-2.45h48.6c1.9 0 3.35 1.2 3.76 2.85" fill="none" stroke="#fff8dc" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>
      <path d="M10.2 29h52l-3.1 14.7c-.28 1.36-1.48 2.34-2.87 2.34H14.6c-2.05 0-3.58-1.9-3.15-3.9z" fill="url(#${id}-gloss)" opacity=".5"/>
      <path d="M10.2 49.6c.8.8 1.84 1.18 3 1.18h45.8c1.2 0 2.22-.4 3.08-1.2" fill="none" stroke="#d49a33" stroke-width=".8" opacity=".65"/></svg>`;
    },
    text: () => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M15 5.5h23l12 12V56a3.3 3.3 0 0 1-3.3 3.3H15.3A3.3 3.3 0 0 1 12 56V8.5a3 3 0 0 1 3-3z" fill="#fff" stroke="#8d9aaa" stroke-width="1.35"/><path d="M38 5.8V18h11.6" fill="#e6edf5" stroke="#8d9aaa" stroke-width="1.2"/><path d="M19 27h26M19 33h26M19 39h20" stroke="#aab7c5" stroke-width="1.8" stroke-linecap="round"/><path d="M12.5 46.5h37v9.4h-37z" fill="#1477c9"/><text x="31" y="53.4" fill="#fff" text-anchor="middle" font-family="Inter, Vazirmatn, sans-serif" font-size="7.8" font-weight="700" letter-spacing=".7">TXT</text></svg>`,
    document: () => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M15 5.5h23l12 12V56a3.3 3.3 0 0 1-3.3 3.3H15.3A3.3 3.3 0 0 1 12 56V8.5a3 3 0 0 1 3-3z" fill="#fff" stroke="#8d9aaa" stroke-width="1.35"/><path d="M38 5.8V18h11.6" fill="#e6edf5" stroke="#8d9aaa" stroke-width="1.2"/><path d="M19 28h26M19 34h26M19 40h20" stroke="#aab7c5" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    computer: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.7" y="3.2" width="18.6" height="13.1" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 20.8h8M12 16.5v4.3M7 7h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    package: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 8.5 4.5v9.4L12 21.2l-8.5-4.5V7.3z" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><path d="m3.8 7.4 8.2 4.4 8.2-4.4M12 11.8v9" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"/><path d="m8 4.9 8.2 4.4" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/></svg>`,
    programs: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx=".7" fill="#1683D8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx=".7" fill="#45A1E8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx=".7" fill="#45A1E8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx=".7" fill="#1683D8"/></svg>`,
    lockedDocument: () => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M15 5.5h23l12 12V56a3.3 3.3 0 0 1-3.3 3.3H15.3A3.3 3.3 0 0 1 12 56V8.5a3 3 0 0 1 3-3z" fill="#F7FAFC" stroke="#8192A5" stroke-width="1.5"/><path d="M38 5.8V18h11.6" fill="#DDE7F1" stroke="#8192A5" stroke-width="1.2"/><path d="M19 27h25M19 33h19" stroke="#9AAABD" stroke-width="2" stroke-linecap="round"/><path d="M37 39v-3.1a5 5 0 0 1 10 0V39" fill="none" stroke="#1267A5" stroke-width="3" stroke-linecap="round"/><rect x="33" y="38" width="18" height="15" rx="2" fill="#1683D8" stroke="#0C5F9E" stroke-width="1"/><circle cx="42" cy="45" r="1.5" fill="#FFFFFF"/><path d="M42 46.5v2" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round"/></svg>`,
    shortcut: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.8 14.2 7.7 16.3a3.1 3.1 0 0 1-4.4-4.4l4-4a3.1 3.1 0 0 1 4.4 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="m14.2 9.8 2.1-2.1a3.1 3.1 0 0 1 4.4 4.4l-4 4a3.1 3.1 0 0 1-4.4 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="m8.8 15.2 6.4-6.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
    drive: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.2h16a1.6 1.6 0 0 1 1.6 1.6v10.4a1.6 1.6 0 0 1-1.6 1.6H4a1.6 1.6 0 0 1-1.6-1.6V6.8A1.6 1.6 0 0 1 4 5.2Z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M2.8 13.3h18.4M6.2 16.4h.1m3.3 0h.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    home: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>`,
    back: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m0 0 7-7m-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    up: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 14 7-7 7 7M12 7v13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    refresh: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.8-4L3.5 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.5 4.5V9H8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 13a8 8 0 0 0 14.8 4l1.7-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.5 19.5V15H16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`, 
    plus: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    trash: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 4v6m4-6v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    copy: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 8V5a1.5 1.5 0 0 0-1.5-1.5h-9A1.5 1.5 0 0 0 4 5v11.5A1.5 1.5 0 0 0 5.5 18H8" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`,
    cut: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="6" cy="18" r="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m8 8 12 12M8 16 20 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    paste: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5H6a2 2 0 0 0-2 2v13h16V7a2 2 0 0 0-2-2h-2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="8" y="3" width="8" height="4" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`,
    info: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 10.5v6M12 7.3v.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    pencil: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.8-.8 4 4-.8L19.6 7.6a2.1 2.1 0 0 0-3-3L4 16.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m14.9 6.3 2.9 2.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
    file: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M14 3.5v4h4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`,
    upload: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 15v4a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    sidebar: () => `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M9 4.5v15" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m15 9 2.5 3-2.5 3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  };
  const icon = (kind, className = 'file-explorer-icon') => {
    const node = make('span', className);
    node.dataset.icon = icons[kind] ? kind : 'document';
    node.innerHTML = (icons[kind] || icons.document)();
    return node;
  };
  const button = (label, glyph, action, options = {}) => {
    const node = make('button', `fe-command${options.danger ? ' is-danger' : ''}${options.primary ? ' is-primary' : ''}`);
    node.type = 'button'; node.title = label; node.setAttribute('aria-label', label);
    if (glyph) node.append(icon(glyph, 'fe-command-icon'));
    node.append(make('span', 'fe-command-label', label));
    if (options.disabled) node.disabled = true;
    if (action) node.addEventListener('click', action);
    return node;
  };

  const dispatchReady = () => window.dispatchEvent(new CustomEvent('munitos:file-explorer-api-ready'));
  const requestPicker = (kind, options = {}) => {
    if (!['folder', 'file'].includes(kind)) return Promise.reject(new TypeError('FILE_EXPLORER_PICKER_KIND_INVALID'));
    const settings = options && typeof options === 'object' ? options : {};
    const manager = globalThis.MUNITOSApplicationsAPI;
    if (typeof manager?.popup?.open === 'function') {
      return manager.popup.open({
        appId: APP_ID,
        ownerWindowId: String(settings.ownerWindowId || settings.parentWindowId || '').trim() || undefined,
        titleSuffix: String(settings.title || (kind === 'folder' ? 'Select folder' : 'Select file')),
        mode: settings.mode === 'mandatory' || settings.mode === 'modal' ? 'mandatory' : 'optional',
        kind: 'content',
        width: 900,
        height: 610,
        render: async ({ root, close }) => {
          const request = { kind, options: settings, popupClose: close };
          return await mount({ root, initialPicker: request });
        }
      });
    }
    return new Promise((resolve, reject) => {
      const request = { kind, options: settings, resolve, reject };
      if (activeController) activeController.openPicker(request);
      else {
        pendingPickers.push(request);
        if (!manager?.launch) {
          pendingPickers.splice(pendingPickers.indexOf(request), 1);
          reject(new Error('MUNITOS_APP_MANAGER_UNAVAILABLE'));
          return;
        }
        if (!manager.launch(APP_ID)) {
          pendingPickers.splice(pendingPickers.indexOf(request), 1);
          reject(new Error('FILE_EXPLORER_LAUNCH_FAILED'));
        }
      }
    });
  };
  const explorerAPI = Object.freeze({
    selectFolder: options => requestPicker('folder', options),
    selectFile: options => requestPicker('file', options)
  });
  try { Object.defineProperty(globalThis, 'MUNITOSFileExplorerAPI', { value: explorerAPI, writable: false, configurable: true, enumerable: true }); }
  catch { globalThis.MUNITOSFileExplorerAPI = explorerAPI; }
  dispatchReady();

  const mount = async ({ root, initialPicker = null }) => {
    if (!(root instanceof Element)) throw new TypeError('FILE_EXPLORER_ROOT_INVALID');
    const lifecycle = core.lifecycle?.status?.();
    if (lifecycle?.state !== 'ready') await core.lifecycle?.boot?.();
    const session = core.session?.current?.();
    if (!session?.authenticated) throw new Error('AUTHENTICATION_REQUIRED');

    root.replaceChildren();
    const screen = make('section', 'file-explorer-screen');
    const toolbar = make('div', 'fe-toolbar');
    const locationBar = make('div', 'fe-locationbar');
    const pathInput = make('input', 'fe-path'); pathInput.type = 'text'; pathInput.value = '/'; pathInput.setAttribute('aria-label', 'Folder path');
    const goButton = make('button', 'fe-go', 'Go'); goButton.type = 'button';
    locationBar.append(pathInput, goButton);
    const workspace = make('div', 'fe-workspace');
    const sidebar = make('aside', 'fe-sidebar');
    const main = make('main', 'fe-main');
    const list = make('div', 'fe-grid'); list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Files and folders');
    const empty = make('div', 'fe-empty', 'This folder is empty.');
    main.append(list, empty);
    workspace.append(sidebar, main);
    const pickerBar = make('footer', 'fe-pickerbar');
    const footer = make('footer', 'fe-statusbar');
    const status = make('span', 'fe-status', 'Ready');
    const selection = make('span', 'fe-selection', 'No selection');
    const ownerWindowId = String(root.closest('.app-window')?.dataset.windowId || APP_ID);
    footer.append(status, selection);
    screen.append(toolbar, locationBar, workspace, pickerBar, footer);
    root.append(screen);

    let currentPath = '/';
    let selectedPath = null;
    let clipboard = null;
    let pickerRequest = null;
    let entries = [];
    let destroyed = false;
    let lastItemClick = { path: null, at: 0 };

    const friendlyError = error => {
      const message = String(error?.message || error || 'An unexpected file operation error occurred.');
      const rules = [
        [/DIRECTORY_NOT_FOUND|ENOENT|FILE_NOT_FOUND/i, 'This location or file is no longer available. It may have been moved or deleted.'],
        [/FS_ACCESS_DENIED|EACCES|EPERM/i, 'Windows cannot access this item. Check that the location is available.'],
        [/EXISTS|ALREADY_EXISTS|EEXIST|NAME_COLLISION/i, 'An item with the same name already exists.'],
        [/NOT_A_DIRECTORY|ENOTDIR/i, 'The selected location is not a folder.'],
        [/DIRECTORY_NOT_EMPTY|ENOTEMPTY/i, 'This folder is not empty. Remove its contents first.'],
        [/INVALID_PATH|PATH_INVALID/i, 'The folder path is not valid.'],
        [/SOURCE_AND_DESTINATION_ARE_IDENTICAL/i, 'The source and destination are the same location.'],
        [/CANNOT_MOVE_DIRECTORY_INTO_ITSELF/i, 'A folder cannot be moved into itself or one of its subfolders.']
      ];
      return rules.find(([pattern]) => pattern.test(message))?.[1] || message;
    };
    const setStatus = (message, error = false) => {
      status.textContent = error ? friendlyError(message) : String(message || 'Ready');
      status.dataset.state = error ? 'error' : 'ready';
    };
    const stat = path => fs.stat(normalizePath(path), { follow: true }) || fs.stat(normalizePath(path));
    const isDirectoryEntry = item => item?.kind === 'dir' || item?.kind === 'symlink' && stat(item.path || joinPath(currentPath, item.name))?.kind === 'dir';
    const ensureDirectory = path => {
      const record = stat(path);
      if (!record || record.kind !== 'dir') throw new Error(`DIRECTORY_NOT_FOUND:${path}`);
      return record;
    };
    const nameOf = path => normalizePath(path).split('/').filter(Boolean).at(-1) || '/';
    const selectionRecord = () => selectedPath ? stat(selectedPath) : null;
    const pathIsAvailable = path => { try { return fs.exists(path) === true; } catch { return false; } };
    const can = (record, operation) => Boolean(record?.permissions?.[operation]);
    const toolbarButtons = {};
    let history = [currentPath];
    let historyIndex = 0;
    const updatePickerBar = () => {
      if (!pickerRequest) { pickerBar.hidden = true; pickerBar.replaceChildren(); return; }
      const record = selectionRecord();
      const valid = pickerRequest.kind === 'folder' ? record?.kind === 'dir' : record?.kind === 'file';
      pickerBar.hidden = !valid;
      pickerBar.replaceChildren();
      if (!valid) return;
      const selectedLabel = make('span', 'fe-picker-selection', `${pickerRequest.kind === 'folder' ? 'Folder' : 'File'}: ${nameOf(selectedPath)}`);
      const choose = make('button', 'fe-picker-button is-primary', pickerRequest.kind === 'folder' ? 'Select Folder' : 'Open');
      choose.type = 'button';
      choose.addEventListener('click', finishPicker);
      pickerBar.append(selectedLabel, choose);
    };
    const syncItemSelection = () => {
      for (const card of list.querySelectorAll('.fe-item')) {
        const selected = card.dataset.path === selectedPath;
        card.classList.toggle('is-selected', selected);
        card.setAttribute('aria-selected', String(selected));
      }
    };
    const clearSelection = () => {
      selectedPath = null;
      lastItemClick = { path: null, at: 0 };
      selection.textContent = 'No selection';
      syncItemSelection();
      updateToolbar();
      updatePickerBar();
    };
    const validateClipboard = () => {
      if (clipboard && !pathIsAvailable(clipboard.path)) { clipboard = null; setStatus('The copied item is no longer available. Clipboard cleared.'); }
    };
    const onFilesystemChange = event => {
      const paths = Array.isArray(event?.detail?.paths) ? event.detail.paths : [];
      const clipboardPath = clipboard?.path;
      const clipboardAffected = clipboardPath && paths.some(path => {
        const changed = normalizePath(path);
        return changed === clipboardPath || clipboardPath.startsWith(`${changed === '/' ? '' : changed}/`);
      });
      if (clipboardAffected) {
        validateClipboard();
        updateToolbar();
      }
      if (!pathIsAvailable(currentPath)) void refresh().catch(() => {});
    };
    globalThis.addEventListener?.('munitos:filesystem-change', onFilesystemChange);

    const goBack = async () => {
      if (historyIndex <= 0) return;
      historyIndex -= 1;
      await navigate(history[historyIndex], { recordHistory: false });
    };
    const setQuickAccessVisible = visible => {
      const isVisible = Boolean(visible);
      screen.dataset.quickAccess = isVisible ? 'visible' : 'hidden';
      const toggle = toolbarButtons.quickAccess;
      if (toggle) {
        const label = isVisible ? 'Hide Quick access' : 'Show Quick access';
        toggle.title = label;
        toggle.setAttribute('aria-label', label);
        toggle.setAttribute('aria-pressed', String(!isVisible));
        const text = toggle.querySelector('.fe-command-label');
        if (text) text.textContent = label;
      }
    };
    const toggleQuickAccess = () => setQuickAccessVisible(screen.dataset.quickAccess === 'hidden');
    screen.dataset.quickAccess = 'visible';
    const bindToolbar = () => {
      const add = (key, label, glyph, action, options = {}) => {
        toolbarButtons[key] = button(label, glyph, action, options);
        toolbarButtons[key].dataset.feAction = key;
        toolbar.append(toolbarButtons[key]);
      };
      add('quickAccess', 'Hide Quick access', 'sidebar', toggleQuickAccess);
      toolbarButtons.quickAccess.setAttribute('aria-pressed', 'false');
      add('back', 'Back', 'back', goBack);
      add('up', 'Up', 'up', () => navigate(parentPath(currentPath)));
      add('refresh', 'Refresh', 'refresh', () => refresh());
      add('upload', 'Upload files', 'upload', () => uploadFiles());
      add('new', 'New', 'plus', openNewMenu);
      add('rename', 'Rename', 'pencil', () => showNameDialog('rename'));
      add('delete', 'Delete', 'trash', () => deleteSelected(), { danger: true });
      add('copy', 'Copy', 'copy', () => copyOrCut('copy'));
      add('cut', 'Cut', 'cut', () => copyOrCut('cut'));
      add('paste', 'Paste', 'paste', () => pasteClipboard());
      add('openWith', 'Open with', 'document', () => { if (selectedPath) void openWithSelected(selectedPath); }, { small: true });
      add('info', 'Properties', 'info', () => showInfo(), { small: true });
    };
    const updateToolbar = () => {
      const record = selectionRecord();
      toolbarButtons.delete.disabled = !record || !can(record, 'delete');
      toolbarButtons.rename.disabled = !record || !can(record, 'rename');
      toolbarButtons.copy.disabled = !record || !can(record, 'copy');
      toolbarButtons.cut.disabled = !record || !can(record, 'move');
      validateClipboard();
      toolbarButtons.paste.disabled = !clipboard;
      toolbarButtons.info.disabled = !record;
      toolbarButtons.openWith.disabled = !record || record.kind !== 'file';
      toolbarButtons.up.disabled = currentPath === '/';
      toolbarButtons.back.disabled = historyIndex <= 0;
      toolbarButtons.paste.classList.toggle('has-clipboard', Boolean(clipboard));
      for (const key of ['upload', 'new', 'rename', 'delete', 'copy', 'cut', 'paste', 'openWith', 'info']) {
        toolbarButtons[key].hidden = Boolean(pickerRequest);
      }
      updatePickerBar();
    };

    const EXPLORER_CONFIG_KEY = 'munitos.fileexplorer.preferences.v1';
    const LEGACY_RECENT_FOLDERS_KEY = 'munitos.fileexplorer.recent-folders.v1';
    const MAX_RECENT_FOLDERS = 5;
    const readExplorerConfig = () => {
      try {
        const value = JSON.parse(globalThis.localStorage?.getItem(EXPLORER_CONFIG_KEY) || '{}');
        return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
      } catch { return {}; }
    };
    const writeExplorerConfig = updates => {
      const current = readExplorerConfig();
      const next = { ...current, schemaVersion: 1, ...updates };
      try { globalThis.localStorage?.setItem(EXPLORER_CONFIG_KEY, JSON.stringify(next)); } catch (error) { throw new Error(`FILE_EXPLORER_SETTINGS_SAVE_FAILED:${String(error?.message || error)}`); }
      return next;
    };
    const saveDefaultApplication = (extension, applicationId) => {
      const normalizedExtension = String(extension || '').replace(/^\./, '').toLowerCase();
      if (!/^[a-z0-9][a-z0-9+-]{0,15}$/.test(normalizedExtension)) throw new Error('FILE_ASSOCIATION_EXTENSION_INVALID');
      if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(String(applicationId || ''))) throw new Error('FILE_ASSOCIATION_APPLICATION_INVALID');
      const config = readExplorerConfig();
      const defaultApplications = { ...(config.defaultApplications && typeof config.defaultApplications === 'object' ? config.defaultApplications : {}), [normalizedExtension]: String(applicationId) };
      writeExplorerConfig({ defaultApplications, recentFolders: Array.isArray(config.recentFolders) ? config.recentFolders : recentFolders, quickAccess: Array.isArray(config.quickAccess) ? config.quickAccess : [] });
    };
    const userFolderItem = { label: 'User files', path: HOME, glyph: 'home' };
    const quickAccessItems = [
      { label: 'Programs', path: '/Program Files', glyph: 'programs' },
      { label: 'Packages', path: '/Program Files (x86)', glyph: 'package' },
      { label: 'This PC', path: '/mnt', glyph: 'computer' },
      { label: 'Local Disk (C:)', path: '/', glyph: 'drive' }
    ];
    const isQuickAccessDirectory = path => {
      try { return stat(path)?.kind === 'dir'; } catch { return false; }
    };
    const readRecentFolders = () => {
      const config = readExplorerConfig();
      let saved = Array.isArray(config.recentFolders) ? config.recentFolders : null;
      try {
        const legacyRaw = globalThis.localStorage?.getItem(LEGACY_RECENT_FOLDERS_KEY);
        if (legacyRaw && (!Array.isArray(saved) || saved.length === 0)) {
          const legacy = JSON.parse(legacyRaw);
          if (Array.isArray(legacy)) {
            saved = legacy;
            writeExplorerConfig({ recentFolders: legacy, quickAccess: Array.isArray(config.quickAccess) ? config.quickAccess : [], defaultApplications: config.defaultApplications && typeof config.defaultApplications === 'object' ? config.defaultApplications : {} });
            globalThis.localStorage?.removeItem(LEGACY_RECENT_FOLDERS_KEY);
          }
        }
      } catch { if (!Array.isArray(saved)) saved = []; }
      if (!Array.isArray(saved)) saved = [];
      const seen = new Set();
      return (Array.isArray(saved) ? saved : [])
        .filter(path => typeof path === 'string')
        .map(normalizePath)
        .filter(path => isQuickAccessDirectory(path))
        .filter(path => !seen.has(path) && seen.add(path))
        .slice(0, MAX_RECENT_FOLDERS);
    };
    let recentFolders = readRecentFolders();
    const persistRecentFolders = () => {
      try {
        const config = readExplorerConfig();
        writeExplorerConfig({ recentFolders, quickAccess: Array.isArray(config.quickAccess) ? config.quickAccess : [], defaultApplications: config.defaultApplications && typeof config.defaultApplications === 'object' ? config.defaultApplications : {} });
      } catch (error) { setStatus(error?.message || error, true); }
    };
    const recordRecentFolder = path => {
      const target = normalizePath(path);
      if (!isQuickAccessDirectory(target)) return;
      recentFolders = [target, ...recentFolders.filter(item => item !== target)]
        .filter(isQuickAccessDirectory)
        .slice(0, MAX_RECENT_FOLDERS);
      persistRecentFolders();
    };
    const openSidebarFolder = async (item, isRecent = false) => {
      if (!isQuickAccessDirectory(item.path)) {
        if (isRecent) {
          recentFolders = recentFolders.filter(path => path !== item.path);
          persistRecentFolders();
          renderSidebar();
        }
        setStatus(`“${item.label}” is no longer available.`, true);
        return;
      }
      await navigate(item.path);
    };
    const renderSidebar = () => {
      sidebar.replaceChildren();
      sidebar.append(make('div', 'fe-nav-caption', 'Quick access'));
      const appendItems = (items, { recent = false } = {}) => {
        for (const item of items) {
          const path = normalizePath(item.path);
          const isActive = path === currentPath;
          const nav = make('button', `fe-nav-item${recent ? ' fe-recent-item' : ''}${isActive ? ' is-active' : ''}`);
          nav.type = 'button';
          nav.dataset.path = path;
          nav.dataset.navGroup = recent ? 'recent' : item.path === HOME ? 'personal' : 'root';
          nav.title = path;
          nav.setAttribute('aria-current', isActive ? 'page' : 'false');
          nav.append(icon(item.glyph || 'folder', 'fe-nav-icon'), make('span', '', item.label));
          nav.addEventListener('click', () => { void openSidebarFolder(item, recent); });
          sidebar.append(nav);
        }
      };
      appendItems([userFolderItem, ...quickAccessItems.filter(item => isQuickAccessDirectory(item.path))]);
      const recent = recentFolders.filter(isQuickAccessDirectory).slice(0, MAX_RECENT_FOLDERS).map(path => ({
        label: path === '/' ? 'Root' : nameOf(path), path, glyph: path === HOME ? 'home' : 'folder'
      }));
      sidebar.append(make('div', 'fe-nav-caption fe-recent-caption', 'Recent folders'));
      if (recent.length) appendItems(recent, { recent: true });
      else sidebar.append(make('div', 'fe-nav-empty', 'Folders you visit will appear here.'));
    };

    const releaseFileIconImage = image => {
      const key = image?.dataset?.iconCacheKey;
      if (!key) return false;
      const entry = fileIconCache.get(key);
      if (entry) {
        entry.references = Math.max(0, entry.references - 1);
        entry.lastUsed = ++fileIconCacheClock;
      }
      delete image.dataset.iconCacheKey;
      delete image.dataset.objectUrl;
      trimFileIconCache();
      return true;
    };
    const releaseRenderedFileIcons = () => {
      for (const image of list.querySelectorAll('img.fe-item-custom-icon')) releaseFileIconImage(image);
    };
    const renderItems = () => {
      releaseRenderedFileIcons();
      list.replaceChildren();
      const sorted = [...entries].sort((a, b) => (isDirectoryEntry(a) ? 0 : 1) - (isDirectoryEntry(b) ? 0 : 1) || String(a.name).localeCompare(String(b.name), undefined, { numeric: true, sensitivity: 'base' }));
      empty.hidden = sorted.length > 0;
      for (const item of sorted) {
        const path = normalizePath(item.path || joinPath(currentPath, item.name));
        const isFolder = isDirectoryEntry(item);
        const ext = String(item.name).split('.').pop().toLowerCase();
        const fileMetadata = stat(path);
        const isImmutable = !isFolder && fileMetadata?.immutable === true;
        const isDotFile = String(item.name || '').startsWith('.');
        const glyph = isFolder ? 'folder' : isImmutable ? 'lockedDocument' : ext === 'lnk' ? 'shortcut' : ['txt','md','log','json','ini','cfg'].includes(ext) ? 'text' : 'document';
        const card = make('button', `fe-item${selectedPath === path ? ' is-selected' : ''}`);
        if (isDotFile) card.dataset.hiddenFile = 'true';
        if (isImmutable) { card.dataset.immutable = 'true'; card.title = `${item.name} — immutable system file`; }
        card.type = 'button'; card.dataset.path = path; card.setAttribute('role', 'option'); card.setAttribute('aria-selected', selectedPath === path ? 'true' : 'false');
        const itemIcon = icon(glyph);
        card.append(itemIcon);
        if (!isFolder && ext === 'desktop') {
          try {
            const descriptor = readApplicationIdFromFile(path, ext);
            void applyFileIcon(itemIcon, descriptor.icon);
            itemIcon.dataset.applicationId = descriptor.applicationId;
          } catch { itemIcon.dataset.invalidLauncher = 'true'; }
        }
        card.append(make('span', 'fe-item-name', item.name));
        card.title = isImmutable ? `${item.name} — immutable system file` : item.name;
        card.addEventListener('click', event => {
          event.preventDefault();
          const now = globalThis.performance?.now?.() ?? Date.now();
          const isSecondClick = lastItemClick.path === path && now - lastItemClick.at <= 450;
          selectedPath = path;
          selection.textContent = item.name;
          syncItemSelection();
          updateToolbar();
          lastItemClick = isSecondClick ? { path: null, at: 0 } : { path, at: now };
          if (!isSecondClick) return;
          if (isFolder && pickerRequest?.kind !== 'file') void navigate(path);
          else if (!isFolder && pickerRequest?.kind === 'file') finishPicker();
          else if (!pickerRequest && !isFolder) void openAssociatedFile(path);
        });
        card.addEventListener('dblclick', event => { event.preventDefault(); });
        card.addEventListener('keydown', event => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          if (isFolder) void navigate(path);
          else if (pickerRequest?.kind === 'file') finishPicker();
          else if (!pickerRequest) void openAssociatedFile(path);
        });
        list.append(card);
      }
    };
    main.addEventListener('click', event => {
      if (!event.target.closest('.fe-item')) clearSelection();
    });
    root.addEventListener('pointerdown', event => {
      if (!event.target.closest('.fe-item')) lastItemClick = { path: null, at: 0 };
    });
    root.addEventListener('click', event => {
      if (!event.target.closest('.fe-item')) lastItemClick = { path: null, at: 0 };
    });

    const refresh = async (allowRecovery = true) => {
      try {
        const record = ensureDirectory(currentPath);
        entries = fs.list(currentPath);
        renderItems(); renderSidebar();
        pathInput.value = currentPath;
        setStatus(`${entries.length} item${entries.length === 1 ? '' : 's'}`);
        if (selectedPath && !stat(selectedPath)) clearSelection();
        validateClipboard();
        updateToolbar();
        return record;
      } catch (error) {
        if (allowRecovery && !pathIsAvailable(currentPath)) {
          const parent = parentPath(currentPath);
          const fallback = stat(parent)?.kind === 'dir' ? parent : '/';
          if (fallback !== currentPath && stat(fallback)?.kind === 'dir') {
            currentPath = fallback;
            selectedPath = null;
            history = history.slice(0, historyIndex + 1);
            history.push(fallback);
            historyIndex = history.length - 1;
            pathInput.value = currentPath;
            setStatus('The current folder is no longer available. Showing its parent folder.');
            return await refresh(false);
          }
        }
        entries = []; renderItems();
        setStatus(error, true);
        throw error;
      }
    };
    const navigate = async (path, options = {}) => {
      const target = normalizePath(path);
      try {
        ensureDirectory(target);
        if (target !== currentPath && options.recordHistory !== false) {
          history = history.slice(0, historyIndex + 1);
          history.push(target);
          historyIndex = history.length - 1;
        }
        currentPath = target;
        recordRecentFolder(target);
        clearSelection();
        await refresh();
      } catch (error) { setStatus(error?.message || error, true); }
    };
    const go = () => navigate(pathInput.value);
    goButton.addEventListener('click', go);
    pathInput.addEventListener('keydown', event => { if (event.key === 'Enter') go(); });

    const popupApi = () => globalThis.MUNITOSApplicationsAPI?.popup;
    const showNameDialog = async (initialMode = 'new-file') => {
      if (pickerRequest) return false;
      const mode = ['new-file', 'new-folder', 'rename'].includes(initialMode) ? initialMode : 'new-file';
      if (mode === 'rename' && !selectedPath) return false;
      const originalPath = mode === 'rename' ? selectedPath : null;
      const originalName = originalPath ? nameOf(originalPath) : '';
      const title = mode === 'rename' ? 'Rename' : mode === 'new-folder' ? 'New folder' : 'New file';
      const validateName = rawName => {
        const reason = validName(rawName, currentPath);
        if (reason) return reason;
        const target = joinPath(parentPath(originalPath || currentPath), rawName);
        if (mode === 'rename' && target === normalizePath(originalPath)) return 'The name is unchanged.';
        if (fs.exists(target)) return 'An item with that name already exists.';
        return false;
      };
      const result = await popupApi()?.prompt?.({
        appId: APP_ID, parentAppId: APP_ID, parentWindowId: ownerWindowId, titleSuffix: title, mode: 'mandatory',
        message: mode === 'rename' ? `Rename ${originalName}.` : `Create ${mode === 'new-folder' ? 'a folder' : 'a file'} in ${currentPath}.`,
        input: { label: mode === 'rename' ? 'New name' : mode === 'new-folder' ? 'Folder name' : 'File name', value: originalName, maxLength: 255 },
        cancelLabel: 'Cancel', submitLabel: mode === 'rename' ? 'Rename' : 'Create', validate: validateName
      });
      if (!result?.confirmed) return false;
      try {
        const name = String(result.value ?? '').normalize('NFC');
        if (mode === 'rename') {
          if (!selectedPath || !selectionRecord()) throw new Error('SELECT_AN_ITEM_TO_RENAME');
          fs.rename(originalPath, name);
          selectedPath = joinPath(parentPath(originalPath), name);
        } else {
          const target = joinPath(currentPath, name);
          if (fs.exists(target)) throw new Error('An item with that name already exists.');
          if (mode === 'new-folder') fs.createDirectory(target);
          else fs.createFile(target, '');
          selectedPath = target;
        }
        await refresh();
        setStatus(mode === 'rename' ? 'Item renamed.' : mode === 'new-folder' ? 'Folder created.' : 'File created.');
        return true;
      } catch (error) {
        setStatus(error?.message || error, true);
        return false;
      }
    };

    const openNewMenu = async () => {
      const result = await popupApi()?.choice?.({
        appId: APP_ID, parentAppId: APP_ID, parentWindowId: ownerWindowId, titleSuffix: 'New item', mode: 'mandatory',
        message: 'Choose what you want to create.',
        buttons: [
          { label: 'New file', value: 'file', primary: true },
          { label: 'New folder', value: 'folder' },
          { label: 'Cancel', value: null }
        ]
      });
      if (result === 'file') await showNameDialog('new-file');
      else if (result === 'folder') await showNameDialog('new-folder');
    };

    const showConfirm = async (title, description, confirmLabel = 'Continue', danger = false) => {
      return await popupApi()?.confirm?.({
        appId: APP_ID, parentAppId: APP_ID, parentWindowId: ownerWindowId, titleSuffix: title, mode: 'mandatory',
        message: description, confirmLabel, cancelLabel: 'Cancel', danger
      }) ? 'confirm' : 'cancel';
    };
    const deleteSelected = async () => {
      const record = selectionRecord();
      if (!record || !can(record, 'delete')) return;
      const approved = await showConfirm('Delete this item?', `${nameOf(selectedPath)} will be permanently removed from the virtual filesystem.`, 'Delete', true);
      if (approved !== 'confirm') return;
      try { fs.remove(selectedPath, { recursive: true }); clearSelection(); await refresh(); setStatus('Item deleted.'); }
      catch (error) { setStatus(error?.message || error, true); }
    };
    const copyOrCut = mode => {
      const record = selectionRecord();
      if (!record || (mode === 'copy' ? !can(record, 'copy') : !can(record, 'move'))) return;
      clipboard = { mode, path: selectedPath, name: nameOf(selectedPath), kind: record.kind };
      setStatus(`${mode === 'copy' ? 'Copied' : 'Cut'}: ${clipboard.name}`); updateToolbar();
    };
    const pasteClipboard = async () => {
      if (!clipboard) return;
      if (!pathIsAvailable(clipboard.path)) { clipboard = null; updateToolbar(); setStatus('The copied item was deleted or moved. Clipboard cleared.', true); return; }
      try {
        const destination = joinPath(currentPath, clipboard.name);
        if (destination === clipboard.path) throw new Error('SOURCE_AND_DESTINATION_ARE_IDENTICAL');
        let finalPath = destination;
        if (fs.exists(finalPath)) {
          const base = clipboard.name;
          const dot = base.lastIndexOf('.');
          const stem = clipboard.kind === 'file' && dot > 0 ? base.slice(0, dot) : base;
          const ext = clipboard.kind === 'file' && dot > 0 ? base.slice(dot) : '';
          let counter = 2;
          while (fs.exists(finalPath)) { finalPath = joinPath(currentPath, `${stem} (${counter++})${ext}`); if (counter > 999) throw new Error('TOO_MANY_NAME_COLLISIONS'); }
        }
        if (clipboard.mode === 'cut') fs.move(clipboard.path, finalPath);
        else fs.copy(clipboard.path, finalPath);
        if (clipboard.mode === 'cut') clipboard = null;
        await refresh(); setStatus('Paste completed.'); updateToolbar();
      } catch (error) { setStatus(error?.message || error, true); }
    };
    const uploadFiles = async () => {
      if (pickerRequest) return false;
      const result = await popupApi()?.upload?.({
        appId: APP_ID, parentAppId: APP_ID, parentWindowId: ownerWindowId,
        titleSuffix: 'Upload files', mode: 'optional',
        message: `Choose files to add to ${currentPath}.`,
        accept: '', multiple: true, maxBytes: 50 * 1024 * 1024,
        uploadLabel: 'Select files (up to 50 MB each)', submitLabel: 'Upload'
      });
      if (!result?.confirmed || !Array.isArray(result.files)) return false;
      let uploaded = 0;
      for (const file of result.files) {
        try {
          const nameError = validName(file.name, currentPath);
          if (nameError) { setStatus(`${file.name}: ${nameError}`, true); continue; }
          const target = joinPath(currentPath, file.name);
          const bytes = new Uint8Array(await file.arrayBuffer());
          if (fs.exists(target)) {
            const replace = await popupApi()?.confirm?.({
              appId: APP_ID, parentAppId: APP_ID, parentWindowId: ownerWindowId,
              titleSuffix: 'Replace existing file?', mode: 'mandatory',
              message: `${file.name} already exists in this folder. Replace it?`,
              confirmLabel: 'Replace', cancelLabel: 'Skip', danger: true
            });
            if (!replace) continue;
            fs.write(target, bytes);
          } else fs.createFile(target, bytes);
          uploaded++;
        } catch (error) { setStatus(`${file.name}: ${friendlyError(error)}`, true); }
      }
      await refresh();
      setStatus(uploaded ? `${uploaded} file${uploaded === 1 ? '' : 's'} uploaded.` : 'No files uploaded.');
      return uploaded > 0;
    };

    const recursiveSize = path => {
      const record = stat(path);
      if (!record) return 0;
      if (record.kind !== 'dir') return Number(record.size) || 0;
      let total = 0;
      for (const child of fs.list(path)) total += recursiveSize(child.path || joinPath(path, child.name));
      return total;
    };
    const showInfo = () => {
      if (!selectedPath) return;
      const record = stat(selectedPath);
      if (!record) return;
      const kind = record.kind === 'dir' ? 'Folder' : 'File';
      const size = record.kind === 'dir' ? recursiveSize(selectedPath) : Number(record.size) || 0;
      const details = [
        ['Name', record.name], ['Type', kind], ['Path', selectedPath], ['Size', formatBytes(size)],
        ['Modified', formatDate(record.modifiedAt)], ['Created', formatDate(record.createdAt)],
        ['Owner', `${record.uid ?? '—'}:${record.gid ?? '—'}`], ['Mode', `${Number(record.mode || 0).toString(8)} (${record.modeString || ''})`]
      ];
      void popupApi()?.open?.({
        appId: APP_ID, parentAppId: APP_ID, parentWindowId: ownerWindowId, titleSuffix: 'Properties', mode: 'mandatory', kind: 'content', width: 550, height: 420,
        render: ({ root: popupRoot, close }) => {
          const panel = make('section', 'fe-popup-content');
          const heading = make('h2', 'fe-popup-heading', 'Item information');
          const dl = make('dl', 'fe-info-grid');
          for (const [label, value] of details) {
            const row = make('div', 'fe-info-row');
            row.append(make('dt', '', label), make('dd', '', value));
            dl.append(row);
          }
          const actions = make('div', 'fe-dialog-actions');
          const closeButton = make('button', 'fe-dialog-button is-primary', 'Close'); closeButton.type = 'button'; closeButton.addEventListener('click', () => close(true));
          actions.append(closeButton); panel.append(heading, dl, actions); popupRoot.replaceChildren(panel);
          queueMicrotask(() => closeButton.focus());
        }
      });
    };

    bindToolbar();

    const waitForGlobal = async (name, readyEvent, timeout = 8000) => {
      if (globalThis[name]) return globalThis[name];
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => { window.removeEventListener(readyEvent, onReady); reject(new Error(`${name}_NOT_READY`)); }, timeout);
        const onReady = () => { clearTimeout(timer); window.removeEventListener(readyEvent, onReady); resolve(); };
        window.addEventListener(readyEvent, onReady, { once: true });
      });
      return globalThis[name];
    };
    const openInNotepad = async path => {
      try {
        let notepad = globalThis.MUNITOSNotepadAPI;
        const manager = globalThis.MUNITOSApplicationsAPI;
        if (!notepad) {
          if (typeof manager?.prepare !== 'function') throw new Error('APPLICATION_PREPARE_API_UNAVAILABLE');
          const ready = waitForGlobal('MUNITOSNotepadAPI', 'munitos:notepad-api-ready');
          await manager.prepare('notepad');
          notepad = globalThis.MUNITOSNotepadAPI || await ready;
        }
        if (typeof notepad?.open !== 'function') throw new Error('NOTEPAD_API_UNAVAILABLE');
        await notepad.open(path);
      } catch (error) { setStatus(error?.message || error, true); }
    };
    const readApplicationIdFromFile = (path, extension) => {
      const content = bytesText(fs.readBytes(path));
      if (extension === 'exe') throw new Error('UNSUPPORTED_NATIVE_EXECUTABLE');
      const applicationId = content.match(/^ApplicationId=([a-z0-9][a-z0-9-]{0,47})\s*$/m)?.[1];
      const icon = content.match(/^Icon=(.+)$/m)?.[1]?.trim() || '';
      if (!applicationId) throw new Error('DESKTOP_ENTRY_APPLICATION_ID_MISSING');
      return { applicationId, icon };
    };
    const launchAssociatedApplication = async (path, extension) => {
      const descriptor = readApplicationIdFromFile(path, extension);
      const manager = globalThis.MUNITOSApplicationsAPI;
      if (typeof manager?.get !== 'function' || typeof manager?.launch !== 'function') throw new Error('APPLICATION_MANAGER_UNAVAILABLE');
      const application = manager.get(descriptor.applicationId);
      if (!application) throw new Error('APPLICATION_NOT_REGISTERED');
      if (typeof manager.isInstalled === 'function' && !manager.isInstalled(descriptor.applicationId)) throw new Error('APPLICATION_NOT_INSTALLED');
      const launched = manager.launch(descriptor.applicationId);
      if (!launched) throw new Error('APPLICATION_LAUNCH_FAILED');
      setStatus(`Opened ${application.name || descriptor.applicationId}`);
      return launched;
    };
    const readMunitosShortcut = path => {
      let value;
      try { value = JSON.parse(bytesText(fs.readBytes(path))); } catch { throw new Error('MUNITOS_SHORTCUT_INVALID'); }
      if (!value || value.format !== 'MUNITOS.LauncherShortcut' || Number(value.version) !== 1 || !['application', 'package'].includes(value.targetType)) throw new Error('MUNITOS_SHORTCUT_INVALID');
      return value;
    };
    const waitForTerminalInput = async command => {
      const started = Date.now();
      while (Date.now() - started < 8000) {
        const ui = globalThis.MUNITOSUIAPI;
        if (typeof ui?.stageInput === 'function' && ui.stageInput(command) === true) return true;
        await new Promise(resolve => setTimeout(resolve, 80));
      }
      return false;
    };
    const launchPackageShortcut = async path => {
      const shortcut = readMunitosShortcut(path);
      if (shortcut.targetType !== 'package' || !/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(String(shortcut.packageName || ''))) throw new Error('MUNITOS_PACKAGE_SHORTCUT_INVALID');
      const packageRecord = globalThis.MUNITOSKernelAPI?.packages?.get?.(shortcut.packageName);
      if (!packageRecord?.installed) throw new Error('PACKAGE_NOT_INSTALLED');
      const command = String(shortcut.command || packageRecord.command || shortcut.packageName).trim();
      if (!/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(command)) throw new Error('PACKAGE_COMMAND_INVALID');
      const manager = globalThis.MUNITOSApplicationsAPI;
      if (typeof manager?.popup?.confirm !== 'function' || typeof manager?.launch !== 'function') throw new Error('APPLICATION_POPUP_UNAVAILABLE');
      const result = await manager.popup.confirm({
        appId: APP_ID, parentAppId: APP_ID, parentWindowId: ownerWindowId,
        titleSuffix: 'Package shortcut', mode: 'mandatory',
        message: `This shortcut belongs to package ${shortcut.packageName}. Package commands must be used in Terminal. Open Terminal and prepare the command "${command}"?`,
        confirmLabel: 'Open Terminal', cancelLabel: 'Cancel',
        buttons: [{ label: 'Open Terminal', value: 'open' }, { label: 'Cancel', value: 'cancel' }]
      });
      if (result !== true && result !== 'open' && result?.value !== 'open' && result?.confirmed !== true) return false;
      const terminal = await manager.launch('terminal');
      if (!terminal) throw new Error('TERMINAL_LAUNCH_FAILED');
      const staged = await waitForTerminalInput(command);
      if (staged) setStatus(`Terminal opened. Command ${command} is ready; press Enter to run it.`);
      else setStatus('Terminal opened, but command staging is unavailable. The command was not executed.', true);
      return true;
    };
    const launchMunitosShortcut = async path => {
      const shortcut = readMunitosShortcut(path);
      if (shortcut.targetType === 'package') return launchPackageShortcut(path);
      const appId = String(shortcut.applicationId || '');
      const manager = globalThis.MUNITOSApplicationsAPI;
      if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(appId) || !manager?.isInstalled?.(appId)) throw new Error('APPLICATION_NOT_INSTALLED');
      const launched = manager.launch(appId);
      if (!launched) throw new Error('APPLICATION_LAUNCH_FAILED');
      setStatus(`Opened ${shortcut.name || appId}`);
      return launched;
    };
    const openAssociatedFile = async path => {
      const match = nameOf(path).match(/\.([^.]+)$/);
      const extension = String(match?.[1] || '').toLowerCase();
      try {
        if (extension === 'lnk') return await launchMunitosShortcut(path);
        if (extension === 'exe') throw new Error('UNSUPPORTED_NATIVE_EXECUTABLE');
        if (extension === 'desktop') return await launchAssociatedApplication(path, extension);
        const manager = globalThis.MUNITOSApplicationsAPI;
        const configuredApplicationId = String(readExplorerConfig().defaultApplications?.[extension] || '');
        if (configuredApplicationId && manager?.isInstalled?.(configuredApplicationId)) {
          const application = manager.get(configuredApplicationId);
          if (!application || (!application.fileAssociations?.includes('*') && !application.fileAssociations?.includes(extension))) throw new Error('FILE_ASSOCIATION_APPLICATION_UNAVAILABLE');
          const opened = await manager.openFile(configuredApplicationId, path);
          if (!opened) throw new Error('FILE_ASSOCIATION_OPEN_FAILED');
          setStatus(`Opened ${nameOf(path)} with ${application.name || configuredApplicationId}`);
          return opened;
        }
        return await openInNotepad(path);
      } catch (error) { setStatus(error?.message || error, true); }
    };
    const openWithSelected = async path => {
      const target = normalizePath(path);
      const record = stat(target);
      if (!record || record.kind !== 'file') { setStatus('Select a file first.', true); return false; }
      const manager = globalThis.MUNITOSApplicationsAPI;
      if (typeof manager?.list !== 'function' || typeof manager?.openFile !== 'function') { setStatus('Application manager is unavailable.', true); return false; }
      const extension = String(nameOf(target).match(/\.([^.]+)$/)?.[1] || '').toLowerCase();
      const applications = manager.list().filter(application => application?.id && manager.isInstalled?.(application.id)
        && (application.fileAssociations?.includes('*') || application.fileAssociations?.includes(extension)));
      if (!applications.length) { setStatus(`No installed application supports .${extension || 'unknown'} files.`, true); return false; }
      const result = await popupApi()?.choice?.({
        appId: APP_ID, parentAppId: APP_ID, parentWindowId: ownerWindowId, titleSuffix: 'Open with', mode: 'mandatory',
        message: `Choose an installed application to open ${nameOf(target)}.`,
        buttons: [
          ...applications.map(application => ({ label: application.name || application.id, value: application.id })),
          { label: 'Cancel', value: null }
        ]
      });
      const applicationId = String(result || '');
      if (!applicationId) return false;
      const application = applications.find(item => item.id === applicationId);
      if (!application || !manager.isInstalled(applicationId)) { setStatus('The selected application is not installed.', true); return false; }
      const launched = await manager.openFile(applicationId, target);
      if (!launched) { setStatus('The application could not open this file.', true); return false; }
      setStatus(`Opened ${nameOf(target)} with ${application.name || applicationId}`);
      if (extension) {
        const remember = await popupApi()?.confirm?.({
          appId: APP_ID, parentAppId: APP_ID, parentWindowId: ownerWindowId, titleSuffix: 'Default application', mode: 'mandatory',
          message: `Always use ${application.name || applicationId} for .${extension} files?`,
          confirmLabel: 'Set as default', cancelLabel: 'Not now'
        });
        if (remember) {
          try { saveDefaultApplication(extension, applicationId); setStatus(`${application.name || applicationId} is now the default for .${extension} files.`); }
          catch (error) { setStatus(error?.message || error, true); }
        }
      }
      return launched;
    };
    const applyFileIcon = async (iconNode, iconPath) => {
      if (!iconPath || typeof fs.readBytes !== 'function') return;
      try {
        const normalizedIconPath = normalizePath(iconPath);
        const metadata = typeof fs.stat === 'function' ? fs.stat(normalizedIconPath) : null;
        const size = Number(metadata?.size ?? 0);
        const modified = Number(metadata?.modifiedAt ?? metadata?.mtimeMs ?? metadata?.mtime ?? 0);
        let cacheKey = `${normalizedIconPath}\u0000${size}\u0000${modified}`;
        let cached = size > 0 ? fileIconCache.get(cacheKey) : null;
        let bytes = null;
        let type = /\.svg$/i.test(iconPath) ? 'image/svg+xml' : /\.png$/i.test(iconPath) ? 'image/png' : /\.jpe?g$/i.test(iconPath) ? 'image/jpeg' : /\.webp$/i.test(iconPath) ? 'image/webp' : /\.ico$/i.test(iconPath) ? 'image/x-icon' : 'application/octet-stream';
        if (!cached) {
          bytes = fs.readBytes(normalizedIconPath);
          if (!bytes?.byteLength) return;
          if (!size) cacheKey = `${normalizedIconPath}\u0000${bytes.byteLength}\u0000${modified}`;
          cached = fileIconCache.get(cacheKey);
          if (!cached) {
            const url = URL.createObjectURL(new Blob([bytes], { type }));
            cached = { url, references: 0, lastUsed: ++fileIconCacheClock };
            fileIconCache.set(cacheKey, cached);
          }
        }
        if (!cached?.url) return;
        const image = make('img', 'fe-item-custom-icon');
        image.alt = '';
        image.decoding = 'async';
        image.dataset.iconCacheKey = cacheKey;
        image.dataset.objectUrl = cached.url;
        const fallback = iconNode.firstElementChild?.cloneNode(true) || null;
        cached.references += 1;
        cached.lastUsed = ++fileIconCacheClock;
        image.addEventListener('error', () => {
          releaseFileIconImage(image);
          if (iconNode.contains(image)) {
            if (fallback) iconNode.replaceChildren(fallback);
            else iconNode.replaceChildren(icon('file').firstChild);
          }
        }, { once: true });
        image.src = cached.url;
        iconNode.replaceChildren(image);
        trimFileIconCache();
      } catch { }
    };

    const openPicker = request => {
      if (destroyed) { request.resolve?.(null); request.popupClose?.(null); return; }
      if (pickerRequest) { pickerRequest.resolve?.(null); pickerRequest.popupClose?.(null); }
      pickerRequest = request;
      currentPath = normalizePath(request.options.startPath || currentPath || '/');
      recordRecentFolder(currentPath);
      history = [currentPath]; historyIndex = 0;
      selectedPath = null;
      pickerBar.replaceChildren(); pickerBar.hidden = true;
      screen.dataset.pickerMode = request.kind;
      pathInput.value = currentPath;
      updateToolbar();
      void refresh().catch(() => {});
    };
    const finishPicker = () => {
      if (!pickerRequest) return;
      const request = pickerRequest;
      const selected = selectedPath ? stat(selectedPath) : null;
      const valid = request.kind === 'folder' ? selected?.kind === 'dir' : selected?.kind === 'file';
      if (!valid) { setStatus(request.kind === 'file' ? 'Select a file first.' : 'Select a folder first.'); return; }
      const result = selectedPath;
      pickerRequest = null;
      request.resolve?.(result);
      if (typeof request.popupClose === 'function') request.popupClose(result);
      else closePickerMode();
    };
    const closePickerMode = () => {
      delete screen.dataset.pickerMode;
      pickerBar.hidden = true;
      pickerBar.replaceChildren();
      updateToolbar();
      void refresh().catch(() => {});
    };

    const controller = {
      openPicker,
      navigate,
      destroy() {
        destroyed = true;
        globalThis.removeEventListener?.('munitos:filesystem-change', onFilesystemChange);
        releaseRenderedFileIcons();
        trimFileIconCache();
        if (pickerRequest) {
          const request = pickerRequest; pickerRequest = null;
          request.resolve?.(null);
          if (!request.popupClose) request.reject?.(new Error('FILE_EXPLORER_PICKER_CLOSED'));
        }
        for (const request of pendingPickers.splice(0)) request.resolve?.(null);
      }
    };
    activeController = controller;
    root.addEventListener('keydown', event => {
      if (event.key === 'Escape' && pickerRequest) {
        const pending = pickerRequest; pickerRequest = null;
        pending.resolve?.(null);
        if (typeof pending.popupClose === 'function') pending.popupClose(null);
        else closePickerMode();
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && !event.target.matches('input,textarea')) { event.preventDefault(); void deleteSelected(); }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c' && !event.target.matches('input,textarea')) { event.preventDefault(); copyOrCut('copy'); }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'x' && !event.target.matches('input,textarea')) { event.preventDefault(); copyOrCut('cut'); }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v' && !event.target.matches('input,textarea')) { event.preventDefault(); void pasteClipboard(); }
    });
    recordRecentFolder(currentPath);
    await refresh();
    const queued = pendingPickers.splice(0);
    for (const request of queued) openPicker(request);
    if (initialPicker) openPicker(initialPicker);

    return () => {
      controller.destroy();
      if (activeController === controller) activeController = null;
      root.replaceChildren();
    };
  };

  window.dispatchEvent(new CustomEvent('munitos-internal:application-module-ready', { detail: Object.freeze({ id: APP_ID, mount }) }));
})();
