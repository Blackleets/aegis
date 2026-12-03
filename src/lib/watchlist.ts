export interface WatchlistEvent {
  id: string;
  kind: string;
  title: string;
  lat: number;
  lng: number;
  severity: 'critical' | 'high' | 'warning' | 'info';
  observedAt: number;
  source: string;
  sourceUrl?: string | null;
  addedAt: number;
}

export interface WatchlistSchema {
  version: 1;
  events: WatchlistEvent[];
  updatedAt: number;
}

const STORAGE_KEY = 'aegis.watchlist.v1';

export function getWatchlist(): WatchlistSchema {
  if (typeof window === 'undefined') {
    return { version: 1, events: [], updatedAt: Date.now() };
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return { version: 1, events: [], updatedAt: Date.now() };

    const parsed = JSON.parse(stored) as WatchlistSchema;
    // Migration/validation
    if (parsed.version !== 1) {
      return { version: 1, events: [], updatedAt: Date.now() };
    }
    if (!Array.isArray(parsed.events)) {
      return { version: 1, events: [], updatedAt: Date.now() };
    }
    return parsed;
  } catch {
    return { version: 1, events: [], updatedAt: Date.now() };
  }
}

export function saveWatchlist(watchlist: WatchlistSchema): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(watchlist));
}

export function addToWatchlist(event: WatchlistEvent): WatchlistSchema {
  const watchlist = getWatchlist();
  const exists = watchlist.events.some((e) => e.id === event.id);
  if (!exists) {
    watchlist.events.push(event);
    watchlist.updatedAt = Date.now();
    saveWatchlist(watchlist);
  }
  return watchlist;
}

export function removeFromWatchlist(eventId: string): WatchlistSchema {
  const watchlist = getWatchlist();
  watchlist.events = watchlist.events.filter((e) => e.id !== eventId);
  watchlist.updatedAt = Date.now();
  saveWatchlist(watchlist);
  return watchlist;
}

export function clearWatchlist(): WatchlistSchema {
  const watchlist = { version: 1, events: [], updatedAt: Date.now() };
  saveWatchlist(watchlist);
  return watchlist;
}

export function isInWatchlist(eventId: string): boolean {
  const watchlist = getWatchlist();
  return watchlist.events.some((e) => e.id === eventId);
}