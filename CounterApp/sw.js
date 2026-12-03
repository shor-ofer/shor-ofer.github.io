// Network first: always try the latest version from the site, so changes show up
// without reinstalling. Falls back to the cached copy when offline.
const CACHE = 'counter-app-v3';
const FILES = ['./', './index.html', './app.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png',
               './cube.js', './lib/three.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // A unique ?v= on each request skips GitHub Pages' CDN cache (up to 10 min),
  // so the newest files arrive as soon as they are published.
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  url.searchParams.set('v', Date.now());
  e.respondWith(
    fetch(url, { cache: 'no-store' })
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
