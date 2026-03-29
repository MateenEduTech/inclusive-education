// ═══════════════════════════════════════════════════════════════
//  INVISIBLE LEARNERS – Service Worker (Offline-First PWA)
//  Author: Mateen Yousuf | School Education Dept J&K
// ═══════════════════════════════════════════════════════════════

const CACHE_NAME = 'invisible-learners-v1.0.0';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './author.jpg',
  'https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;500;600;700&family=Noto+Sans:ital,wght@0,300;0,400;0,600;1,300&display=swap'
];

// ── INSTALL: Cache all static assets
self.addEventListener('install', (event) => {
  console.log('[SW] Installing Invisible Learners v1.0.0');
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('[SW] Caching static assets');
      return cache.addAll(STATIC_ASSETS.map(url => new Request(url, { cache: 'reload' })));
    }).catch(err => {
      console.warn('[SW] Some assets failed to cache:', err);
    })
  );
  self.skipWaiting();
});

// ── ACTIVATE: Clean old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating new service worker');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME)
          .map(name => {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    })
  );
  self.clients.claim();
});

// ── FETCH: Cache-first strategy for app, network-first for fonts
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET and chrome-extension requests
  if (request.method !== 'GET') return;
  if (url.protocol === 'chrome-extension:') return;

  // Google Fonts: network-first with cache fallback
  if (url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com')) {
    event.respondWith(
      fetch(request)
        .then(response => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // App files: Cache-first, network fallback
  event.respondWith(
    caches.match(request).then(cachedResponse => {
      if (cachedResponse) {
        // Background update check
        fetch(request).then(networkResponse => {
          caches.open(CACHE_NAME).then(cache => cache.put(request, networkResponse));
        }).catch(() => {});
        return cachedResponse;
      }
      // Not in cache – try network and cache it
      return fetch(request).then(networkResponse => {
        if (networkResponse && networkResponse.status === 200) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
        }
        return networkResponse;
      }).catch(() => {
        // Offline fallback: return index.html for navigation requests
        if (request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});

// ── BACKGROUND SYNC: Queue sync when back online
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-students') {
    console.log('[SW] Background sync: students');
    event.waitUntil(syncData());
  }
});

async function syncData() {
  // In a real deployment, this would push to the backend API
  console.log('[SW] Sync triggered – data would push to server');
}

// ── PUSH NOTIFICATIONS: At-risk alerts
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const options = {
    body: data.body || 'A student may need your attention.',
    icon: './author.jpg',
    badge: './author.jpg',
    tag: 'invisible-learners-alert',
    renotify: true,
    data: { url: './' }
  };
  event.waitUntil(
    self.registration.showNotification(data.title || '⚠️ Invisible Learners Alert', options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data?.url || './'));
});

console.log('[SW] Invisible Learners Service Worker loaded ✅');
