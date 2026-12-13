(() => {
  'use strict';

  const APP = Object.freeze({ name: 'Settings', version: '2.9.1', stylesheet: 'assets/js/apps/settings/settings.css' });
  const STYLE_ID = 'munitos-settings-styles';
  const STORAGE_KEY = 'munitos.settings.visual.v1';
  const ASSET_DB_NAME = 'munitos.settings.assets.v1';
  const ASSET_DB_STORE = 'assets';
  const CUSTOM_WALLPAPER_KEY = 'custom-background';
  const CUSTOM_WALLPAPERS_KEY = 'custom-wallpapers';
  const CUSTOM_WALLPAPER_MAX_BYTES = 10 * 1024 * 1024;
  const WALLPAPER_ROOT = 'assets/img/wallpapers/';
  const subscribers = new Set();
  const WALLPAPERS = Object.freeze([
    Object.freeze({"name": "BMW S1000RR Sports Bikes 5K", "landscape": "16x9/Wallpaper1.jpg", "portrait": "9x16/Wallpaper1.jpg"}),
    Object.freeze({"name": "Windows 11 Dark Mode Abstract Background Black Background", "landscape": "16x9/Wallpaper2.png", "portrait": "9x16/Wallpaper2.png"}),
    Object.freeze({"name": "Guts Berserk Amoled", "landscape": "16x9/Wallpaper3.jpg", "portrait": "9x16/Wallpaper3.jpg"}),
    Object.freeze({"name": "Cillian Murphy 5K", "landscape": "16x9/Wallpaper4.jpg", "portrait": "9x16/Wallpaper4.jpg"}),
    Object.freeze({"name": "Brough Superior", "landscape": "16x9/Wallpaper5.png", "portrait": "9x16/Wallpaper5.png"}),
    Object.freeze({"name": "Blue BMW M4", "landscape": "16x9/Wallpaper6.jpg", "portrait": "9x16/Wallpaper6.jpg"}),
    Object.freeze({"name": "Surreal Green Grass", "landscape": "16x9/Wallpaper7.jpg", "portrait": "9x16/Wallpaper7.jpg"}),
    Object.freeze({"name": "Bald Eagle 8k Bird", "landscape": "16x9/Wallpaper8.jpg", "portrait": "9x16/Wallpaper8.jpg"}),
    Object.freeze({"name": "Anime Girl Dream", "landscape": "16x9/Wallpaper9.jpg", "portrait": "9x16/Wallpaper9.jpg"}),
    Object.freeze({"name": "Mortal Shell Pc Games Playstation 4 Playstation 5 Xbox One", "landscape": "16x9/Wallpaper10.jpg", "portrait": "9x16/Wallpaper10.jpg"}),
    Object.freeze({"name": "Novitec Ferrari", "landscape": "16x9/Wallpaper11.jpg", "portrait": "9x16/Wallpaper11.jpg"}),
    Object.freeze({"name": "Lamborghini", "landscape": "16x9/Wallpaper12.jpg", "portrait": "9x16/Wallpaper12.jpg"}),
    Object.freeze({"name": "Lucia Caminos Vice", "landscape": "16x9/Wallpaper13.jpg", "portrait": "9x16/Wallpaper13.jpg"}),
    Object.freeze({"name": "Black Panther", "landscape": "16x9/Wallpaper14.jpg", "portrait": "9x16/Wallpaper14.jpg"}),
    Object.freeze({"name": "Spider Man Dark Cyan Minimal 170", "landscape": "16x9/Wallpaper15.jpg", "portrait": "9x16/Wallpaper15.jpg"}),
    Object.freeze({"name": "Guts Amoled", "landscape": "16x9/Wallpaper16.jpg", "portrait": "9x16/Wallpaper16.jpg"}),
    Object.freeze({"name": "Dark Crusader Lords", "landscape": "16x9/Wallpaper17.jpg", "portrait": "9x16/Wallpaper17.jpg"}),
    Object.freeze({"name": "BMW M3 Touring 24h", "landscape": "16x9/Wallpaper18.jpg", "portrait": "9x16/Wallpaper18.jpg"}),
    Object.freeze({"name": "Lotus Flower Purple", "landscape": "16x9/Wallpaper19.jpg", "portrait": "9x16/Wallpaper19.jpg"}),
    Object.freeze({"name": "Honda Cbr1000rr R", "landscape": "16x9/Wallpaper20.jpg", "portrait": "9x16/Wallpaper20.jpg"}),
    Object.freeze({"name": "Windows 11 Abstract", "landscape": "16x9/Wallpaper21.jpg", "portrait": "9x16/Wallpaper21.jpg"}),
    Object.freeze({"name": "Gta 6 Speed Boat", "landscape": "16x9/Wallpaper22.jpg", "portrait": "9x16/Wallpaper22.jpg"}),
    Object.freeze({"name": "Lunar Tides", "landscape": "16x9/Wallpaper23.jpg", "portrait": "9x16/Wallpaper23.jpg"}),
    Object.freeze({"name": "Lucia Caminos Neon 27832 (1)", "landscape": "16x9/Wallpaper24.jpg", "portrait": "9x16/Wallpaper24.jpg"}),
    Object.freeze({"name": "Simon Ghost Riley", "landscape": "16x9/Wallpaper25.jpg", "portrait": "9x16/Wallpaper25.jpg"}),
    Object.freeze({"name": "Koenigsegg Jesko", "landscape": "16x9/Wallpaper26.jpg", "portrait": "9x16/Wallpaper26.jpg"})
  ]);
  let styleRequest = null;
  let slideshowTimer = null;
  let slideshowSignature = '';
  let slideshowIndex = 0;
  let activeWallpaperId = null;
  let currentMount = null;
  const wallpaperAvailability = new Map();
  let wallpaperLoadSequence = 0;
  let slideshowGeneration = 0;
  let assetDatabasePromise = null;
  let customWallpapers = [];
  let customWallpapersLoadPromise = null;
  const customWallpaperURLs = new Map();

  const clamp = (value, min, max, fallback) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
  };
  const wallpaperId = index => `wallpaper-${String(index + 1).padStart(2, '0')}`;
  const resolveAssetURL = path => new URL(path, document.baseURI).href;
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const openAssetDatabase = () => {
    if (assetDatabasePromise) return assetDatabasePromise;
    if (!globalThis.indexedDB) return Promise.reject(new Error('CUSTOM_BACKGROUND_STORAGE_UNAVAILABLE'));
    assetDatabasePromise = new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open(ASSET_DB_NAME, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(ASSET_DB_STORE)) database.createObjectStore(ASSET_DB_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => { assetDatabasePromise = null; reject(request.error || new Error('CUSTOM_BACKGROUND_DATABASE_OPEN_FAILED')); };
      request.onblocked = () => { assetDatabasePromise = null; reject(new Error('CUSTOM_BACKGROUND_DATABASE_BLOCKED')); };
    });
    return assetDatabasePromise;
  };
  const readAssetValue = async key => {
    const database = await openAssetDatabase();
    return new Promise((resolve, reject) => {
      const request = database.transaction(ASSET_DB_STORE, 'readonly').objectStore(ASSET_DB_STORE).get(key);
      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => reject(request.error || new Error('CUSTOM_BACKGROUND_READ_FAILED'));
    });
  };
  const writeCustomWallpaperRecords = async records => {
    const database = await openAssetDatabase();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(ASSET_DB_STORE, 'readwrite');
      const store = transaction.objectStore(ASSET_DB_STORE);
      store.put(records, CUSTOM_WALLPAPERS_KEY);
      store.delete(CUSTOM_WALLPAPER_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('CUSTOM_BACKGROUND_SAVE_FAILED'));
      transaction.onabort = () => reject(transaction.error || new Error('CUSTOM_BACKGROUND_SAVE_ABORTED'));
    });
  };
  const settingsPath = () => {
    const home = String(globalThis.MUNITOSCoreAPI?.session?.current?.()?.environment?.HOME || '/home/munitos');
    return `${home}/.config/munitos/Preferences.json`;
  };
  const wallpaperDirectory = () => {
    const home = String(globalThis.MUNITOSCoreAPI?.session?.current?.()?.environment?.HOME || '/home/munitos');
    return `${home}/Pictures/Wallpapers`;
  };
  const vfs = () => globalThis.MUNITOSCoreAPI?.filesystem || null;
  const loadCustomWallpapers = () => {
    if (customWallpapersLoadPromise) return customWallpapersLoadPromise;
    customWallpapersLoadPromise = (async () => {
      const filesystem = vfs();
      if (!filesystem?.readBytes || !filesystem?.writeBytes) throw new Error('CUSTOM_BACKGROUND_VFS_UNAVAILABLE');
      let metadata = Array.isArray(readRecord().customWallpapers) ? readRecord().customWallpapers : [];
      if (!metadata.length) {
        const legacy = await readAssetValue(CUSTOM_WALLPAPERS_KEY).catch(() => []);
        const legacySingle = await readAssetValue(CUSTOM_WALLPAPER_KEY).catch(() => null);
        const candidates = Array.isArray(legacy) ? legacy.filter(item => item && typeof item.id === 'string' && item.blob instanceof Blob) : [];
        if (legacySingle instanceof Blob && !candidates.some(item => item.id === 'custom-legacy')) candidates.push({ id: 'custom-legacy', name: 'Imported background', fileName: 'Imported background', blob: legacySingle, type: legacySingle.type || 'image/jpeg', createdAt: Date.now() });
        for (const item of candidates) {
          const fileName = String(item.fileName || `${item.id}.image`).replace(/[\\/\0]/g, '_').slice(0, 120);
          const filePath = `${wallpaperDirectory()}/${String(item.id).replace(/[^A-Za-z0-9-]/g, '')}-${fileName}`;
          await filesystem.writeBytes(filePath, new Uint8Array(await item.blob.arrayBuffer()));
          metadata.push({ id: item.id, name: String(item.name || fileName), fileName, type: item.type || item.blob.type || 'application/octet-stream', createdAt: Number(item.createdAt) || Date.now(), path: filePath });
        }
        if (metadata.length) saveSettings({ customWallpapers: metadata });
        if (candidates.length || legacySingle instanceof Blob) await writeCustomWallpaperRecords([]);
      }
      customWallpapers = metadata.map(record => {
        let blob = null;
        try {
          const bytes = filesystem.readBytes(String(record.path || `${wallpaperDirectory()}/${record.fileName}`));
          if (bytes?.byteLength) blob = new Blob([bytes], { type: record.type || 'image/jpeg' });
        } catch { }
        if (!blob) return null;
        let url = customWallpaperURLs.get(record.id);
        if (!url && typeof URL?.createObjectURL === 'function') {
          url = URL.createObjectURL(blob);
          customWallpaperURLs.set(record.id, url);
        }
        return { ...record, blob, isCustom: true, url: url || '', landscape: url || '', portrait: url || '' };
      }).filter(Boolean);
      const current = normalizeSettings(readRecord());
      if (current.customWallpaper && customWallpapers.length) {
        saveSettings({ customWallpaper: false, wallpaper: customWallpapers[0].id, wallpaperIds: [customWallpapers[0].id], wallpaperSelected: true, slideshowEnabled: false });
      } else if (current.customWallpaper && !customWallpapers.length) {
        saveSettings({ customWallpaper: false, wallpaper: null, wallpaperIds: [], wallpaperSelected: false, slideshowEnabled: false });
      }
      return customWallpapers;
    })().catch(error => {
      customWallpapersLoadPromise = null;
      throw error;
    });
    return customWallpapersLoadPromise;
  };
  const storeCustomWallpaper = async record => {
    await loadCustomWallpapers();
    const filesystem = vfs();
    const fileName = String(record.fileName || `${record.name}.image`).replace(/[\\/\0]/g, '_').slice(0, 120);
    const filePath = `${wallpaperDirectory()}/${String(record.id).replace(/[^A-Za-z0-9-]/g, '')}-${fileName}`;
    await filesystem.writeBytes(filePath, new Uint8Array(await record.blob.arrayBuffer()));
    const metadata = [...(readRecord().customWallpapers || []), { id: record.id, name: record.name, fileName, type: record.type || record.blob.type, createdAt: record.createdAt || Date.now(), path: filePath }];
    saveSettings({ customWallpapers: metadata });
    let url = '';
    if (typeof URL?.createObjectURL === 'function') {
      url = URL.createObjectURL(record.blob);
      customWallpaperURLs.set(record.id, url);
    }
    const item = { ...record, fileName, path: filePath, isCustom: true, url, landscape: url, portrait: url };
    customWallpapers = [...customWallpapers, item];
    return item;
  };
  const deleteCustomWallpaperRecord = async id => {
    await loadCustomWallpapers();
    const target = customWallpapers.find(item => item.id === id);
    if (target?.path) vfs()?.remove?.(target.path);
    const records = (readRecord().customWallpapers || []).filter(item => item.id !== id);
    saveSettings({ customWallpapers: records });
    const url = customWallpaperURLs.get(id);
    if (url) URL.revokeObjectURL(url);
    customWallpaperURLs.delete(id);
    customWallpapers = customWallpapers.filter(item => item.id !== id);
    wallpaperAvailability.delete(id);
  };
  const validateWallpaperBlob = blob => new Promise((resolve, reject) => {
    if (!(blob instanceof Blob) || !/^image\/(png|jpeg|webp|gif)$/i.test(blob.type)) {
      reject(new Error('Choose a PNG, JPEG, WebP, or GIF image.'));
      return;
    }
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      const pixels = Number(image.naturalWidth) * Number(image.naturalHeight);
      if (!image.naturalWidth || !image.naturalHeight || pixels > 100_000_000) reject(new Error('This image has invalid or excessively large dimensions.'));
      else resolve({ width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('The selected file is not a valid image.')); };
    image.src = url;
  });
  const getStorage = () => {
    try { return globalThis.localStorage || null; }
    catch { return null; }
  };
  const readRecord = () => {
    const filesystem = vfs();
    const storage = getStorage();
    let current = null;
    if (filesystem?.read) {
      try {
        const value = JSON.parse(String(filesystem.read(settingsPath()) || '{}'));
        if (value && typeof value === 'object' && !Array.isArray(value)) current = value;
      } catch { }
    }
    let legacy = null;
    try {
      const value = JSON.parse(storage?.getItem(STORAGE_KEY) || 'null');
      if (value && typeof value === 'object' && !Array.isArray(value)) legacy = value;
    } catch { }
    if (current && current.storageState !== 'seeded') {
      if (legacy) { try { storage?.removeItem(STORAGE_KEY); } catch { } }
      return current;
    }
    if (legacy) {
      const migrated = { ...(current || {}), ...legacy, schemaVersion: 7, storageState: 'native' };
      if (filesystem?.write) {
        filesystem.write(settingsPath(), JSON.stringify(migrated, null, 2));
        try { storage?.removeItem(STORAGE_KEY); } catch { }
      }
      return migrated;
    }
    if (current) return current;
    return {};
  };
  const isCompleteWallpaper = item => Boolean(item?.landscape && item?.portrait);
  const getWallpaperById = id => {
    const index = WALLPAPERS.findIndex((item, position) => wallpaperId(position) === id);
    if (index >= 0) return WALLPAPERS[index];
    return customWallpapers.find(item => item.id === id) || null;
  };
  const resolveAspectMode = requested => {
    if (requested === '16x9' || requested === '9x16') return requested;
    const width = Math.max(1, Number(globalThis.innerWidth) || 1);
    const height = Math.max(1, Number(globalThis.innerHeight) || 1);
    const ratio = width / height;
    const landscapeDistance = Math.abs(Math.log(ratio / (16 / 9)));
    const portraitDistance = Math.abs(Math.log(ratio / (9 / 16)));
    return landscapeDistance <= portraitDistance ? '16x9' : '9x16';
  };
  const normalizeSettings = saved => {
    const source = saved && typeof saved === 'object' ? saved : {};
    const readyIds = new Set([...WALLPAPERS.map((item, index) => isCompleteWallpaper(item) ? wallpaperId(index) : null).filter(Boolean), ...customWallpapers.map(item => item.id)]);
    const suppliedIds = Array.isArray(source.wallpaperIds)
      ? source.wallpaperIds
      : source.wallpaperSelected === true && typeof source.wallpaper === 'string' ? [source.wallpaper] : [];
    const wallpaperIds = [...new Set(suppliedIds.map(value => String(value)).filter(value => readyIds.has(value) || /^custom-[A-Za-z0-9-]{1,96}$/.test(value)))];
    const wallpaper = wallpaperIds.includes(source.wallpaper) ? source.wallpaper : wallpaperIds[0] || null;
    const fitValues = ['cover', 'contain', 'fill', 'original'];
    const positionValues = ['center', 'top', 'bottom', 'left', 'right', 'top left', 'top right', 'bottom left', 'bottom right'];
    const aspectMode = ['auto', '16x9', '9x16'].includes(source.aspectMode) ? source.aspectMode : 'auto';
    return {
      theme: source.theme === 'light' ? 'light' : 'dark',
      wallpaper,
      wallpaperSelected: source.customWallpaper === true || wallpaper !== null,
      customWallpaper: source.customWallpaper === true,
      wallpaperIds,
      aspectMode,
      hue: clamp(source.hue, 0, 100, 0),
      liveWallpaper: source.liveWallpaper === true,
      hueSpeed: clamp(source.hueSpeed, 2, 60, 20),
      monochrome: source.monochrome === true,
      invertBackground: source.invertBackground === true,
      slideshowEnabled: source.slideshowEnabled === true && wallpaperIds.length > 1,
      slideshowInterval: clamp(source.slideshowInterval, 5, 3600, 30),
      backgroundFit: fitValues.includes(source.backgroundFit) ? source.backgroundFit : 'cover',
      backgroundPosition: positionValues.includes(source.backgroundPosition) ? source.backgroundPosition : 'center',
      taskbarBlur: source.taskbarBlur !== false,
      startMenuBlur: source.startMenuBlur !== false,
      customWallpapers: Array.isArray(source.customWallpapers) ? source.customWallpapers.filter(item => item && typeof item.id === 'string' && typeof item.path === 'string').map(item => ({ id: item.id, name: String(item.name || item.id), fileName: String(item.fileName || ''), type: String(item.type || 'image/jpeg'), createdAt: Number(item.createdAt) || 0, path: item.path })) : []
    };
  };
  const readSettings = () => normalizeSettings(readRecord());
  const notifySubscribers = (value, source) => {
    const event = Object.freeze({ key: STORAGE_KEY, source, value: Object.freeze({ ...value, wallpaperIds: [...value.wallpaperIds] }), timestamp: Date.now() });
    for (const subscriber of Array.from(subscribers)) {
      try { subscriber(event); } catch { }
    }
  };
  const saveSettings = patch => {
    const filesystem = vfs();
    if (!filesystem?.write) throw new Error('MUNITOS_SETTINGS_VFS_UNAVAILABLE');
    const candidate = { ...readRecord(), ...(patch && typeof patch === 'object' && !Array.isArray(patch) ? patch : {}) };
    const normalized = normalizeSettings(candidate);
    filesystem.write(settingsPath(), JSON.stringify({ ...normalized, schemaVersion: 7, storageState: 'native' }, null, 2));
    try { getStorage()?.removeItem(STORAGE_KEY); } catch { }
    notifySubscribers(normalized, 'settings');
    return normalized;
  };
  const subscribe = handler => {
    if (typeof handler !== 'function') throw new TypeError('MUNITOS_SETTINGS_SUBSCRIBER_REQUIRED');
    subscribers.add(handler);
    let active = true;
    return () => {
      if (!active) return false;
      active = false;
      return subscribers.delete(handler);
    };
  };
  const ensureStyles = () => {
    if (styleRequest) return styleRequest;
    if (document.getElementById(STYLE_ID) || document.querySelector('link[data-munitos-app-style="settings"]')) return Promise.resolve();
    styleRequest = new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.id = STYLE_ID;
      link.rel = 'stylesheet';
      link.href = new URL(`${APP.stylesheet}?v=${APP.version}`, document.baseURI).href;
      link.addEventListener('load', resolve, { once: true });
      link.addEventListener('error', () => {
        link.remove();
        styleRequest = null;
        reject(new Error(`Unable to load ${APP.name} stylesheet.`));
      }, { once: true });
      document.head.append(link);
    });
    return styleRequest;
  };
  const getVariantPath = (wallpaper, mode) => {
    if (!wallpaper) return null;
    if (wallpaper.isCustom) return wallpaper.url || wallpaper.landscape || wallpaper.portrait || null;
    return mode === '9x16' ? wallpaper.portrait : wallpaper.landscape;
  };
  const getVariantSource = (wallpaper, mode) => {
    const path = getVariantPath(wallpaper, mode);
    return path ? (wallpaper.isCustom ? path : resolveAssetURL(`${WALLPAPER_ROOT}${path}`)) : null;
  };
  const testImage = source => new Promise(resolve => {
    if (typeof Image !== 'function') return resolve(false);
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = resolveAssetURL(`${WALLPAPER_ROOT}${source}`);
  });
  const wallpaperPairAvailable = item => {
    if (item?.isCustom) return Promise.resolve(Boolean(item.blob && item.url));
    const index = WALLPAPERS.indexOf(item);
    if (index < 0) return Promise.resolve(false);
    const id = wallpaperId(index);
    if (wallpaperAvailability.has(id)) return wallpaperAvailability.get(id);
    const check = Promise.all([testImage(item.landscape), testImage(item.portrait)])
      .then(results => results.every(Boolean))
      .catch(() => false);
    wallpaperAvailability.set(id, check);
    return check;
  };
  const getAvailableWallpaperIds = async (requestedIds = null) => {
    const candidates = requestedIds
      ? requestedIds.map(id => ({ id, item: getWallpaperById(id) })).filter(entry => entry.item)
      : [...WALLPAPERS.map((item, index) => ({ id: wallpaperId(index), item })), ...customWallpapers.map(item => ({ id: item.id, item }))];
    const results = await Promise.all(candidates.map(async entry => ({ id: entry.id, available: await wallpaperPairAvailable(entry.item) })));
    return results.filter(entry => entry.available).map(entry => entry.id);
  };
  const setWallpaperImage = (id, settings) => {
    const wallpaper = getWallpaperById(id);
    const source = getVariantSource(wallpaper, resolveAspectMode(settings.aspectMode));
    if (!source) return Promise.resolve(false);
    const requestSequence = ++wallpaperLoadSequence;
    if (typeof Image !== 'function') return Promise.resolve(false);
    return new Promise(resolve => {
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => {
        if (requestSequence !== wallpaperLoadSequence) return resolve(false);
        document.documentElement.style.setProperty('--wallpaper-url', `url(${JSON.stringify(source)})`);
        activeWallpaperId = id;
        resolve(true);
      };
      image.onerror = () => resolve(false);
      image.src = source;
    });
  };
  const configureSlideshow = settings => {
    const signature = JSON.stringify({
      customIds: settings.wallpaperIds.filter(id => id.startsWith('custom-')),
      enabled: settings.slideshowEnabled,
      ids: settings.wallpaperIds,
      wallpaper: settings.wallpaper,
      selected: settings.wallpaperSelected,
      interval: settings.slideshowInterval,
      aspect: resolveAspectMode(settings.aspectMode)
    });
    if (signature === slideshowSignature) return;
    slideshowSignature = signature;
    const generation = ++slideshowGeneration;
    const imageSequence = ++wallpaperLoadSequence;
    if (slideshowTimer !== null) {
      globalThis.clearInterval?.(slideshowTimer);
      slideshowTimer = null;
    }

    if (!settings.wallpaperSelected) {
      wallpaperLoadSequence++;
      document.documentElement.style.removeProperty('--wallpaper-url');
      activeWallpaperId = null;
      return;
    }

    void (async () => {
      const validIds = await getAvailableWallpaperIds(settings.wallpaperIds);
      if (generation !== slideshowGeneration) return;
      if (!validIds.length) {
        wallpaperLoadSequence++;
        activeWallpaperId = null;
        return;
      }

      const selectedId = validIds.includes(settings.wallpaper) ? settings.wallpaper : validIds[0];
      slideshowIndex = Math.max(0, validIds.indexOf(selectedId));
      await setWallpaperImage(selectedId, settings);
      if (generation !== slideshowGeneration) return;

      if (settings.slideshowEnabled && validIds.length > 1) {
        slideshowTimer = globalThis.setInterval(() => {
          slideshowIndex = (slideshowIndex + 1) % validIds.length;
          void setWallpaperImage(validIds[slideshowIndex], settings);
        }, settings.slideshowInterval * 1000);
      }
    })();
  };
  const applyToDesktop = settings => {
    const root = document.documentElement;
    const aspect = resolveAspectMode(settings.aspectMode);
    root.dataset.theme = settings.theme;
    root.dataset.liveWallpaper = settings.liveWallpaper ? 'on' : 'off';
    root.dataset.taskbarBlur = settings.taskbarBlur ? 'on' : 'off';
    root.dataset.startMenuBlur = settings.startMenuBlur ? 'on' : 'off';
    root.dataset.wallpaperAspect = aspect;
    root.style.setProperty('--wallpaper-hue', `${settings.hue * 3.6}deg`);
    root.style.setProperty('--wallpaper-live-duration', `${Math.max(1, settings.hueSpeed / 2)}s`);
    root.style.setProperty('--wallpaper-extra-filter', `${settings.monochrome ? 'grayscale(1)' : ''} ${settings.invertBackground ? 'invert(1)' : ''}`.trim() || 'brightness(1)');
    root.style.setProperty('--wallpaper-background-size', settings.backgroundFit === 'original' ? 'auto' : settings.backgroundFit === 'fill' ? '100% 100%' : settings.backgroundFit);
    root.style.setProperty('--wallpaper-background-position', settings.backgroundPosition);
    if (!settings.wallpaperSelected && !settings.customWallpaper) {
      root.style.removeProperty('--wallpaper-url');
      activeWallpaperId = null;
    }
    configureSlideshow(settings);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', settings.theme === 'dark' ? '#202020' : '#f3f3f3');
  };
  const wallpaperMarkup = settings => {
    const items = [
      ...WALLPAPERS.map((item, index) => ({ ...item, id: wallpaperId(index), isCustom: false })),
      ...customWallpapers
    ];
    return items.map(item => {
      const id = item.id;
      const selected = settings.wallpaperIds.includes(id);
      const source = getVariantSource(item, resolveAspectMode(settings.aspectMode)) || '';
      const isCustom = item.isCustom === true;
      return `<button class="settings-wallpaper-choice${selected ? ' is-selected' : ''}${isCustom ? ' is-uploaded-wallpaper' : ''}" type="button" data-wallpaper="${escapeHtml(id)}" aria-pressed="${selected}" aria-label="${escapeHtml(item.name)}" ${isCustom ? '' : 'hidden'}>
        <span class="settings-wallpaper-image"><img src="${escapeHtml(source)}" alt="" loading="lazy" decoding="async" draggable="false"></span>
        <span class="settings-wallpaper-meta"><strong>${escapeHtml(item.name)}</strong></span>
        <span class="settings-wallpaper-check" aria-hidden="true">✓</span>
      </button>`;
    }).join('');
  };
  const render = (root, settings) => {
    const cards = wallpaperMarkup(settings);
    root.innerHTML = `
      <div class="settings-page" data-theme="${settings.theme}" data-wallpaper-aspect="${resolveAspectMode(settings.aspectMode)}">
        <header class="store-header"><div><h1>MUNITOS SETTINGS</h1></div></header>
        <div class="store-feature-art"><strong>Welcome, sir.</strong></div>
        <main class="settings-main">
          <section class="settings-panel">
            <section class="settings-section" aria-labelledby="settings-wallpaper-heading">
              <h3 id="settings-wallpaper-heading">Background</h3>
              <div class="settings-control-row settings-ratio-row">
                <div class="settings-copy"><strong>Wallpaper format</strong></div>
                <div class="settings-segmented" role="group" aria-label="Wallpaper aspect ratio">
                  <button type="button" data-aspect-mode="auto" aria-pressed="${settings.aspectMode === 'auto'}">Auto</button>
                  <button type="button" data-aspect-mode="16x9" aria-pressed="${settings.aspectMode === '16x9'}">16 × 9</button>
                  <button type="button" data-aspect-mode="9x16" aria-pressed="${settings.aspectMode === '9x16'}">9 × 16</button>
                </div>
              </div>
              <div class="settings-select-grid">
                <label class="settings-select-field"><span>Wallpaper fit</span><select data-settings-fit>
                  <option value="cover" ${settings.backgroundFit === 'cover' ? 'selected' : ''}>Fill screen</option>
                  <option value="contain" ${settings.backgroundFit === 'contain' ? 'selected' : ''}>Fit to screen</option>
                  <option value="fill" ${settings.backgroundFit === 'fill' ? 'selected' : ''}>Stretch</option>
                  <option value="original" ${settings.backgroundFit === 'original' ? 'selected' : ''}>Original size</option>
                </select></label>
                <label class="settings-select-field"><span>Wallpaper position</span><select data-settings-position>
                  <option value="center" ${settings.backgroundPosition === 'center' ? 'selected' : ''}>Center</option>
                  <option value="top" ${settings.backgroundPosition === 'top' ? 'selected' : ''}>Top</option>
                  <option value="bottom" ${settings.backgroundPosition === 'bottom' ? 'selected' : ''}>Bottom</option>
                  <option value="left" ${settings.backgroundPosition === 'left' ? 'selected' : ''}>Left</option>
                  <option value="right" ${settings.backgroundPosition === 'right' ? 'selected' : ''}>Right</option>
                  <option value="top left" ${settings.backgroundPosition === 'top left' ? 'selected' : ''}>Top left</option>
                  <option value="top right" ${settings.backgroundPosition === 'top right' ? 'selected' : ''}>Top right</option>
                  <option value="bottom left" ${settings.backgroundPosition === 'bottom left' ? 'selected' : ''}>Bottom left</option>
                  <option value="bottom right" ${settings.backgroundPosition === 'bottom right' ? 'selected' : ''}>Bottom right</option>
                </select></label>
              </div>
              <div class="settings-wallpaper-heading-row"><strong>Wallpaper gallery</strong><span data-selected-count>${settings.wallpaperIds.length} selected · ${WALLPAPERS.length + customWallpapers.length} available</span></div>
              <div class="settings-gallery-shell">
                <button class="settings-gallery-arrow" type="button" data-gallery-prev aria-label="Previous wallpapers">‹</button>
                <div class="settings-wallpaper-gallery" data-wallpaper-gallery tabindex="0" aria-label="Wallpaper gallery"><div class="settings-wallpaper-track">${cards}</div></div>
                <button class="settings-gallery-arrow" type="button" data-gallery-next aria-label="Next wallpapers">›</button>
              </div>
              <div class="settings-wallpaper-actions"><button type="button" data-upload-custom-wallpaper>Upload background</button><button type="button" data-remove-custom-wallpaper ${settings.wallpaper?.startsWith('custom-') ? '' : 'hidden disabled'}>Remove selected upload</button><button type="button" data-clear-wallpapers ${settings.wallpaperIds.length ? '' : 'disabled'}>Clear selection</button></div><p class="settings-custom-wallpaper-status" data-custom-wallpaper-status aria-live="polite">${settings.wallpaperIds.some(id => id.startsWith('custom-')) ? 'Uploaded images are saved in this gallery.' : 'You can upload a background image up to 10 MB.'}</p>
            </section>
            <section class="settings-section">
              <h3>Wallpaper color</h3>
              <div class="settings-control-row settings-hue-row">
                <div class="settings-copy"><strong>HUE</strong></div>
                <output data-hue-value>${settings.hue}</output>
              </div>
              <input class="settings-range settings-hue-range" type="range" min="0" max="100" step="1" value="${settings.hue}" data-settings-hue aria-label="Wallpaper HUE">
              <div class="settings-range-ends"><span>0</span><span>100</span></div>
              <div class="settings-control-row settings-live-row">
                <div class="settings-copy"><strong>Live Wallpaper</strong></div>
                <label class="settings-switch"><input type="checkbox" data-settings-live ${settings.liveWallpaper ? 'checked' : ''} aria-label="Live Wallpaper"><span class="settings-switch-track"></span><span class="settings-switch-text">${settings.liveWallpaper ? 'On' : 'Off'}</span></label>
              </div>
              <div class="settings-live-duration${settings.liveWallpaper ? ' is-active' : ''}" data-live-duration-wrap>
                <div class="settings-control-row"><div class="settings-copy"><strong>Cycle duration</strong></div><output data-hue-speed-value>${settings.hueSpeed} sec</output></div>
                <input class="settings-range" type="range" min="2" max="60" step="1" value="${settings.hueSpeed}" data-settings-hue-speed ${settings.liveWallpaper ? '' : 'disabled'} aria-label="Live wallpaper cycle duration">
                <div class="settings-range-ends"><span>2 sec</span><span>60 sec</span></div>
              </div>
            </section>
            <section class="settings-section">
              <h3>Wallpaper slideshow</h3>
              <div class="settings-control-row">
                <div class="settings-copy"><strong>Automatic rotation</strong></div>
                <label class="settings-switch"><input type="checkbox" data-settings-slideshow ${settings.slideshowEnabled ? 'checked' : ''} ${settings.wallpaperIds.length < 2 ? 'disabled' : ''}><span class="settings-switch-track"></span><span class="settings-switch-text">${settings.slideshowEnabled ? 'On' : 'Off'}</span></label>
              </div>
              <div class="settings-live-duration${settings.slideshowEnabled ? ' is-active' : ''}" data-slideshow-duration-wrap>
                <div class="settings-control-row"><div class="settings-copy"><strong>Change picture every</strong></div><output data-slideshow-interval-value>${settings.slideshowInterval} sec</output></div>
                <input class="settings-range" type="range" min="5" max="3600" value="${settings.slideshowInterval}" data-settings-slideshow-interval ${settings.wallpaperIds.length < 2 || !settings.slideshowEnabled ? 'disabled' : ''}>
                <div class="settings-range-ends"><span>5 sec</span><span>60 min</span></div>
              </div>
            </section>
            <section class="settings-section">
              <h3>Appearance &amp; effects</h3>
              <div class="settings-control-row">
                <div class="settings-copy"><strong>Color mode</strong></div>
                <button type="button" class="settings-action-button" data-settings-theme>Switch to ${settings.theme === 'dark' ? 'light' : 'dark'} mode</button>
              </div>
              <div class="settings-control-row">
                <div class="settings-copy"><strong>Black and white</strong></div>
                <label class="settings-switch"><input type="checkbox" data-settings-monochrome ${settings.monochrome ? 'checked' : ''}><span class="settings-switch-track"></span><span class="settings-switch-text">${settings.monochrome ? 'On' : 'Off'}</span></label>
              </div>
              <div class="settings-control-row">
                <div class="settings-copy"><strong>Invert wallpaper colors</strong></div>
                <label class="settings-switch"><input type="checkbox" data-settings-invert ${settings.invertBackground ? 'checked' : ''}><span class="settings-switch-track"></span><span class="settings-switch-text">${settings.invertBackground ? 'On' : 'Off'}</span></label>
              </div>
              <div class="settings-control-row">
                <div class="settings-copy"><strong>Taskbar blur</strong></div>
                <label class="settings-switch"><input type="checkbox" data-settings-taskbar-blur ${settings.taskbarBlur ? 'checked' : ''}><span class="settings-switch-track"></span><span class="settings-switch-text">${settings.taskbarBlur ? 'On' : 'Off'}</span></label>
              </div>
              <div class="settings-control-row">
                <div class="settings-copy"><strong>Start menu blur</strong></div>
                <label class="settings-switch"><input type="checkbox" data-settings-start-blur ${settings.startMenuBlur ? 'checked' : ''}><span class="settings-switch-track"></span><span class="settings-switch-text">${settings.startMenuBlur ? 'On' : 'Off'}</span></label>
              </div>
            </section>
          </section>
        </main>
      </div>`;
  };
  const setSwitchText = input => {
    const text = input?.parentElement?.querySelector('.settings-switch-text');
    if (text) text.textContent = input.checked ? 'On' : 'Off';
  };
  const updateWallpaperAvailability = async root => {
    const availableIds = new Set(await getAvailableWallpaperIds());
    if (!root.isConnected) return availableIds;
    root.querySelectorAll('[data-wallpaper]').forEach(button => {
      const available = availableIds.has(button.dataset.wallpaper);
      button.hidden = !available;
      button.disabled = !available;
    });
    const current = readSettings();
    const selectedAvailable = current.wallpaperIds.filter(id => availableIds.has(id));
    const count = root.querySelector('[data-selected-count]');
    if (count) count.textContent = `${selectedAvailable.length} selected · ${availableIds.size} available`;
    const slideshow = root.querySelector('[data-settings-slideshow]');
    if (slideshow) {
      slideshow.disabled = selectedAvailable.length < 2;
      if (selectedAvailable.length < 2) {
        slideshow.checked = false;
        setSwitchText(slideshow);
      }
    }
    const interval = root.querySelector('[data-settings-slideshow-interval]');
    if (interval) interval.disabled = selectedAvailable.length < 2 || !current.slideshowEnabled;
    return availableIds;
  };
  const syncGallerySources = (root, settings) => {
    const aspect = resolveAspectMode(settings.aspectMode);
    root.querySelectorAll('[data-wallpaper]').forEach(button => {
      const id = button.dataset.wallpaper;
      const item = getWallpaperById(id);
      const img = button.querySelector('img');
      if (!item || !img) return;
      const source = getVariantSource(item, aspect);
      if (!source) return;
      if (img.getAttribute('src') !== source) img.src = source;
    });
    root.querySelector('.settings-page')?.setAttribute('data-wallpaper-aspect', aspect);
  };
  const mount = async ({ root }) => {
    if (!(root instanceof Element)) throw new TypeError('MUNITOS_SETTINGS_ROOT_INVALID');
    await globalThis.MUNITOSCoreAPI?.lifecycle?.boot?.();
    await ensureStyles();
    await loadCustomWallpapers().catch(error => { console.warn('Custom wallpaper gallery unavailable:', error); return []; });
    currentMount?.abort?.();
    const controller = new AbortController();
    currentMount = controller;
    const { signal } = controller;
    const ownerWindowId = String(root.closest('.app-window')?.dataset.windowId || 'settings');
    render(root, readSettings());
    const refreshControls = settings => {
      const current = settings || readSettings();
      applyToDesktop(current);
      const page = root.querySelector('.settings-page');
      if (page) page.dataset.wallpaperAspect = resolveAspectMode(current.aspectMode);
      root.querySelectorAll('[data-aspect-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.aspectMode === current.aspectMode)));
      root.querySelectorAll('[data-wallpaper]').forEach(button => {
        const selected = current.wallpaperIds.includes(button.dataset.wallpaper);
        button.classList.toggle('is-selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      const selectedCount = root.querySelector('[data-selected-count]');
      if (selectedCount) selectedCount.textContent = `${current.wallpaperIds.length} selected · checking availability`;
      const clearButton = root.querySelector('[data-clear-wallpapers]');
      if (clearButton) clearButton.disabled = current.wallpaperIds.length === 0;
      const removeCustomButton = root.querySelector('[data-remove-custom-wallpaper]');
      const selectedUpload = current.wallpaper && current.wallpaper.startsWith('custom-');
      if (removeCustomButton) { removeCustomButton.hidden = !selectedUpload; removeCustomButton.disabled = !selectedUpload; }
      const customStatus = root.querySelector('[data-custom-wallpaper-status]');
      if (customStatus && !customStatus.dataset.message) customStatus.textContent = current.wallpaperIds.some(id => id.startsWith('custom-')) ? 'Uploaded images are saved in this gallery.' : 'You can upload a background image up to 10 MB.';
      const hue = root.querySelector('[data-settings-hue]');
      if (hue) hue.value = String(current.hue);
      const hueValue = root.querySelector('[data-hue-value]');
      if (hueValue) hueValue.textContent = String(current.hue);
      const live = root.querySelector('[data-settings-live]');
      if (live) { live.checked = current.liveWallpaper; setSwitchText(live); }
      const speed = root.querySelector('[data-settings-hue-speed]');
      if (speed) { speed.value = String(current.hueSpeed); speed.disabled = !current.liveWallpaper; }
      const speedValue = root.querySelector('[data-hue-speed-value]');
      if (speedValue) speedValue.textContent = `${current.hueSpeed} sec`;
      root.querySelector('[data-live-duration-wrap]')?.classList.toggle('is-active', current.liveWallpaper);
      const slideshow = root.querySelector('[data-settings-slideshow]');
      if (slideshow) { slideshow.disabled = current.wallpaperIds.length < 2; slideshow.checked = current.slideshowEnabled; setSwitchText(slideshow); }
      const interval = root.querySelector('[data-settings-slideshow-interval]');
      if (interval) { interval.value = String(current.slideshowInterval); interval.disabled = current.wallpaperIds.length < 2 || !current.slideshowEnabled; }
      const intervalValue = root.querySelector('[data-slideshow-interval-value]');
      if (intervalValue) intervalValue.textContent = `${current.slideshowInterval} sec`;
      root.querySelector('[data-slideshow-duration-wrap]')?.classList.toggle('is-active', current.slideshowEnabled && current.wallpaperIds.length > 1);
      for (const [selector, value] of [['[data-settings-monochrome]', current.monochrome], ['[data-settings-invert]', current.invertBackground], ['[data-settings-taskbar-blur]', current.taskbarBlur], ['[data-settings-start-blur]', current.startMenuBlur]]) {
        const input = root.querySelector(selector);
        if (input) { input.checked = value; setSwitchText(input); }
      }
      const fit = root.querySelector('[data-settings-fit]');
      const position = root.querySelector('[data-settings-position]');
      if (fit) fit.value = current.backgroundFit;
      if (position) position.value = current.backgroundPosition;
      const themeButton = root.querySelector('[data-settings-theme]');
      if (themeButton) themeButton.textContent = `Switch to ${current.theme === 'dark' ? 'light' : 'dark'} mode`;
      syncGallerySources(root, current);
    };
    const unsubscribe = subscribe(event => refreshControls(event?.value || readSettings()));
    const rebuildWallpaperGallery = settings => {
      const track = root.querySelector('.settings-wallpaper-track');
      if (track) track.innerHTML = wallpaperMarkup(settings || readSettings());
      void updateWallpaperAvailability(root);
      refreshControls(settings || readSettings());
    };
    const save = patch => {
      try { refreshControls(saveSettings(patch)); }
      catch (error) { console.error('MUNITOS Settings save failed:', error); }
    };
    const setCustomWallpaperStatus = message => {
      const status = root.querySelector('[data-custom-wallpaper-status]');
      if (!status) return;
      status.dataset.message = '1';
      status.textContent = String(message || '');
    };
    const uploadCustomWallpaper = async () => {
      const popup = globalThis.MUNITOSApplicationsAPI?.popup;
      if (typeof popup?.upload !== 'function') {
        setCustomWallpaperStatus('The upload window is unavailable.');
        return;
      }
      try {
        const result = await popup.upload({
          appId: 'settings', ownerWindowId,
          titleSuffix: 'Upload background', mode: 'optional',
          message: 'Choose an image to add to your wallpaper gallery. Maximum file size: 10 MB.',
          accept: 'image/png,image/jpeg,image/webp,image/gif', multiple: false,
          maxBytes: CUSTOM_WALLPAPER_MAX_BYTES, submitLabel: 'Add to gallery', cancelLabel: 'Cancel'
        });
        if (!result?.confirmed || !Array.isArray(result.files) || !result.files.length) return;
        const file = result.files[0];
        if (file.size > CUSTOM_WALLPAPER_MAX_BYTES) throw new Error('The image exceeds the 10 MB limit.');
        const blob = new Blob([await file.arrayBuffer()], { type: file.type || 'application/octet-stream' });
        const dimensions = await validateWallpaperBlob(blob);
        const id = `custom-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`}`;
        const name = String(file.name || 'Uploaded wallpaper').replace(/\.[^.]+$/, '').slice(0, 72) || 'Uploaded wallpaper';
        const item = await storeCustomWallpaper({ id, name, fileName: String(file.name || `${name}.image`).slice(0, 120), blob, type: blob.type, createdAt: Date.now() });
        if (!item.url) throw new Error('Image preview URLs are not supported in this browser.');
        slideshowSignature = '';
        const current = readSettings();
        const nextIds = [...new Set([...current.wallpaperIds, id])];
        const next = saveSettings({ customWallpaper: false, wallpaper: id, wallpaperIds: nextIds, wallpaperSelected: true, slideshowEnabled: false });
        rebuildWallpaperGallery(next);
        setCustomWallpaperStatus(`${name} added to gallery (${dimensions.width} × ${dimensions.height}).`);
      } catch (error) {
        console.error('Custom wallpaper upload failed:', error);
        setCustomWallpaperStatus(error?.message || 'The background could not be saved.');
      }
    };
    const removeCustomWallpaper = async () => {
      try {
        const current = readSettings();
        const id = current.wallpaper?.startsWith('custom-') ? current.wallpaper : current.wallpaperIds.find(value => value.startsWith('custom-'));
        if (!id) return;
        await deleteCustomWallpaperRecord(id);
        const wallpaperIds = current.wallpaperIds.filter(value => value !== id);
        const wallpaper = current.wallpaper === id ? wallpaperIds[0] || null : current.wallpaper;
        slideshowSignature = '';
        const next = saveSettings({ customWallpaper: false, wallpaper, wallpaperIds, wallpaperSelected: wallpaper !== null, slideshowEnabled: current.slideshowEnabled && wallpaperIds.length > 1 });
        rebuildWallpaperGallery(next);
        setCustomWallpaperStatus('The uploaded image was removed from the gallery.');
      } catch (error) {
        console.error('Custom wallpaper removal failed:', error);
        setCustomWallpaperStatus(error?.message || 'The uploaded image could not be removed.');
      }
    };
    root.addEventListener('click', event => {
      const themeButton = event.target.closest('[data-settings-theme]');
      if (themeButton) {
        const current = readSettings();
        save({ theme: current.theme === 'dark' ? 'light' : 'dark' });
        return;
      }
      const ratioButton = event.target.closest('[data-aspect-mode]');
      if (ratioButton) {
        const aspectMode = ratioButton.dataset.aspectMode;
        if (['auto', '16x9', '9x16'].includes(aspectMode)) save({ aspectMode });
        return;
      }
      if (event.target.closest('[data-upload-custom-wallpaper]')) { void uploadCustomWallpaper(); return; }
      if (event.target.closest('[data-remove-custom-wallpaper]')) { void removeCustomWallpaper(); return; }
      const wallpaperButton = event.target.closest('[data-wallpaper]');
      if (wallpaperButton) {
        const current = readSettings();
        const id = wallpaperButton.dataset.wallpaper;
        if (!getWallpaperById(id)) return;
        const wasSelected = current.wallpaperIds.includes(id);
        const selected = wasSelected ? current.wallpaperIds.filter(item => item !== id) : [...current.wallpaperIds, id];
        const wallpaper = wasSelected ? (current.wallpaper === id ? selected[0] || null : current.wallpaper) : id;
        save({ customWallpaper: false, wallpaperIds: selected, wallpaper, wallpaperSelected: wallpaper !== null, slideshowEnabled: selected.length > 1 ? current.slideshowEnabled : false });
        return;
      }
      if (event.target.closest('[data-clear-wallpapers]')) {
        save({ wallpaperIds: [], wallpaper: null, wallpaperSelected: false, slideshowEnabled: false });
        return;
      }
      const gallery = root.querySelector('[data-wallpaper-gallery]');
      const previous = event.target.closest('[data-gallery-prev]');
      const next = event.target.closest('[data-gallery-next]');
      if (previous && gallery) gallery.scrollBy({ left: -Math.max(240, gallery.clientWidth * 0.78), behavior: 'smooth' });
      if (next && gallery) gallery.scrollBy({ left: Math.max(240, gallery.clientWidth * 0.78), behavior: 'smooth' });
    }, { signal });
    root.addEventListener('input', event => {
      const target = event.target;
      if (target.matches('[data-settings-hue]')) save({ hue: clamp(target.value, 0, 100, 0) });
      else if (target.matches('[data-settings-hue-speed]')) save({ hueSpeed: clamp(target.value, 2, 60, 20) });
      else if (target.matches('[data-settings-slideshow-interval]')) save({ slideshowInterval: clamp(target.value, 5, 3600, 30) });
    }, { signal });
    root.addEventListener('change', event => {
      const target = event.target;
      if (target.matches('[data-settings-live]')) save({ liveWallpaper: target.checked });
      else if (target.matches('[data-settings-slideshow]')) save({ slideshowEnabled: target.checked });
      else if (target.matches('[data-settings-monochrome]')) save({ monochrome: target.checked });
      else if (target.matches('[data-settings-invert]')) save({ invertBackground: target.checked });
      else if (target.matches('[data-settings-taskbar-blur]')) save({ taskbarBlur: target.checked });
      else if (target.matches('[data-settings-start-blur]')) save({ startMenuBlur: target.checked });
      else if (target.matches('[data-settings-fit]')) save({ backgroundFit: target.value });
      else if (target.matches('[data-settings-position]')) save({ backgroundPosition: target.value });
    }, { signal });
    const gallery = root.querySelector('[data-wallpaper-gallery]');
    if (gallery) {
      let drag = null;
      gallery.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('button')) return;
        drag = { startX: event.clientX, startScroll: gallery.scrollLeft, moved: false };
        gallery.classList.add('is-grabbing');
      }, { signal });
      gallery.addEventListener('pointermove', event => {
        if (!drag) return;
        const delta = event.clientX - drag.startX;
        if (Math.abs(delta) > 4) drag.moved = true;
        if (drag.moved) gallery.scrollLeft = drag.startScroll - delta;
      }, { signal });
      const stopDrag = () => { drag = null; gallery.classList.remove('is-grabbing'); };
      gallery.addEventListener('pointerup', stopDrag, { signal });
      gallery.addEventListener('pointercancel', stopDrag, { signal });
      gallery.addEventListener('wheel', event => {
        if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
          gallery.scrollLeft += event.deltaY;
          event.preventDefault();
        }
      }, { passive: false, signal });
    }
    const resizeHandler = () => {
      const current = readSettings();
      if (current.aspectMode === 'auto') refreshControls(current);
    };
    globalThis.addEventListener?.('resize', resizeHandler, { passive: true, signal });
    refreshControls(readSettings());
    void updateWallpaperAvailability(root);
    return () => {
      controller.abort();
      unsubscribe();
      if (currentMount === controller) currentMount = null;
    };
  };
  const applyStoredSettings = () => applyToDesktop(readSettings());
  globalThis.addEventListener?.('resize', () => {
    const value = readSettings();
    if (value.aspectMode === 'auto') applyToDesktop(value);
  }, { passive: true });
  globalThis.addEventListener?.('munitos:filesystem-change', event => {
    const paths = Array.isArray(event?.detail?.paths) ? event.detail.paths : [];
    if (!paths.some(path => String(path) === settingsPath())) return;
    const value = readSettings();
    applyToDesktop(value);
    notifySubscribers(value, 'vfs');
  });
  const initialize = async () => { await globalThis.MUNITOSCoreAPI?.lifecycle?.boot?.(); await loadCustomWallpapers().catch(error => { console.warn('Custom wallpaper gallery unavailable:', error); return []; }); applyStoredSettings(); };
  window.dispatchEvent(new CustomEvent('munitos-internal:application-module-ready', {
    detail: Object.freeze({ id: 'settings', mount, initialize })
  }));
})();
