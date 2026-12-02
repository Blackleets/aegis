'use client';

import { useState } from 'react';
import { useMap } from 'react-map-gl/maplibre';
import { downloadRegionPMTiles, listCachedRegions, clearOldTiles } from '@/lib/offline/pmtiles';
import { Map } from 'maplibre-gl';

export function RegionDownloader() {
  const map = useMap();
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [cached, setCached] = useState<Array<{key: string; bbox: number[]; size: number}>>([]);

  const loadCached = async () => {
    const regions = await listCachedRegions();
    setCached(regions.map(r => ({ key: r.key, bbox: r.bbox, size: r.size })));
  };

  const handleDownload = async () => {
    if (!map) return;
    const bounds = map.getBounds();
    const bbox: [number, number, number, number] = [
      bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()
    ];
    
    setDownloading(true);
    setProgress(0);
    
    try {
      // Simular progreso (PMTiles no expone progreso nativo)
      const interval = setInterval(() => setProgress(p => Math.min(p + 10, 90)), 500);
      await downloadRegionPMTiles(bbox, [0, 14]);
      clearInterval(interval);
      setProgress(100);
      await loadCached();
    } catch (err) {
      console.error('Download failed:', err);
    } finally {
      setDownloading(false);
    }
  };

  const handleClear = async () => {
    await clearOldTiles(30, 500);
    await loadCached();
  };

  return (
    <div className="p-4 bg-gray-900/90 rounded-lg border border-cyan-500/30">
      <h3 className="text-cyan-400 font-mono mb-3">📦 Offline Tiles</h3>
      <button 
        onClick={handleDownload} 
        disabled={downloading}
        className="w-full mb-3 px-3 py-2 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 rounded text-sm font-mono"
      >
        {downloading ? `Downloading... ${progress}%` : 'Download Current View (0-14z)'}
      </button>
      <button 
        onClick={handleClear}
        className="w-full px-3 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 rounded text-sm font-mono"
      >
        Clear Old (>30d / >500MB)
      </button>
      <div className="mt-3 text-xs text-gray-400 font-mono">
        Cached: {cached.length} regions
        {cached.map(r => (
          <div key={r.key} className="truncate">
            {r.key} — {(r.size / 1024 / 1024).toFixed(1)} MB
          </div>
        ))}
      </div>
    </div>
  );
}