// Service Worker — War Terminal PWA
const CACHE_NAME = 'war-terminal-v1';
const STATIC_ASSETS = [
  './',
  './index.html',
  './aj-logo.svg',
  './Al-Jazeera-Regular.woff2',
  './Al-Jazeera-Bold.woff2',
  './Al-Jazeera-Heavy.woff2',
  './Al-Jazeera-Light.woff2',
  './oil-barrel.jpg',
  './gold-bars.jpg',
  './icon-192x192.png',
  './icon-512x512.png'
];

// Install — cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

// Activate — clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      );
    })
  );
  self.clients.claim();
});

// Fetch — Network first for API/RSS, Cache first for static assets
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // RSS feeds and APIs — always network first
  if (url.hostname.includes('rss2json') || 
      url.hostname.includes('translate.googleapis') ||
      url.hostname.includes('api.') ||
      url.pathname.includes('/api/')) {
    event.respondWith(
      fetch(event.request).catch(() => {
        return new Response('{"status":"error"}', {
          headers: { 'Content-Type': 'application/json' }
        });
      })
    );
    return;
  }
  
  // Static assets — cache first, fallback to network
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) {
        // Update cache in background
        fetch(event.request).then((response) => {
          if (response && response.ok) {
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, response);
            });
          }
        }).catch(() => {});
        return cached;
      }
      return fetch(event.request).then((response) => {
        if (response && response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, clone);
          });
        }
        return response;
      });
    })
  );
});
