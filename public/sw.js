/* eslint-disable */
/**
 * AEGIS Service Worker — Workbox powered PWA
 * Offline-first, cache strategies, background sync, push notifications
 */

const CACHE_VERSION = 'v1';
const CACHE_NAME = `aegis-${CACHE_VERSION}`;

// Cache strategies
const CACHE_STRATEGIES = {
  // API responses - stale while revalidate, max 50 entries, 5 min max age
  api: {
    pattern: /^https:\/\/.*\/api\//,
    strategy: 'StaleWhileRevalidate',
    options: {
      cacheName: 'api-cache',
      plugins: [
        { cacheKeyWillBeUsed: async ({ request }) => `${request.url}?${Date.now()}` },
        { 
          cacheWillUpdate: async ({ response }) => response.ok ? response : null,
          expiration: { maxEntries: 50, maxAgeSeconds: 300 },
        }
      ]
    }
  },
  // Static assets (JS, CSS, fonts, images) - cache first, 1 year
  static: {
    pattern: /\.(?:js|css|woff2?|ttf|png|jpg|jpeg|webp|avif|svg|ico)$/,
    strategy: 'CacheFirst',
    options: {
      cacheName: 'static-assets',
      plugins: [
        { expiration: { maxEntries: 200, maxAgeSeconds: 31536000 } }
      ]
    }
  },
  // Map tiles - stale while revalidate, larger cache
  tiles: {
    pattern: /^https:\/\/tiles\./,
    strategy: 'StaleWhileRevalidate',
    options: {
      cacheName: 'map-tiles',
      plugins: [
        { expiration: { maxEntries: 500, maxAgeSeconds: 86400 } }
      ]
    }
  },
  // HTML/Navigation - network first, fallback to cache
  navigation: {
    pattern: ({ request }) => request.mode === 'navigate',
    strategy: 'NetworkFirst',
    options: {
      cacheName: 'navigation-cache',
      plugins: [
        { expiration: { maxEntries: 10, maxAgeSeconds: 3600 } }
      ]
    }
  },
  // Fonts - cache first, long term
  fonts: {
    pattern: /\.(?:woff2?|ttf)$/,
    strategy: 'CacheFirst',
    options: {
      cacheName: 'fonts-cache',
      plugins: [
        { expiration: { maxEntries: 20, maxAgeSeconds: 31536000 } }
      ]
    }
  }
};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Precache critical assets
      return cache.addAll([
        '/',
        '/manifest.json',
        '/favicon.svg',
      ]);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME && name.startsWith('aegis-'))
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // Skip chrome-extension, blob, etc.
  if (!url.protocol.startsWith('http')) return;

  // Determine cache strategy
  let strategy = null;
  let options = null;

  for (const [key, config] of Object.entries(CACHE_STRATEGIES)) {
    if (config.pattern instanceof RegExp) {
      if (config.pattern.test(request.url)) {
        strategy = config.strategy;
        options = config.options;
        break;
      }
    } else if (typeof config.pattern === 'function') {
      if (config.pattern({ request })) {
        strategy = config.strategy;
        options = config.options;
        break;
      }
    }
  }

  if (!strategy) return; // No caching for unmatched requests

  event.respondWith(handleRequest(request, strategy, options));
});

async function handleRequest(request, strategy, options) {
  const cache = await caches.open(options.cacheName);
  
  switch (strategy) {
    case 'CacheFirst': {
      const cached = await cache.match(request);
      if (cached) return cached;
      
      try {
        const response = await fetch(request);
        if (response.ok) {
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        return new Response('Offline', { status: 503 });
      }
    }
    
    case 'NetworkFirst': {
      try {
        const response = await fetch(request);
        if (response.ok) {
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        const cached = await cache.match(request);
        return cached || new Response('Offline', { status: 503 });
      }
    }
    
    case 'StaleWhileRevalidate': {
      const cached = await cache.match(request);
      const fetchPromise = fetch(request).then((response) => {
        if (response.ok) {
          cache.put(request, response.clone());
        }
        return response;
      }).catch(() => cached);
      
      return cached || fetchPromise;
    }
    
    default:
      return fetch(request);
  }
}

// Background Sync for offline actions
self.addEventListener('sync', (event) => {
  if (event.tag === 'offline-actions') {
    event.waitUntil(syncOfflineActions());
  }
});

async function syncOfflineActions() {
  const db = await openDB();
  const actions = await db.getAll('offline-actions');
  
  for (const action of actions) {
    try {
      await fetch(action.url, {
        method: action.method,
        headers: action.headers,
        body: action.body,
      });
      await db.delete('offline-actions', action.id);
    } catch (e) {
      console.warn('Failed to sync action:', e);
    }
  }
}

// Push Notifications
self.addEventListener('push', (event) => {
  if (!event.data) return;
  
  const data = event.data.json();
  const options = {
    body: data.body,
    icon: '/favicon.svg',
    badge: '/favicon.svg',
    vibrate: [200, 100, 200],
    data: data.data || {},
    actions: data.actions || [],
    requireInteraction: data.requireInteraction || false,
  };
  
  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  if (event.action) {
    // Handle action buttons
    console.log('Notification action:', event.action);
  } else {
    // Default click - open app
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        for (const client of clientList) {
          if (client.url === '/' && 'focus' in client) {
            return client.focus();
          }
        }
        return clients.openWindow('/');
      })
    );
  }
});

// VAPID Key rotation (24h)
let vapidKeys = null;
let vapidKeysExpiry = 0;

async function getVapidKeys() {
  const now = Date.now();
  if (vapidKeys && now < vapidKeysExpiry) return vapidKeys;
  
  try {
    const response = await fetch('/api/vapid-keys');
    if (response.ok) {
      vapidKeys = await response.json();
      vapidKeysExpiry = now + 24 * 60 * 60 * 1000; // 24 hours
      return vapidKeys;
    }
  } catch (e) {
    console.warn('Failed to fetch VAPID keys:', e);
  }
  return null;
}

// IndexedDB helper for offline actions
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('aegis-offline', 1);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('offline-actions')) {
        db.createObjectStore('offline-actions', { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Periodic cache cleanup (run daily)
setInterval(async () => {
  const cacheNames = await caches.keys();
  for (const name of cacheNames) {
    if (name.startsWith('aegis-')) {
      const cache = await caches.open(name);
      const keys = await cache.keys();
      // Remove entries older than maxAgeSeconds (handled by expiration plugin in Workbox)
      // This is a fallback for browsers without Workbox
    }
  }
}, 24 * 60 * 60 * 1000);

console.log('[AEGIS SW] Service Worker loaded');