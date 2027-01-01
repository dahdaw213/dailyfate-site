/* DailyFate Lightweight Offline PWA Service Worker (v4.0.0) */
const CACHE_NAME = 'dailyfate-pwa-v400';

const PRECACHE_URLS = [
  './',
  './styles.css',
  './app/',
  './app/manifest.webmanifest',
  './app/assets/icon-192.png',
  './app/assets/icon-512.png',
];

const STATIC_ASSET_PATTERN = /\.(?:js|css|jpe?g|png|svg|webmanifest|webp|woff2?)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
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
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (!request || request.method !== 'GET') {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Strictly same-origin HTTP(S) only — never intercept /api/*, SSE streams, quota checks, or external requests
  if (url.origin !== self.location.origin) {
    return;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return;
  }
  if (url.pathname.startsWith('/api/') || url.pathname.includes('/api/v1/')) {
    return;
  }

  // Network-first with offline cache fallback for HTML navigations
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => {
            if (cached) return cached;
            if (url.pathname.includes('/app/')) {
              return caches.match('./app/').then((appCached) => appCached || caches.match('./'));
            }
            return caches.match('./');
          })
        )
    );
    return;
  }

  // Stale-while-revalidate for same-origin static assets
  if (STATIC_ASSET_PATTERN.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(request).then((cached) => {
          const networkPromise = fetch(request)
            .then((response) => {
              if (response && response.ok) {
                cache.put(request, response.clone()).catch(() => {});
              }
              return response;
            })
            .catch(() => cached);

          return cached || networkPromise;
        })
      )
    );
  }
});
