/* ============================================================
   IncluLearn Service Worker
   Offline-first caching for full PWA support
   NEP 2020 & NCF 2023 Aligned – Inclusive Education Toolkit
   Developed by Mateen Yousuf, Teacher, SED J&K
   ============================================================ */

const CACHE_NAME   = 'inclulearn-v1.2';
const OFFLINE_URL  = './index.html';

// Files to pre-cache on install
const PRECACHE_URLS = [
  './index.html',
  './manifest.json',
  './author.jpg',
  // Google Fonts are cached on first fetch below
];

/* ============================================================
   INSTALL – Pre-cache core files
   ============================================================ */
self.addEventListener('install', event => {
  console.log('[SW] Install – caching core files');
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(PRECACHE_URLS);
    }).then(() => self.skipWaiting())
  );
});

/* ============================================================
   ACTIVATE – Remove old caches
   ============================================================ */
self.addEventListener('activate', event => {
  console.log('[SW] Activate – cleaning old caches');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME)
          .map(name => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

/* ============================================================
   FETCH – Network-first for HTML, Cache-first for assets
   ============================================================ */
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET and cross-origin requests that aren't fonts
  if (request.method !== 'GET') return;

  // For navigation requests (HTML pages) – network first
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          // Cache a fresh copy
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
          return response;
        })
        .catch(() => caches.match(OFFLINE_URL))
    );
    return;
  }

  // For Google Fonts and other external resources – stale-while-revalidate
  if (url.origin === 'https://fonts.googleapis.com' ||
      url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache =>
        cache.match(request).then(cached => {
          const networkFetch = fetch(request).then(response => {
            cache.put(request, response.clone());
            return response;
          });
          return cached || networkFetch;
        })
      )
    );
    return;
  }

  // For all other local assets – cache-first
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        // Cache valid responses
        if (response && response.status === 200 && response.type !== 'opaque') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
        }
        return response;
      }).catch(() => {
        // Return a basic offline response for images
        if (request.destination === 'image') {
          return new Response(
            '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#ddd"/><text x="100" y="110" text-anchor="middle" fill="#999" font-size="14">Offline</text></svg>',
            { headers: { 'Content-Type': 'image/svg+xml' } }
          );
        }
      });
    })
  );
});

/* ============================================================
   BACKGROUND SYNC (future) – send saved data when online
   ============================================================ */
self.addEventListener('sync', event => {
  if (event.tag === 'sync-progress') {
    console.log('[SW] Background sync: progress');
    // Future: sync progress to a teacher dashboard
  }
});

/* ============================================================
   PUSH NOTIFICATIONS (future) – daily schedule reminders
   ============================================================ */
self.addEventListener('push', event => {
  const data = event.data ? event.data.json() : { title: 'IncluLearn', body: 'Time for your next activity! 📚' };
  self.registration.showNotification(data.title, {
    body: data.body,
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    tag: 'inclulearn-reminder',
    renotify: true,
  });
});
