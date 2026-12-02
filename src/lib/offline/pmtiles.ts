import { PMTiles } from 'pmtiles';
import { openDB } from 'idb';

const DB_NAME = 'aegis-tiles';
const STORE = 'pmtiles-cache';

export interface CachedPMTiles {
  key: string; // bbox|zoomRange hash
  bbox: [number, number, number, number];
  zoomRange: [number, number];
  data: ArrayBuffer;
  timestamp: number;
  size: number;
}

export async function downloadRegionPMTiles(
  bbox: [number, number, number, number],
  zoomRange: [number, number] = [0, 14]
): Promise<ArrayBuffer> {
  const [minLon, minLat, maxLon, maxLat] = bbox;
  const url = `https://tiles.protomaps.com/regions/${minLon},${minLat},${maxLon},${maxLat}.pmtiles?zoom=${zoomRange[0]},${zoomRange[1]}`;
  
  const response = await fetch(url);
  if (!response.ok) throw new Error(`PMTiles download failed: ${response.status}`);
  
  const arrayBuffer = await response.arrayBuffer();
  
  // Cache en IndexedDB
  const db = await openDB(DB_NAME, 1, {
    upgrade(db) { 
      db.createObjectStore(STORE, { keyPath: 'key' });
      db.createIndex('timestamp', 'timestamp');
    }
  });
  
  const key = `${minLon},${minLat},${maxLon},${maxLat}|${zoomRange[0]}-${zoomRange[1]}`;
  await db.put(STORE, {
    key,
    bbox,
    zoomRange,
    data: arrayBuffer,
    timestamp: Date.now(),
    size: arrayBuffer.byteLength,
  });
  
  return arrayBuffer;
}

export async function getCachedPMTiles(key: string): Promise<ArrayBuffer | null> {
  const db = await openDB(DB_NAME, 1);
  const entry = await db.get(STORE, key);
  return entry?.data ?? null;
}

export async function listCachedRegions(): Promise<CachedPMTiles[]> {
  const db = await openDB(DB_NAME, 1);
  return db.getAllFromIndex(STORE, 'timestamp');
}

export async function clearOldTiles(maxAgeDays = 30, maxTotalSizeMB = 500) {
  const db = await openDB(DB_NAME, 1);
  const all = await db.getAllFromIndex(STORE, 'timestamp');
  const now = Date.now();
  let totalSize = 0;
  
  for (const entry of all) {
    totalSize += entry.size;
    const ageDays = (now - entry.timestamp) / (1000 * 60 * 60 * 24);
    if (ageDays > maxAgeDays || totalSize > maxTotalSizeMB * 1024 * 1024) {
      await db.delete(STORE, entry.key);
    }
  }
}

// MapLibre protocol handler para `pmtiles://`
export class PMTilesProtocol {
  async fetch(params: { url: string; headers?: Record<string, string> }) {
    const url = new URL(params.url);
    const key = url.pathname.slice(1); // remove leading /
    const data = await getCachedPMTiles(key);
    if (!data) throw new Error(`PMTiles not cached: ${key}`);
    
    // PMTiles supports range requests via header
    const range = params.headers?.Range;
    const responseData = data;
    let status = 200;
    const headers: Record<string, string> = { 'Content-Type': 'application/vnd.pmtiles', 'Accept-Ranges': 'bytes' };
    
    if (range) {
      const [start, end] = range.replace('bytes=', '').split('-').map(Number);
      const responseDataSlice = data.slice(start, end + 1);
      status = 206;
      headers['Content-Range'] = `bytes ${start}-${end}/${data.byteLength}`;
      headers['Content-Length'] = String(responseDataSlice.byteLength);
      return new Response(responseDataSlice, { status, headers });
    }
    
    return new Response(responseData, { status, headers });
  }
}

// Register protocol en MapLibre
export function registerPMTilesProtocol(map: { addProtocol: (name: string, protocol: PMTilesProtocol) => void }) {
  map.addProtocol('pmtiles', new PMTilesProtocol());
}