const CACHE = 'forge-shell-v4';
const BASE = new URL('./', self.location.href);
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './forge-icon-180.png',
  './forge-icon-192.png',
  './forge-icon-512.png',
].map(path => new URL(path, BASE).href);
const BASE_PATH = BASE.pathname;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('forge-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(BASE_PATH)) return;
  if (url.pathname.startsWith(`${BASE_PATH}api/`) || url.pathname.includes('/auth/')) return;
  const isNavigation = request.mode === 'navigate' || url.pathname === BASE_PATH || url.pathname === `${BASE_PATH}index.html`;
  if (isNavigation) {
    event.respondWith(fetch(request).then(response => {
      if (response.ok && response.type === 'basic') {
        const copy = response.clone();
        void caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request).then(cached => cached || caches.match(new URL('./index.html', BASE).href))));
    return;
  }
  const isShell = SHELL.includes(url.href);
  const isExpoAsset = url.pathname.startsWith(`${BASE_PATH}_expo/static/`);
  if (!isShell && !isExpoAsset) return;
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      void caches.open(CACHE).then(cache => cache.put(request, copy));
    }
    return response;
  })));
});
