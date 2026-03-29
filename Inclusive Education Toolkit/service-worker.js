// ==========================================
// SERVICE WORKER – Inclusive Education Toolkit
// CWSN – NEP 2020 & NCF 2023 Aligned
// Developed by: Mateen Yousuf, Teacher – SED J&K
// ==========================================

const CACHE_NAME = 'cwsn-toolkit-v1.0';

// Files to cache for offline use
const CACHE_FILES = [
  './index.html',
  './manifest.json',
  './author.jpg'
];

// ---- Install Event: Cache all required files ----
self.addEventListener('install', (event) => {
  console.log('[SW] Installing CWSN Toolkit Service Worker...');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching app files for offline use');
      return cache.addAll(CACHE_FILES).catch(err => {
        console.log('[SW] Cache error (non-critical):', err);
      });
    })
  );
  // Force the new service worker to activate immediately
  self.skipWaiting();
});

// ---- Activate Event: Clean old caches ----
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating CWSN Toolkit Service Worker...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[SW] Removing old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  // Take control of all clients immediately
  self.clients.claim();
});

// ---- Fetch Event: Serve from cache, fallback to network ----
self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // Return cached version if available (offline-first strategy)
      if (cachedResponse) {
        console.log('[SW] Serving from cache:', event.request.url);
        return cachedResponse;
      }

      // Otherwise try the network
      return fetch(event.request).then((networkResponse) => {
        // Cache the new response for future offline use
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      }).catch(() => {
        // If both cache and network fail, return offline fallback
        console.log('[SW] Offline fallback for:', event.request.url);
        return caches.match('./index.html');
      });
    })
  );
});

// ---- Background Sync (future feature) ----
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-progress') {
    console.log('[SW] Background sync: progress data');
  }
});

// ---- Push Notifications (future feature) ----
self.addEventListener('push', (event) => {
  const options = {
    body: event.data ? event.data.text() : 'New update from CWSN Toolkit!',
    icon: './author.jpg',
    badge: './author.jpg',
    tag: 'cwsn-notification'
  };
  event.waitUntil(
    self.registration.showNotification('CWSN Inclusive Toolkit', options)
  );
});
