(() => {
  'use strict';

  const APP_ID = 'notepad';
  let menuInstanceSequence = 0;
  const core = globalThis.MUNITOSCoreAPI;
  const fs = core?.filesystem;
  const HOME = String(core?.session?.current?.()?.environment?.HOME || '/home/munitos');
  if (!fs) throw new Error('NOTEPAD_CORE_API_UNAVAILABLE');

  const dispatchReady = () => window.dispatchEvent(new CustomEvent('munitos:notepad-api-ready'));
  const fileTitle = path => String(path || '').replace(/\\/g, '/').split('/').filter(Boolean).at(-1) || 'Untitled';
  const openDocumentPopup = (path = null) => {
    const manager = globalThis.MUNITOSApplicationsAPI;
    if (typeof manager?.popup?.open !== 'function') throw new Error('APPLICATION_POPUP_API_UNAVAILABLE');
    const target = path ? normalizePath(path) : null;
    const popupPromise = manager.popup.open({
      appId: APP_ID,
      titleSuffix: fileTitle(target), mode: 'optional', kind: 'content',
      dedupeKey: `notepad-document:${target || 'untitled'}`,
      width: 900, height: 620, minWidth: 420, minHeight: 280,
      render: ({ root, id }) => mount({ root, initialPath: target, windowId: id })
    });
    popupPromise.catch(error => console.error('Notepad document window failed:', error));
    return target || 'Untitled';
  };
  const notepadAPI = Object.freeze({
    open(path) {
      const target = String(path ?? '');
      if (!target.trim()) return Promise.reject(new TypeError('NOTEPAD_PATH_REQUIRED'));
      try { return Promise.resolve(openDocumentPopup(target)); }
      catch (error) { return Promise.reject(error); }
    }
  });
  try { Object.defineProperty(globalThis, 'MUNITOSNotepadAPI', { value: notepadAPI, writable: false, configurable: true, enumerable: true }); }
  catch { globalThis.MUNITOSNotepadAPI = notepadAPI; }
  dispatchReady();

  const make = (tag, className = '', text = '') => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  };
  const normalizePath = value => {
    let raw = String(value || '/');
    const drive = raw.match(/^([a-z]):(?:[\\/](.*))?$/i);
    if (drive) {
      const letter = drive[1].toLowerCase();
      const remainder = drive[2] ? `/${drive[2].replace(/\\/g, '/')}` : '';
      raw = letter === 'c' ? (remainder || '/') : `/mnt/${letter}${remainder}`;
    } else {
      const legacyDrive = raw.match(/^\/mnt\/c(?:[\\/](.*))?$/i);
      if (legacyDrive) raw = legacyDrive[1] ? `/${legacyDrive[1].replace(/\\/g, '/')}` : '/';
    }
    const stack = [];
    for (const part of raw.split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') stack.pop(); else stack.push(part);
    }
    return `/${stack.join('/')}`;
  };
  const parentPath = value => {
    const path = normalizePath(value);
    const parent = path.slice(0, path.lastIndexOf('/'));
    return parent || '/';
  };
  const decode = value => {
    if (typeof value === 'string') return value;
    if (value instanceof Uint8Array) return new TextDecoder('utf-8').decode(value);
    if (value instanceof ArrayBuffer) return new TextDecoder('utf-8').decode(new Uint8Array(value));
    if (ArrayBuffer.isView(value)) return new TextDecoder('utf-8').decode(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
    return String(value ?? '');
  };
  const encodeWindowsText = value => new TextEncoder().encode(String(value ?? '').replace(/\r?\n/g, '\r\n'));

  const mount = async ({ root, initialPath = null, windowId = null }) => {
    if (!(root instanceof Element)) throw new TypeError('NOTEPAD_ROOT_INVALID');
    const ownerWindowId = String(windowId || root.closest('.app-window')?.dataset.windowId || APP_ID);
    const menuInstanceId = ++menuInstanceSequence;
    const lifecycle = core.lifecycle?.status?.();
    if (lifecycle?.state !== 'ready') await core.lifecycle?.boot?.();
    if (!core.session?.current?.()?.authenticated) throw new Error('AUTHENTICATION_REQUIRED');

    root.replaceChildren();
    const screen = make('section', 'munitos-notepad');
    screen.setAttribute('aria-label', 'Notepad editor');
    const menuBar = make('nav', 'notepad-menubar');
    menuBar.setAttribute('aria-label', 'Notepad menu');
    const editor = make('textarea', 'notepad-editor');
    editor.spellcheck = false;
    editor.setAttribute('aria-label', 'Text editor');
    editor.wrap = 'off';
    const readOnlyWarning = make('div', 'notepad-readonly-warning', 'This is a system file and cannot be modified.');
    readOnlyWarning.hidden = true;
    readOnlyWarning.setAttribute('role', 'note');
    const statusBar = make('footer', 'notepad-statusbar');
    const statusParts = {
      position: make('span', 'notepad-status-position', 'Ln 1, Col 1'),
      zoom: make('span', 'notepad-status-zoom', '100%'),
      lineEnding: make('span', 'notepad-status-line-ending', 'Windows (CRLF)'),
      encoding: make('span', 'notepad-status-encoding', 'UTF-8')
    };
    statusBar.append(statusParts.position, statusParts.zoom, statusParts.lineEnding, statusParts.encoding);
    screen.append(menuBar, editor, readOnlyWarning, statusBar);
    root.append(screen);

    let currentPath = null;
    let readOnly = false;
    let dirty = false;
    let zoom = 100;
    let statusVisible = true;
    let wordWrap = false;
    let activeMenu = null;
    let activeMenuTrigger = null;
    let activeMenuPopup = null;
    let destroyed = false;
    let statusTimer = null;
    let findPopupRoot = null;
    let findPopupInput = null;

    const setStatus = message => {
      if (statusTimer) clearTimeout(statusTimer);
      statusParts.encoding.textContent = message || 'UTF-8';
      if (message) {
        statusParts.encoding.dataset.message = '1';
        statusTimer = setTimeout(() => {
          if (!destroyed && statusParts.encoding.dataset.message === '1') {
            statusParts.encoding.textContent = 'UTF-8';
            delete statusParts.encoding.dataset.message;
          }
          statusTimer = null;
        }, 2600);
      } else {
        delete statusParts.encoding.dataset.message;
      }
    };
    const updateTitle = () => {
      screen.dataset.dirty = dirty ? 'true' : 'false';
      const heading = root.closest('.app-window')?.querySelector('.window-title, .app-window-title, [data-window-title]');
      if (heading) heading.dataset.documentDirty = dirty ? 'true' : 'false';
    };
    const updateStatus = () => {
      const caret = editor.selectionStart || 0;
      const before = editor.value.slice(0, caret);
      const lines = before.split('\n');
      statusParts.position.textContent = `Ln ${lines.length}, Col ${lines.at(-1).length + 1}`;
      statusParts.zoom.textContent = `${zoom}%`;
      statusBar.hidden = !statusVisible;
      editor.style.fontSize = `${zoom * 0.13}px`;
      editor.wrap = wordWrap ? 'soft' : 'off';
    };
    const setReadOnly = value => {
      readOnly = Boolean(value);
      screen.dataset.readonly = readOnly ? 'true' : 'false';
      editor.readOnly = readOnly;
      editor.setAttribute('aria-readonly', String(readOnly));
      readOnlyWarning.hidden = !readOnly;
      if (readOnly) setDirty(false);
    };
    const setDirty = value => { dirty = readOnly ? false : Boolean(value); updateTitle(); };
    const popupApi = () => globalThis.MUNITOSApplicationsAPI?.popup;
    const popupContext = options => ({ appId: APP_ID, ownerWindowId, ...(options || {}) });
    const dialog = async (title, description, actions, inputConfig = null) => {
      const popup = popupApi();
      if (!popup) throw new Error('APPLICATION_POPUP_API_UNAVAILABLE');
      if (inputConfig) {
        const primary = actions.find(action => action.primary) || actions.at(-1);
        const cancel = actions.find(action => action.value === 'cancel') || actions[0];
        const result = await popup.prompt({
          ...popupContext({ titleSuffix: title, mode: 'mandatory' }),
          message: description,
          input: {
            label: inputConfig.label || 'Value', value: inputConfig.value || '',
            placeholder: inputConfig.placeholder || '', maxLength: inputConfig.maxLength || 1024
          },
          cancelLabel: cancel?.label || 'Cancel', submitLabel: primary?.label || 'Submit'
        });
        return result?.confirmed ? { value: primary?.value ?? 'submit', input: result.value } : null;
      }
      return popup.choice({
        ...popupContext({ titleSuffix: title, mode: 'mandatory', message: description }),
        buttons: actions.map(action => ({ label: action.label, value: action.value, primary: Boolean(action.primary), danger: Boolean(action.danger) }))
      });
    };
    const confirmDiscard = async () => {
      if (readOnly || !dirty) return true;
      const action = await dialog('Save changes?', 'Your changes have not been saved.', [
        { label: 'Cancel', value: 'cancel' }, { label: 'Don’t Save', value: 'discard' }, { label: 'Save', value: 'save', primary: true }
      ]);
      if (action === 'save') return await save();
      return action === 'discard';
    };
    const setDocument = (value, path = null) => {
      editor.value = String(value ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      currentPath = path ? normalizePath(path) : null;
      setReadOnly(Boolean(path && (fs.stat(path)?.immutable === true || fs.stat(path)?.secret === true)));
      setDirty(false); updateStatus(); editor.focus();
    };
    const openPath = async path => {
      const target = normalizePath(path);
      const record = fs.stat(target);
      if (!record || record.kind !== 'file') throw new Error('NOTEPAD_FILE_NOT_FOUND');
      const content = fs.read(target);
      const bytes = typeof content === 'string' ? new TextEncoder().encode(content)
        : content instanceof Uint8Array ? content
        : content instanceof ArrayBuffer ? new Uint8Array(content)
        : ArrayBuffer.isView(content) ? new Uint8Array(content.buffer, content.byteOffset, content.byteLength)
        : new TextEncoder().encode(String(content ?? ''));
      const looksBinary = bytes.subarray(0, Math.min(bytes.length, 8192)).some(byte => byte === 0);
      if (looksBinary) {
        const proceed = await popupApi().confirm({
          ...popupContext({ titleSuffix: 'Open binary file?', mode: 'mandatory' }),
          message: 'This file appears to contain binary data. Opening it as text may display unreadable characters. Continue?',
          confirmLabel: 'Open as text', cancelLabel: 'Cancel'
        });
        if (!proceed) return false;
      }
      let text;
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
      catch {
        const proceed = await popupApi().confirm({
          ...popupContext({ titleSuffix: 'Text encoding warning', mode: 'mandatory' }),
          message: 'This file is not valid UTF-8. It may display incorrectly if opened as text. Continue?',
          confirmLabel: 'Open anyway', cancelLabel: 'Cancel'
        });
        if (!proceed) return false;
        text = new TextDecoder('utf-8').decode(bytes);
      }
      setDocument(text, target);
      setStatus(`Opened ${target}`);
      return target;
    };

    const getExplorerAPI = async () => {
      if (globalThis.MUNITOSFileExplorerAPI) return globalThis.MUNITOSFileExplorerAPI;
      const manager = globalThis.MUNITOSApplicationsAPI;
      if (typeof manager?.prepare !== 'function') throw new Error('APPLICATION_PREPARE_API_UNAVAILABLE');
      await manager.prepare('fileexplorer');
      if (!globalThis.MUNITOSFileExplorerAPI) throw new Error('FILE_EXPLORER_API_UNAVAILABLE');
      return globalThis.MUNITOSFileExplorerAPI;
    };
    const saveAs = async () => {
      if (readOnly) { setStatus('This system file is read-only.'); return false; }
      const nameDialog = await dialog('Save As', 'Enter a file name. Choose a destination folder in File Explorer next.', [
        { label: 'Cancel', value: 'cancel' }, { label: 'Continue', value: 'continue', primary: true }
      ], { label: 'File name', value: currentPath ? currentPath.split('/').pop() : 'New Text Document.txt' });
      if (!nameDialog || nameDialog.value !== 'continue') return false;
      let fileName = String(nameDialog.input || '').normalize('NFC').trim();
      if (!fileName) { setStatus('A file name is required.'); return false; }
      if (/[<>:"/\\|?*\x00-\x1f]/u.test(fileName) || /[. ]$/u.test(fileName)) { setStatus('The file name contains invalid characters.'); return false; }
      if (!/\.[A-Za-z0-9]{1,12}$/.test(fileName)) fileName += '.txt';
      const explorer = await getExplorerAPI();
      const directory = await explorer.selectFolder({
        title: 'Choose a folder', ownerWindowId, mode: 'mandatory',
        startPath: currentPath ? parentPath(currentPath) : HOME
      });
      if (!directory) return false;
      const target = `${normalizePath(directory) === '/' ? '' : normalizePath(directory)}/${fileName}` || '/';
      if (fs.exists(target)) {
        const overwrite = await popupApi().confirm({
          ...popupContext({ titleSuffix: 'Replace existing file?', mode: 'mandatory' }),
          message: `${target} already exists. Replace its contents?`, confirmLabel: 'Replace', cancelLabel: 'Cancel', danger: true
        });
        if (!overwrite) return false;
      }
      return await save(target);
    };
    const save = async (target = currentPath) => {
      if (readOnly) { setStatus('This system file is read-only.'); return false; }
      try {
        if (!target) return await saveAs();
        const path = normalizePath(target);
        const payload = encodeWindowsText(editor.value);
        if (fs.exists(path)) fs.write(path, payload);
        else fs.createFile(path, payload);
        currentPath = path; setDirty(false); setStatus(`Saved ${path}`); return true;
      } catch (error) { setStatus(`Save failed: ${error?.message || error}`); return false; }
    };
    const openFromExplorer = async () => {
      try {
        const explorer = await getExplorerAPI();
        const path = await explorer.selectFile({ title: 'Open text file', ownerWindowId, mode: 'mandatory', startPath: currentPath ? parentPath(currentPath) : HOME });
        if (path) openDocumentPopup(path);
      } catch (error) { setStatus(`Open failed: ${error?.message || error}`); }
    };
    const newDocument = async () => {
      if (readOnly) { setStatus('Open a new Notepad window to create a document.'); return false; }
      try { openDocumentPopup(null); }
      catch (error) { setStatus(`New document failed: ${error?.message || error}`); }
    };
    const findText = () => {
      if (findPopupRoot?.isConnected) { findPopupInput?.focus(); findPopupInput?.select(); return; }
      const popupPromise = popupApi().open(popupContext({
        titleSuffix: 'Find', mode: 'optional', kind: 'content', width: 370, height: 210, minWidth: 320, minHeight: 190,
        render: ({ root: popupRoot, close }) => {
          const panel = make('div', 'notepad-find-panel');
          const label = make('label', 'notepad-find-label', 'Find what:');
          const input = make('input', 'notepad-find-input');
          input.type = 'search';
          input.value = editor.value.slice(editor.selectionStart, editor.selectionEnd) || '';
          label.append(input);
          const hint = make('p', 'notepad-find-hint', 'Find Next and Find Previous keep this window open.');
          const actions = make('div', 'munitos-popup-actions');
          const previous = make('button', 'munitos-popup-button', 'Find Previous'); previous.type = 'button';
          const next = make('button', 'munitos-popup-button is-primary', 'Find Next'); next.type = 'button';
          const cancel = make('button', 'munitos-popup-button', 'Cancel'); cancel.type = 'button';
          const search = direction => {
            const query = input.value;
            if (!query) { hint.textContent = 'Enter text to find.'; input.focus(); return; }
            const haystack = editor.value.toLocaleLowerCase();
            const needle = query.toLocaleLowerCase();
            let index = -1;
            if (direction > 0) {
              const start = editor.selectionEnd > editor.selectionStart ? editor.selectionEnd : editor.selectionStart;
              index = haystack.indexOf(needle, start);
              if (index < 0) index = haystack.indexOf(needle, 0);
            } else {
              const start = Math.max(0, editor.selectionStart - 1);
              index = haystack.lastIndexOf(needle, start);
              if (index < 0) index = haystack.lastIndexOf(needle);
            }
            if (index < 0) { hint.textContent = 'Text not found.'; input.focus(); return; }
            editor.setSelectionRange(index, index + query.length);
            editor.focus();
            input.focus();
            hint.textContent = `Match at position ${index + 1}.`;
          };
          previous.addEventListener('click', () => search(-1));
          next.addEventListener('click', () => search(1));
          cancel.addEventListener('click', () => close(null));
          input.addEventListener('keydown', event => {
            if (event.key === 'Enter') { event.preventDefault(); search(event.shiftKey ? -1 : 1); }
            if (event.key === 'Escape') { event.preventDefault(); close(null); }
          });
          actions.append(previous, next, cancel);
          panel.append(label, hint, actions);
          popupRoot.replaceChildren(panel);
          findPopupRoot = popupRoot;
          findPopupInput = input;
          queueMicrotask(() => input.focus());
          return () => { if (findPopupRoot === popupRoot) { findPopupRoot = null; findPopupInput = null; } };
        }
      }));
      popupPromise.catch(error => setStatus(`Find failed: ${error?.message || error}`));
    };
    const replaceText = async () => {
      if (readOnly) return false;
      const value = await dialog('Replace', 'Enter text to replace.', [
        { label: 'Cancel', value: 'cancel' }, { label: 'Replace all', value: 'replace', primary: true }
      ], { label: 'Find what' });
      if (!value || value.value !== 'replace' || !value.input) return;
      const replacement = await dialog('Replace with', 'Enter replacement text.', [
        { label: 'Cancel', value: 'cancel' }, { label: 'Replace', value: 'replace', primary: true }
      ], { label: 'Replace with' });
      if (!replacement || replacement.value !== 'replace') return;
      const escaped = value.input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      editor.value = editor.value.replace(new RegExp(escaped, 'gi'), replacement.input);
      setDirty(true); updateStatus();
    };
    const about = () => popupApi().open(popupContext({
      titleSuffix: 'About Notepad', mode: 'mandatory',
      kind: 'content', width: 470, height: 250,
      message: 'Notepad for MUNITOS. A lightweight plain-text editor for the virtual filesystem.'
    }));
    const viewHelp = () => popupApi().open(popupContext({
      titleSuffix: 'Notepad Help', mode: 'mandatory',
      kind: 'content', width: 640, height: 500,
      render: ({ root: popupRoot, close }) => {
        const panel = make('section', 'notepad-help-content');
        const heading = make('h2', '', 'Notepad Help');
        const intro = make('p', '', 'Use Notepad to create, edit, open, and save plain-text files in the MUNITOS virtual filesystem.');
        const section = make('section', 'notepad-help-section');
        section.append(make('h3', '', 'Keyboard shortcuts'));
        const shortcuts = [
          ['New document', 'Ctrl + N'], ['Open file', 'Ctrl + O'], ['Save', 'Ctrl + S'],
          ['Save As', 'Ctrl + Shift + S'], ['Find', 'Ctrl + F'], ['Replace', 'Ctrl + H'],
          ['Select all', 'Ctrl + A'], ['Insert date and time', 'F5']
        ];
        const list = make('dl', 'notepad-help-shortcuts');
        for (const [label, shortcut] of shortcuts) list.append(make('dt', '', label), make('dd', '', shortcut));
        section.append(list);
        const note = make('p', 'notepad-help-note', 'Save As opens File Explorer in folder-selection mode. Choose a folder, then confirm the destination in Notepad.');
        const actions = make('div', 'munitos-popup-actions');
        const button = make('button', 'munitos-popup-button is-primary', 'Close'); button.type = 'button'; button.addEventListener('click', () => close(true));
        actions.append(button); panel.append(heading, intro, section, note, actions); popupRoot.replaceChildren(panel);
        queueMicrotask(() => button.focus());
      }
    }));
    const chooseFont = async () => {
      const fonts = [
        { label: 'IBM Plex Mono — Terminal', value: 'var(--munitos-font-mono)' },
        { label: 'Inter — English', value: 'var(--munitos-font-ui)' },
        { label: 'Vazirmatn — Persian', value: 'var(--munitos-font-fa)' }
      ];
      const current = editor.style.fontFamily || 'var(--munitos-font-mono)';
      const result = await popupApi().select(popupContext({
        titleSuffix: 'Font', mode: 'mandatory', message: 'Choose the font used by the editor.',
        select: { label: 'Font family', value: current, options: fonts }, submitLabel: 'Apply', cancelLabel: 'Cancel'
      }));
      if (result?.confirmed) { editor.style.fontFamily = result.value; setStatus('Editor font updated.'); }
    };

    const printDocument = () => {
      if (typeof globalThis.print !== 'function') { setStatus('Printing is not supported by this browser.'); return; }
      const old = document.getElementById('munitos-notepad-print-stage');
      old?.remove();
      let style = document.getElementById('munitos-notepad-print-style');
      if (!style) { style = make('style'); style.id = 'munitos-notepad-print-style'; document.head.append(style); }
      style.textContent = `@page { margin: 12mm; } @media print { html,body { width:auto!important;height:auto!important;min-height:0!important;overflow:visible!important;background:#fff!important; } body > :not(#munitos-notepad-print-stage) { display:none!important; } #munitos-notepad-print-stage { display:block!important; position:static!important; width:auto!important; color:#000!important; background:#fff!important; font:10pt/1.45 var(--munitos-font-ui)!important; } #munitos-notepad-print-stage h1 { margin:0 0 12mm!important;font-size:12pt!important;font-weight:600!important; } #munitos-notepad-print-stage pre { margin:0!important;white-space:pre-wrap!important;overflow-wrap:anywhere!important;font:10pt/1.45 var(--munitos-font-mono)!important;color:#000!important; } }`;
      const stage = make('div'); stage.id = 'munitos-notepad-print-stage';
      const heading = make('h1', '', currentPath ? fileTitle(currentPath) : 'Untitled');
      const content = make('pre', '', editor.value);
      stage.append(heading, content);
      document.body.append(stage);
      const cleanup = () => { stage.remove(); globalThis.removeEventListener?.('afterprint', cleanup); };
      globalThis.addEventListener?.('afterprint', cleanup, { once: true });
      try { globalThis.print(); } catch (error) { cleanup(); setStatus(`Print failed: ${error?.message || error}`); }
    };

    const menuDefinitions = {
      File: [
        ['New', 'Ctrl+N', newDocument], ['Open…', 'Ctrl+O', openFromExplorer], ['Save', 'Ctrl+S', () => save()], ['Save As…', 'Ctrl+Shift+S', () => saveAs()],
        ['separator'], ['Print…', 'Ctrl+P', printDocument]
      ],
      Edit: [
        ['Undo', 'Ctrl+Z', () => document.execCommand?.('undo')], ['Cut', 'Ctrl+X', () => document.execCommand?.('cut')], ['Copy', 'Ctrl+C', () => document.execCommand?.('copy')], ['Paste', 'Ctrl+V', () => document.execCommand?.('paste')],
        ['separator'], ['Delete', 'Del', () => { const a=editor.selectionStart,b=editor.selectionEnd; if(a!==b){editor.setRangeText('',a,b,'start');setDirty(true);} }], ['Find…', 'Ctrl+F', findText], ['Replace…', 'Ctrl+H', replaceText], ['Select All', 'Ctrl+A', () => { editor.focus(); editor.select(); }], ['Time/Date', 'F5', () => { editor.setRangeText(new Date().toLocaleString(), editor.selectionStart, editor.selectionEnd, 'end'); setDirty(true); }]
      ],
      Format: [
        ['Word Wrap', '', () => { wordWrap = !wordWrap; updateStatus(); }, false, true], ['Font…', '', chooseFont]
      ],
      View: [
        ['Zoom In', 'Ctrl+Plus', () => { zoom = Math.min(300, zoom + 10); updateStatus(); }], ['Zoom Out', 'Ctrl+Minus', () => { zoom = Math.max(50, zoom - 10); updateStatus(); }], ['Restore Default Zoom', 'Ctrl+0', () => { zoom = 100; updateStatus(); }], ['separator'], ['Status Bar', '', () => { statusVisible = !statusVisible; updateStatus(); }, false, true]
      ],
      Help: [['View Help', '', viewHelp], ['About Notepad', '', about]]
    };
    const closeMenus = () => {
      activeMenuPopup?.remove();
      activeMenuPopup = null;
      activeMenuTrigger?.setAttribute('aria-expanded', 'false');
      activeMenuTrigger = null;
      menuBar.querySelectorAll('.notepad-menu-button').forEach(item => item.setAttribute('aria-expanded', 'false'));
      activeMenu = null;
    };
    const positionMenuPopup = (reveal = false) => {
      const popup = activeMenuPopup;
      const trigger = activeMenuTrigger;
      if (!popup || !trigger || !popup.isConnected) return;

      const viewport = window.visualViewport;
      const viewportWidth = Math.max(1, Number(viewport?.width) || Number(window.innerWidth) || document.documentElement.clientWidth || 320);
      const viewportHeight = Math.max(1, Number(viewport?.height) || Number(window.innerHeight) || document.documentElement.clientHeight || 480);
      const viewportLeft = Number(viewport?.offsetLeft) || 0;
      const viewportTop = Number(viewport?.offsetTop) || 0;
      const edge = 6;
      const rect = trigger.getBoundingClientRect();
      const popupWidth = Math.max(1, Math.min(245, viewportWidth - edge * 2));
      const availableHeight = Math.max(1, viewportHeight - edge * 2);

      popup.style.position = 'fixed';
      popup.style.minWidth = `${popupWidth}px`;
      popup.style.maxWidth = `${Math.max(1, viewportWidth - edge * 2)}px`;
      popup.style.maxHeight = 'none';
      popup.style.overflow = 'visible';
      popup.style.left = '-10000px';
      popup.style.top = '-10000px';
      popup.style.transform = 'none';
      popup.classList.remove('is-compact', 'is-ultra-compact', 'is-scaled');

      const measureHeight = () => Math.max(1, popup.scrollHeight || popup.getBoundingClientRect().height || 180);
      let menuHeight = measureHeight();
      if (menuHeight > availableHeight) {
        popup.classList.add('is-compact');
        menuHeight = measureHeight();
      }
      if (menuHeight > availableHeight) {
        popup.classList.add('is-ultra-compact');
        menuHeight = measureHeight();
      }

      const scale = Math.min(1, availableHeight / menuHeight);
      if (scale < 1) {
        popup.classList.add('is-scaled');
        popup.style.transform = `scale(${scale})`;
      }
      const renderedHeight = menuHeight * scale;
      const left = Math.max(viewportLeft + edge, Math.min(
        rect.left,
        viewportLeft + viewportWidth - popupWidth - edge
      ));
      const below = viewportTop + viewportHeight - rect.bottom - edge;
      const above = rect.top - viewportTop - edge;
      const openAbove = below < renderedHeight && above >= renderedHeight;
      const preferredTop = openAbove ? rect.top - renderedHeight : rect.bottom;
      const top = Math.max(viewportTop + edge, Math.min(
        preferredTop,
        viewportTop + viewportHeight - renderedHeight - edge
      ));

      popup.style.left = `${left}px`;
      popup.style.top = `${top}px`;
      popup.dataset.positioned = 'true';
      if (reveal) popup.style.visibility = 'visible';
    };
    const onDocumentClick = event => {
      if (!activeMenu) return;
      const target = event.target;
      if (menuBar.contains(target) || activeMenuPopup?.contains(target)) return;
      closeMenus();
    };
    const onMenuEscape = event => {
      if (event.key !== 'Escape' || !activeMenu) return;
      const trigger = activeMenuTrigger;
      closeMenus();
      trigger?.focus?.();
    };
    const onMenuViewportChange = () => positionMenuPopup();
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onMenuEscape);
    window.addEventListener('resize', onMenuViewportChange, { passive: true });
    window.addEventListener('scroll', onMenuViewportChange, { passive: true, capture: true });
    window.visualViewport?.addEventListener?.('resize', onMenuViewportChange, { passive: true });
    window.visualViewport?.addEventListener?.('scroll', onMenuViewportChange, { passive: true });
    const buildMenu = (name, definitions) => {
      const group = make('div', 'notepad-menu-group');
      const trigger = make('button', 'notepad-menu-button', name);
      const menuId = `notepad-menu-${menuInstanceId}-${name.toLowerCase()}`;
      trigger.type = 'button';
      trigger.setAttribute('aria-haspopup', 'menu');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', menuId);
      trigger.addEventListener('keydown', event => {
        const triggers = [...menuBar.querySelectorAll('.notepad-menu-button')];
        const currentIndex = triggers.indexOf(trigger);
        let nextIndex = null;
        if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % triggers.length;
        else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + triggers.length) % triggers.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = triggers.length - 1;
        if (nextIndex === null || nextIndex === currentIndex) return;
        event.preventDefault();
        closeMenus();
        triggers[nextIndex]?.focus();
      });
      trigger.addEventListener('click', () => {
        const wasOpen = activeMenu === name;
        closeMenus();
        if (wasOpen) return;
        activeMenu = name;
        activeMenuTrigger = trigger;
        trigger.setAttribute('aria-expanded', 'true');
        const popup = make('div', 'notepad-menu-popup');
        popup.id = menuId;
        popup.setAttribute('role', 'menu');
        popup.setAttribute('aria-label', `${name} menu`);
        popup.dataset.notepadOwner = ownerWindowId;
        popup.style.position = 'fixed';
        popup.style.left = '-10000px';
        popup.style.top = '-10000px';
        popup.style.visibility = 'hidden';
        popup.style.overflow = 'visible';
        const computed = typeof window.getComputedStyle === 'function' ? window.getComputedStyle(screen) : null;
        popup.style.font = computed?.font || '12px var(--munitos-font-ui)';
        for (const variable of ['--np-panel-raised', '--np-text', '--np-border', '--np-muted', '--np-hover', '--np-hover-accent']) {
          const value = computed?.getPropertyValue?.(variable)?.trim();
          if (value) popup.style.setProperty(variable, value);
        }
        for (const item of definitions) {
          if (item[0] === 'separator') {
            const separator = make('div', 'notepad-menu-separator');
            separator.setAttribute('role', 'separator');
            popup.append(separator);
            continue;
          }
          const option = make('button', 'notepad-menu-item');
          option.type = 'button';
          option.setAttribute('role', 'menuitem');
          option.append(make('span', 'notepad-menu-item-label', item[0]));
          if (item[1]) option.append(make('span', 'notepad-menu-shortcut', item[1]));
          if (item[4]) option.classList.toggle('is-checked', item[0] === 'Word Wrap' ? wordWrap : statusVisible);
          const readOnlyBlocked = readOnly && (
            name === 'Edit' ||
            (name === 'File' && ['New', 'Save', 'Save As…'].includes(item[0]))
          );
          if (item[3] || readOnlyBlocked) {
            option.disabled = true;
            option.setAttribute('aria-disabled', 'true');
          }
          option.addEventListener('click', () => {
            closeMenus();
            try {
              const result = item[2]?.();
              result?.catch?.(error => setStatus(`${item[0]} failed: ${error?.message || error}`));
            } catch (error) { setStatus(`${item[0]} failed: ${error?.message || error}`); }
          });
          popup.append(option);
        }
        popup.addEventListener('keydown', event => {
          const options = [...popup.querySelectorAll('.notepad-menu-item:not(:disabled)')];
          if (!options.length) return;
          const currentIndex = options.indexOf(document.activeElement);
          let nextIndex = null;
          if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1 + options.length) % options.length;
          else if (event.key === 'ArrowUp') nextIndex = (currentIndex <= 0 ? options.length : currentIndex) - 1;
          else if (event.key === 'Home') nextIndex = 0;
          else if (event.key === 'End') nextIndex = options.length - 1;
          else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            const triggers = [...menuBar.querySelectorAll('.notepad-menu-button')];
            const triggerIndex = triggers.indexOf(trigger);
            const direction = event.key === 'ArrowRight' ? 1 : -1;
            const nextTrigger = triggers[(triggerIndex + direction + triggers.length) % triggers.length];
            closeMenus();
            nextTrigger?.focus();
            return;
          } else if (event.key === 'Escape') {
            event.preventDefault();
            closeMenus();
            trigger.focus();
            return;
          } else if (event.key === 'Tab') {
            event.preventDefault();
            const triggers = [...menuBar.querySelectorAll('.notepad-menu-button')];
            const triggerIndex = triggers.indexOf(trigger);
            const direction = event.shiftKey ? -1 : 1;
            const nextTrigger = triggers[(triggerIndex + direction + triggers.length) % triggers.length];
            closeMenus();
            nextTrigger?.focus();
            return;
          }
          if (nextIndex !== null) {
            event.preventDefault();
            options[nextIndex]?.focus();
          }
        });
        activeMenuPopup = popup;
        document.body.append(popup);
        positionMenuPopup(true);
        popup.querySelector('.notepad-menu-item:not(:disabled)')?.focus();
      });
      group.append(trigger); menuBar.append(group);
    };
    for (const [name, definitions] of Object.entries(menuDefinitions)) buildMenu(name, definitions);

    editor.addEventListener('input', () => { if (!readOnly) { setDirty(true); updateStatus(); } });
    for (const event of ['keyup', 'click', 'select', 'mouseup']) editor.addEventListener(event, updateStatus);
    editor.addEventListener('keydown', event => {
      const key = String(event.key || '').toLowerCase();
      const modifier = event.ctrlKey || event.metaKey;
      if (readOnly && ((modifier && ['s', 'n', 'x', 'v', 'z', 'y', 'h'].includes(key)) || event.key === 'F5' || event.key === 'Backspace' || event.key === 'Delete')) {
        event.preventDefault();
        return;
      }
      if (modifier && (key === '+' || (key === '=' && event.shiftKey) || event.code === 'NumpadAdd')) {
        event.preventDefault(); zoom = Math.min(300, zoom + 10); updateStatus();
      }
      else if (modifier && (key === '-' || key === '_' || event.code === 'NumpadSubtract')) {
        event.preventDefault(); zoom = Math.max(50, zoom - 10); updateStatus();
      }
      else if (modifier && key === '0') { event.preventDefault(); zoom = 100; updateStatus(); }
      else if (modifier && key === 's') { event.preventDefault(); void save(event.shiftKey ? null : currentPath); }
      else if (modifier && key === 'o') { event.preventDefault(); void openFromExplorer(); }
      else if (modifier && key === 'n') { event.preventDefault(); void newDocument(); }
      else if (modifier && key === 'f') { event.preventDefault(); void findText(); }
      else if (modifier && key === 'h') { event.preventDefault(); void replaceText(); }
      else if (modifier && key === 'p') { event.preventDefault(); printDocument(); }
      else if (event.key === 'F5') { event.preventDefault(); editor.setRangeText(new Date().toLocaleString(), editor.selectionStart, editor.selectionEnd, 'end'); setDirty(true); }
    });


    updateStatus();
    if (initialPath) {
      try { await openPath(initialPath); }
      catch (error) { setStatus(`Open failed: ${error?.message || error}`); }
    } else editor.focus();
    return () => {
      destroyed = true;
      closeMenus();
      document.removeEventListener('click', onDocumentClick);
      document.removeEventListener('keydown', onMenuEscape);
      window.removeEventListener('resize', onMenuViewportChange);
      window.removeEventListener('scroll', onMenuViewportChange, true);
      window.visualViewport?.removeEventListener?.('resize', onMenuViewportChange);
      window.visualViewport?.removeEventListener?.('scroll', onMenuViewportChange);
      if (statusTimer) clearTimeout(statusTimer);
      root.replaceChildren();
    };
  };

  window.dispatchEvent(new CustomEvent('munitos-internal:application-module-ready', { detail: Object.freeze({ id: APP_ID, mount }) }));
})();
