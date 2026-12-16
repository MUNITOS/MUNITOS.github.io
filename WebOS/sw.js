/* MUNITOS WebOS — offline shell service worker (v2.9.1) */
const VERSION = '2.9.1-godkernel1';
const CACHE = 'munitos-webos-' + VERSION;
const CORE = [
  './index.html',
  './terminal.html',
  './assets/css/root.css?v=2.9.1',
  './assets/css/fonts.css?v=2.9.1',
  './assets/css/style.css?v=2.9.1',
  './assets/css/x.css?v=2.9.1',
  './assets/css/godmode.css?v=2.9.1',
  './assets/js/system/config.js?v=2.9.1',
  './assets/js/system/godmode.js?v=2.9.1',
  './assets/js/system/bios/bios.js?v=2.9.1',
  './assets/js/system/worker.js?v=2.9.1',
  './assets/js/system/fs.js?v=2.9.1',
  './assets/js/system/Antivirus.js?v=2.9.1',
  './assets/js/system/kernel.js?v=2.9.1',
  './assets/js/system/core.js?v=2.9.1',
  './assets/js/system/ui.js?v=2.9.1',
  './assets/js/system/commands.js?v=2.9.1',
  './assets/js/system/shell-extras.js?v=2.9.1',
  './assets/js/system/godkernel.js?v=2.9.1-godkernel1',
  './assets/js/script.js?v=2.9.1',
  './assets/js/apps/index.json',
  './assets/js/apps/munitos/logo.png'
];
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('munitos-webos-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
const cacheable = url =>
  url.pathname.endsWith('.js') || url.pathname.endsWith('.css') ||
  url.pathname.endsWith('.json') || url.pathname.endsWith('.png') ||
  url.pathname.endsWith('.svg') || url.pathname.endsWith('.woff2') ||
  url.pathname.endsWith('.jpg') || url.pathname.endsWith('.webp');

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/assets/DB/')) return;
  // Network-first for documents & the app catalog so new apps appear immediately.
  const networkFirst = url.pathname.endsWith('.html') || url.pathname.endsWith('/') || url.pathname.endsWith('.json');
  if (networkFirst) {
    event.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }
  if (!cacheable(url)) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: false }).then(cached => {
      const network = fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
