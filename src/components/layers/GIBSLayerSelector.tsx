'use client';

import { useState, useEffect } from 'react';
import { fetchGIBSCapabilities, GIBSLayer, buildWMTSUrl } from '@/lib/gibs/catalog';
import { useMap } from 'react-map-gl/maplibre';

export function GIBSLayerSelector() {
  const map = useMap();
  const [layers, setLayers] = useState<GIBSLayer[]>([]);
  const [filtered, setFiltered] = useState<GIBSLayer[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [activeLayer, setActiveLayer] = useState<string | null>(null);

  useEffect(() => {
    fetchGIBSCapabilities().then(setLayers);
  }, []);

  useEffect(() => {
    let result = layers;
    if (query) result = result.filter(l => l.title.toLowerCase().includes(query.toLowerCase()) || l.keywords.some(k => k.toLowerCase().includes(query.toLowerCase())));
    if (category !== 'all') result = result.filter(l => l.category === category);
    setFiltered(result);
  }, [layers, query, category]);

  const addLayer = (layer: GIBSLayer) => {
    if (!map) return;
    if (map.getLayer(`gibs-${layer.id}`)) {
      map.removeLayer(`gibs-${layer.id}`);
      map.removeSource(`gibs-${layer.id}`);
      setActiveLayer(null);
      return;
    }
    map.addSource(`gibs-${layer.id}`, {
      type: 'raster',
      tiles: [buildWMTSUrl(layer.id, 'default', '{z}', '{x}', '{y}')],
      tileSize: 256,
      attribution: 'NASA GIBS',
    });
    map.addLayer({
      id: `gibs-${layer.id}`,
      type: 'raster',
      source: `gibs-${layer.id}`,
      paint: { 'raster-opacity': 0.8 },
    });
    setActiveLayer(layer.id);
  };

  const categories = ['all', ...new Set(layers.map(l => l.category))].sort();

  return (
    <div className="p-4 bg-gray-900/90 rounded-lg border border-cyan-500/30 max-h-96 overflow-y-auto">
      <div className="flex gap-2 mb-3">
        <input
          type="text"
          placeholder="Search layers..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          className="flex-1 px-2 py-1 bg-gray-800 border border-cyan-500/30 rounded text-sm font-mono"
        />
        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
          className="px-2 py-1 bg-gray-800 border border-cyan-500/30 rounded text-sm font-mono"
        >
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="space-y-1 max-h-64 overflow-y-auto">
        {filtered.slice(0, 50).map(layer => (
          <button
            key={layer.id}
            onClick={() => addLayer(layer)}
            className={`w-full text-left px-2 py-1 rounded text-xs font-mono transition ${
              activeLayer === layer.id
                ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-500/50'
                : 'text-gray-300 hover:bg-gray-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span>{layer.title}</span>
              <span className="text-[10px] text-gray-500">{layer.id}</span>
            </div>
            <div className="text-[10px] text-gray-500 truncate">{layer.abstract.slice(0, 80)}</div>
            <div className="flex gap-1 mt-1">
              <span className="px-1 py-0.5 bg-gray-800 rounded text-[9px]">{layer.category}</span>
              {layer.timeDimension && <span className="px-1 py-0.5 bg-amber-500/20 text-amber-400 rounded text-[9px]">🕐 Time</span>}
            </div>
          </button>
        ))}
        {filtered.length > 50 && <div className="text-center text-xs text-gray-500 py-2">Showing 50 of {filtered.length} results</div>}
      </div>
    </div>
  );
}