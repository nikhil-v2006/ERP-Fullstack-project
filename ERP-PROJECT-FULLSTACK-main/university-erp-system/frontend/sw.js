const CACHE_NAME = 'stanford-erp-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/login.html',
  '/css/style.css',
  '/js/data-fetch.js',
  '/js/ui-components.js',
  '/js/theme-manager.js',
  '/js/calendar-system.js',
  '/js/file-system.js',
  '/student-dashboard-isolated.html',
  '/admin-dashboard-isolated.html',
  '/faculty-dashboard-isolated.html'
];

// Install Event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Opened cache');
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
});

// Activate Event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Fetch Event
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      // Return cached response if found, otherwise fetch from network
      return response || fetch(event.request).catch(() => {
        // Optional: Return a custom offline page
      });
    })
  );
});
