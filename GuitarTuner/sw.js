const CACHE = 'guitar-tuner-v3';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // network first, so updates show up at once; the cache keeps it working offline
  e.respondWith(
    netFetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match('./index.html')))
  );
});

// bypass GitHub Pages / HTTP cache for our own files so a new version shows at once
function netFetch(req) {
  const url = new URL(req.url);
  if (url.origin !== location.origin) return fetch(req);
  url.searchParams.set('v', Date.now());
  return fetch(url, { cache: 'no-store' });
}
