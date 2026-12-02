'use client';

import { Fragment, memo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import TimePicker from './TimePicker';
import {
  Plane,
  Satellite,
  Activity,
  Radio,
  Eye,
  Shield,
  Sun,
  AlertTriangle,
  Camera,
  Flame,
  CloudLightning,
  Radiation,
  Tv,
  Ship,
  ChevronDown,
  ChevronUp,
  ToggleLeft,
  ToggleRight,
  Network,
  Map,
  Layers,
  Globe,
  RefreshCw,
  Calendar,
  Settings,
  Check,
  Clock,
} from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import { countCctvByMode, type CctvDeliveryMetadata, type CctvViewMode } from '@/lib/cctv-feed';
import { MAP_TILE_CONFIGS, type MapTileProvider, type MapTileConfig } from '@/lib/map-tiles';
import { NASA_LAYERS, NASA_CATEGORIES, getNasaLayersByCategory } from '@/lib/nasa-layers';

type LayerDataMap = Record<string, unknown>;
type ActiveLayers = Record<string, boolean>;

type Translated = { en: string; es: string };

interface LayerConfig {
  key: string;
  label: Translated;
  icon: typeof Network;
  color: string;
  dataKey: string;
}

interface LayerGroup {
  key: string;
  label: Translated;
  icon: typeof Network;
  color: string;
  layers: LayerConfig[];
}

interface LayerPanelProps {
  data: LayerDataMap;
  activeLayers: ActiveLayers;
  setActiveLayers: React.Dispatch<React.SetStateAction<ActiveLayers>>;
  locale: Locale;
  cctvViewMode: CctvViewMode;
  onCctvViewModeChange: (mode: CctvViewMode) => void;
  // Map tile provider
  mapTileProvider: MapTileProvider;
  setMapTileProvider: (provider: MapTileProvider) => void;
  customMapStyleUrl: string;
  setCustomMapStyleUrl: (url: string) => void;
  // NASA layers
  nasaLayers: string[];
  setNasaLayers: (layers: string[]) => void;
  nasaLayerTime: string;
  setNasaLayerTime: (time: string) => void;
  // Routing provider
  routingProvider: 'osrm' | 'valhalla' | 'graphhopper' | 'ors';
  setRoutingProvider: (provider: 'osrm' | 'valhalla' | 'graphhopper' | 'ors') => void;
}

const panelCopy = {
  en: { title: 'DATA LAYERS', entities: 'ENT', enableAll: 'Enable all', disableAll: 'Disable all' },
  es: { title: 'CAPAS DE DATOS', entities: 'ENT', enableAll: 'Activar todo', disableAll: 'Desactivar todo' },
} as const;

const LAYER_GROUPS: LayerGroup[] = [
  {
    key: 'sdk',
    label: { en: 'AEGIS SDK', es: 'AEGIS SDK' },
    icon: Network,
    color: '#1565C0',
    layers: [
      { key: 'sdk_stream', label: { en: 'Intelligence Stream', es: 'Flujo de inteligencia' }, icon: Network, color: '#1565C0', dataKey: 'sdk_entities' },
    ],
  },
  {
    key: 'aviation',
    label: { en: 'AVIATION', es: 'AVIACIÓN' },
    icon: Plane,
    color: '#00E5FF',
    layers: [
      { key: 'flights', label: { en: 'Commercial', es: 'Comercial' }, icon: Plane, color: '#00E5FF', dataKey: 'commercial_flights' },
      { key: 'private', label: { en: 'Private', es: 'Privado' }, icon: Plane, color: '#00E676', dataKey: 'private_flights' },
      { key: 'jets', label: { en: 'Private Jets', es: 'Jets privados' }, icon: Plane, color: '#FF69B4', dataKey: 'private_jets' },
      { key: 'military', label: { en: 'Military', es: 'Militar' }, icon: Shield, color: '#FF3D3D', dataKey: 'military_flights' },
    ],
  },
  {
    key: 'maritime-space',
    label: { en: 'MARITIME & SPACE', es: 'MARÍTIMO Y ESPACIAL' },
    icon: Ship,
    color: '#00BCD4',
    layers: [
      { key: 'maritime', label: { en: 'Maritime / Naval', es: 'Marítimo / naval' }, icon: Ship, color: '#00BCD4', dataKey: 'maritime_ships,maritime_ports,maritime_chokepoints' },
      { key: 'satellites', label: { en: 'Satellites', es: 'Satélites' }, icon: Satellite, color: '#D4AF37', dataKey: 'satellites' },
    ],
  },
  {
    key: 'surveillance',
    label: { en: 'SURVEILLANCE', es: 'VIGILANCIA' },
    icon: Camera,
    color: '#39FF14',
    layers: [
      { key: 'cctv', label: { en: 'CCTV Cameras', es: 'Cámaras CCTV' }, icon: Camera, color: '#39FF14', dataKey: 'cameras' },
      { key: 'live_news', label: { en: 'Live News Feeds', es: 'Feeds de noticias en vivo' }, icon: Tv, color: '#FF4081', dataKey: 'live_feeds' },
    ],
  },
  {
    key: 'natural-hazards',
    label: { en: 'NATURAL HAZARDS', es: 'PELIGROS NATURALES' },
    icon: Activity,
    color: '#FF9500',
    layers: [
      { key: 'earthquakes', label: { en: 'Earthquakes (24h)', es: 'Terremotos (24h)' }, icon: Activity, color: '#FF9500', dataKey: 'earthquakes' },
      { key: 'fires', label: { en: 'Active Fires', es: 'Incendios activos' }, icon: Flame, color: '#FF6B00', dataKey: 'fires' },
      { key: 'weather', label: { en: 'Severe Weather', es: 'Clima severo' }, icon: CloudLightning, color: '#E040FB', dataKey: 'weather_events' },
    ],
  },
  {
    key: 'threats-infra',
    label: { en: 'THREATS & INFRA', es: 'AMENAZAS E INFRA' },
    icon: AlertTriangle,
    color: '#FF3D3D',
    layers: [
      { key: 'infrastructure', label: { en: 'Nuclear Facilities', es: 'Instalaciones nucleares' }, icon: Radiation, color: '#76FF03', dataKey: 'infrastructure' },
      { key: 'global_incidents', label: { en: 'Global Incidents', es: 'Incidentes globales' }, icon: AlertTriangle, color: '#FF3D3D', dataKey: 'gdelt' },
      { key: 'gps_jamming', label: { en: 'GPS Jamming', es: 'Interferencia GPS' }, icon: Radio, color: '#FF4444', dataKey: 'gps_jamming' },
    ],
  },
  {
    key: 'display',
    label: { en: 'DISPLAY', es: 'DISPLAY' },
    icon: Sun,
    color: '#448AFF',
    layers: [
      { key: 'day_night', label: { en: 'Day / Night Cycle', es: 'Ciclo día / noche' }, icon: Sun, color: '#448AFF', dataKey: '' },
    ],
  },
];

const ALL_LAYERS = LAYER_GROUPS.flatMap((g) => g.layers);
const DEFAULT_EXPANDED = new Set(['surveillance']);

function LayerPanel({ data, activeLayers, setActiveLayers, locale, cctvViewMode, onCctvViewModeChange, mapTileProvider, setMapTileProvider, customMapStyleUrl, setCustomMapStyleUrl, nasaLayers, setNasaLayers, nasaLayerTime, setNasaLayerTime, routingProvider, setRoutingProvider }: LayerPanelProps) {
  const t = panelCopy[locale] ?? panelCopy.en;
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    LAYER_GROUPS.forEach((group) => {
      initial[group.key] = DEFAULT_EXPANDED.has(group.key);
    });
    return initial;
  });

  const toggle = (key: string) => setActiveLayers((prev) => ({ ...prev, [key]: !prev[key] }));

  const getCount = (dk: string): number | null => {
    if (!dk) return null;
    let total = 0;
    let found = false;

    for (const k of dk.split(',')) {
      const value = data[k];
      if (Array.isArray(value)) {
        total += value.length;
        found = true;
      }
    }

    return found ? total : null;
  };

  const totalEntities = ALL_LAYERS.reduce((sum, layer) => sum + (getCount(layer.dataKey) || 0), 0);
  const activeCount = Object.values(activeLayers).filter(Boolean).length;
  const cameraCounts = countCctvByMode(Array.isArray(data.cameras) ? data.cameras as CctvDeliveryMetadata[] : []);

  // Map tile provider & NASA layers state
  const [showMapTiles, setShowMapTiles] = useState(false);
  const [showNasaLayers, setShowNasaLayers] = useState(false);
  const [nasaTimeInput, setNasaTimeInput] = useState(nasaLayerTime.split('T')[0]);

  // Time picker available times (daily for last 30 days)
  const [nasaAvailableTimes] = useState<string[]>(() => {
    const times: string[] = [];
    const now = new Date();
    for (let i = 0; i < 30; i++) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      d.setUTCHours(12, 0, 0, 0);
      times.push(d.toISOString().replace(/\.\d{3}Z$/, 'Z'));
    }
    return times;
  });

  const toggleGroup = (groupKey: string) => {
    setExpandedGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };

  const toggleAllInGroup = (group: LayerGroup) => {
    const allActive = group.layers.every((layer) => activeLayers[layer.key]);
    setActiveLayers((prev) => {
      const next = { ...prev };
      group.layers.forEach((layer) => {
        next[layer.key] = !allActive;
      });
      return next;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.3, duration: 0.6 }}
      className="glass-panel p-3 pointer-events-auto"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Eye className="h-3.5 w-3.5 stroke-[1.5] text-[var(--gold-primary)]" />
            <div className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[var(--alert-green)] animate-aegis-pulse" />
          </div>
          <span className="hud-text text-[12px] tracking-widest text-[var(--text-primary)]">{t.title}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`gotham-tag ${activeCount > 10 ? 'gotham-tag--critical' : activeCount > 5 ? 'gotham-tag--high' : 'gotham-tag--low'}`}
            style={{ fontSize: '8px', padding: '1px 6px' }}
          >
            {activeCount}/{ALL_LAYERS.length}
          </span>
          <span className="gotham-tag gotham-tag--info" style={{ fontSize: '7px', padding: '1px 5px' }}>
            {totalEntities.toLocaleString()} {t.entities}
          </span>
        </div>
      </div>

      <div className="space-y-0.5 max-h-[12.5rem] overflow-y-auto pr-1 styled-scrollbar">
        {/* Map Tile Provider Section */}
        <div className="border-b border-[var(--border-secondary)]/35 pb-2">
          <button
            onClick={() => setShowMapTiles(!showMapTiles)}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1 transition-colors hover:bg-white/[0.03]"
          >
            <Map className="h-3 w-3 flex-shrink-0 stroke-[1.5] text-cyan-300" />
            <span className="flex-1 text-left text-[9px] font-bold font-mono tracking-[0.15em] text-[var(--text-secondary)]">
              {locale === 'es' ? 'TESERAS DE MAPA' : 'MAP TILES'}
            </span>
            <span className="text-[8px] font-mono tabular-nums text-cyan-300">
              {MAP_TILE_CONFIGS[mapTileProvider]?.name || mapTileProvider}
            </span>
            {showMapTiles ? (
              <ChevronUp className="h-3 w-3 stroke-[1.5] text-cyan-300" />
            ) : (
              <ChevronDown className="h-3 w-3 stroke-[1.5] text-[var(--text-muted)]" />
            )}
          </button>

          <AnimatePresence>
            {showMapTiles && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden mt-1 ml-2 space-y-1 border-l border-cyan-300/30 pl-2"
              >
                {Object.values(MAP_TILE_CONFIGS).map((config) => (
                  <button
                    key={config.id}
                    onClick={() => {
                      setMapTileProvider(config.id);
                      if (config.id !== 'custom') setShowMapTiles(false);
                    }}
                    className={`group flex w-full items-center gap-2 rounded-md border px-2 py-1.5 transition-all duration-200 ${
                      mapTileProvider === config.id
                        ? 'border-cyan-300/40 bg-cyan-300/10'
                        : 'border-transparent hover:bg-white/[0.02]'
                    }`}
                  >
                    <div
                      className={`h-1.5 w-1.5 flex-shrink-0 rounded-full transition-all duration-300 ${
                        mapTileProvider === config.id ? 'scale-100' : 'scale-50 opacity-30'
                      }`}
                      style={{ backgroundColor: config.isDark ? '#1a1a2e' : '#e8e8e8', border: '1px solid rgba(255,255,255,0.2)' }}
                    />
                    <div className="min-w-0 flex-1">
                      <span className="block text-[8px] font-bold text-white">{config.name}</span>
                      <span className="text-[7px] font-mono text-white/40">{config.description}</span>
                    </div>
                    <span className="text-[7px] font-mono uppercase tracking-[0.1em] text-white/30">
                      {config.isDark ? (locale === 'es' ? 'OSCURO' : 'DARK') : (locale === 'es' ? 'CLARO' : 'LIGHT')}
                    </span>
                    {config.requiresKey && (
                      <span className="text-[6px] font-mono text-amber-300">KEY</span>
                    )}
                    {mapTileProvider === config.id && (
                      <Check className="h-3 w-3 stroke-[1.5] text-cyan-300" />
                    )}
                  </button>
                ))}
                {mapTileProvider === 'custom' && (
                  <div className="ml-2 mt-1 space-y-1">
                    <input
                      type="text"
                      value={customMapStyleUrl}
                      onChange={(e) => setCustomMapStyleUrl(e.target.value)}
                      placeholder="https://example.com/style.json"
                      className="w-full bg-black/30 border border-white/10 rounded px-2 py-1 text-[9px] text-white placeholder-white/30 focus:border-cyan-300/40 focus:outline-none"
                    />
                    <span className="text-[7px] font-mono text-white/40">
                      {locale === 'es' ? 'URL del estilo MapLibre GL JSON' : 'MapLibre GL style JSON URL'}
                    </span>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* NASA/ESA Layers Section */}
        <div className="border-b border-[var(--border-secondary)]/35 pb-2">
          <button
            onClick={() => setShowNasaLayers(!showNasaLayers)}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1 transition-colors hover:bg-white/[0.03]"
          >
            <Globe className="h-3 w-3 flex-shrink-0 stroke-[1.5] text-orange-300" />
            <span className="flex-1 text-left text-[9px] font-bold font-mono tracking-[0.15em] text-[var(--text-secondary)]">
              {locale === 'es' ? 'CAPAS NASA/ESA' : 'NASA/ESA LAYERS'}
            </span>
            <span className="text-[8px] font-mono tabular-nums text-orange-300">
              {nasaLayers.length}
            </span>
            {showNasaLayers ? (
              <ChevronUp className="h-3 w-3 stroke-[1.5] text-orange-300" />
            ) : (
              <ChevronDown className="h-3 w-3 stroke-[1.5] text-[var(--text-muted)]" />
            )}
          </button>

          <AnimatePresence>
            {showNasaLayers && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden mt-1 ml-2 space-y-1 border-l border-orange-300/30 pl-2"
              >
                {/* Time picker — enhanced with calendar, time, playback */}
                <div className="mb-2 p-2 rounded border border-orange-300/30 bg-black/20">
                  <TimePicker
                    selectedDate={nasaLayerTime ? new Date(nasaLayerTime) : null}
                    onDateChange={(date) => setNasaLayerTime(date ? date.toISOString() : '')}
                    locale={locale}
                    showTime={true}
                    availableTimes={nasaAvailableTimes}
                  />
                </div>

                {/* NASA layers by category */}
                {NASA_CATEGORIES.map((categoryName) => {
                  const layers = getNasaLayersByCategory(categoryName);
                  if (layers.length === 0) return null;

                  // Category icon mapping
                  const categoryIcons: Record<string, string> = {
                    FIRMS: '🔥',
                    'GIBS/WMTS': '🛰️',
                    'Air Quality': '💨',
                    Precipitation: '🌧️',
                    Ocean: '🌊',
                    'Space Weather': '☀️',
                    EONET: '🌍',
                  };

                  return (
                    <div key={categoryName} className="mb-1">
                      <span className="text-[7px] font-mono uppercase tracking-[0.1em] text-orange-300/60 ml-1">
                        {categoryIcons[categoryName] || '📡'} {categoryName}
                      </span>
                      <div className="ml-1 space-y-0.5">
                        {layers.map((layer) => {
                          const isActive = nasaLayers.includes(layer.id);
                          const layerName = layer.name[locale] ?? layer.name.en;
                          const layerDesc = layer.description[locale] ?? layer.description.en;
                          const colorScale = layer.colorScale || '#FF6B00';

                          return (
                            <button
                              key={layer.id}
                              onClick={() => setNasaLayers(prev =>
                                isActive ? prev.filter(l => l !== layer.id) : [...prev, layer.id]
                              )}
                              className={`group flex w-full items-center gap-1.5 rounded-md border px-1.5 py-1 transition-all duration-200 ${
                                isActive
                                  ? 'border-orange-300/40 bg-orange-300/10'
                                  : 'border-transparent hover:bg-white/[0.02]'
                              }`}
                              title={layerDesc}
                            >
                              <div
                                className={`h-1.5 w-1.5 flex-shrink-0 rounded-full transition-all duration-300 ${
                                  isActive ? 'scale-100' : 'scale-50 opacity-30'
                                }`}
                                style={{ backgroundColor: colorScale }}
                              />
                              <span className="min-w-0 flex-1 text-left text-[8px] font-medium text-white group-hover:text-orange-100">
                                {layerName}
                              </span>
                              {isActive && <Check className="h-3 w-3 stroke-[1.5] text-orange-300" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Routing Provider Section */}
        <div className="border-b border-[var(--border-secondary)]/35 pb-2">
          <button
            onClick={() => {}}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1 transition-colors hover:bg-white/[0.03]"
          >
            <Settings className="h-3 w-3 flex-shrink-0 stroke-[1.5] text-emerald-300" />
            <span className="flex-1 text-left text-[9px] font-bold font-mono tracking-[0.15em] text-[var(--text-secondary)]">
              {locale === 'es' ? 'PROVEEDOR DE RUTAS' : 'ROUTING PROVIDER'}
            </span>
            <span className="text-[8px] font-mono tabular-nums text-emerald-300">
              {routingProvider.toUpperCase()}
            </span>
          </button>

          <div className="mt-1 ml-2 space-y-1 border-l border-emerald-300/30 pl-2">
            {([
              { id: 'osrm', name: 'OSRM', desc: 'Free, open-source, good for car/bike/foot' },
              { id: 'valhalla', name: 'Valhalla', desc: 'Elevation, time-dependent traffic, multimodal' },
              { id: 'graphhopper', name: 'GraphHopper', desc: 'Custom profiles, requires API key' },
              { id: 'ors', name: 'OpenRouteService', desc: 'Isochrones, matrix, elevation, requires API key' },
            ] as const).map((provider) => (
              <button
                key={provider.id}
                onClick={() => setRoutingProvider(provider.id)}
                className={`group flex w-full items-center gap-2 rounded-md border px-2 py-1.5 transition-all duration-200 ${
                  routingProvider === provider.id
                    ? 'border-emerald-300/40 bg-emerald-300/10'
                    : 'border-transparent hover:bg-white/[0.02]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <span className="block text-[8px] font-bold text-white">{provider.name}</span>
                  <span className="text-[7px] font-mono text-white/40">{provider.desc}</span>
                </div>
                <span className="text-[7px] font-mono uppercase tracking-[0.1em] text-white/30">
                  {routingProvider === provider.id ? 'ACTIVE' : ''}
                </span>
                {routingProvider === provider.id && (
                  <Check className="h-3 w-3 stroke-[1.5] text-emerald-300" />
                )}
              </button>
            ))}
          </div>
        </div>

        {LAYER_GROUPS.map((group) => {
          const isExpanded = expandedGroups[group.key];
          const groupActiveCount = group.layers.filter((layer) => activeLayers[layer.key]).length;
          const allActive = groupActiveCount === group.layers.length;
          const GroupIcon = group.icon;

          return (
            <div key={group.key}>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => toggleGroup(group.key)}
                  className="flex flex-1 items-center gap-2 rounded-md px-2 py-1 transition-colors hover:bg-white/[0.03]"
                >
                  <GroupIcon className="h-3 w-3 flex-shrink-0 stroke-[1.5]" style={{ color: group.color }} />
                  <span className="flex-1 text-left text-[9px] font-bold font-mono tracking-[0.15em] text-[var(--text-secondary)]">
                    {group.label[locale] ?? group.label.en}
                  </span>
                  <span className="text-[8px] font-mono tabular-nums" style={{ color: groupActiveCount > 0 ? group.color : 'var(--text-muted)' }}>
                    {groupActiveCount}/{group.layers.length}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="h-3 w-3 stroke-[1.5] text-[var(--text-muted)]" />
                  ) : (
                    <ChevronDown className="h-3 w-3 stroke-[1.5] text-[var(--text-muted)]" />
                  )}
                </button>
                <button
                  onClick={() => toggleAllInGroup(group)}
                  className="rounded p-1 transition-colors hover:bg-white/[0.05]"
                  title={allActive ? t.disableAll : t.enableAll}
                >
                  {allActive ? (
                    <ToggleRight className="h-3.5 w-3.5 stroke-[1.5]" style={{ color: group.color }} />
                  ) : (
                    <ToggleLeft className="h-3.5 w-3.5 stroke-[1.5] text-[var(--text-muted)]" />
                  )}
                </button>
              </div>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="ml-2 space-y-px border-l border-[var(--border-secondary)]/35 pl-2">
                      {group.layers.map((layer) => {
                        const Icon = layer.icon;
                        const isActive = activeLayers[layer.key];
                        const count = getCount(layer.dataKey);

                        return (
                          <Fragment key={layer.key}>
                          <button
                            onClick={() => toggle(layer.key)}
                            className={`group flex w-full items-center gap-2 rounded-md border px-2 py-1 transition-all duration-200 ${
                              isActive
                                ? 'border-white/[0.06] bg-white/[0.04]'
                                : 'border-transparent hover:bg-white/[0.02]'
                            }`}
                          >
                            <div
                              className={`h-1.5 w-1.5 flex-shrink-0 rounded-full transition-all duration-300 ${isActive ? 'scale-100' : 'scale-50 opacity-30'}`}
                              style={{
                                backgroundColor: layer.color,
                                boxShadow: isActive ? `0 0 6px ${layer.color}60` : 'none',
                              }}
                            />
                            <Icon
                              className="h-3.5 w-3.5 flex-shrink-0 stroke-[1.5] transition-colors duration-200"
                              style={{ color: isActive ? layer.color : 'var(--text-muted)' }}
                            />
                            <span
                              className={`flex-1 text-left text-[10px] font-mono tracking-[0.02em] transition-colors duration-200 ${
                                isActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'
                              }`}
                            >
                              {layer.label[locale] ?? layer.label.en}
                            </span>
                            {count !== null && (
                              <span
                                className="text-[9px] font-bold font-mono tabular-nums transition-colors duration-200"
                                style={{ color: isActive ? layer.color : 'var(--text-muted)' }}
                              >
                                {count.toLocaleString()}
                              </span>
                            )}
                            <div className={`layer-toggle ${isActive ? 'active' : ''}`} />
                          </button>
                          {layer.key === 'cctv' && isActive && (
                            <div className="mb-1 ml-5 grid grid-cols-3 gap-1 rounded-md border border-[#39FF14]/15 bg-black/20 p-1" role="group" aria-label={locale === 'es' ? 'Filtrar cámaras' : 'Filter cameras'}>
                              {([
                                ['all', locale === 'es' ? 'TODAS' : 'ALL', cameraCounts.all],
                                ['live', 'LIVE', cameraCounts.live],
                                ['near-live', 'NEAR', cameraCounts.nearLive],
                              ] as const).map(([mode, label, count]) => (
                                <button
                                  key={mode}
                                  type="button"
                                  onClick={() => onCctvViewModeChange(mode)}
                                  aria-pressed={cctvViewMode === mode}
                                  className={`rounded px-1 py-1 text-[7px] font-bold font-mono tracking-[0.08em] transition-colors ${
                                    cctvViewMode === mode
                                      ? 'bg-[#39FF14]/15 text-[#8cff75] ring-1 ring-[#39FF14]/35'
                                      : 'text-[var(--text-muted)] hover:bg-white/[0.04] hover:text-[var(--text-secondary)]'
                                  }`}
                                >
                                  {label} · {count}
                                </button>
                              ))}
                            </div>
                          )}
                          </Fragment>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

export default memo(LayerPanel);
