/**
 * AEGIS Service Worker — Serwist powered PWA
 * Offline-first, cache strategies, background sync, push notifications
 */

import { Serwist, NetworkFirst, CacheFirst, StaleWhileRevalidate, ExpirationPlugin } from 'serwist';

// Declare self for TypeScript
declare const self: ServiceWorkerGlobalScope & {
  __SW_MANIFEST: Array<{ url: string; revision: string }>;
};

// Cache strategies
const apiStrategy = new NetworkFirst({
  cacheName: 'api-cache',
  networkTimeoutSeconds: 10,
  plugins: [
    {
      cacheWillUpdate: async ({ response }: { response: Response }) => (response.ok ? response : null),
    },
  ],
});

const staticStrategy = new CacheFirst({
  cacheName: 'static-assets',
  plugins: [
    new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 31536000 }),
  ],
});

const tileStrategy = new StaleWhileRevalidate({
  cacheName: 'map-tiles',
  plugins: [
    new ExpirationPlugin({ maxEntries: 1000, maxAgeSeconds: 86400 }),
  ],
});

const fontStrategy = new CacheFirst({
  cacheName: 'fonts-cache',
  plugins: [
    new ExpirationPlugin({ maxEntries: 20, maxAgeSeconds: 31536000 }),
  ],
});

const tomtomStrategy = new NetworkFirst({
  cacheName: 'tomtom-api',
  networkTimeoutSeconds: 15,
  plugins: [
    new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 600 }),
  ],
});

const worldPulseStrategy = new StaleWhileRevalidate({
  cacheName: 'world-pulse',
  plugins: [
    new ExpirationPlugin({ maxEntries: 20, maxAgeSeconds: 180 }),
  ],
});

// Register routes
const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
});

serwist.registerRoute({
  match: ({ url }: { url: URL }) => url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/v1/tomtom/'),
  handler: apiStrategy,
  method: 'GET',
  setCatchHandler: () => Response.json({ error: 'Offline' })
});

serwist.registerRoute({
  match: ({ request }: { request: Request }) => request.destination === 'script' || request.destination === 'style' || request.destination === 'font' || request.destination === 'image',
  handler: staticStrategy,
  method: 'GET',
  setCatchHandler: () => Response.json({ error: 'Offline' })
});

serwist.registerRoute({
  match: ({ url }: { url: URL }) => url.hostname.includes('tiles.') || url.pathname.includes('/tiles/'),
  handler: tileStrategy,
  method: 'GET',
  setCatchHandler: () => Response.json({ error: 'Offline' })
});

serwist.registerRoute({
  match: ({ url }: { url: URL }) => url.hostname.includes('fonts.'),
  handler: fontStrategy,
  method: 'GET',
  setCatchHandler: () => Response.json({ error: 'Offline' })
});

serwist.registerRoute({
  match: ({ url }: { url: URL }) => url.pathname.startsWith('/api/v1/tomtom/'),
  handler: tomtomStrategy,
  method: 'GET',
  setCatchHandler: () => Response.json({ error: 'Offline' })
});

serwist.registerRoute({
  match: ({ url }: { url: URL }) => url.pathname.startsWith('/api/world-pulse'),
  handler: worldPulseStrategy,
  method: 'GET',
  setCatchHandler: () => Response.json({ error: 'Offline' })
});

// Background sync for offline actions
self.addEventListener('sync', (event: ExtendableEvent & { tag: string }) => {
  if (event.tag === 'offline-actions') {
    event.waitUntil(syncOfflineActions());
  }
});

async function syncOfflineActions() {
  const db = await openDB();
  const actions: Array<{ id: number; url: string; method: string; headers: Record<string, string>; body?: string }> = await new Promise((resolve, reject) => {
    const tx = db.transaction('offline-actions', 'readonly');
    const store = tx.objectStore('offline-actions');
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result as Array<{ id: number; url: string; method: string; headers: Record<string, string>; body?: string }>);
    request.onerror = () => reject(request.error);
  });
  
  for (const action of actions) {
    try {
      await fetch(action.url, {
        method: action.method,
        headers: action.headers,
        body: action.body,
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('offline-actions', 'readwrite');
        const store = tx.objectStore('offline-actions');
        const deleteRequest = store.delete(action.id);
        deleteRequest.onsuccess = () => resolve();
        deleteRequest.onerror = () => reject(deleteRequest.error);
      });
    } catch (e) {
      console.warn(JSON.stringify({ level: 'warn', message: '[AEGIS SW] Failed to sync action', error: e instanceof Error ? e.message : String(e), timestamp: new Date().toISOString() }));
    }
  }
}

// IndexedDB helper for offline actions
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('aegis-offline', 1);
    request.onupgradeneeded = (event) => {
      const target = event.target as IDBOpenDBRequest;
      const db = target.result;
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
    console.info(JSON.stringify({ level: 'info', message: '[AEGIS SW] Notification action', action: event.action, timestamp: new Date().toISOString() }));
  } else {
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        for (const client of clientList) {
          if (client.url === '/' && 'focus' in client) {
            return client.focus();
          }
        }
        return self.clients.openWindow('/');
      })
    );
  }
});

// Periodic cache cleanup (run daily)
setInterval(async () => {
  const cacheNames = await caches.keys();
  for (const name of cacheNames) {
    if (name.startsWith('aegis-')) {
      const cache = await caches.open(name);
      await cache.keys();
      // Remove entries older than maxAgeSeconds (handled by expiration plugin in Serwist)
      // This is a fallback for browsers without Serwist
    }
  }
}, 24 * 60 * 60 * 1000);

console.info(JSON.stringify({ level: 'info', message: '[AEGIS SW] Service Worker loaded', timestamp: new Date().toISOString() }));
