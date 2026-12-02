'use client';

import { Fragment, memo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import TimePicker from './TimePicker';
import { NASA_LAYERS, NASA_CATEGORIES, type NasaLayer } from '@/lib/nasa-layers';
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
  Clock,
} from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import { countCctvByMode, type CctvDeliveryMetadata, type CctvViewMode } from '@/lib/cctv-feed';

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
  {
    key: 'nasa-esa',
    label: { en: 'NASA / ESA LAYERS', es: 'CAPAS NASA / ESA' },
    icon: Satellite,
    color: '#D4AF37',
    layers: NASA_LAYERS.map((layer: NasaLayer) => ({
      key: layer.id,
      label: layer.name,
      icon: Activity,
      color: layer.colorScale ? (
        layer.colorScale === 'fire' ? '#FF6B00' :
        layer.colorScale === 'ndvi' ? '#4DFF9A' :
        layer.colorScale === 'temperature' ? '#FF9500' :
        layer.colorScale === 'pollution' ? '#E040FB' :
        layer.colorScale === 'aerosol' ? '#B07CF2' :
        layer.colorScale === 'precipitation' ? '#00E5FF' :
        layer.colorScale === 'sst' ? '#FF69B4' :
        '#D4AF37'
      ) : '#D4AF37',
      dataKey: `nasa_${layer.id}`,
    })),
  },
];

const ALL_LAYERS = LAYER_GROUPS.flatMap((g) => g.layers);
const DEFAULT_EXPANDED = new Set(['surveillance']);

function LayerPanel({ data, activeLayers, setActiveLayers, locale, cctvViewMode, onCctvViewModeChange }: LayerPanelProps) {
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

  // Time picker state for NASA/ESA temporal layers
  const [nasaTime, setNasaTime] = useState<Date | null>(null);
  const [nasaTimePlaying, setNasaTimePlaying] = useState(false);
  const [nasaAvailableTimes, setNasaAvailableTimes] = useState<string[]>([]);

  // Generate available times for WMTS layers (last 30 days, daily)
  useEffect(() => {
    const times: string[] = [];
    const now = new Date();
    for (let i = 0; i < 30; i++) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      d.setUTCHours(12, 0, 0, 0); // Midday UTC for satellite passes
      times.push(d.toISOString().replace(/\.\d{3}Z$/, 'Z'));
    }
    setNasaAvailableTimes(times);
  }, []);

  const toggleNasaPlayback = () => {
    setNasaTimePlaying(prev => !prev);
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

      {/* Time Picker for NASA/ESA temporal layers */}
      <div className="mb-2 p-2 rounded border border-[var(--border-secondary)]/35 bg-[var(--bg-tertiary)]/50">
        <div className="flex items-center gap-2 mb-2">
          <Clock className="h-3.5 w-3.5 text-[var(--gold-primary)]" />
          <span className="hud-text text-[10px] tracking-wider text-[var(--text-secondary)]">TEMPORAL CONTROL</span>
          {nasaTime && (
            <span className="flex-1 text-right text-[9px] font-mono tabular-nums text-[var(--gold-primary)]">
              {nasaTime.toISOString().replace(/\.\d{3}Z$/, 'Z')}
            </span>
          )}
        </div>
        <TimePicker
          selectedDate={nasaTime}
          onDateChange={setNasaTime}
          locale={locale}
          showTime={true}
          availableTimes={nasaAvailableTimes}
          isPlaying={nasaTimePlaying}
          onPlayToggle={toggleNasaPlayback}
          playbackSpeed={1}
        />
      </div>

      <div className="space-y-0.5 max-h-[12.5rem] overflow-y-auto pr-1 styled-scrollbar">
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
