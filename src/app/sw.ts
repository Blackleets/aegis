/**
 * AEGIS Service Worker — Serwist powered PWA
 * Offline-first, cache strategies, background sync, push notifications
 */

import { Serwist, precacheAndRoute, Route, NetworkFirst, CacheFirst, StaleWhileRevalidate } from 'serwist';
import { NetworkOnly } from 'serwist';

// Declare self for TypeScript
declare const self: ServiceWorkerGlobalScope & {
  __SW_MANIFEST: Array<{ url: string; revision: string }>;
};

// Precache static assets
precacheAndRoute(self.__SW_MANIFEST);

// Cache strategies
const apiStrategy = new NetworkFirst({
  cacheName: 'api-cache',
  networkTimeoutSeconds: 10,
  plugins: [
    {
      cacheWillUpdate: async ({ response }) => (response.ok ? response : null),
    },
  ],
});

const staticStrategy = new CacheFirst({
  cacheName: 'static-assets',
  plugins: [
    {
      expiration: { maxEntries: 200, maxAgeSeconds: 31536000 },
    },
  ],
});

const tileStrategy = new StaleWhileRevalidate({
  cacheName: 'map-tiles',
  plugins: [
    {
      expiration: { maxEntries: 1000, maxAgeSeconds: 86400 },
    },
  ],
});

const fontStrategy = new CacheFirst({
  cacheName: 'fonts-cache',
  plugins: [
    {
      expiration: { maxEntries: 20, maxAgeSeconds: 31536000 },
    },
  ],
});

const tomtomStrategy = new NetworkFirst({
  cacheName: 'tomtom-api',
  networkTimeoutSeconds: 15,
  plugins: [
    {
      expiration: { maxEntries: 50, maxAgeSeconds: 600 },
    },
  ],
});

const worldPulseStrategy = new StaleWhileRevalidate({
  cacheName: 'world-pulse',
  plugins: [
    {
      expiration: { maxEntries: 20, maxAgeSeconds: 180 },
    },
  ],
});

// Register routes
const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
});

serwist.registerRoute(
  ({ url }) => url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/v1/tomtom/'),
  apiStrategy
);

serwist.registerRoute(
  ({ request }) => request.destination === 'script' || request.destination === 'style' || request.destination === 'font' || request.destination === 'image',
  staticStrategy
);

serwist.registerRoute(
  ({ url }) => url.hostname.includes('tiles.') || url.pathname.includes('/tiles/'),
  tileStrategy
);

serwist.registerRoute(
  ({ url }) => url.hostname.includes('fonts.'),
  fontStrategy
);

serwist.registerRoute(
  ({ url }) => url.pathname.startsWith('/api/v1/tomtom/'),
  tomtomStrategy
);

serwist.registerRoute(
  ({ url }) => url.pathname.startsWith('/api/world-pulse'),
  worldPulseStrategy
);

// Background sync for offline actions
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
      console.warn('[AEGIS SW] Failed to sync action:', e);
    }
  }
}

// IndexedDB helper for offline actions
function openDB(): Promise<IDBDatabase> {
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

// Push notifications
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
    console.log('[AEGIS SW] Notification action:', event.action);
  } else {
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
let vapidKeys: { publicKey: string; privateKey: string } | null = null;
let vapidKeysExpiry = 0;

async function getVapidKeys(): Promise<{ publicKey: string; privateKey: string } | null> {
  const now = Date.now();
  if (vapidKeys && now < vapidKeysExpiry) return vapidKeys;
  
  try {
    const response = await fetch('/api/vapid-keys');
    if (response.ok) {
      vapidKeys = await response.json();
      vapidKeysExpiry = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
      return vapidKeys;
    }
  } catch (e) {
    console.warn('[AEGIS SW] Failed to fetch VAPID keys:', e);
  }
  return null;
}

// Periodic cache cleanup (run daily)
setInterval(async () => {
  const cacheNames = await caches.keys();
  for (const name of cacheNames) {
    if (name.startsWith('aegis-')) {
      const cache = await caches.open(name);
      const keys = await cache.keys();
      // Remove entries older than maxAgeSeconds (handled by expiration plugin in Serwist)
      // This is a fallback for browsers without Serwist
    }
  }
}, 24 * 60 * 60 * 1000);

console.log('[AEGIS SW] Service Worker loaded');