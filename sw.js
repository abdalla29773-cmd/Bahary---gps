const CACHE_NAME = 'bahry-gps-v21';
const TILE_CACHE = 'bahry-tiles-v1';

const ASSETS = [
  './',
  './index.html',
  'https://unpkg.com',
  'https://unpkg.com'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.map((k) => {
        if (k !== CACHE_NAME && k !== TILE_CACHE) return caches.delete(k);
      })
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const url = e.request.url;

  if (
    url.includes('tile.openstreetmap.org') ||
    url.includes('arcgisonline.com') ||
    url.includes('openseamap.org') ||
    url.includes('gebco.net')
  ) {
    e.respondWith(
      caches.open(TILE_CACHE).then((cache) =>
        cache.match(e.request).then((cached) => {
          const fetchPromise = fetch(e.request).then((networkRes) => {
            if (networkRes && networkRes.status === 200) {
              cache.put(e.request, networkRes.clone());
            }
            return networkRes;
          }).catch(() => cached);
          return cached || fetchPromise;
        })
      )
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then((cached) => {
      return cached || fetch(e.request).then((res) => {
        return caches.open(CACHE_NAME).then((cache) => {
          if (e.request.method === 'GET' && res.status === 200) {
            cache.put(e.request, res.clone());
          }
          return res;
        });
      });
    }).catch(() => caches.match('./index.html'))
  );
});
