import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { createMunitosRuntime } from '../../_shared/munitos-vm.mjs';
import { QAEvent } from '../../_shared/headless-dom.mjs';
import { result } from '../../_shared/assertions.mjs';

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function waitFor(predicate, label, timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const value = await predicate();
      if (value) return value;
    } catch (error) { lastError = error; }
    await pause(10);
  }
  throw new Error(`DESKTOP_QA_TIMEOUT:${label}${lastError ? `:${lastError.message}` : ''}`);
}

async function loadSource(root, relative, sandbox) {
  const source = await fs.readFile(path.join(root, relative), 'utf8');
  vm.runInContext(source, sandbox, { filename: relative, timeout: 20000 });
}

function createShell(runtime, width = 1280, height = 720) {
  const { document } = runtime;
  const shell = document.createElement('div');
  shell.id = 'shell';
  const desktop = document.createElement('main');
  desktop.id = 'desktop';
  desktop.clientWidth = width;
  desktop.clientHeight = height;
  const icons = document.createElement('div');
  icons.id = 'desktop-icons';
  const windows = document.createElement('div');
  windows.id = 'window-layer';
  desktop.append(icons, windows);

  const startMenu = document.createElement('section');
  startMenu.id = 'start-menu';
  startMenu.hidden = true;
  const tiles = document.createElement('div');
  tiles.id = 'start-tiles';
  startMenu.append(tiles);

  const taskbar = document.createElement('footer');
  taskbar.id = 'taskbar';
  const startButton = document.createElement('button');
  startButton.id = 'start-button';
  startButton.dataset.action = 'toggle-start';
  const taskbarApps = document.createElement('div');
  taskbarApps.id = 'taskbar-apps';
  const clockTime = document.createElement('span');
  clockTime.id = 'clock-time';
  const clockDate = document.createElement('span');
  clockDate.id = 'clock-date';
  const showDesktop = document.createElement('button');
  showDesktop.id = 'show-desktop-button';
  showDesktop.dataset.action = 'show-desktop';
  taskbar.append(startButton, taskbarApps, clockTime, clockDate, showDesktop);
  shell.append(desktop, startMenu, taskbar);
  document.body.append(shell);
  return { shell, desktop, icons, windows, startMenu, tiles, startButton, taskbarApps, showDesktop };
}

async function createDesktop(root, options = {}) {
  const consoleRecords = [];
  const qaConsole = Object.fromEntries(['log', 'info', 'warn', 'error', 'debug'].map(level => [level, (...args) => {
    consoleRecords.push({ level, text: args.map(value => value instanceof Error ? `${value.name}:${value.message}` : String(value)).join(' ') });
  }]));
  const runtime = await createMunitosRuntime(root, { richDom: true, console: qaConsole, localStorageSeed: options.localStorageSeed });
  try {
    const dom = createShell(runtime, options.width || 1280, options.height || 720);
    if (options.simulateWallpaperAssets) {
      runtime.sandbox.Image = class QAImage {
        constructor() { this.decoding = 'auto'; this.naturalWidth = 640; this.naturalHeight = 360; }
        set src(value) {
          this._src = String(value);
          const wallpaper = this._src.includes('/wallpapers/');
          const available = !wallpaper || /Wallpaper1\.jpg(?:[?#].*)?$/.test(this._src);
          queueMicrotask(() => { const callback = available ? this.onload : this.onerror; callback?.call(this); });
        }
        get src() { return this._src || ''; }
      };
    }
    let desktopReady = false;
    runtime.sandbox.addEventListener('munitos:desktop-ready', () => { desktopReady = true; }, { once: true });
    runtime.document.readyState = 'loading';
    if (options.noResizeObserver) delete runtime.sandbox.ResizeObserver;
    runtime.document.currentScript = { src: 'http://munitos-qa.invalid/assets/js/script.js', dataset: { appsRoot: './apps/' } };
    const originalHeadAppend = runtime.document.head.append.bind(runtime.document.head);
    runtime.document.head.append = (...nodes) => {
      originalHeadAppend(...nodes);
      for (const node of nodes) {
        if (node.tagName === 'LINK' && node.dataset?.munitosAppStyle) {
          queueMicrotask(() => node.dispatchEvent(new QAEvent('load')));
        } else if (!options.manualScripts && node.tagName === 'SCRIPT' && node.dataset?.munitosApp) {
          queueMicrotask(async () => {
            try {
              const relative = new URL(node.src, runtime.document.baseURI).pathname.replace(/^\//, '');
              await loadSource(root, relative, runtime.sandbox);
              node.dispatchEvent(new QAEvent('load'));
            } catch (error) {
              node.dispatchEvent(new QAEvent('error', { message: String(error?.message || error) }));
            }
          });
        }
      }
    };
    await loadSource(root, 'assets/js/script.js', runtime.sandbox);
    for (const [id, mount] of Object.entries(options.modules || {})) {
      runtime.sandbox.dispatchEvent(new QAEvent('munitos-internal:application-module-ready', {
        detail: Object.freeze({ id, mount })
      }));
    }
    runtime.document.readyState = 'complete';
    runtime.document.dispatchEvent(new QAEvent('DOMContentLoaded'));
    await waitFor(() => desktopReady && runtime.sandbox.MUNITOSApplicationsAPI?.list?.().length === 5 && dom.tiles.querySelectorAll('.start-tile').length === 5, 'JSON application catalogue, eager startup initialization and Start tiles');
    return { runtime, dom, consoleRecords };
  } catch (error) {
    try { runtime.sandbox.dispatchEvent(new QAEvent('pagehide')); } catch { }
    await runtime.close();
    throw error;
  }
}

async function closeDesktop(context) {
  if (!context?.runtime) return;
  try { context.runtime.sandbox.dispatchEvent(new QAEvent('pagehide')); } catch { }
  try { context.runtime[Symbol.for('MUNITOS.performance.api')]?.stop?.(); } catch { }
  await context.runtime.close();
}

async function runCase(id, summary, operation) {
  try {
    const details = await operation();
    return result(id, 'PASS', summary, details || {});
  } catch (error) {
    return result(id, 'FAIL', summary, { error: String(error?.stack || error) });
  }
}

export async function runDesktopShellIntegration(root) {
  const outcomes = [];

  outcomes.push(await runCase('desktop-shell:start-tiles-and-order', 'Start Screen tiles render from the application registry in complete, deterministic pairs with accessible labels.', async () => {
    const context = await createDesktop(root);
    try {
      const { tiles } = context.dom;
      const pairs = tiles.querySelectorAll('.start-tile-pair');
      const cards = tiles.querySelectorAll('.start-tile');
      const ids = cards.map(card => card.dataset.launchApp);
      const labels = cards.map(card => card.querySelector('.start-tile-label')?.textContent || '');
      const classes = pairs.map(pair => pair.children.map(tile => tile.classList.contains('start-tile-wide') ? 'wide' : tile.classList.contains('start-tile-square') ? 'square' : 'invalid'));
      if (pairs.length !== 3 || cards.length !== 5) throw new Error(`PAIR_OR_TILE_COUNT:${pairs.length}/${cards.length}`);
      if (ids.join(',') !== 'fileexplorer,munitos,notepad,settings,terminal') throw new Error(`TILE_ORDER:${ids.join(',')}`);
      if (classes[0]?.join(',') !== 'wide,square' || classes[1]?.join(',') !== 'square,wide') throw new Error(`TILE_PAIR_CLASSES:${JSON.stringify(classes)}`);
      if (tiles.dataset.tileRows !== '3' || tiles.dataset.tileColumns !== '1') throw new Error(`TILE_GRID_DIMENSIONS:${tiles.dataset.tileRows}/${tiles.dataset.tileColumns}`);
      if (labels.join('|') !== 'File Explorer|MUNITOS Store|Notepad|Settings|Terminal') throw new Error(`TILE_LABELS:${labels.join('|')}`);
      for (const tile of cards) {
        if (tile.tagName !== 'BUTTON' || tile.type !== 'button' || tile.getAttribute('aria-label') !== `Open ${tile.querySelector('span')?.textContent}`) {
          throw new Error(`TILE_ACCESSIBILITY:${tile.dataset.launchApp}`);
        }
        if (!(tile.querySelector('img')?.src || tile.querySelector('img')?.getAttribute('src')) || !tile.querySelector('span')) throw new Error(`TILE_CONTENT:${tile.dataset.launchApp}`);
      }
      if (context.dom.startMenu.hidden !== true) throw new Error('START_MENU_SHOULD_BEGIN_HIDDEN');
      return { pairs: pairs.length, tiles: cards.length, ids, labels, classes };
    } finally { await closeDesktop(context); }
  }));

  outcomes.push(await runCase('desktop-shell:vfs-desktop-preferences-live-update', 'Desktop icon size and sorting preferences are loaded from the user VFS config and applied live when Desktop.json changes.', async () => {
    const context = await createDesktop(root);
    try {
      const { runtime, dom } = context;
      const filesystem = runtime.publicApi.filesystem;
      const home = runtime.publicApi.session.current()?.environment?.HOME || '/home/munitos';
      const configPath = `${home}/.config/munitos/Desktop.json`;
      const defaultConfig = filesystem.read(configPath);
      const iconRoot = dom.icons;
      if (iconRoot.dataset.iconSize !== 'medium' || iconRoot.dataset.sortMode !== 'name')
        throw new Error(`DESKTOP_DEFAULT_CONFIG_NOT_LOADED:${iconRoot.dataset.iconSize}/${iconRoot.dataset.sortMode}`);
      filesystem.write(configPath, JSON.stringify({ schemaVersion: 1, iconSize: 'large', sortMode: 'id' }));
      await waitFor(() => iconRoot.dataset.iconSize === 'large' && iconRoot.dataset.sortMode === 'id', 'live Desktop.json preference update');
      if (iconRoot.querySelectorAll('.desktop-icon').length !== 5) throw new Error('DESKTOP_PREFERENCE_UPDATE_DROPPED_SHORTCUTS');
      filesystem.write(configPath, JSON.stringify({ schemaVersion: 1, iconSize: 'small', sortMode: 'manual' }));
      await waitFor(() => iconRoot.dataset.iconSize === 'small' && iconRoot.dataset.sortMode === 'manual', 'second Desktop.json update');
      return { configPath, source: 'VFS', liveUpdates: 2, iconSize: iconRoot.dataset.iconSize, sortMode: iconRoot.dataset.sortMode, shortcutCount: iconRoot.querySelectorAll('.desktop-icon').length };
    } finally { await closeDesktop(context); }
  }));

  outcomes.push(await runCase('desktop-shell:start-tile-horizontal-pan', 'The five actual Start tiles keep their ordered three-pair layout and support hidden-scrollbar horizontal pointer panning.', async () => {
    const context = await createDesktop(root);
    try {
      const { runtime, dom } = context;
      const { tiles } = dom;
      const pairs = tiles.querySelectorAll('.start-tile-pair');
      const classes = pairs.map(pair => pair.children.map(tile => tile.classList.contains('start-tile-wide') ? 'wide' : tile.classList.contains('start-tile-square') ? 'square' : 'invalid'));
      if (tiles.querySelectorAll('.start-tile').length !== 5 || pairs.length !== 3) throw new Error(`START_TILE_COUNT:${pairs.length}`);
      if (tiles.dataset.tileRows !== '3' || tiles.dataset.tileColumns !== '1') throw new Error(`START_TILE_GRID:${tiles.dataset.tileRows}/${tiles.dataset.tileColumns}`);
      if (classes.some((pair, index) => pair.join(',') !== (index === 0 ? 'wide,square' : index === 1 ? 'square,wide' : 'wide'))) throw new Error(`START_TILE_PATTERN:${JSON.stringify(classes)}`);
      const firstTile = tiles.querySelector('.start-tile');
      firstTile.dispatchEvent(new QAEvent('pointerdown', { bubbles: true, pointerId: 7, pointerType: 'mouse', button: 0, clientX: 220, clientY: 100 }));
      runtime.document.dispatchEvent(new QAEvent('pointermove', { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse', clientX: 80, clientY: 102 }));
      runtime.document.dispatchEvent(new QAEvent('pointerup', { bubbles: true, pointerId: 7, pointerType: 'mouse', clientX: 80, clientY: 102 }));
      if (tiles.scrollLeft !== 140) throw new Error(`HORIZONTAL_PAN_FAILED:${tiles.scrollLeft}`);
      if (tiles.classList.contains('is-dragging')) throw new Error('DRAG_STATE_DID_NOT_CLEAR');
      return { tileCount: 5, pairCount: pairs.length, rows: Number(tiles.dataset.tileRows), columns: Number(tiles.dataset.tileColumns), alternatingPattern: classes, pointerPanDistance: tiles.scrollLeft };
    } finally { await closeDesktop(context); }
  }));

  outcomes.push(await runCase('desktop-shell:file-explorer-notepad-integration', 'File Explorer, Notepad, and the shared child-window API preserve modal/modeless semantics, same-item-only double-click behavior, picker navigation, metadata, Help and Save As.', async () => {
    const context = await createDesktop(root);
    try {
      const { runtime, dom } = context;
      let printCalls = 0;
      runtime.sandbox.print = () => { printCalls += 1; };
      const fsApi = runtime.publicApi.filesystem;
      const samplePath = '/home/munitos/Documents/Notepad Integration.txt';
      const childFolderPath = '/home/munitos/Documents/Picker Child Folder';
      fsApi.createFile(samplePath, 'First line from File Explorer.');
      fsApi.createDirectory(childFolderPath);
      dom.tiles.querySelector('[data-launch-app="fileexplorer"]').click();
      await waitFor(() => dom.windows.querySelector('[data-window-id="fileexplorer"] .file-explorer-screen'), 'File Explorer screen mount');
      const explorerWindow = dom.windows.querySelector('[data-window-id="fileexplorer"]');
      const screen = explorerWindow.querySelector('.file-explorer-screen');
      const pathInput = screen.querySelector('.fe-path');
      if (!pathInput || pathInput.value !== '/') throw new Error('FILE_EXPLORER_DEFAULT_PATH_MUST_BE_ROOT');
      const sidebarNodes = [...screen.querySelectorAll('.fe-nav-item')];
      const userFiles = sidebarNodes.find(item => item.dataset.navGroup === 'personal' && item.textContent.trim() === 'User files');
      if (!userFiles || userFiles.dataset.path !== '/home/munitos') throw new Error('FILE_EXPLORER_USER_FILES_SHORTCUT_INVALID');
      const rootFolderNodes = sidebarNodes.filter(item => item.dataset.navGroup === 'root');
      const expectedRootPaths = ['/etc','/home','/usr','/var','/tmp','/mnt','/mnt/c'];
      const expectedDriveLabels = ['This PC','Local Disk (C:)'];
      if (rootFolderNodes.length !== expectedRootPaths.length || expectedRootPaths.some(path => !rootFolderNodes.some(item => item.dataset.path === path && fsApi.stat(path)?.kind === 'dir'))
        || expectedDriveLabels.some(label => !rootFolderNodes.some(item => item.textContent.trim() === label)))
        throw new Error('FILE_EXPLORER_ROOT_FOLDER_SHORTCUTS_INVALID');
      pathInput.value = '/home/munitos/Documents';
      screen.querySelector('.fe-go').click();
      await waitFor(() => [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === samplePath), 'File Explorer file item');
      const toolbar = screen.querySelector('.fe-toolbar');
      const location = screen.querySelector('.fe-locationbar');
      const topChildren = Array.from(screen.children);
      if (!toolbar || !location || topChildren.indexOf(location) !== topChildren.indexOf(toolbar) + 1) throw new Error('EXPLORER_TOP_BARS_NOT_ADJACENT');
      if (screen.querySelector('.fe-actions,.fe-inspector,.fe-content-preview,.fe-drive-item,.fe-storage-drive')) throw new Error('REMOVED_EXPLORER_UI_REMAINS');
      if (/browser storage|local storage drive/i.test(screen.textContent)) throw new Error('BROWSER_STORAGE_DRIVE_TEXT_REMAINS');
      if (!screen.querySelector('.fe-statusbar')) throw new Error('THIN_STATUS_BAR_MISSING');
      const toolbarLabels = [...toolbar.querySelectorAll('button')].map(button => button.getAttribute('aria-label'));
      for (const label of ['Back','Up','Refresh','Upload files','New','Rename','Delete','Copy','Cut','Paste','Open with','Properties']) {
        if (!toolbarLabels.includes(label)) throw new Error(`EXPLORER_TOOLBAR_MISSING:${label}`);
      }
      if (toolbarLabels.filter(label => label === 'Delete').length !== 1) throw new Error('EXPLORER_DELETE_DUPLICATED');
      const propertiesButton = toolbar.querySelector('[aria-label="Properties"]');
      if (!propertiesButton || propertiesButton.querySelectorAll('svg').length !== 1 || propertiesButton.textContent.includes('!')) throw new Error('EXPLORER_PROPERTIES_ICON_INVALID');
      if (!toolbar.querySelector('[aria-label="Rename"] svg')) throw new Error('EXPLORER_RENAME_PENCIL_MISSING');
      const uploadCommand = toolbar.querySelector('[data-fe-action="upload"]');
      if (!uploadCommand || uploadCommand.querySelectorAll('svg').length !== 1) throw new Error('FILE_EXPLORER_UPLOAD_ICON_MISSING');
      uploadCommand.click();
      const explorerUploadPopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="fileexplorer"]')].find(window => window.querySelector('.munitos-popup-file') && window.querySelector('.window-title')?.textContent === 'File Explorer — Upload files'), 'FileExplorer central Upload popup');
      if (explorerUploadPopup.getAttribute('aria-modal') !== 'false' || explorerWindow.inert || !explorerUploadPopup.querySelector('.munitos-popup-file')?.multiple) throw new Error('FILE_EXPLORER_UPLOAD_POPUP_MODE_OR_INPUT_INVALID');
      explorerUploadPopup.querySelector('.munitos-popup-button')?.click();
      await waitFor(() => !explorerUploadPopup.isConnected, 'FileExplorer Upload popup cancels');

      const fileItem = [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === samplePath);
      if (!fileItem.querySelector('svg')) throw new Error('EXPLORER_FILE_SVG_MISSING');
      if (fileItem.querySelector('.fe-item-meta,.fe-item-size,.fe-item-kind')) throw new Error('EXPLORER_ITEM_SUBTITLE_REMAINS');
      const folderItemForClickGuard = [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === childFolderPath);
      if (!folderItemForClickGuard) throw new Error('EXPLORER_CLICK_GUARD_FOLDER_MISSING');
      fileItem.click();
      folderItemForClickGuard.click();
      if (dom.windows.querySelector('.app-window.is-child-window[data-identity-app-id="notepad"] .notepad-editor')) throw new Error('SINGLE_CLICKS_ON_DIFFERENT_ITEMS_TRIGGERED_OPEN');
      const selectedFolderAfterGuard = [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === childFolderPath);
      if (selectedFolderAfterGuard?.getAttribute('aria-selected') !== 'true') throw new Error('FILE_EXPLORER_SELECTION_DID_NOT_MOVE_TO_LAST_ITEM');
      screen.querySelector('.fe-main')?.click();
      if (explorerWindow.querySelector('.fe-item.is-selected') || explorerWindow.querySelector('.fe-selection')?.textContent !== 'No selection') throw new Error(`EMPTY_SPACE_CLICK_DID_NOT_CLEAR_SELECTION:selected=${explorerWindow.querySelector('.fe-item.is-selected')?.dataset.path || 'none'};label=${explorerWindow.querySelector('.fe-selection')?.textContent};target=${screen.querySelector('.fe-main')?.className}`);
      [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === samplePath)?.click();
      propertiesButton.click();
      const infoPopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="fileexplorer"]')].find(window => window.querySelector('.fe-popup-content')), 'File Explorer Properties child window');
      const info = infoPopup.querySelector('.fe-popup-content');
      if (!info || !['Name','Type','Path','Size','Modified','Created','Owner','Mode'].every(label => info.textContent.includes(label))) throw new Error('EXPLORER_PROPERTIES_DIALOG_INCOMPLETE');
      if (/Readable|Writable/.test(info.textContent)) throw new Error('EXPLORER_OBSOLETE_ACCESS_LABELS_REMAIN');
      if (explorerWindow.inert !== true || explorerWindow.getAttribute('aria-disabled') !== 'true') throw new Error('MANDATORY_PROPERTIES_POPUP_DID_NOT_DISABLE_PARENT');
      if (infoPopup.querySelector('.window-title')?.textContent !== 'File Explorer — Properties') throw new Error('POPUP_APPLICATION_IDENTITY_OR_SUFFIX_INVALID');
      const modalShield = dom.windows.querySelector(`.window-modal-shield[data-modal-parent="${explorerWindow.dataset.windowId}"]`);
      if (!modalShield || modalShield.style.width !== explorerWindow.style.width || modalShield.style.height !== explorerWindow.style.height) throw new Error('MODAL_PARENT_SHIELD_GEOMETRY_INVALID');
      modalShield.click();
      if (!infoPopup.isConnected || explorerWindow.inert !== true) throw new Error('MODAL_SHIELD_ALLOWED_PARENT_INTERACTION');
      infoPopup.querySelector('.fe-dialog-button')?.click();
      await waitFor(() => !dom.windows.querySelector('.app-window.is-child-window[data-identity-app-id="fileexplorer"]') && explorerWindow.inert === false, 'Properties popup closes and unlocks Explorer');

      const differentTargetPath = '/home/munitos/Documents/Another target.txt';
      fsApi.createFile(differentTargetPath, 'Different item must not activate a double-click.');
      toolbar.querySelector('[data-fe-action="refresh"]')?.click();
      const firstDifferentTarget = await waitFor(() => [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === samplePath), 'first target for different-item click regression');
      firstDifferentTarget.click();
      const secondDifferentTarget = await waitFor(() => [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === differentTargetPath), 'second target for different-item click regression');
      secondDifferentTarget.click();
      if (dom.windows.querySelector('.app-window.is-child-window[data-identity-app-id="notepad"] .notepad-editor')) throw new Error('TWO_DIFFERENT_ITEMS_MUST_NOT_TRIGGER_OPEN');
      const fileToOpen = await waitFor(() => [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === samplePath), 'File Explorer item to open');
      fileToOpen.click();
      const sameFileSecondClick = await waitFor(() => [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === samplePath), 'same file second click target');
      sameFileSecondClick.click();
      const notepadWindow = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"]')].find(window => window.querySelector('.notepad-editor')), 'Notepad document child window opened by File Explorer double click');
      const editor = notepadWindow.querySelector('.notepad-editor');
      await waitFor(() => editor.value === 'First line from File Explorer.', 'Notepad child document received file path and loaded text');
      if (!notepadWindow.querySelector('.window-title')?.textContent.endsWith(samplePath.split('/').pop())) throw new Error(`NOTEPAD_DOCUMENT_POPUP_TITLE_MISSING_FILE_NAME:${notepadWindow.querySelector('.window-title')?.textContent}`);
      const secondDocumentPath = '/home/munitos/Documents/Second Notepad Document.txt';
      fsApi.createFile(secondDocumentPath, 'Second independent document.');
      await runtime.sandbox.MUNITOSNotepadAPI.open(secondDocumentPath);
      const secondDocumentWindow = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"]')].find(window => window !== notepadWindow && window.querySelector('.notepad-editor') && window.querySelector('.window-title')?.textContent.endsWith('Second Notepad Document.txt')), 'Notepad opens a second independent document window');
      await waitFor(() => secondDocumentWindow.querySelector('.notepad-editor').value === 'Second independent document.', 'second Notepad document loads independently');
      if (notepadWindow.querySelector('.notepad-editor').value !== 'First line from File Explorer.') throw new Error('OPENING_SECOND_DOCUMENT_REPLACED_FIRST_DOCUMENT');
      secondDocumentWindow.querySelector('[data-window-action="close"]')?.click();
      await waitFor(() => !secondDocumentWindow.isConnected && notepadWindow.isConnected, 'closing second document keeps first document open');

      if (JSON.stringify(Object.keys(runtime.sandbox.MUNITOSNotepadAPI || {}).sort()) !== JSON.stringify(['open'])) throw new Error('NOTEPAD_PUBLIC_API_MUST_ONLY_EXPOSE_OPEN');
      if (JSON.stringify(Object.keys(runtime.sandbox.MUNITOSFileExplorerAPI || {}).sort()) !== JSON.stringify(['selectFile','selectFolder'])) throw new Error('EXPLORER_PICKER_API_SURFACE_INVALID');
      if (!['File','Edit','Format','View','Help'].every(label => [...notepadWindow.querySelectorAll('.notepad-menu-button')].some(item => item.textContent.trim() === label))) throw new Error('NOTEPAD_MENU_BAR_INCOMPLETE');

      const chooseNotepadMenu = (menuName, actionName) => {
        const trigger = [...notepadWindow.querySelectorAll('.notepad-menu-button')].find(item => item.textContent.trim() === menuName);
        trigger?.click();
        const action = [...notepadWindow.querySelectorAll('.notepad-menu-item')].find(item => item.querySelector('.notepad-menu-item-label')?.textContent.trim() === actionName);
        if (!action) throw new Error(`NOTEPAD_MENU_ACTION_MISSING:${menuName}/${actionName}`);
        action.click();
        return action;
      };
      chooseNotepadMenu('Help', 'View Help');
      const helpPopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"]')].find(window => window.querySelector('.notepad-help-content')), 'Notepad Help popup');
      if (!/Keyboard shortcuts|Ctrl \+ S|Save As/.test(helpPopup.textContent)) throw new Error('NOTEPAD_HELP_CONTENT_INCOMPLETE');
      if (notepadWindow.inert !== true || helpPopup.querySelector('.window-title')?.textContent !== 'Notepad — Notepad Help') throw new Error('NOTEPAD_HELP_MODAL_IDENTITY_OR_PARENT_LOCK_INVALID');
      helpPopup.querySelector('.notepad-help-content button')?.click();
      await waitFor(() => notepadWindow.inert === false && !helpPopup.isConnected, 'Notepad Help closes');
      chooseNotepadMenu('Help', 'About Notepad');
      const aboutPopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"]')].find(window => /Notepad for MUNITOS/.test(window.textContent)), 'Notepad About popup');
      if (aboutPopup.querySelector('.window-title')?.textContent !== 'Notepad — About Notepad') throw new Error('NOTEPAD_ABOUT_TITLE_INVALID');
      aboutPopup.querySelector('.munitos-popup-button')?.click();
      await waitFor(() => notepadWindow.inert === false && !aboutPopup.isConnected, 'Notepad About closes');

      chooseNotepadMenu('Format', 'Font…');
      const fontPopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"]')].find(window => window.querySelector('.munitos-popup-select')), 'Notepad Font Select popup');
      const fontSelect = fontPopup.querySelector('.munitos-popup-select');
      if (!fontSelect || fontPopup.querySelectorAll('.munitos-popup-select option').length < 6 || notepadWindow.inert !== true) throw new Error('NOTEPAD_FONT_SELECT_POPUP_INVALID');
      fontSelect.value = 'Georgia, serif';
      [...fontPopup.querySelectorAll('.munitos-popup-button')].find(button => button.textContent.trim() === 'Apply')?.click();
      await waitFor(() => !fontPopup.isConnected && notepadWindow.inert === false && editor.style.fontFamily === 'Georgia, serif', 'Notepad Font Select applies');

      chooseNotepadMenu('Edit', 'Find…');
      const findPopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"]')].find(window => window.querySelector('.notepad-find-input')), 'Notepad persistent Find popup');
      const findInput = findPopup.querySelector('.notepad-find-input');
      findInput.value = 'line';
      const findNext = [...findPopup.querySelectorAll('.munitos-popup-button')].find(button => button.textContent.trim() === 'Find Next');
      findNext.click();
      if (!findPopup.isConnected || editor.selectionEnd <= editor.selectionStart) throw new Error('NOTEPAD_FIND_POPUP_CLOSED_OR_DID_NOT_SELECT_MATCH');
      findNext.click();
      if (!findPopup.isConnected) throw new Error('NOTEPAD_FIND_POPUP_NOT_PERSISTENT');
      [...findPopup.querySelectorAll('.munitos-popup-button')].find(button => button.textContent.trim() === 'Cancel')?.click();
      await waitFor(() => !findPopup.isConnected, 'Notepad Find closes only on Cancel');

      const fileMenuTrigger = [...notepadWindow.querySelectorAll('.notepad-menu-button')].find(item => item.textContent.trim() === 'File');
      fileMenuTrigger?.click();
      const fileMenuActions = [...notepadWindow.querySelectorAll('.notepad-menu-item .notepad-menu-item-label')].map(item => item.textContent.trim());
      if (fileMenuActions.some(label => /Page Setup/i.test(label))) throw new Error('NOTEPAD_PAGE_SETUP_MUST_BE_REMOVED');
      fileMenuTrigger?.click();
      chooseNotepadMenu('File', 'Print…');
      if (printCalls !== 1 || !runtime.document.getElementById('munitos-notepad-print-stage')) throw new Error('NOTEPAD_PRINT_DID_NOT_CREATE_PRINT_STAGE');
      runtime.sandbox.dispatchEvent(new QAEvent('afterprint'));
      if (runtime.document.getElementById('munitos-notepad-print-stage')) throw new Error('NOTEPAD_PRINT_STAGE_CLEANUP_FAILED');

      editor.value = 'Edited in Notepad.\nSaved through the Notepad application.';
      editor.dispatchEvent(new QAEvent('input', { bubbles: true }));
      chooseNotepadMenu('File', 'Save');
      await waitFor(() => {
        const value = fsApi.read(samplePath);
        const text = typeof value === 'string' ? value : new TextDecoder().decode(value instanceof Uint8Array ? value : new Uint8Array(value));
        return text.replace(/\r/g, '') === 'Edited in Notepad.\nSaved through the Notepad application.';
      }, 'Notepad saved text to the VFS file');

      const folderPickerPromise = runtime.sandbox.MUNITOSFileExplorerAPI.selectFolder({ startPath: '/home/munitos', title: 'Select folder' });
      const folderPopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="fileexplorer"]')].find(window => window.querySelector('.file-explorer-screen[data-picker-mode="folder"]')), 'File Explorer optional folder picker');
      const folderScreen = folderPopup.querySelector('.file-explorer-screen');
      if (folderPopup.getAttribute('aria-modal') !== 'false' || explorerWindow.inert) throw new Error('OPTIONAL_FOLDER_PICKER_BLOCKED_PARENT');
      if (!folderScreen.querySelector('.fe-toolbar') || !folderScreen.querySelector('.fe-locationbar') || !folderScreen.querySelector('.fe-sidebar') || !folderScreen.querySelector('.fe-statusbar')) throw new Error('PICKER_CHROME_MISSING');
      const folderPopupId = folderPopup.dataset.windowId;
      const folderMinimize = folderPopup.querySelector('[data-window-action="minimize"]');
      const folderTaskbarButton = () => dom.taskbarApps.querySelector(`[data-window-toggle="${folderPopupId}"]`);
      if (!folderMinimize || folderMinimize.hidden || !folderTaskbarButton()) throw new Error('MODELESS_POPUP_TASKBAR_ENTRY_OR_MINIMIZE_MISSING');
      folderMinimize.click();
      await waitFor(() => folderPopup.hidden && folderTaskbarButton(), 'Modeless popup minimizes to the taskbar');
      folderTaskbarButton().click();
      await waitFor(() => !folderPopup.hidden, 'Modeless popup restores from the taskbar');
      if (!folderScreen.querySelector('.fe-pickerbar').hidden || folderScreen.querySelector('.fe-pickerbar button')) throw new Error('PICKER_BOTTOM_BAR_SHOULD_WAIT_FOR_SELECTION');
      for (const action of ['back','up','refresh']) if (!folderScreen.querySelector(`[data-fe-action="${action}"]`)) throw new Error(`PICKER_NAVIGATION_COMMAND_MISSING:${action}`);
      for (const action of ['new','rename','delete','copy','cut','paste','info']) if (!folderScreen.querySelector(`[data-fe-action="${action}"]`)) throw new Error(`PICKER_EDIT_COMMAND_MISSING:${action}`);
      const documentsFolder = await waitFor(() => [...folderScreen.querySelectorAll('.fe-item')].find(item => item.dataset.path === '/home/munitos/Documents'), 'Documents folder in picker');
      documentsFolder.click();
      const folderLabels = [...folderScreen.querySelectorAll('.fe-pickerbar button')].map(button => button.textContent.trim());
      if (folderLabels.join('|') !== 'Select Folder') throw new Error(`PICKER_FOLDER_ACTIONS:${folderLabels.join('|')}`);
      folderScreen.querySelector('.fe-pickerbar button')?.click();
      const selectedFolder = await folderPickerPromise;
      if (selectedFolder !== '/home/munitos/Documents') throw new Error(`FOLDER_PICKER_RESULT:${selectedFolder}`);
      await waitFor(() => !folderPopup.isConnected, 'Folder picker closes');

      const folderIgnorePromise = runtime.sandbox.MUNITOSFileExplorerAPI.selectFolder({ startPath: '/home/munitos/Documents', title: 'Choose folder' });
      const ignorePopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="fileexplorer"]')].find(window => window.querySelector('.file-explorer-screen[data-picker-mode="folder"]')), 'Folder picker for file double-click isolation');
      const ignoreScreen = ignorePopup.querySelector('.file-explorer-screen');
      const ignoredFile = await waitFor(() => [...ignoreScreen.querySelectorAll('.fe-item')].find(item => item.dataset.path === samplePath), 'file in folder picker');
      ignoredFile.click();
      const ignoredFileSecondClick = await waitFor(() => [...ignoreScreen.querySelectorAll('.fe-item')].find(item => item.dataset.path === samplePath), 'same file second click in folder picker');
      ignoredFileSecondClick.click();
      const pickerNotepadDocuments = dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"] .notepad-editor').length;
      const pickerMainNotepad = Boolean(dom.windows.querySelector('[data-window-id="notepad"]'));
      if (!ignorePopup.isConnected || pickerNotepadDocuments !== 1 || pickerMainNotepad) throw new Error(`FOLDER_PICKER_DOUBLE_CLICK_OPENED_NOTEPAD:open=${ignorePopup.isConnected};documents=${pickerNotepadDocuments};main=${pickerMainNotepad}`);
      const childFolder = await waitFor(() => [...ignoreScreen.querySelectorAll('.fe-item')].find(item => item.dataset.path === childFolderPath), 'child folder in folder picker');
      childFolder.click();
      ignoreScreen.querySelector('.fe-pickerbar button')?.click();
      const selectedNestedFolder = await folderIgnorePromise;
      if (selectedNestedFolder !== childFolderPath) throw new Error(`NESTED_FOLDER_PICKER_RESULT:${selectedNestedFolder}`);
      await waitFor(() => !ignorePopup.isConnected, 'folder picker ignores file double-click and closes after folder selection');

      const filePickerPromise = runtime.sandbox.MUNITOSFileExplorerAPI.selectFile({ startPath: '/home/munitos/Documents' });
      const filePopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="fileexplorer"]')].find(window => window.querySelector('.file-explorer-screen[data-picker-mode="file"]')), 'File Explorer file picker');
      const fileScreen = filePopup.querySelector('.file-explorer-screen');
      const pickerFile = await waitFor(() => [...fileScreen.querySelectorAll('.fe-item')].find(item => item.dataset.path === samplePath), 'File picker sample file');
      pickerFile.click();
      const pickerFileSecondClick = await waitFor(() => [...fileScreen.querySelectorAll('.fe-item')].find(item => item.dataset.path === samplePath), 'same file second click in file picker');
      pickerFileSecondClick.click();
      const selectedFile = await filePickerPromise;
      if (selectedFile !== samplePath) throw new Error(`FILE_PICKER_RESULT:${selectedFile}`);
      await waitFor(() => !filePopup.isConnected, 'file picker completes on double-click');

      chooseNotepadMenu('File', 'New');
      const newDocumentWindow = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"]')].find(window => window !== notepadWindow && window.querySelector('.notepad-editor') && window.querySelector('.window-title')?.textContent.endsWith('Untitled')), 'Notepad New opens a separate blank document');
      const newDocumentEditor = newDocumentWindow.querySelector('.notepad-editor');
      await waitFor(() => newDocumentEditor.value === '', 'Notepad New document starts blank without replacing the open file');
      newDocumentEditor.value = 'Saved as a new document through the File Explorer picker.';
      newDocumentEditor.dispatchEvent(new QAEvent('input', { bubbles: true }));
      const chooseNewDocumentMenu = (menuName, actionName) => {
        const trigger = [...newDocumentWindow.querySelectorAll('.notepad-menu-button')].find(item => item.textContent.trim() === menuName);
        trigger?.click();
        const action = [...newDocumentWindow.querySelectorAll('.notepad-menu-item')].find(item => item.querySelector('.notepad-menu-item-label')?.textContent.trim() === actionName);
        if (!action) throw new Error(`NOTEPAD_NEW_DOC_MENU_ACTION_MISSING:${menuName}/${actionName}`);
        action.click();
      };
      chooseNewDocumentMenu('File', 'Save As…');
      const saveAsPrompt = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"]')].find(window => window.querySelector('.munitos-popup-input') && window.querySelector('.window-title')?.textContent === 'Notepad — Save As'), 'Notepad Save As prompt');
      if (newDocumentWindow.inert !== true || saveAsPrompt.querySelector('.window-title')?.textContent !== 'Notepad — Save As') throw new Error('SAVE_AS_FILENAME_PROMPT_MUST_BE_MODAL');
      const nameInput = saveAsPrompt.querySelector('.munitos-popup-input');
      nameInput.value = 'New Text Document.txt';
      [...saveAsPrompt.querySelectorAll('.munitos-popup-button')].find(button => button.textContent.trim() === 'Continue')?.click();
      await waitFor(() => !saveAsPrompt.isConnected && newDocumentWindow.inert === false, 'Save As prompt unlocks its Notepad document');
      const saveAsPicker = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="fileexplorer"]')].find(window => window.querySelector('.file-explorer-screen[data-picker-mode="folder"]')), 'Save As optional folder picker');
      const saveAsScreen = saveAsPicker.querySelector('.file-explorer-screen');
      if (saveAsPicker.getAttribute('aria-modal') !== 'true' || newDocumentWindow.inert !== true || explorerWindow.inert) throw new Error('SAVE_AS_PICKER_MUST_BE_MODAL_ON_NOTEPAD_DOCUMENT_ONLY');
      const documentsForSave = await waitFor(() => [...saveAsScreen.querySelectorAll('.fe-item')].find(item => item.dataset.path === '/home/munitos/Documents'), 'Documents folder for Save As');
      documentsForSave.click();
      saveAsScreen.querySelector('.fe-pickerbar button')?.click();
      await waitFor(() => !saveAsPicker.isConnected, 'Save As picker completes');
      const savedAsPath = '/home/munitos/Documents/New Text Document.txt';
      await waitFor(() => {
        const value = fsApi.read(savedAsPath);
        if (value == null) return false;
        const text = typeof value === 'string' ? value : new TextDecoder().decode(value instanceof Uint8Array ? value : new Uint8Array(value));
        return text.replace(/\r/g, '') === 'Saved as a new document through the File Explorer picker.';
      }, 'Notepad Save As writes through selected folder').catch(error => {
        const value = fsApi.read(savedAsPath);
        const stored = value == null ? null : typeof value === 'string' ? value : new TextDecoder().decode(value instanceof Uint8Array ? value : new Uint8Array(value));
        throw new Error(`${error.message}; pathExists=${fsApi.exists(savedAsPath)}; stored=${JSON.stringify(stored)}; documents=${JSON.stringify(fsApi.list('/home/munitos/Documents').map(item => item.name))}; console=${JSON.stringify(context.consoleRecords)}`);
      });

      const renamedItem = await waitFor(() => [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === samplePath), 'sample in primary FileExplorer');
      renamedItem.click();
      toolbar.querySelector('[aria-label="Rename"]')?.click();
      const renamePrompt = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="fileexplorer"]')].find(window => window.querySelector('.munitos-popup-input')), 'File Explorer Rename Prompt');
      const renameInput = renamePrompt.querySelector('.munitos-popup-input');
      renameInput.value = 'Explorer Renamed.txt';
      renamePrompt.querySelector('.munitos-popup-button.is-primary')?.click();
      await waitFor(() => !renamePrompt.isConnected && fsApi.exists('/home/munitos/Documents/Explorer Renamed.txt') && !fsApi.exists(samplePath), 'File Explorer central Prompt rename');

      toolbar.querySelector('[aria-label="New"]')?.click();
      const newChoice = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="fileexplorer"]')].find(window => window.querySelector('.munitos-popup-panel')), 'New item Choice popup');
      if (!explorerWindow.inert) throw new Error('MANDATORY_NEW_CHOICE_DID_NOT_DISABLE_EXPLORER');
      [...newChoice.querySelectorAll('.munitos-popup-button')].find(button => button.textContent.trim() === 'New file')?.click();
      const newPrompt = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="fileexplorer"]')].find(window => window.querySelector('.munitos-popup-input')), 'New file Prompt popup');
      newPrompt.querySelector('.munitos-popup-input').value = 'Created by Popup.txt';
      newPrompt.querySelector('.munitos-popup-button.is-primary')?.click();
      await waitFor(() => fsApi.exists('/home/munitos/Documents/Created by Popup.txt'), 'FileExplorer creates file via Prompt');

      const createdItem = await waitFor(() => [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === '/home/munitos/Documents/Created by Popup.txt'), 'created file item');
      createdItem.click();
      toolbar.querySelector('[aria-label="Delete"]')?.click();
      const deletePrompt = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="fileexplorer"]')].find(window => window.querySelector('.munitos-popup-panel')), 'File Explorer Delete confirmation');
      const deleteButtons = [...deletePrompt.querySelectorAll('.munitos-popup-button')].map(button => button.textContent.trim()).sort();
      if (deleteButtons.join('|') !== 'Cancel|Delete') throw new Error(`DELETE_CONFIRM_BUTTONS:${deleteButtons.join('|')}`);
      deletePrompt.querySelector('.munitos-popup-button.is-primary')?.click();
      await waitFor(() => fsApi.exists('/home/munitos/Documents/Created by Popup.txt') === false, 'Delete confirmation removes selected file');

      const clipboardProbe = '/home/munitos/Documents/Clipboard removal probe.txt';
      fsApi.createFile(clipboardProbe, 'temporary clipboard test');
      toolbar.querySelector('[data-fe-action="refresh"]')?.click();
      const clipboardItem = await waitFor(() => [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === clipboardProbe), 'Clipboard removal probe appears');
      clipboardItem.click();
      toolbar.querySelector('[data-fe-action="copy"]')?.click();
      if (toolbar.querySelector('[data-fe-action="paste"]')?.disabled) throw new Error('FILE_EXPLORER_COPY_DID_NOT_SET_CLIPBOARD');
      fsApi.remove(clipboardProbe);
      await waitFor(() => toolbar.querySelector('[data-fe-action="paste"]')?.disabled === true && /Clipboard cleared/.test(explorerWindow.querySelector('.fe-status')?.textContent || ''), 'External file deletion clears FileExplorer clipboard');

      const openWithPath = '/home/munitos/Documents/Open With Integration.txt';
      fsApi.createFile(openWithPath, 'Opened through the VFS file association.');
      toolbar.querySelector('[data-fe-action="refresh"]')?.click();
      const openWithItem = await waitFor(() => [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === openWithPath), 'Open With integration file');
      openWithItem.click();
      const openWithButton = toolbar.querySelector('[data-fe-action="openWith"]');
      if (!openWithButton || openWithButton.disabled || openWithButton.hidden) throw new Error('OPEN_WITH_TOOLBAR_ACTION_NOT_AVAILABLE_FOR_FILE');
      openWithButton.click();
      const openWithPopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="fileexplorer"]')].find(window => window.querySelector('.munitos-popup-button') && window.querySelector('.window-title')?.textContent === 'File Explorer — Open with'), 'Open With application picker');
      const notepadChoice = [...openWithPopup.querySelectorAll('.munitos-popup-button')].find(button => button.textContent.trim() === 'Notepad');
      if (!notepadChoice) throw new Error('OPEN_WITH_NOTEPAD_CHOICE_MISSING');
      notepadChoice.click();
      const openWithDocument = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"]')].find(window => window !== notepadWindow && window.querySelector('.notepad-editor') && window.querySelector('.window-title')?.textContent.endsWith('Open With Integration.txt')), 'Notepad opened selected file through application file handler');
      await waitFor(() => openWithDocument.querySelector('.notepad-editor').value === 'Opened through the VFS file association.', 'Open With document contents');
      const defaultAppPopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="fileexplorer"]')].find(window => window.querySelector('.window-title')?.textContent === 'File Explorer — Default application'), 'Open With default association prompt');
      [...defaultAppPopup.querySelectorAll('.munitos-popup-button')].find(button => button.textContent.trim() === 'Set as default')?.click();
      await waitFor(() => JSON.parse(fsApi.read('/home/munitos/.config/munitos/FileExplorer.json')).defaultApplications?.txt === 'notepad', 'VFS default application association persisted');
      const defaultOpenPath = '/home/munitos/Documents/Default Association Integration.txt';
      fsApi.createFile(defaultOpenPath, 'Opened with the configured default application.');
      toolbar.querySelector('[data-fe-action="refresh"]')?.click();
      const defaultOpenItem = await waitFor(() => [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === defaultOpenPath), 'default association test file');
      defaultOpenItem.click();
      [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === defaultOpenPath)?.click();
      const defaultOpenDocument = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"]')].find(window => window !== notepadWindow && window !== openWithDocument && window.querySelector('.notepad-editor') && window.querySelector('.window-title')?.textContent.endsWith('Default Association Integration.txt')), 'default VFS file association opened selected document');
      await waitFor(() => defaultOpenDocument.querySelector('.notepad-editor').value === 'Opened with the configured default application.', 'default application document content');

      const executablePath = '/home/munitos/Documents/Notepad Launcher.exe';
      fsApi.createFile(executablePath, JSON.stringify({
        format: 'MUNITOS.EXECUTABLE', version: 1, applicationId: 'notepad',
        entry: 'registered-application', icon: '/opt/munitos/apps/notepad/icon.svg', nativeWindowsBinary: false
      }));
      toolbar.querySelector('[data-fe-action="refresh"]')?.click();
      let executableItem = await waitFor(() => [...explorerWindow.querySelectorAll('.fe-item')].find(item => item.dataset.path === executablePath), 'virtual executable appears in File Explorer');
      const executableIcon = executableItem.querySelector('.file-explorer-icon');
      if (executableIcon?.dataset.applicationId !== 'notepad' || !executableIcon.querySelector('img'))
        throw new Error(`VIRTUAL_EXE_APPLICATION_ICON_METADATA_MISSING:${JSON.stringify(executableIcon?.dataset || {})}`);
      executableItem.click(); executableItem.click();
      const launchedNotepad = await waitFor(() => dom.windows.querySelector('[data-window-id="notepad"]'), 'virtual .exe descriptor launches registered Notepad application');
      if (!launchedNotepad.querySelector('.window-content')) throw new Error('VIRTUAL_EXE_LAUNCH_WINDOW_INVALID');
      const descriptorReadBack = JSON.parse(fsApi.read(executablePath));
      if (descriptorReadBack.nativeWindowsBinary !== false || descriptorReadBack.applicationId !== 'notepad') throw new Error('VIRTUAL_EXE_DESCRIPTOR_CHANGED');

      const notepadManifest = JSON.parse(await fs.readFile(path.join(root, 'assets/js/apps/notepad/notepad.json'), 'utf8'));
      const explorerManifest = JSON.parse(await fs.readFile(path.join(root, 'assets/js/apps/fileexplorer/fileexplorer.json'), 'utf8'));
      if (notepadManifest.defaultInstalled !== true || notepadManifest.id !== 'notepad') throw new Error('NOTEPAD_NOT_PREINSTALLED');
      if (explorerManifest.name !== 'File Explorer' || explorerManifest.id !== 'fileexplorer') throw new Error('FILE_EXPLORER_MANIFEST_INVALID');
      return {
        explorerToolbar: toolbarLabels, duplicateHeaderRemoved: !screen.querySelector('.fe-titlebar'),
        pickerChromePreserved: true, modalAndModelessPopups: true, metadataDialog: true,
        doubleClickOpensNotepad: true, folderPickerDoubleClickIgnored: true,
        notepadPublicApi: Object.keys(runtime.sandbox.MUNITOSNotepadAPI), savedTextViaNotepad: true,
        folderPicker: selectedFolder, nestedFolderPicker: selectedNestedFolder, filePicker: selectedFile,
        saveAsPath: savedAsPath, renamedThroughPopup: true, createDeleteThroughPopup: true,
        helpAndAbout: true, notepadPreinstalled: true,
        openWithAndDefaultAssociation: true, virtualExeLaunch: true, executableApplicationId: 'notepad'
      };
    } finally { await closeDesktop(context); }
  }));

  outcomes.push(await runCase('desktop-shell:popup-owner-lifecycle-nesting', 'Popup identity is independent from the running app; only the declared owner is locked; arbitrarily nested modal chains and popup lifetimes remain valid when owners close.', async () => {
    const context = await createDesktop(root);
    try {
      const { runtime, dom } = context;
      const api = runtime.sandbox.MUNITOSApplicationsAPI;
      api.launch('notepad');
      api.launch('settings');
      const notepadWindow = await waitFor(() => dom.windows.querySelector('[data-window-id="notepad"]'), 'main Notepad owner window');
      const settingsWindow = await waitFor(() => dom.windows.querySelector('[data-window-id="settings"]'), 'unrelated Settings window');

      const explorerPopupPromise = api.popup.open({
        appId: 'fileexplorer', ownerWindowId: 'notepad', mode: 'mandatory',
        titleSuffix: 'Nested ownership test', kind: 'content',
        render: ({ root: host }) => { host.textContent = 'File Explorer popup without launching its main app.'; }
      });
      explorerPopupPromise.catch(() => {});
      const explorerPopup = await waitFor(() => dom.windows.querySelector('.app-window.is-child-window[data-identity-app-id="fileexplorer"]'), 'FileExplorer identity popup without main FileExplorer launch');
      if (dom.windows.querySelector('[data-window-id="fileexplorer"]')) throw new Error('POPUP_IDENTITY_MUST_NOT_LAUNCH_MAIN_FILE_EXPLORER');
      if (notepadWindow.inert !== true || settingsWindow.inert === true) throw new Error('MANDATORY_POPUP_MUST_LOCK_ONLY_DECLARED_NOTEPAD_OWNER');
      const firstPopupId = explorerPopup.dataset.windowId;
      if (!firstPopupId || !dom.taskbarApps.querySelector(`[data-window-toggle="${firstPopupId}"]`)) throw new Error('FIRST_POPUP_MISSING_TASKBAR_ENTRY');

      const nestedPromise = api.popup.confirm({
        appId: 'notepad', ownerWindowId: firstPopupId, mode: 'mandatory',
        titleSuffix: 'Nested confirmation', message: 'A popup opened by another popup.',
        confirmLabel: 'Continue', cancelLabel: 'Cancel'
      });
      nestedPromise.catch(() => {});
      const nestedPopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"]')].find(item => item.dataset.windowId !== notepadWindow.dataset.windowId), 'nested modal popup');
      const nestedPopupId = nestedPopup.dataset.windowId;
      const deepPromise = api.popup.open({
        appId: 'settings', ownerWindowId: nestedPopupId, mode: 'mandatory',
        titleSuffix: 'Third nested level', kind: 'content',
        render: ({ root: host }) => { host.textContent = 'A third modal level.'; }
      });
      deepPromise.catch(() => {});
      const deepPopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="settings"]')].find(item => item.dataset.windowId !== settingsWindow.dataset.windowId), 'third nested modal popup');
      const deepPopupId = deepPopup.dataset.windowId;
      if (explorerPopup.inert !== true || nestedPopup.inert !== true || notepadWindow.inert !== true || settingsWindow.inert === true) throw new Error('THREE_LEVEL_MODAL_CHAIN_LOCK_SCOPE_INVALID');

      notepadWindow.querySelector('[data-window-action="close"]')?.click();
      await waitFor(() => !notepadWindow.isConnected, 'closing root Notepad owner');
      if (!explorerPopup.isConnected || !nestedPopup.isConnected || !deepPopup.isConnected || explorerPopup.inert !== true || nestedPopup.inert !== true) throw new Error('CLOSING_CREATOR_MUST_NOT_CLOSE_OR_UNLOCK_NESTED_POPUPS');

      api.popup.close(firstPopupId);
      await waitFor(() => !explorerPopup.isConnected && nestedPopup.isConnected && nestedPopup.inert === true, 'closing intermediate owner while deeper modal remains');
      if (nestedPopup.dataset.ownerWindowId || nestedPopup.getAttribute('aria-modal') !== 'false') throw new Error('DETACHED_INTERMEDIATE_POPUP_DID_NOT_BECOME_MODELESS');
      if (!nestedPopup.querySelector('[data-window-action="minimize"]') || nestedPopup.querySelector('[data-window-action="minimize"]').hidden) throw new Error('DETACHED_INTERMEDIATE_POPUP_CANNOT_MINIMIZE');

      api.popup.close(nestedPopupId);
      await waitFor(() => !nestedPopup.isConnected && deepPopup.isConnected && deepPopup.getAttribute('aria-modal') === 'false', 'closing second owner while final popup survives');
      if (deepPopup.dataset.ownerWindowId || deepPopup.inert || !deepPopup.querySelector('[data-window-action="minimize"]') || deepPopup.querySelector('[data-window-action="minimize"]').hidden) throw new Error('DETACHED_DEEP_POPUP_LIFECYCLE_INVALID');

      const fourthPromise = api.popup.open({
        appId: 'notepad', ownerWindowId: deepPopupId, mode: 'mandatory',
        titleSuffix: 'Fourth nested level', kind: 'content',
        render: ({ root: host }) => { host.textContent = 'A popup opened after its previous owner was detached.'; }
      });
      fourthPromise.catch(() => {});
      const fourthPopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"]')].find(item => item.dataset.windowId !== notepadWindow.dataset.windowId), 'fourth modal level after detachment');
      if (deepPopup.inert !== true) throw new Error('DETACHED_POPUP_CANNOT_OWN_A_NEW_MODAL_CHILD');
      api.popup.close(deepPopupId);
      await waitFor(() => !deepPopup.isConnected && fourthPopup.isConnected && fourthPopup.getAttribute('aria-modal') === 'false', 'closing detached creator leaves fourth popup alive');

      const fourthId = fourthPopup.dataset.windowId;
      const fourthMinimize = fourthPopup.querySelector('[data-window-action="minimize"]');
      if (!fourthMinimize || fourthMinimize.hidden || !dom.taskbarApps.querySelector(`[data-window-toggle="${fourthId}"]`)) throw new Error('DETACHED_POPUP_MISSING_TASKBAR_OR_MINIMIZE');
      fourthMinimize.click();
      await waitFor(() => fourthPopup.hidden, 'detached fourth popup minimizes');
      dom.taskbarApps.querySelector(`[data-window-toggle="${fourthId}"]`)?.click();
      await waitFor(() => !fourthPopup.hidden, 'detached fourth popup restores from taskbar');
      fourthPopup.querySelector('[data-window-action="close"]')?.click();
      await waitFor(() => !fourthPopup.isConnected, 'detached fourth popup closes');

      const optionalPromise = api.popup.open({
        appId: 'notepad', ownerWindowId: 'settings', mode: 'optional',
        titleSuffix: 'Optional survivor', kind: 'content',
        render: ({ root: host }) => { host.textContent = 'An optional child survives its creator.'; }
      });
      optionalPromise.catch(() => {});
      const optionalPopup = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="notepad"]')].find(item => item.textContent.includes('An optional child survives its creator.')), 'optional independent popup');
      const optionalId = optionalPopup.dataset.windowId;
      settingsWindow.querySelector('[data-window-action="close"]')?.click();
      await waitFor(() => !settingsWindow.isConnected && optionalPopup.isConnected, 'optional popup survives main Settings close');
      if (optionalPopup.dataset.ownerWindowId || optionalPopup.getAttribute('aria-modal') !== 'false') throw new Error('OPTIONAL_SURVIVOR_RETAINED_STALE_OWNER');
      optionalPopup.querySelector('[data-window-action="close"]')?.click();
      await waitFor(() => !optionalPopup.isConnected, 'optional survivor closes');
      return { identityIndependentOfMainLaunch: true, exactOwnerOnlyLocked: true, nestedModalLevels: 4, intermediateOwnerCloseDetachesChild: true, creatorCloseKeepsDescendants: true, detachedPopupCanOwnNewChild: true, taskbarLifetimeIndependent: true, optionalPopupSurvivesCreator: true };
    } finally { await closeDesktop(context); }
  }));

  outcomes.push(await runCase('desktop-shell:menu-interaction', 'Start button, Escape, outside pointer and tile activation keep the Start Menu state consistent.', async () => {
    const menuContext = await createDesktop(root, { modules: {
      settings: async ({ root: appRoot }) => { appRoot.textContent = 'Settings mounted'; return () => {}; }
    } });
    try {
      const { runtime, dom } = menuContext;
      if (dom.startButton.getAttribute('aria-controls') !== 'start-menu' || dom.startButton.getAttribute('aria-expanded') !== 'false') throw new Error('START_BUTTON_ACCESSIBILITY_INITIAL_STATE');
      dom.startButton.click();
      if (dom.startMenu.hidden || dom.startButton.getAttribute('aria-expanded') !== 'true') throw new Error('START_BUTTON_DID_NOT_OPEN_MENU_OR_UPDATE_ARIA');
      runtime.document.dispatchEvent(new QAEvent('keydown', { key: 'Escape' }));
      if (!dom.startMenu.hidden || dom.startButton.getAttribute('aria-expanded') !== 'false') throw new Error('ESCAPE_DID_NOT_CLOSE_MENU_OR_RESET_ARIA');
      dom.startButton.click();
      dom.startMenu.dispatchEvent(new QAEvent('pointerdown', { bubbles: true }));
      if (dom.startMenu.hidden) throw new Error('INSIDE_POINTER_SHOULD_NOT_CLOSE_MENU');
      runtime.document.body.dispatchEvent(new QAEvent('pointerdown', { bubbles: true }));
      if (!dom.startMenu.hidden || dom.startButton.getAttribute('aria-expanded') !== 'false') throw new Error('OUTSIDE_POINTER_DID_NOT_CLOSE_MENU_OR_RESET_ARIA');
      dom.startButton.click();
      dom.tiles.querySelector('[data-launch-app="settings"]').click();
      if (!dom.startMenu.hidden) throw new Error('TILE_LAUNCH_DID_NOT_CLOSE_MENU');
      await waitFor(() => dom.windows.querySelector('[data-window-id="settings"]'), 'Settings window created from Start tile');
      return { escapeClosed: true, outsidePointerClosed: true, tileClosedMenu: true, launched: 'settings' };
    } finally { await closeDesktop(menuContext); }
  }));

  outcomes.push(await runCase('desktop-shell:window-lifecycle-and-pointer-geometry', 'Window focus, taskbar state, minimize, restore, maximize, show-desktop, drag and resize work through real delegated events.', async () => {
    const cleanups = { fileexplorer: 0, munitos: 0 };
    const context = await createDesktop(root, { modules: {
      fileexplorer: async ({ root: appRoot }) => { appRoot.textContent = 'File Explorer mounted'; return () => { cleanups.fileexplorer++; }; },
      munitos: async ({ root: appRoot }) => { appRoot.textContent = 'MUNITOS mounted'; return () => { cleanups['munitos']++; }; }
    } });
    try {
      const { runtime, dom } = context;
      dom.tiles.querySelector('[data-launch-app="fileexplorer"]').click();
      await waitFor(() => dom.windows.querySelector('[data-window-id="fileexplorer"]')?.querySelector('.window-content')?.textContent === 'File Explorer mounted', 'File Explorer mount');
      dom.tiles.querySelector('[data-launch-app="munitos"]').click();
      await waitFor(() => dom.windows.querySelector('[data-window-id="munitos"]')?.querySelector('.window-content')?.textContent === 'MUNITOS mounted', 'MUNITOS mount');

      const fileWindow = dom.windows.querySelector('[data-window-id="fileexplorer"]');
      const munWindow = dom.windows.querySelector('[data-window-id="munitos"]');
      const taskButtons = () => dom.taskbarApps.querySelectorAll('[data-window-toggle]');
      const fileTask = () => dom.taskbarApps.querySelector('[data-window-toggle="fileexplorer"]');
      const munTask = () => dom.taskbarApps.querySelector('[data-window-toggle="munitos"]');
      if (dom.windows.querySelectorAll('.app-window').length !== 2 || taskButtons().length !== 2) throw new Error('WINDOW_OR_TASKBAR_COUNT');
      if (munTask()?.getAttribute('aria-pressed') !== 'true') throw new Error('NEW_WINDOW_NOT_FOCUSED');
      fileTask().click();
      if (fileTask().getAttribute('aria-pressed') !== 'true' || munTask().getAttribute('aria-pressed') !== 'false') throw new Error('TASKBAR_FOCUS_SWITCH_FAILED');

      fileWindow.querySelector('[data-window-action="minimize"]').click();
      if (!fileWindow.hidden || !fileTask().getAttribute('aria-label').includes('minimized')) throw new Error('MINIMIZE_STATE_FAILED');
      fileTask().click();
      if (fileWindow.hidden || fileTask().getAttribute('aria-pressed') !== 'true') throw new Error('TASKBAR_RESTORE_FAILED');

      const maximize = fileWindow.querySelector('[data-window-action="maximize"]');
      maximize.click();
      if (!fileWindow.classList.contains('is-maximized') || maximize.getAttribute('aria-label') !== 'Restore') throw new Error('MAXIMIZE_STATE_FAILED');
      maximize.click();
      if (fileWindow.classList.contains('is-maximized') || maximize.getAttribute('aria-label') !== 'Maximize') throw new Error('MAXIMIZE_RESTORE_FAILED');

      const beforeDrag = { left: fileWindow.offsetLeft, top: fileWindow.offsetTop };
      const titlebar = fileWindow.querySelector('[data-drag-handle]');
      titlebar.dispatchEvent(new QAEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100, pointerId: 21 }));
      runtime.document.dispatchEvent(new QAEvent('pointermove', { clientX: 130, clientY: 125, pointerId: 21 }));
      runtime.document.dispatchEvent(new QAEvent('pointerup', { pointerId: 21 }));
      if (fileWindow.offsetLeft !== beforeDrag.left + 30 || fileWindow.offsetTop !== beforeDrag.top + 25) throw new Error(`DRAG_GEOMETRY:${JSON.stringify({ beforeDrag, after: { left: fileWindow.offsetLeft, top: fileWindow.offsetTop } })}`);

      const beforeResize = { width: fileWindow.offsetWidth, height: fileWindow.offsetHeight };
      const resize = fileWindow.querySelector('[data-resize="se"]');
      resize.dispatchEvent(new QAEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100, pointerId: 22 }));
      runtime.document.dispatchEvent(new QAEvent('pointermove', { clientX: 160, clientY: 145, pointerId: 22 }));
      runtime.document.dispatchEvent(new QAEvent('pointerup', { pointerId: 22 }));
      if (fileWindow.offsetWidth !== beforeResize.width + 60 || fileWindow.offsetHeight !== beforeResize.height + 45) throw new Error(`RESIZE_GEOMETRY:${JSON.stringify({ beforeResize, after: { width: fileWindow.offsetWidth, height: fileWindow.offsetHeight } })}`);

      dom.showDesktop.click();
      if (!fileWindow.hidden || !munWindow.hidden) throw new Error('SHOW_DESKTOP_DID_NOT_MINIMIZE_ALL');
      dom.showDesktop.click();
      if (fileWindow.hidden || munWindow.hidden) throw new Error('SHOW_DESKTOP_DID_NOT_RESTORE_SNAPSHOT');

      fileWindow.querySelector('[data-window-action="close"]').click();
      if (dom.windows.querySelector('[data-window-id="fileexplorer"]') || fileTask()) throw new Error('CLOSE_DID_NOT_REMOVE_WINDOW_AND_TASKBAR');
      if (cleanups.fileexplorer !== 1) throw new Error(`CLEANUP_CALL_COUNT:${cleanups.fileexplorer}`);
      return { windowCount: dom.windows.querySelectorAll('.app-window').length, taskbarCount: taskButtons().length, drag: true, resize: true, showDesktop: true, cleanups };
    } finally { await closeDesktop(context); }
  }));

  outcomes.push(await runCase('desktop-shell:store-catalog-and-popup-deduplication', 'The Store exposes only the five functional apps and a repeated click focuses the existing details popup instead of stacking duplicates.', async () => {
    const context = await createDesktop(root);
    try {
      const { runtime, dom } = context;
      dom.tiles.querySelector('[data-launch-app="munitos"]').click();
      await waitFor(() => dom.windows.querySelector('.munitos-store'), 'MUNITOS Store mounted');
      const storeWindow = dom.windows.querySelector('[data-window-id="munitos"]');
      const store = storeWindow.querySelector('.munitos-store');
      if (store.querySelector('h1')?.textContent !== 'MUNITOS SHOP') throw new Error('STORE_H1_NOT_REPLACED');
      if (store.querySelector('.store-feature-art strong')?.textContent !== 'Welcome, sir.') throw new Error('STORE_WELCOME_ART_INVALID');
      const cards = [...store.querySelectorAll('[data-app-card]')];
      const ids = cards.map(card => card.dataset.appCard).sort();
      const expected = ['fileexplorer', 'munitos', 'notepad', 'settings', 'terminal'].sort();
      if (JSON.stringify(ids) !== JSON.stringify(expected)) throw new Error(`STORE_CATALOG_INVALID:${ids.join(',')}`);
      const fakeIds = ['browser', 'calculator', 'music', 'notes', 'photos', 'vscode'];
      if (fakeIds.some(id => store.querySelector(`[data-app-card="${id}"]`))) throw new Error('FAKE_APP_VISIBLE_IN_STORE');
      const notepadCard = store.querySelector('[data-app-card="notepad"]');
      notepadCard.click();
      const detailsWindow = await waitFor(() => [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="munitos"]')].find(window => window.querySelector('.store-popup h2')?.textContent === 'Notepad'), 'Notepad modeless details popup');
      const firstPopupId = detailsWindow.dataset.popupId;
      notepadCard.click();
      await pause(10);
      const detailPopups = [...dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="munitos"]')].filter(window => window.querySelector('.store-popup h2')?.textContent === 'Notepad');
      if (detailPopups.length !== 1 || detailPopups[0].dataset.popupId !== firstPopupId) throw new Error(`DUPLICATE_DETAILS_POPUPS:${detailPopups.length}`);
      if (detailsWindow.getAttribute('aria-modal') !== 'false' || storeWindow.inert) throw new Error('STORE_DETAILS_MUST_BE_MODELESS');
      if (detailsWindow.querySelector('.window-title')?.textContent !== 'MUNITOS Store — Notepad') throw new Error('DETAILS_WINDOW_IDENTITY_INVALID');
      if (!detailsWindow.querySelector('.store-popup')?.textContent.includes('Notepad')) throw new Error('NOTEPAD_DETAILS_MISSING');
      detailsWindow.querySelector('[data-window-action="close"]')?.click();
      await waitFor(() => !detailsWindow.isConnected, 'details popup closes');
      if (dom.windows.querySelectorAll('.app-window.is-child-window[data-identity-app-id="munitos"]').length) throw new Error('DETAILS_POPUP_CLOSE_DID_NOT_CLEAN_UP');
      if (runtime.sandbox.MUNITOSApplicationsAPI.list().length !== 5) throw new Error('REGISTRY_MUST_KEEP_ONLY_FUNCTIONAL_APPS');
      return { storeMounted: true, appCount: cards.length, appIds: ids, fakeAppsAbsent: true, duplicateDetailPopups: detailPopups.length, popupRestoredByRepeatedClick: true };
    } finally { await closeDesktop(context); }
  }));

  outcomes.push(await runCase('desktop-shell:json-catalog-validation-and-startup-isolation', 'All App manifests and assets are discovered from the JSON catalogue, Settings initializes before desktop-ready, and opening the Store cannot mutate the wallpaper.', async () => {
    for (const obsolete of ['windows', 'terminal', 'assets/js/system/script.js']) {
      const present = await fs.access(path.join(root, obsolete)).then(() => true).catch(() => false);
      if (present) throw new Error(`OBSOLETE_PATH_REMAINS:${obsolete}`);
    }
    const catalog = JSON.parse(await fs.readFile(path.join(root, 'assets/js/apps/index.json'), 'utf8'));
    if (!Array.isArray(catalog.applications) || catalog.applications.length !== 5 || new Set(catalog.applications).size !== 5) {
      throw new Error('APP_CATALOG_COUNT_OR_DUPLICATES');
    }
    const ids = new Set();
    const manifestRecords = [];
    for (const manifestPath of catalog.applications) {
      const normalized = String(manifestPath);
      if (normalized.startsWith('/') || normalized.includes('\\') || normalized.split('/').some(part => !part || part === '.' || part === '..') || normalized.split('/').length !== 2) {
        throw new Error(`UNSAFE_APP_MANIFEST_PATH:${normalized}`);
      }
      const file = path.join(root, 'assets/js/apps', normalized);
      const manifest = JSON.parse(await fs.readFile(file, 'utf8'));
      if (!manifest.id || manifestPath !== `${manifest.id}/${manifest.id}.json` || ids.has(manifest.id)) throw new Error(`APP_MANIFEST_ID_OR_PATH_INVALID:${normalized}`);
      ids.add(manifest.id);
      for (const key of ['css', 'icon', 'js']) {
        if (typeof manifest[key] !== 'string' || !manifest[key]) throw new Error(`APP_${key.toUpperCase()}_MISSING:${manifest.id}`);
        await fs.access(path.join(path.dirname(file), manifest[key]));
      }
      const screenshots = manifest.screenshots ?? [];
      if (!Array.isArray(screenshots) || screenshots.length > 3) throw new Error(`APP_SCREENSHOT_LIMIT:${manifest.id}`);
      for (const screenshot of screenshots) await fs.access(path.join(path.dirname(file), screenshot));
      manifestRecords.push(manifest);
    }
    const settingsManifest = manifestRecords.find(item => item.id === 'settings');
    if (settingsManifest?.loading !== 'eager') throw new Error('SETTINGS_NOT_CONFIGURED_FOR_EAGER_BOOT');
    const functionalIds = ['fileexplorer', 'munitos', 'notepad', 'settings', 'terminal'];
    if (JSON.stringify([...ids].sort()) !== JSON.stringify([...functionalIds].sort())) throw new Error(`FUNCTIONAL_APP_SET_INVALID:${[...ids].join(',')}`);
    const removedPreviewIds = ['browser', 'calculator', 'music', 'notes', 'photos', 'vscode'];
    for (const id of removedPreviewIds) {
      const directoryExists = await fs.access(path.join(root, 'assets/js/apps', id)).then(() => true).catch(() => false);
      if (directoryExists) throw new Error(`REMOVED_PREVIEW_FOLDER_REMAINS:${id}`);
    }

    const legacyWallpaperSettings = JSON.stringify({
      schemaVersion: 5, theme: 'dark', wallpaper: 'wallpaper-26', wallpaperSelected: true,
      wallpaperIds: ['wallpaper-26'], aspectMode: 'auto', hue: 0, liveWallpaper: false,
      hueSpeed: 20, monochrome: false, invertBackground: false, slideshowEnabled: false,
      slideshowInterval: 30, backgroundFit: 'cover', backgroundPosition: 'center', taskbarBlur: true, startMenuBlur: true
    });
    const context = await createDesktop(root, {
      localStorageSeed: { 'munitos.settings.visual.v1': legacyWallpaperSettings },
      simulateWallpaperAssets: true
    });
    try {
      const { runtime, dom } = context;
      const appStyle = runtime.document.head.querySelector('link[data-munitos-app-style="settings"]');
      if (!appStyle) throw new Error('EAGER_SETTINGS_STYLESHEET_NOT_LOADED_BEFORE_DESKTOP_READY');
      const startupWallpaper = runtime.document.documentElement.style.getPropertyValue('--wallpaper-url');
      if (startupWallpaper) throw new Error(`UNAVAILABLE_SAVED_WALLPAPER_WAS_REPLACED:${startupWallpaper}`);
      const wallpaperBefore = 'url("qa-wallpaper-sentinel")';
      runtime.document.documentElement.style.setProperty('--wallpaper-url', wallpaperBefore);
      dom.tiles.querySelector('[data-launch-app="munitos"]').click();
      await waitFor(() => dom.windows.querySelector('[data-window-id="munitos"] .munitos-store'), 'Store module opened');
      const wallpaperAfter = runtime.document.documentElement.style.getPropertyValue('--wallpaper-url');
      if (wallpaperAfter !== wallpaperBefore) throw new Error(`STORE_CHANGED_WALLPAPER:${wallpaperBefore}=>${wallpaperAfter}`);
      const indexHtml = await fs.readFile(path.join(root, 'index.html'), 'utf8');
      if (!/<button[^>]+id="start-button"[^>]*>[\s\S]*?<img src="assets\/js\/apps\/munitos\/logo\.png"/i.test(indexHtml)) throw new Error('START_BUTTON_LOGO_PATH_INVALID');
      if (!indexHtml.includes('--munitos-boot-logo: url("assets/js/apps/munitos/logo.png")')) throw new Error('BIOS_BOOT_LOGO_PATH_INVALID');
      await fs.access(path.join(root, 'assets/js/apps/munitos/logo.png'));
      return { manifestCount: manifestRecords.length, settingsEagerAtBoot: true, staleWallpaperDoesNotAutoFallback: true, removedPreviewApps: 6, storeDoesNotMutateWallpaper: true, startMenuLogo: true, biosBootLogo: true };
    } finally { await closeDesktop(context); }
  }));

  outcomes.push(await runCase('desktop-shell:late-mount-cleanup', 'An application closed while its asynchronous mount is pending receives exactly one cleanup when mounting completes.', async () => {
    let mountCalls = 0;
    let cleanupCalls = 0;
    let releaseMount;
    const pending = new Promise(resolve => { releaseMount = resolve; });
    const context = await createDesktop(root, { modules: {
      munitos: async ({ root: appRoot }) => {
        mountCalls++;
        appRoot.textContent = 'Mount pending';
        return pending;
      }
    } });
    try {
      const { dom } = context;
      const tile = dom.tiles.querySelector('[data-launch-app="munitos"]');
      tile.click();
      await waitFor(() => mountCalls === 1, 'delayed application mount');
      tile.click();
      if (mountCalls !== 1 || dom.windows.querySelectorAll('[data-window-id="munitos"]').length !== 1) throw new Error('REOPEN_DURING_PENDING_MOUNT_CREATED_DUPLICATE');
      const window = dom.windows.querySelector('[data-window-id="munitos"]');
      window.querySelector('[data-window-action="close"]').click();
      if (dom.windows.querySelector('[data-window-id="munitos"]')) throw new Error('PENDING_WINDOW_DID_NOT_CLOSE');
      releaseMount(() => { cleanupCalls++; });
      await waitFor(() => cleanupCalls === 1, 'late mount cleanup');
      await pause(20);
      if (cleanupCalls !== 1) throw new Error(`CLEANUP_RAN_MORE_THAN_ONCE:${cleanupCalls}`);
      return { mountCalls, cleanupCalls, closedBeforeMountResolved: true };
    } finally {
      if (mountCalls && cleanupCalls === 0) releaseMount?.(() => { cleanupCalls++; });
      await closeDesktop(context);
    }
  }));

  outcomes.push(await runCase('desktop-shell:small-viewport-and-resize-fallback', 'New windows stay inside small desktop bounds and window resizing remains responsive without ResizeObserver.', async () => {
    let cleanupCalls = 0;
    const context = await createDesktop(root, { width: 340, height: 280, noResizeObserver: true, modules: {
      munitos: async ({ root: appRoot }) => { appRoot.textContent = 'Small viewport app mounted'; return () => { cleanupCalls++; }; }
    } });
    try {
      const { runtime, dom } = context;
      dom.tiles.querySelector('[data-launch-app="munitos"]').click();
      await waitFor(() => dom.windows.querySelector('[data-window-id="munitos"]')?.querySelector('.window-content')?.textContent === 'Small viewport app mounted', 'small viewport app window');
      const window = dom.windows.querySelector('[data-window-id="munitos"]');
      if (window.offsetWidth > 324 || window.offsetHeight > 264 || window.offsetLeft < 0 || window.offsetTop < 0) throw new Error(`SMALL_VIEWPORT_BOUNDS:${JSON.stringify({ left: window.offsetLeft, top: window.offsetTop, width: window.offsetWidth, height: window.offsetHeight })}`);
      dom.desktop.clientWidth = 300;
      dom.desktop.clientHeight = 240;
      runtime.sandbox.dispatchEvent(new QAEvent('resize'));
      if (window.offsetWidth > 292 || window.offsetHeight > 232 || window.offsetLeft + window.offsetWidth > 300 || window.offsetTop + window.offsetHeight > 240) {
        throw new Error(`RESIZE_FALLBACK_BOUNDS:${JSON.stringify({ left: window.offsetLeft, top: window.offsetTop, width: window.offsetWidth, height: window.offsetHeight })}`);
      }
      window.querySelector('[data-window-action="close"]').click();
      if (cleanupCalls !== 1) throw new Error(`SMALL_VIEWPORT_CLEANUP:${cleanupCalls}`);
      return { initialBounds: true, resizeFallback: true, cleanupCalls, finalRect: { left: window.offsetLeft, top: window.offsetTop, width: window.offsetWidth, height: window.offsetHeight } };
    } finally { await closeDesktop(context); }
  }));

  return outcomes;
}
