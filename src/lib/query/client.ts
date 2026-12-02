import { QueryClient } from '@tanstack/react-query';
import { persistQueryClient } from '@tanstack/react-query-persist-client';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { openDB } from 'idb';

// QueryClient singleton
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // 30s
      gcTime: 5 * 60 * 1000, // 5min
      retry: (failureCount, error) => {
        if (error instanceof Response && error.status >= 400 && error.status < 500) return false;
        return failureCount < 3;
      },
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

// Persistencia en IndexedDB para offline-first
const persister = createSyncStoragePersister({
  storage: {
    getItem: async (key: string) => {
      const db = await openDB('aegis-query', 1, {
        upgrade: (db) => { db.createObjectStore('queries'); }
      });
      const entry = await db.get('queries', key);
      return entry?.value ?? null;
    },
    setItem: async (key: string, value: string) => {
      const db = await openDB('aegis-query', 1);
      await db.put('queries', { key, value });
    },
    removeItem: async (key: string) => {
      const db = await openDB('aegis-query', 1);
      await db.delete('queries', key);
    },
  },
  maxAge: 1000 * 60 * 60 * 24, // 24h
});

persistQueryClient({
  queryClient,
  persister,
  maxAge: 1000 * 60 * 60 * 24,
  buster: 'aegis-query-v1',
});