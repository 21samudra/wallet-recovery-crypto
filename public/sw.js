const CACHE_NAME = 'wb-recovery-v1';
const PRECACHE_URLS = [
  '/wallet-recovery-crypto/',
  '/wallet-recovery-crypto/index.html',
  '/wallet-recovery-crypto/manifest.webmanifest',
  '/wallet-recovery-crypto/favicon.png',
  '/wallet-recovery-crypto/adaptive-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Skip cross-origin requests (public RPCs, Firebase) and dynamic API endpoints
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/') || url.pathname.includes('/.netlify/')) return;

  // Navigation requests: serve cached shell fast and refresh in the background,
  // falling back to cached index.html when Airplane Mode / offline is active.
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached =
          (await cache.match(request)) ||
          (await cache.match('/wallet-recovery-crypto/index.html')) ||
          (await cache.match('/wallet-recovery-crypto/'));

        const networkUpdate = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              cache.put('/wallet-recovery-crypto/index.html', response.clone());
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkUpdate;
      })
    );
    return;
  }

  // Cache-first with background network update (stale-while-revalidate) for JS/CSS & static assets
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);

      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            cache.put(request, response.clone());
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
