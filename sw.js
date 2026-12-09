const CACHE = 'capitalism-v2';
const ASSETS = [
  './', './index.html', './styles.css', './app.mjs', './map.mjs', './sim.mjs',
  './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('capitalism-') && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (event.request.mode === 'navigate') {
      try {
        return await fetch(event.request);
      } catch {
        return (await cache.match('./index.html')) || Response.error();
      }
    }
    return (await cache.match(event.request)) || fetch(event.request);
  })());
});
