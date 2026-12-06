'use client';

import { useEffect, useState, useRef, useCallback, useMemo, type ComponentType, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X, Globe, MapPinned, Satellite, Moon } from 'lucide-react';
import ScaleBar from '@/components/ScaleBar';
import ErrorBoundary from '@/components/ErrorBoundary';

const IntelFeed = dynamic(() => import('@/components/IntelFeed').then(m => ({ default: m.IntelFeed, IntelFeedItem: m.IntelFeedItem })), { ssr: false });
const MarketsPanel = dynamic(() => import('@/components/MarketsPanel'), { ssr: false });
const ScmPanel = dynamic(() => import('@/components/ScmPanel'), { ssr: false });
const SearchBar = dynamic(() => import('@/components/SearchBar').then(m => ({ default: m.SearchBar, RouteRequest: m.RouteRequest, SearchResult: m.SearchResult })), { ssr: false });
const SharePanel = dynamic(() => import('@/components/SharePanel'), { ssr: false });
const ViewPresets = dynamic(() => import('@/components/ViewPresets'), { ssr: false });
const KeyboardShortcuts = dynamic(() => import('@/components/KeyboardShortcuts'), { ssr: false });
const GlobalStatusBar = dynamic(() => import('@/components/GlobalStatusBar'), { ssr: false });
const LiveAlerts = dynamic(() => import('@/components/LiveAlerts'), { ssr: false });
const WorldPulsePanel = dynamic(() => import('@/components/dashboard/WorldPulsePanel'), { ssr: false });
const AiAnalyst = dynamic(() => import('@/components/AiAnalyst'), { ssr: false });
const SolarSystemMode = dynamic(() => import('@/components/SolarSystemMode').then(m => ({ default: m.SolarSystemMode, CelestialBodyId: m.CelestialBodyId })), { ssr: false });
const ModeDock = dynamic(() => import('@/components/dashboard/ModeDock'), { ssr: false });
const FocusModeOverlay = dynamic(() => import('@/components/dashboard/FocusModeOverlay'), { ssr: false });
const BottomDesktopHud = dynamic(() => import('@/components/dashboard/BottomDesktopHud'), { ssr: false });
const DesktopOpsRails = dynamic(() => import('@/components/dashboard/DesktopOpsRails'), { ssr: false });
const LiveFeedOverlay = dynamic(() => import('@/components/dashboard/LiveFeedOverlay'), { ssr: false });
const RegionDossierOverlay = dynamic(() => import('@/components/dashboard/RegionDossierOverlay').then(m => ({ default: m.RegionDossierOverlay, RegionDossierData: m.RegionDossierData })), { ssr: false });
const IncidentFusionStrip = dynamic(() => import('@/components/dashboard/IncidentFusionStrip'), { ssr: false });
const OperationalCasesPanel = dynamic(() => import('@/components/dashboard/OperationalCasesPanel'), { ssr: false });
const NasaMissionStrip = dynamic(() => import('@/components/dashboard/NasaMissionStrip').then(m => ({ default: m.NasaMissionStrip, NasaEventItem: m.NasaEventItem })), { ssr: false });
const MobileCommandDrawer = dynamic(() => import('@/components/dashboard/MobileCommandDrawer'), { ssr: false });
const RouteCockpitDesktop = dynamic(() => import('@/components/dashboard/RouteCockpitDesktop'), { ssr: false });
const RouteCockpitMobile = dynamic(() => import('@/components/dashboard/RouteCockpitMobile'), { ssr: false });
const RouteAlertPreferencesPanel = dynamic(() => import('@/components/dashboard/RouteAlertPreferencesPanel'), { ssr: false });
const AppearanceSettingsPanel = dynamic(() => import('@/components/dashboard/AppearanceSettingsPanel'), { ssr: false });
const SplashScreen = dynamic(() => import('@/components/dashboard/SplashScreen'), { ssr: false });
const TopHudOverlays = dynamic(() => import('@/components/dashboard/TopHudOverlays'), { ssr: false });
const AmbientSky = dynamic(() => import('@/components/dashboard/AmbientSky'), { ssr: false });
const WeatherAtmosphere = dynamic(() => import('@/components/dashboard/WeatherAtmosphere'), { ssr: false });
const WeatherCapsule = dynamic(() => import('@/components/dashboard/WeatherCapsule'), { ssr: false });

import { useWorldPulseMapPins } from '@/hooks/useWorldPulseMapPins';
import { useWorldPulseFeed } from '@/hooks/useWorldPulseFeed';
import { countWorldPulseAlerts } from '@/lib/world-pulse-client';
import { useLocalWeather } from '@/hooks/useLocalWeather';
import { useRealtimePresence } from '@/hooks/useRealtimePresence';
import { useNavigationWakeLock } from '@/hooks/useNavigationWakeLock';
import type { NearbyPlace } from '@/lib/nearby-places';
import { getDashboardCopy } from '@/lib/i18n';
import { applyLiveTrafficToDurationSeconds } from '@/lib/tomtom-route-traffic';
import { paintRouteWithLiveTraffic, parseTomTomTrafficSections } from '@/lib/route-traffic-paint';
import { type BoundingBox, type Coordinate, type FlyToLocation, type MapView, type RouteOption, type RouteRiskSummary, type RouteStep, computeBearing, countSignalsNearRoute, distanceMetersBetween, distanceToRoutePath, formatEtaLabel, formatProgressLabel, getClosestStepIndex, getYouTubeWatchUrl, localizeRouteInstruction } from '@/lib/routing-shell';
import type { ActiveLayers } from '@/stores/layersStore';
import { filterGpsWithKalman, type GpsKalmanState } from '@/lib/gps-kalman';
import { getArrivalThresholdMeters, getNextSimulationIndex, resolveNavigationBearing, shouldAcceptNavigationFix, shouldRerouteNavigation, snapNavigationToRoute, stabilizeNavigationCoordinate } from '@/lib/vector-navigation';
import { recommendRoute } from '@/lib/route-intelligence';
import { chooseRouteAlertChannel } from '@/lib/route-alert-priority';
import { vibrateForRouteAlert } from '@/lib/route-alert-haptics';
import { buildRouteAlertVoiceMessage, getRouteAlertGuidance, shouldAnnounceRouteAlertPhase } from '@/lib/route-alert-guidance';
import { resolveRouteAlertPosition } from '@/lib/route-alert-position';
import { formatRouteAlertAge, getAlertObservedAt, isRouteAlertFresh } from '@/lib/route-alert-freshness';
import { resolveAppearanceTheme } from '@/lib/appearance-preferences';
import { resolveOperatorCountryCode } from '@/lib/operator-country';
import { logWarn } from '@/lib/observability-client';
import { LIVE_HAZARD_REFRESH_MS, LIVE_TRAFFIC_REFRESH_MS, shouldRefreshNavigationData } from '@/lib/navigation-live-refresh';
import { isAcceptableLocalRiskFix, shouldMonitorLocalRisks } from '@/lib/local-risk-monitoring';
import { filterCctvByViewMode, type CctvDeliveryMetadata, type CctvViewMode } from '@/lib/cctv-feed';
import { buildOperationalCases, type OperationalSignal, type OperationalSignalSeverity } from '@/lib/operational-cases';
import {
  COMMUNITY_INCIDENTS_CHANGED_EVENT,
  COMMUNITY_INCIDENTS_STORAGE_KEY,
  createBrowserCommunityIncidentService,
} from '@/lib/browser-community-incidents';
import type { CommunityIncidentKind } from '@/lib/community-incidents';

// Zustand stores
import { useLayersStore } from '@/stores/layersStore';
import { useUIStore } from '@/stores/uiStore';
import { useNavigationStore } from '@/stores/navigationStore';
import { useDataStore } from '@/stores/dataStore';
import type { DashboardEntity, DashboardNews, NasaEventItem } from '@/lib/dashboard-types';

const AegisMap = dynamic(() => import('@/components/AegisMap'), { ssr: false });
const LayerPanel = dynamic(() => import('@/components/LayerPanel'));
const CameraViewer = dynamic(() => import('@/components/CameraViewer'));
const OsintPanel = dynamic(() => import('@/components/OsintPanel'));

type DashboardMode = 'earth' | 'solar' | 'focus';
type MobilePanel = 'layers' | 'markets' | 'intel' | 'alerts' | 'search' | 'recon';
type MobileNavGlyphProps = { className?: string };

type MobileDrawerHeaderSummaryProps = {
  commandPanelLabel: string;
  panelTitle: string;
  backendStatusLabel: string;
  modeLabel: string;
  alertsLabel: string;
  trackedLabel: string;
  operationalModeLabel: string;
  activeIntelAlerts: number;
  trackedEntityCount: number;
  onClose: () => void;
};

type MobileLayersMetricsProps = {
  totalFlights: number;
  satelliteCount: number;
  cameraCount: number;
  weatherEventCount: number;
  infrastructureCount: number;
};

type MobileLayersPanelProps = {
  metrics: ReactNode;
  layerPanel: ReactNode;
  presets: ReactNode;
};

type MobileSearchPanelProps = {
  searchBar: ReactNode;
  routeError: string | null;
};

type MobileReconPanelProps = {
  osintPanel: ReactNode;
};

function weatherEmoji(icon: 'sun' | 'moon' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm') {
  return {
    sun: '☀️',
    moon: '🌙',
    cloud: '☁️',
    fog: '🌫️',
    rain: '🌧️',
    snow: '❄️',
    storm: '⛈️',
  }[icon];
}

function AegisLayersGlyph({ className }: MobileNavGlyphProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3.5 20 7.4 12 11.3 4 7.4 12 3.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="m5.4 11.2 6.6 3.2 6.6-3.2M5.4 15.1l6.6 3.2 6.6-3.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity=".75" />
    </svg>
  );
}

function AegisMarketsGlyph({ className }: MobileNavGlyphProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 18.5h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".55" />
      <path d="M6.5 16V9.5M12 16V5.5M17.5 16v-8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="m5 11.8 4.1-3.1 3.2 2.4 5.7-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity=".85" />
    </svg>
  );
}

function AegisIntelGlyph({ className }: MobileNavGlyphProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M7 4.5h8.5L19 8v11.5H7V4.5Z" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round" />
      <path d="M15.5 4.8V8H19M9.5 11h6M9.5 14h6M9.5 17h3.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" opacity=".75" />
      <path d="M5 7.5v12h11" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" opacity=".45" />
    </svg>
  );
}

function AegisReconGlyph({ className }: MobileNavGlyphProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3.8v3M12 17.2v3M3.8 12h3M17.2 12h3" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
      <path d="M12 7.2a4.8 4.8 0 1 1 0 9.6 4.8 4.8 0 0 1 0-9.6Z" stroke="currentColor" strokeWidth="1.45" />
      <path d="M12 10.1a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8Z" fill="currentColor" opacity=".85" />
      <path d="M16.2 7.8a7.8 7.8 0 0 1 0 8.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".5" />
    </svg>
  );
}

function AegisVectorGlyph({ className }: MobileNavGlyphProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 4.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15Z" stroke="currentColor" strokeWidth="1.45" opacity=".8" />
      <path d="m12 7.4 2.2 4.6 4.5 2-4.5.9-2.2 3.7-2.2-3.7-4.5-.9 4.5-2L12 7.4Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
      <path d="M12 11.1v2.8M10.6 12.5h2.8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".75" />
    </svg>
  );
}

function MobileDrawerHeaderSummary({
  commandPanelLabel,
  panelTitle,
  backendStatusLabel,
  modeLabel,
  alertsLabel,
  trackedLabel,
  operationalModeLabel,
  activeIntelAlerts,
  trackedEntityCount,
  onClose,
}: MobileDrawerHeaderSummaryProps) {
  return (
    <>
      <div className="sticky top-0 z-10 -mx-3 mb-2 border-b border-[var(--border-primary)]/35 bg-[linear-gradient(180deg,rgba(10,18,25,0.96),rgba(10,18,25,0.82))] px-3 pb-2 pt-1 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[7px] font-mono tracking-[0.22em] text-[var(--text-secondary)]">{commandPanelLabel}</div>
            <span className="hud-text mt-1 block text-[9px] text-[var(--text-primary)]">{panelTitle}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="rounded-full border border-[var(--border-primary)]/40 bg-white/[0.04] px-2 py-1 text-[7px] font-mono tracking-[0.18em] text-[var(--text-secondary)]">
              {backendStatusLabel}
            </div>
            <button type="button" onClick={onClose} className="text-[var(--text-muted)] p-1" aria-label="Cerrar panel"><X className="w-4 h-4" /></button>
          </div>
        </div>
      </div>
      <div className="mb-2 grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-[var(--border-secondary)]/35 bg-black/20 px-2 py-2">
          <div className="text-[6px] font-mono tracking-[0.22em] text-[var(--text-muted)]">{modeLabel}</div>
          <div className="mt-1 text-[9px] font-mono leading-tight text-[var(--text-primary)]">{operationalModeLabel}</div>
        </div>
        <div className="rounded-lg border border-[var(--border-secondary)]/35 bg-black/20 px-2 py-2 text-center">
          <div className="text-[6px] font-mono tracking-[0.22em] text-[var(--text-muted)]">{alertsLabel}</div>
          <div className="mt-1 text-[11px] font-bold tabular-nums" style={{ color: activeIntelAlerts > 0 ? '#FF9500' : 'var(--alert-green)' }}>{activeIntelAlerts}</div>
        </div>
        <div className="rounded-lg border border-[var(--border-secondary)]/35 bg-black/20 px-2 py-2 text-center">
          <div className="text-[6px] font-mono tracking-[0.22em] text-[var(--text-muted)]">{trackedLabel}</div>
          <div className="mt-1 text-[11px] font-bold tabular-nums text-[var(--gold-primary)]">{trackedEntityCount.toLocaleString()}</div>
        </div>
      </div>
    </>
  );
}

function MobileLayersMetrics({
  totalFlights,
  satelliteCount,
  cameraCount,
  weatherEventCount,
  infrastructureCount,
}: MobileLayersMetricsProps) {
  return (
    <div className="glass-panel-sm p-2 mb-2">
      <div className="grid grid-cols-5 gap-1 text-center">
        <div><div className="hud-label" style={{ fontSize: '6px' }}>AIR</div><div className="hud-value text-[9px]">{totalFlights.toLocaleString()}</div></div>
        <div><div className="hud-label" style={{ fontSize: '6px' }}>SAT</div><div className="hud-value text-[9px]">{satelliteCount}</div></div>
        <div><div className="hud-label" style={{ fontSize: '6px' }}>CAM</div><div className="hud-value text-[9px]">{cameraCount}</div></div>
        <div><div className="hud-label" style={{ fontSize: '6px' }}>WX</div><div className="hud-value text-[9px]" style={{ color: 'var(--accent-weather)' }}>{weatherEventCount}</div></div>
        <div><div className="hud-label" style={{ fontSize: '6px' }}>NUC</div><div className="hud-value text-[9px]" style={{ color: 'var(--accent-nuclear)' }}>{infrastructureCount}</div></div>
      </div>
    </div>
  );
}

function MobileLayersPanel({ metrics, layerPanel, presets }: MobileLayersPanelProps) {
  return (
    <>
      {metrics}
      {layerPanel}
      <div className="mt-2">
        {presets}
      </div>
    </>
  );
}

function MobileSearchPanel({ searchBar, routeError }: MobileSearchPanelProps) {
  return (
    <div className="space-y-2">
      {routeError && (
        <div className="rounded-2xl border border-rose-400/20 bg-rose-500/8 px-3 py-2 text-[8px] font-mono uppercase tracking-[0.14em] text-rose-300">
          {routeError}
        </div>
      )}
      {searchBar}
    </div>
  );
}

function MobileReconPanel({ osintPanel }: MobileReconPanelProps) {
  return <div className="space-y-2">{osintPanel}</div>;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      // Mobile if narrow, OR landscape phone (short height + moderate width)
      setIsMobile(w < 768 || (h < 500 && w < 1024));
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);
  return isMobile;
}
const UptimeClock = () => {
  const [uptime, setUptime] = useState('00:00:00');
  const startTime = useRef<number | null>(null);
  useEffect(() => {
    startTime.current = Date.now();
    const iv = setInterval(() => {
      const e = Math.floor((Date.now() - (startTime.current ?? Date.now())) / 1000);
      setUptime(`${String(Math.floor(e/3600)).padStart(2,'0')}:${String(Math.floor((e%3600)/60)).padStart(2,'0')}:${String(e%60).padStart(2,'0')}`);
    }, 1000);
    return () => clearInterval(iv);
  }, []);
  return <span className="hidden lg:inline">UPTIME: <span className="text-[var(--gold-primary)]">{uptime}</span></span>;
};

const ZuluClock = () => {
  const [time, setTime] = useState('');
  useEffect(() => {
    const iv = setInterval(() => {
      const now = new Date();
      setTime(`ZULU ${String(now.getUTCHours()).padStart(2,'0')}:${String(now.getUTCMinutes()).padStart(2,'0')}:${String(now.getUTCSeconds()).padStart(2,'0')}Z`);
    }, 1000);
    return () => clearInterval(iv);
  }, []);
  return <span className="text-[var(--cyan-primary)] font-bold tabular-nums">{time || 'ZULU --:--:--Z'}</span>;
};

/** Real entity count — no fake throughput metrics */
const ActiveEntityCount = ({ data }: { data: Record<string, unknown> }) => {
  const count = useMemo(() => {
    if (!data) return 0;
    return Object.values(data).reduce((sum: number, v) => sum + (Array.isArray(v) ? v.length : 0), 0);
  }, [data]);
  return <span className="text-[var(--alert-green)] font-bold tabular-nums">{count.toLocaleString()}</span>;
};

interface DashboardData extends Record<string, unknown> {
  commercial_flights?: DashboardEntity[];
  private_flights?: DashboardEntity[];
  private_jets?: DashboardEntity[];
  military_flights?: DashboardEntity[];
  maritime_ships?: DashboardEntity[];
  maritime_ports?: DashboardEntity[];
  maritime_chokepoints?: DashboardEntity[];
  earthquakes?: (DashboardEntity & { id?: string; magnitude?: number; place?: string; depth?: number; time?: number })[];
  gdelt?: (DashboardEntity & { name?: string })[];
  news?: DashboardNews[];
  satellites?: DashboardEntity[];
  cameras?: DashboardEntity[];
  weather_events?: DashboardEntity[];
  infrastructure?: DashboardEntity[];
  balloons?: DashboardEntity[];
  radiation?: DashboardEntity[];
  fires?: DashboardEntity[];
  gps_jamming?: DashboardEntity[];
  aviation_alerts?: DashboardEntity[];
  sdk_entities?: unknown[];
  markets?: unknown[];
}

interface NearbyEarthquakeAlert {
  id: string;
  magnitude: number;
  place: string;
  distanceMeters: number;
  depth?: number;
  time: number;
  source: 'USGS';
}

interface NearbyContextAlert {
  id: string;
  kind: 'traffic-camera' | 'wildfire' | 'volcano' | 'severe-weather' | `community-${CommunityIncidentKind}`;
  title: string;
  detail: string;
  distanceMeters: number;
  source: string;
  severity: 'info' | 'warning' | 'critical';
  observedAt: number | null;
}

interface RouteRecommendation {
  routeId: string;
  label: string;
  reason: string;
  nearbySignals: number;
  durationSeconds: number;
  savingsSeconds: number;
  signalReduction: number;
  shouldSwitch: boolean;
  confidence: 'high' | 'medium';
}

export interface TrafficInsight {
  status: 'loading' | 'live' | 'unavailable';
  configured?: boolean;
  source: string;
  delaySeconds?: number;
  trafficLengthMeters?: number;
  travelTimeSeconds?: number;
  freeFlowTimeSeconds?: number | null;
  level?: 'clear' | 'light' | 'moderate' | 'heavy';
  checkedAt?: string;
  points?: Array<{ lat: number; lng: number }>;
  sections?: Array<{
    startPointIndex?: number;
    endPointIndex?: number;
    sectionType?: string;
    simpleCategory?: string;
    magnitudeOfDelay?: number;
  }>;
}

type RegionDossier = RegionDossierData;

interface ActiveCamera {
  type?: string;
  url?: string;
  name?: string;
  embed_allowed?: boolean;
  [key: string]: unknown;
}

interface OsintGeolocatePayload extends Coordinate {
  [key: string]: unknown;
}

const DEFAULT_ACTIVE_LAYERS: ActiveLayers = {
  flights: false,
  private: false,
  jets: false,
  military: false,
  maritime: true,
  satellites: false,
  balloons: false,
  cctv: true,
  live_news: true,
  news_intel: true,
  earthquakes: true,
  fires: false,
  weather: false,
  radiation: false,
  infrastructure: false,
  global_incidents: true,
  war_alerts: false,
  gps_jamming: false,
  day_night: true,
  sdk_stream: true,
};

function getInitialUrlState() {
  if (typeof window === 'undefined') {
    return {
      flyToLocation: null as FlyToLocation | null,
      mapView: { zoom: 2.5, latitude: 20 } as MapView,
      activeLayers: DEFAULT_ACTIVE_LAYERS,
      dashboardMode: 'earth' as DashboardMode,
      selectedCelestialBody: 'earth' as CelestialBodyId,
      skipSplash: false,
    };
  }

  const params = new URLSearchParams(window.location.search);
  const lat = parseFloat(params.get('lat') || '');
  const lon = parseFloat(params.get('lon') || '');
  const zoom = parseFloat(params.get('zoom') || '');
  const modeParam = params.get('mode');
  const bodyParam = params.get('body');
  const normalizedMode: DashboardMode = modeParam === 'solar' || modeParam === 'focus' ? modeParam : 'earth';
  const normalizedBody: CelestialBodyId = bodyParam === 'moon' || bodyParam === 'mars' || bodyParam === 'venus' || bodyParam === 'jupiter' || bodyParam === 'saturn' || bodyParam === 'neptune' || bodyParam === 'earth'
    ? bodyParam
    : normalizedMode === 'solar'
      ? 'mars'
      : 'earth';
  const skipSplash = params.get('nosplash') === '1';
  const nextLayers: ActiveLayers = { ...DEFAULT_ACTIVE_LAYERS };
  const layers = params.get('layers');

  if (layers) {
    const active = new Set(layers.split(','));
    Object.keys(nextLayers).forEach((key) => {
      nextLayers[key as keyof ActiveLayers] = active.has(key);
    });
  }

  return {
    flyToLocation: !Number.isNaN(lat) && !Number.isNaN(lon) ? { lat, lng: lon, ts: Date.now() } : null,
    mapView: { zoom: !Number.isNaN(zoom) ? zoom : 2.5, latitude: 20 },
    activeLayers: nextLayers,
    dashboardMode: normalizedMode,
    selectedCelestialBody: normalizedBody,
    skipSplash,
  };
}

export default function Dashboard() {
  // Zustand stores
  const {
    activeLayers,
    setActiveLayers,
    mapView,
    setMapView,
    flyToLocation,
    setFlyToLocation,
    mapStyle,
    setMapStyle,
    mapProjection,
    setMapProjection,
    mapTileProvider,
    setMapTileProvider,
    customMapStyleUrl,
    setCustomMapStyleUrl,
    nasaLayers,
    setNasaLayers,
    nasaLayerTime,
    setNasaLayerTime,
    dashboardMode,
    setDashboardMode,
    selectedCelestialBody,
    setSelectedCelestialBody,
    routingProvider,
    setRoutingProvider,
    setSkipSplash,
  } = useLayersStore();

  const {
    showLayers,
    setShowLayers,
    showMarkets,
    setShowMarkets,
    showScmPanel,
    setShowScmPanel,
    showIntel,
    setShowIntel,
    mobilePanel,
    setMobilePanel,
    mobileModeDockCollapsed,
    setMobileModeDockCollapsed,
    leftRailFocus,
    setLeftRailFocus,
    rightRailFocus,
    setRightRailFocus,
    vectorDockOpen,
    setVectorDockOpen,
    showSplash: uiShowSplash,
    setShowSplash: setUiShowSplash,
    locale,
    setLocale,
    appearancePreferences,
    setAppearancePreferences,
    ambientMotionEnabled,
    setAmbientMotionEnabled,
    routeAlertPreferences: uiRouteAlertPreferences,
    setRouteAlertPreferences: setUiRouteAlertPreferences,
    voiceSearchRequestToken,
    incrementVoiceSearchToken,
    setMouseCoords,
    locationLabel,
    setLocationLabel,
  } = useUIStore();

  const {
    routeSnapshot,
    setRouteSnapshot,
    routeLoading,
    setRouteLoading,
    routeError,
    setRouteError,
    trafficInsight,
    setTrafficInsight,
    navigationActive,
    setNavigationActive,
    navigationGpsStatus,
    setNavigationGpsStatus,
    navigationBearing,
    setNavigationBearing,
    navigationSpeedKmh,
    setNavigationSpeedKmh,
    navigationCameraFollowing,
    setNavigationCameraFollowing,
    navigationRerouting,
    setNavigationRerouting,
    navigationVoiceEnabled,
    setNavigationVoiceEnabled,
    navigationSimulationActive,
    setNavigationSimulationActive,
    navigationArrived,
    setNavigationArrived,
    currentRouteStepIndex,
    setCurrentRouteStepIndex,
    gpsAccuracyMeters,
    setGpsAccuracyMeters,
    userLocation,
    setUserLocation,
  } = useNavigationStore();

  const {
    data,
    mergeData,
    backendStatus,
    setBackendStatus,
    regionDossier,
    setRegionDossier,
    dossierLoading,
    setDossierLoading,
    spaceWeather,
    setSpaceWeather,
    nasaEventMesh,
    setNasaEventMesh,
    activeCamera,
    setActiveCamera,
    liveFeedUrl,
    setLiveFeedUrl,
    liveFeedName,
    setLiveFeedName,
    liveFeedEmbedAllowed,
    setLiveFeedEmbedAllowed,
    cctvViewMode,
    setCctvViewMode,
    sweepData,
    setSweepData,
    scanTargets,
    setScanTargets,
    nearbyPlaces,
    setNearbyPlaces,
    communityIncidents,
    setCommunityIncidents,
  } = useDataStore();

  const worldPulseFeed = useWorldPulseFeed();
  const {
    worldPulsePins,
    mapPinsEnabled: worldPulsePinsEnabled,
    onMapPinsEnabledChange: setWorldPulsePinsEnabled,
    kindFilter: worldPulseKindFilter,
    onKindFilterChange: setWorldPulseKindFilter,
  } = useWorldPulseMapPins(worldPulseFeed.payload?.events);
  const worldPulseAlertCount = countWorldPulseAlerts(worldPulseFeed.payload);

  const coordsDisplayRef = useRef<HTMLDivElement>(null);
  const [nearbyEarthquakeAlert, setNearbyEarthquakeAlert] = useState<NearbyEarthquakeAlert | null>(null);
  const [nearbyContextAlert, setNearbyContextAlert] = useState<NearbyContextAlert | null>(null);

  // Wrapper for LayerPanel to accept React useState-style setters
  const setActiveLayersForPanel: React.Dispatch<React.SetStateAction<ActiveLayers>> = (value) => {
    setActiveLayers(typeof value === 'function' ? value(activeLayers) : value);
  };

  const isMobile = useIsMobile();
  const { onlineCount, status: presenceStatus } = useRealtimePresence();
  const { weather: localWeather, status: localWeatherStatus } = useLocalWeather(userLocation);
  useNavigationWakeLock(navigationActive);
  const placesAnchor = userLocation ?? routeSnapshot?.origin ?? null;
  const placesGridKey = placesAnchor
    ? `${Math.round(placesAnchor.lat * 50) / 50},${Math.round(placesAnchor.lng * 50) / 50}`
    : null;
  const geocodeCache = useRef<Map<string, string>>(new Map());
  const geocodeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const geocodeAbortRef = useRef<AbortController | null>(null);
  const lastNavigationLocationRef = useRef<Coordinate | null>(null);
  const lastNavigationBearingRef = useRef<number | null>(null);
  const lastAcceptedGpsAtRef = useRef(0);
  const gpsKalmanRef = useRef<GpsKalmanState | null>(null);
  const offRouteSinceRef = useRef<number | null>(null);
  const offRouteFixCountRef = useRef(0);
  const lastRerouteAtRef = useRef(0);
  const simulationIndexRef = useRef(0);
  const lastSpokenStepRef = useRef<number | null>(null);
  const lastNearSpokenStepRef = useRef<number | null>(null);
  const spokenEarthquakePhasesRef = useRef<Set<string>>(new Set());
  const alertedEarthquakeIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!placesGridKey) {
      queueMicrotask(() => setNearbyPlaces([]));
      return;
    }
    const [lat, lng] = placesGridKey.split(',').map(Number);
    const controller = new AbortController();
    void fetch(`/api/places?lat=${lat}&lng=${lng}&radius=3500`, {
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) return;
      const payload = await response.json() as { places?: NearbyPlace[] };
      setNearbyPlaces(Array.isArray(payload.places) ? payload.places : []);
    }).catch((error) => {
      if ((error as Error).name !== 'AbortError') logWarn('[AEGIS] Nearby places unavailable', { error: error instanceof Error ? error.message : String(error) });
    });
    return () => controller.abort();
  }, [placesGridKey, setNearbyPlaces]);

  const alertedContextIdsRef = useRef<Set<string>>(new Set());
  const notifiedRouteAlertIdsRef = useRef<Set<string>>(new Set());
  const hapticRouteAlertIdsRef = useRef<Set<string>>(new Set());
  const spokenContextPhasesRef = useRef<Set<string>>(new Set());
  const spokenRouteRecommendationRef = useRef<string | null>(null);
  const arrivalSpokenRef = useRef(false);
  const preNavigationMapStateRef = useRef<{ projection: 'globe' | 'mercator'; style: 'dark' | 'satellite' } | null>(null);
  const lastGeocodedPos = useRef<{ lat: number; lng: number } | null>(null);
  const lastGeocodeKeyRef = useRef<string>('');
  const lastLocationLabelRef = useRef<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const urlState = getInitialUrlState();

    const syncFromUrl = window.requestAnimationFrame(() => {
      setMapView(urlState.mapView);
      setFlyToLocation(urlState.flyToLocation);
      setActiveLayers(urlState.activeLayers);
      setDashboardMode(urlState.dashboardMode);
      setSelectedCelestialBody(urlState.selectedCelestialBody);
      // locale & appearancePreferences are hydrated from store persist
      if (urlState.skipSplash || urlState.dashboardMode !== 'earth') setSkipSplash(true);
    });

    return () => window.cancelAnimationFrame(syncFromUrl);
  }, [setMapView, setFlyToLocation, setActiveLayers, setDashboardMode, setSelectedCelestialBody, setSkipSplash]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const media = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const resolved = resolveAppearanceTheme(appearancePreferences.mode, media.matches);
      document.documentElement.dataset.theme = resolved;
      document.documentElement.dataset.appearance = appearancePreferences.mode;
      document.documentElement.style.colorScheme = resolved;
    };
    apply();
    if (appearancePreferences.mode !== 'system') return;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [appearancePreferences]);

  // URL state: update URL on view change (debounced)
  const urlTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (urlTimer.current) clearTimeout(urlTimer.current);
    urlTimer.current = setTimeout(() => {
      const p = new URLSearchParams();
      p.set('lat', (mapView.latitude ?? 20).toFixed(4));
      p.set('lon', '0');
      p.set('zoom', mapView.zoom.toFixed(2));
      p.set('mode', dashboardMode);
      p.set('body', selectedCelestialBody);
      const active = Object.entries(activeLayers).filter(([,v]) => v).map(([k]) => k).join(',');
      p.set('layers', active);
      const url = `${window.location.pathname}?${p.toString()}`;
      window.history.replaceState(null, '', url);
    }, 1500);
  }, [mapView, activeLayers, dashboardMode, selectedCelestialBody]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as Element)?.tagName)) return;
      if (e.key === 'f' && !e.ctrlKey) {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen();
      }
      if (e.key === 'l') setShowLayers(!showLayers);
      if (e.key === 'm') setShowMarkets(!showMarkets);
      if (e.key === 'c') setShowScmPanel(!showScmPanel);
      if (e.key === 'i') setShowIntel(!showIntel);
      if (e.key === 'r') setFlyToLocation({ lat: 20, lng: 0, ts: Date.now() });
      if (e.key === 'g') setMapProjection(mapProjection === 'globe' ? 'mercator' : 'globe');
    };
    window.addEventListener('keydown', handler);
    return () => { window.removeEventListener('keydown', handler); };
  }, [mapProjection, setFlyToLocation, setMapProjection, setShowIntel, setShowLayers, setShowMarkets, setShowScmPanel, showIntel, showLayers, showMarkets, showScmPanel]);

  // Mouse coords + reverse geocode (Zero-Render)
  const handleMouseCoords = useCallback((coords: { lat: number; lng: number }) => {
    setMouseCoords(coords);
    if (coordsDisplayRef.current) {
      coordsDisplayRef.current.innerText = `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;
    }
    if (geocodeTimer.current) clearTimeout(geocodeTimer.current);
    geocodeTimer.current = setTimeout(async () => {
      if (lastGeocodedPos.current) {
        const d = Math.abs(coords.lat - lastGeocodedPos.current.lat) + Math.abs(coords.lng - lastGeocodedPos.current.lng);
        if (d < 0.5) return; // increased threshold — fewer geocode calls
      }
      const gk = `${coords.lat.toFixed(1)},${coords.lng.toFixed(1)}`; // coarser grid = more cache hits
      if (gk === lastGeocodeKeyRef.current) return;
      if (geocodeCache.current.has(gk)) {
        const cachedLabel = geocodeCache.current.get(gk)!;
        if (cachedLabel !== lastLocationLabelRef.current) {
          lastLocationLabelRef.current = cachedLabel;
          setLocationLabel(cachedLabel);
        }
        lastGeocodeKeyRef.current = gk;
        lastGeocodedPos.current = coords;
        return;
      }
      geocodeAbortRef.current?.abort();
      const controller = new AbortController();
      geocodeAbortRef.current = controller;
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${coords.lat}&lon=${coords.lng}&format=json&zoom=10&addressdetails=1`, {
          headers: { 'Accept-Language': 'en' },
          signal: controller.signal,
        });
        if (res.ok) {
          const d = await res.json();
          const a = d.address || {};
          const label = [a.city||a.town||a.village||a.county, a.state||a.region, a.country].filter(Boolean).join(', ') || 'Unknown';
          if (geocodeCache.current.size > 500) { const it = geocodeCache.current.keys(); for (let i=0;i<100;i++) { const k = it.next().value; if(k) geocodeCache.current.delete(k); }}
          geocodeCache.current.set(gk, label);
          lastGeocodeKeyRef.current = gk;
          if (label !== lastLocationLabelRef.current) {
            lastLocationLabelRef.current = label;
            setLocationLabel(label);
          }
          lastGeocodedPos.current = coords;
        }
      } catch (e) {
        if ((e as Error)?.name !== 'AbortError') {
          logWarn('[AEGIS] Suppressed error', { error: e instanceof Error ? e.message : String(e) });
        }
      }
    }, 3000); // 3s debounce (was 1.5s)
  }, [setMouseCoords, setLocationLabel]);

  useEffect(() => {
    return () => {
      if (geocodeTimer.current) clearTimeout(geocodeTimer.current);
      geocodeAbortRef.current?.abort();
    };
  }, []);

  const loadRegionDossier = useCallback(async (coords: Coordinate) => {
    setDossierLoading(true);
    setRegionDossier(null);
    try {
      const res = await fetch(`/api/region-dossier?lat=${coords.lat}&lng=${coords.lng}`, { cache: 'no-store' });
      if (res.ok) setRegionDossier(await res.json() as RegionDossier);
    } catch (e) {
      logWarn('[AEGIS] Suppressed error', { error: e instanceof Error ? e.message : String(e) });
    } finally {
      setDossierLoading(false);
    }
  }, [setDossierLoading, setRegionDossier]);

  // Region dossier (right-click)
  const handleRightClick = useCallback((coords: Coordinate) => {
    void loadRegionDossier(coords);
  }, [loadRegionDossier]);

  // Entity click handler (hoisted from JSX to comply with Rules of Hooks — Fixes #113)
  const handleEntityClick = useCallback((entity: ActiveCamera) => {
    if (entity?.type === 'cctv') setActiveCamera(entity);
    if (entity?.type === 'live_news' && entity.url) {
      setLiveFeedUrl(entity.url);
      setLiveFeedName(entity.name ?? 'Live Feed');
      setLiveFeedEmbedAllowed(entity.embed_allowed !== false);
    }

    const contextualTypes = new Set(['weather_event', 'incident', 'fire', 'earthquake', 'infrastructure', 'radiation']);
    if (
      contextualTypes.has(String(entity?.type || ''))
      && typeof entity?.lat === 'number'
      && typeof entity?.lng === 'number'
    ) {
      void loadRegionDossier({ lat: entity.lat, lng: entity.lng });
    }
  }, [loadRegionDossier, setActiveCamera, setLiveFeedUrl, setLiveFeedName, setLiveFeedEmbedAllowed]);

  const handleRouteRequest = useCallback(async ({ origin, destination, mode, waypoints, startImmediately = false }: RouteRequest) => {
    const previousMapState = { projection: mapProjection, style: mapStyle };
    setRouteError(null);
    setRouteLoading(true);
    setTrafficInsight(mode === 'driving' ? { status: 'loading', source: 'TomTom Traffic' } : null);
    try {
      const params = new URLSearchParams({
        fromLat: String(origin.lat),
        fromLng: String(origin.lng),
        toLat: String(destination.lat),
        toLng: String(destination.lng),
        mode,
      });
      waypoints.forEach((waypoint) => {
        params.append('via', `${waypoint.lat},${waypoint.lng}`);
      });

      if (mode === 'driving') {
        const trafficParams = new URLSearchParams({
          fromLat: String(origin.lat),
          fromLng: String(origin.lng),
          toLat: String(destination.lat),
          toLng: String(destination.lng),
        });
        void fetch(`/api/traffic/route?${trafficParams.toString()}`, { cache: 'no-store' })
          .then(async (trafficResponse) => {
            const payload = await trafficResponse.json() as TrafficInsight;
            setTrafficInsight(payload.status === 'live' ? payload : { ...payload, status: 'unavailable' });
          })
          .catch(() => setTrafficInsight({ status: 'unavailable', source: 'TomTom Traffic' }));
      }

      const response = await fetch(`/api/route-providers?${params.toString()}&provider=${routingProvider}`, { cache: 'no-store' });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(payload?.error || 'Route unavailable');
      }

      const route = await response.json() as {
        mode: 'driving' | 'walking' | 'cycling';
        routeId: string;
        label?: string;
        coordinates: [number, number][];
        bbox?: BoundingBox | null;
        distanceMeters: number;
        durationSeconds: number;
        steps: RouteStep[];
        alternatives?: RouteOption[];
        waypoints?: Array<{ lat: number; lng: number }>;
      };

      const routeOptions = Array.isArray(route.alternatives) && route.alternatives.length > 0
        ? route.alternatives
        : [{
            id: route.routeId,
            label: route.label || 'FASTEST',
            coordinates: route.coordinates,
            bbox: route.bbox ?? destination.bbox ?? null,
            distanceMeters: route.distanceMeters,
            durationSeconds: route.durationSeconds,
            steps: route.steps ?? [],
          }];

      setUserLocation(origin);
      setGpsAccuracyMeters(origin.accuracy ?? null);
      setNavigationActive(startImmediately);
      setNavigationGpsStatus(startImmediately ? 'acquiring' : 'idle');
      setNavigationSimulationActive(false);
      setNavigationArrived(false);
      const initialBearing = route.steps?.[0]?.maneuver.bearingAfter ?? null;
      lastNavigationBearingRef.current = initialBearing;
      lastAcceptedGpsAtRef.current = Date.now();
      setNavigationBearing(initialBearing);
      setCurrentRouteStepIndex(0);
      lastNavigationLocationRef.current = origin;
      gpsKalmanRef.current = null;
      const destinationFlyTo: FlyToLocation = {
        lat: destination.lat,
        lng: destination.lng,
        zoom: destination.zoom ?? 11,
        bbox: destination.bbox ?? null,
        label: destination.label,
        ts: Date.now(),
      };
      setRouteSnapshot({
        origin,
        destination: destinationFlyTo,
        waypoints: waypoints.map((waypoint) => ({
          lat: waypoint.lat,
          lng: waypoint.lng,
          zoom: waypoint.zoom,
          bbox: waypoint.bbox ?? null,
          label: waypoint.label,
          ts: Date.now(),
        })),
        mode: route.mode,
        activeRouteId: route.routeId,
        coordinates: route.coordinates,
        bbox: route.bbox ?? destination.bbox ?? null,
        distanceMeters: route.distanceMeters,
        durationSeconds: route.durationSeconds,
        steps: route.steps ?? [],
        alternatives: routeOptions,
      });
      if (!preNavigationMapStateRef.current) {
        preNavigationMapStateRef.current = previousMapState;
      }
      setDashboardMode('earth');
      setSelectedCelestialBody('earth');
      setMapProjection('mercator');
      setMapStyle('dark');
      setLocationLabel(destination.label);
      setFlyToLocation({
        lat: destination.lat,
        lng: destination.lng,
        zoom: destination.zoom ?? 11,
        bbox: route.bbox ?? destination.bbox ?? null,
        label: destination.label,
        ts: Date.now(),
      });
      setMobilePanel(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to compute route';
      setRouteError(message);
      logWarn('[AEGIS] Route request failed', { error: message });
    } finally {
      setRouteLoading(false);
    }
  }, [mapProjection, mapStyle, routingProvider, setRouteError, setRouteLoading, setTrafficInsight, setUserLocation, setGpsAccuracyMeters, setNavigationActive, setNavigationGpsStatus, setNavigationSimulationActive, setNavigationArrived, setNavigationBearing, setCurrentRouteStepIndex, setRouteSnapshot, setDashboardMode, setSelectedCelestialBody, setMapProjection, setMapStyle, setLocationLabel, setFlyToLocation, setMobilePanel]);

  useEffect(() => {
    if (!navigationActive || routeSnapshot?.mode !== 'driving') return;

    let lastRefreshAt = 0;
    const refreshLiveTraffic = () => {
      const now = Date.now();
      if (!shouldRefreshNavigationData(lastRefreshAt, now)) return;
      lastRefreshAt = now;
      const currentLocation = lastNavigationLocationRef.current ?? routeSnapshot.origin;
      const trafficParams = new URLSearchParams({
        fromLat: String(currentLocation.lat),
        fromLng: String(currentLocation.lng),
        toLat: String(routeSnapshot.destination.lat),
        toLng: String(routeSnapshot.destination.lng),
      });
      void fetch(`/api/traffic/route?${trafficParams.toString()}`, { cache: 'no-store' })
        .then(async (response) => {
          const payload = await response.json() as TrafficInsight;
          setTrafficInsight(payload.status === 'live' ? payload : { ...payload, status: 'unavailable' });
        })
        .catch(() => setTrafficInsight({ status: 'unavailable', source: 'TomTom Traffic' }));
    };

    const refreshWhenVisible = () => {
      if (!document.hidden) refreshLiveTraffic();
    };

    refreshLiveTraffic();
    const interval = window.setInterval(refreshLiveTraffic, LIVE_TRAFFIC_REFRESH_MS);
    window.addEventListener('online', refreshLiveTraffic);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', refreshLiveTraffic);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [navigationActive, routeSnapshot, setTrafficInsight]);

  // ── SHARED FETCH UTILITY (Fixes #107 — single definition, not 3 copies) ──
  const fetchEndpoint = useCallback(async (url: string, transform?: (_d: Record<string, unknown>) => Partial<DashboardData>, options?: RequestInit): Promise<boolean> => {
    if (typeof document !== 'undefined' && document.hidden) return false;
    try {
      const res = await fetch(url, { cache: 'no-store', ...options });
      if (res.ok) {
        const json = await res.json() as unknown;
        const nextData = transform ? transform(json as Record<string, unknown>) : (json as Partial<DashboardData>);
        mergeData(nextData);
        setBackendStatus('connected');
        return true;
      }
      setBackendStatus('error');
    } catch (e) {
      logWarn('[AEGIS] Suppressed error', { error: e instanceof Error ? e.message : String(e) });
      setBackendStatus('error');
    }
    return false;
  }, [mergeData, setBackendStatus]);

  useEffect(() => {
    if (!shouldMonitorLocalRisks(navigationActive, uiRouteAlertPreferences.localMonitoring)) return;
    let lastRefreshAt = 0;
    const refreshNavigationHazards = () => {
      const now = Date.now();
      if (!shouldRefreshNavigationData(lastRefreshAt, now)) return;
      lastRefreshAt = now;
      void fetchEndpoint('/api/fires', (payload: Record<string, unknown>) => {
        const value = payload as { fires?: DashboardEntity[] };
        return { fires: value.fires || [] };
      }, { cache: 'no-store' });
      void fetchEndpoint('/api/weather', (payload: Record<string, unknown>) => {
        const value = payload as { events?: DashboardEntity[] };
        return { weather_events: value.events || [] };
      }, { cache: 'no-store' });
    };

    const refreshWhenVisible = () => {
      if (!document.hidden) refreshNavigationHazards();
    };

    refreshNavigationHazards();
    const interval = window.setInterval(refreshNavigationHazards, LIVE_HAZARD_REFRESH_MS);
    window.addEventListener('online', refreshNavigationHazards);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', refreshNavigationHazards);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [fetchEndpoint, navigationActive, uiRouteAlertPreferences.localMonitoring]);

  // ── PROGRESSIVE DATA LOADING (request-optimized) ──
  useEffect(() => {
    if (uiShowSplash) return;

    const loadNasaEvents = async () => {
      try {
        const r = await fetch('/api/nasa/eonet');
        if (r.ok) setNasaEventMesh(await r.json());
      } catch (e) {
        logWarn('[AEGIS] Suppressed error', { error: e instanceof Error ? e.message : String(e) });
      }
    };

    // Let MapLibre claim the main thread first. Secondary feeds arrive in small,
    // staggered batches after the intro instead of competing with first paint.
    queueMicrotask(() => void fetchEndpoint('/api/earthquakes', undefined, { cache: 'no-store' }));
    const newsTimer = setTimeout(() => fetchEndpoint('/api/news'), 900);
    const marketTimer = setTimeout(() => fetchEndpoint('/api/markets', (d: Record<string, unknown>) => ({ markets: (d.markets as unknown[]) ?? [] })), 1800);

    // Priority 2: Space Weather (needed for MarketsPanel)
    const spaceTimer = setTimeout(async () => {
      try {
        const r = await fetch('/api/space-weather');
        if (r.ok) setSpaceWeather(await r.json());
      } catch (e) { logWarn('[AEGIS] Suppressed error', { error: e instanceof Error ? e.message : String(e) }); }
    }, 5200);

    // Priority 3: NASA event mesh
    const nasaTimer = setTimeout(() => {
      void loadNasaEvents();
    }, 3400);

    // Polling — OPTIMIZED intervals to minimize edge requests
    const intervals = [
      setInterval(() => fetchEndpoint('/api/earthquakes', undefined, { cache: 'no-store' }), 20000),
      setInterval(() => fetchEndpoint('/api/news'), 1800000),        // 30 min (was 10)
      setInterval(() => fetchEndpoint('/api/markets', (d: Record<string, unknown>) => ({ markets: (d.markets as unknown[]) ?? [] })), 900000), // 15 min (was 5)
      setInterval(() => {
        void loadNasaEvents();
      }, 1800000),
    ];
    return () => {
      clearTimeout(newsTimer);
      clearTimeout(marketTimer);
      clearTimeout(spaceTimer);
      clearTimeout(nasaTimer);
      intervals.forEach(clearInterval);
    };
  }, [fetchEndpoint, uiShowSplash, setNasaEventMesh, setSpaceWeather]);

  // ── LAYER-AWARE DATA LOADING — only fetch when layer is toggled ON ──
  const layerFetchedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (uiShowSplash) return;
    const scheduledLoads: number[] = [];
    const loadLayerOnce = (
      key: string,
      url: string,
      transform?: (_payload: Record<string, unknown>) => Partial<DashboardData>,
      delay = 0,
    ) => {
      if (layerFetchedRef.current.has(key)) return;
      scheduledLoads.push(window.setTimeout(() => {
        if (layerFetchedRef.current.has(key)) return;
        void fetchEndpoint(
          url,
          transform ? (payload) => transform(payload as Record<string, unknown>) : undefined,
        ).then((loaded) => {
          if (loaded) layerFetchedRef.current.add(key);
        });
      }, delay));
    };

    // Flights
    if (activeLayers.flights || activeLayers.military || activeLayers.jets || activeLayers.private) {
      loadLayerOnce('flights', '/api/flights');
    }
    // Satellites
    if (activeLayers.satellites) {
      loadLayerOnce('satellites', '/api/satellites');
    }
    // Fires
    if (activeLayers.fires) {
      loadLayerOnce('fires', '/api/fires');
    }
    // CCTV
    if (activeLayers.cctv) {
      loadLayerOnce('cctv', '/api/cctv?region=all&v=2', undefined, 450);
    }
    // Maritime
    if (activeLayers.maritime) {
      loadLayerOnce('maritime', '/api/maritime', d => ({ maritime_ports: d.ports as DashboardEntity[], maritime_chokepoints: d.chokepoints as DashboardEntity[], maritime_ships: d.ships as DashboardEntity[] }), 900);
    }
    // Balloons
    if (activeLayers.balloons) {
      loadLayerOnce('balloons', '/api/balloons', d => ({ balloons: d.balloons as DashboardEntity[] }));
    }
    // Radiation
    if (activeLayers.radiation) {
      loadLayerOnce('radiation', '/api/radiation', d => ({ radiation: d.stations as DashboardEntity[] }));
    }
    // Live News
    if (activeLayers.live_news) {
      loadLayerOnce('live_news', '/api/live-news', d => ({ live_feeds: d.feeds as DashboardEntity[] }), 1350);
    }
    // Weather
    if (activeLayers.weather) {
      loadLayerOnce('weather', '/api/weather', d => ({ weather_events: d.events as DashboardEntity[] }));
    }
    // Infrastructure
    if (activeLayers.infrastructure) {
      loadLayerOnce('infrastructure', '/api/infrastructure', d => ({ infrastructure: d.infrastructure as DashboardEntity[] }));
    }
    // Global Incidents (GDELT)
    if (activeLayers.global_incidents) {
      loadLayerOnce('gdelt', '/api/gdelt', d => ({ gdelt: d.events as DashboardData['gdelt'] }), 1800);
    }

    return () => scheduledLoads.forEach(window.clearTimeout);
  }, [activeLayers, fetchEndpoint, uiShowSplash]);

  // ── LAYER-AWARE POLLING — only poll data for active layers ──
  useEffect(() => {
    const intervals: ReturnType<typeof setInterval>[] = [];
    if (activeLayers.flights || activeLayers.military || activeLayers.jets || activeLayers.private) {
      intervals.push(setInterval(() => fetchEndpoint('/api/flights'), 45000)); // ADS-B positions: 45s freshness window
    }

    if (activeLayers.balloons) {
      intervals.push(setInterval(() => fetchEndpoint('/api/balloons', (d: Record<string, unknown>) => ({ balloons: (d.balloons as DashboardEntity[]) ?? [] })), 300000)); // 5m
    }
    if (activeLayers.radiation) {
      intervals.push(setInterval(() => fetchEndpoint('/api/radiation', (d: Record<string, unknown>) => ({ radiation: (d.stations as DashboardEntity[]) ?? [] })), 300000)); // 5m
    }
    if (activeLayers.maritime) {
      intervals.push(setInterval(() => fetchEndpoint('/api/maritime', (d: Record<string, unknown>) => ({ maritime_ports: (d.ports as DashboardEntity[]) ?? [], maritime_chokepoints: (d.chokepoints as DashboardEntity[]) ?? [], maritime_ships: (d.ships as DashboardEntity[]) ?? [] })), 10000)); // 10s
    }
    if (activeLayers.fires) {
      intervals.push(setInterval(() => fetchEndpoint('/api/fires'), 300000)); // NASA FIRMS: 5m
    }
    if (activeLayers.weather) {
      intervals.push(setInterval(() => fetchEndpoint('/api/weather', (d: Record<string, unknown>) => ({ weather_events: (d.events as DashboardEntity[]) ?? [] })), 120000)); // 2m
    }
    if (activeLayers.cctv) {
      intervals.push(setInterval(() => fetchEndpoint('/api/cctv?region=all&v=2'), 120000)); // 2m
    }
    if (activeLayers.global_incidents) {
      intervals.push(setInterval(() => fetchEndpoint('/api/gdelt', (d: Record<string, unknown>) => ({ gdelt: (d.events as DashboardEntity[]) ?? [] })), 120000)); // 2m
    }
    if (activeLayers.live_news) {
      intervals.push(setInterval(() => fetchEndpoint('/api/live-news', (d: Record<string, unknown>) => ({ live_feeds: (d.feeds as DashboardEntity[]) ?? [] })), 300000)); // 5m
    }
    if (activeLayers.satellites) {
      intervals.push(setInterval(() => fetchEndpoint('/api/satellites'), 120000)); // 2m
    }
    return () => intervals.forEach(clearInterval);
  }, [activeLayers, fetchEndpoint]);

  // Reactive layer fetch: handled by layerFetchedRef above (no duplicate)

  // ── AEGIS SDK — Intelligence Fusion Layer ──
  // Produces node coordinates for the SDK network mesh visualization.
  // Does NOT duplicate existing layer visuals — SDK layer is LINES ONLY.
  // Cameras are excluded — they have their own dedicated layer.
  const sdkEntities = useMemo(() => {
    if (!activeLayers.sdk_stream) {
      return [] as Array<{
        type: 'Feature';
        geometry: { type: 'Point'; coordinates: [number, number] };
        properties: { domain: string; name: string; source: string };
      }>;
    }

    const computedSdkEntities: Array<{
      type: 'Feature';
      geometry: { type: 'Point'; coordinates: [number, number] };
      properties: { domain: string; name: string; source: string };
    }> = [];

    // Air domain (nodes only — no visual duplication)
    const allFlights = [
      ...(data.commercial_flights || []),
      ...(data.private_flights || []),
      ...(data.private_jets || []),
      ...(data.military_flights || []),
    ];
    // Sample flights to keep it clean (every Nth)
    const flightStep = Math.max(1, Math.floor(allFlights.length / 60));
    for (let i = 0; i < allFlights.length; i += flightStep) {
      const f = allFlights[i];
      if (!f.lat || !f.lng) continue;
      computedSdkEntities.push({
        type: 'Feature', geometry: { type: 'Point', coordinates: [f.lng, f.lat] },
        properties: { domain: 'AIR', name: typeof f.callsign === 'string' ? f.callsign.trim() || 'TRACK' : 'TRACK', source: typeof f.source === 'string' ? f.source : 'adsb.lol' },
      });
    }

    // Sea domain
    const ships = data.maritime_ships || [];
    const shipStep = Math.max(1, Math.floor(ships.length / 60));
    for (let i = 0; i < ships.length; i += shipStep) {
      const s = ships[i];
      if (!s.lat || !s.lng) continue;
      computedSdkEntities.push({
        type: 'Feature', geometry: { type: 'Point', coordinates: [s.lng, s.lat] },
        properties: { domain: 'SEA', name: typeof s.name === 'string' ? s.name : `MMSI-${String(s.mmsi ?? 'UNKNOWN')}`, source: 'AIS Stream' },
      });
    }

    // Events — Earthquakes
    if (data.earthquakes?.length) {
      for (const eq of data.earthquakes) {
        if (!eq.lat || !eq.lng) continue;
        computedSdkEntities.push({
          type: 'Feature', geometry: { type: 'Point', coordinates: [eq.lng, eq.lat] },
          properties: { domain: 'LAND', name: `M${String(eq.magnitude ?? '?')} ${typeof eq.place === 'string' ? eq.place : ''}`.trim(), source: 'USGS' },
        });
      }
    }

    // GDELT events
    if (data.gdelt?.length) {
      for (const g of data.gdelt) {
        if (!g.lat || !g.lng) continue;
        computedSdkEntities.push({
          type: 'Feature', geometry: { type: 'Point', coordinates: [g.lng, g.lat] },
          properties: { domain: 'INTEL', name: typeof g.name === 'string' ? g.name : 'GDELT Event', source: 'GDELT Project' },
        });
      }
    }

    // News intel
    if (data.news?.length) {
      for (const n of data.news) {
        if (!n.coords || n.coords.length < 2) continue;
        computedSdkEntities.push({
          type: 'Feature', geometry: { type: 'Point', coordinates: [n.coords[1], n.coords[0]] },
          properties: { domain: 'INTEL', name: typeof n.title === 'string' ? n.title : 'SIGINT', source: typeof n.source === 'string' ? n.source : 'RSS Feed' },
        });
      }
    }

    return computedSdkEntities;
  }, [
    activeLayers.sdk_stream,
    data.commercial_flights,
    data.private_flights,
    data.private_jets,
    data.military_flights,
    data.maritime_ships,
    data.earthquakes,
    data.gdelt,
    data.news,
  ]);

  const dataWithSdk = useMemo<DashboardData>(() => ({
    ...data,
    sdk_entities: sdkEntities,
  }), [data, sdkEntities]);

  const mapData = useMemo<DashboardData>(() => ({
    ...dataWithSdk,
    cameras: filterCctvByViewMode(
      dataWithSdk.cameras as Array<DashboardEntity & CctvDeliveryMetadata> | undefined,
      cctvViewMode as CctvViewMode,
    ),
  }), [cctvViewMode, dataWithSdk]);

  const handleCctvViewModeChange = useCallback((mode: CctvViewMode) => {
    setCctvViewMode(mode as 'all' | 'weather' | 'traffic' | 'security');
  }, [setCctvViewMode]);

  const totalFlights = useMemo(() => (
    (data.commercial_flights?.length||0)+(data.private_flights?.length||0)+(data.private_jets?.length||0)+(data.military_flights?.length||0)
  ), [data.commercial_flights, data.private_flights, data.private_jets, data.military_flights]);

  const trackedEntityCount = useMemo(() => {
    return [
      data.commercial_flights,
      data.private_flights,
      data.private_jets,
      data.military_flights,
      data.maritime_ships,
      data.satellites,
      data.cameras,
      data.weather_events,
      data.infrastructure,
      data.balloons,
      data.radiation,
      data.fires,
      data.gps_jamming,
      data.gdelt,
      data.news,
      data.earthquakes,
    ].reduce((sum, items) => sum + (Array.isArray(items) ? items.length : 0), 0);
  }, [
    data.commercial_flights,
    data.private_flights,
    data.private_jets,
    data.military_flights,
    data.maritime_ships,
    data.satellites,
    data.cameras,
    data.weather_events,
    data.infrastructure,
    data.balloons,
    data.radiation,
    data.fires,
    data.gps_jamming,
    data.gdelt,
    data.news,
    data.earthquakes,
  ]);

  const activeLayerCount = useMemo(
    () => Object.values(activeLayers).filter(Boolean).length,
    [activeLayers],
  );

  const activeIntelAlerts = useMemo(() => {
    const highRiskNews = (data.news || []).filter((item) => typeof item.risk_score === 'number' && item.risk_score >= 6).length;
    const significantQuakes = (data.earthquakes || []).filter((item) => typeof item.magnitude === 'number' && item.magnitude >= 4.5).length;
    const verifiedAviationAlerts = (data.aviation_alerts || []).filter((item) => item.level === 'critical').length;
    return highRiskNews + significantQuakes + verifiedAviationAlerts;
  }, [data.news, data.earthquakes, data.aviation_alerts]);

  const maritimePressure = useMemo(() => {
    const congestedPorts = (data.maritime_ports || []).filter((port) => port.congestion === 'SEVERE' || port.congestion === 'CONGESTED').length;
    const riskyChokepoints = (data.maritime_chokepoints || []).filter((point) => point.risk === 'CRITICAL' || point.risk === 'HIGH').length;
    return congestedPorts + riskyChokepoints;
  }, [data.maritime_ports, data.maritime_chokepoints]);

  const operationalCases = useMemo(() => {
    const signals: OperationalSignal[] = [];
    const severityFromScore = (score: number): OperationalSignalSeverity => (
      score >= 8 ? 'critical' : score >= 5 ? 'warning' : 'info'
    );
    for (const item of data.news || []) {
      if (!item.coords || item.coords_default || !item.title || !item.source) continue;
      const observedAt = Date.parse(item.published || '');
      if (!Number.isFinite(observedAt)) continue;
      signals.push({
        id: item.id || `${item.source}-${item.title}-${observedAt}`,
        kind: 'news',
        title: item.title,
        source: item.source,
        latitude: item.coords[0],
        longitude: item.coords[1],
        observedAt,
        severity: severityFromScore(typeof item.risk_score === 'number' ? item.risk_score : 1),
      });
    }
    for (const item of data.earthquakes || []) {
      if (typeof item.lat !== 'number' || typeof item.lng !== 'number' || typeof item.time !== 'number') continue;
      const magnitude = typeof item.magnitude === 'number' ? item.magnitude : 0;
      signals.push({
        id: item.id || `quake-${item.time}-${item.lat}-${item.lng}`,
        kind: 'earthquake',
        title: `Terremoto M${magnitude.toFixed(1)} · ${item.place || 'ubicación sin nombre'}`,
        source: 'USGS',
        latitude: item.lat,
        longitude: item.lng,
        observedAt: item.time,
        severity: magnitude >= 5 ? 'critical' : magnitude >= 4 ? 'warning' : 'info',
      });
    }
    for (const incident of communityIncidents) {
      signals.push({
        id: incident.id,
        kind: `community-${incident.kind}`,
        title: `Reporte comunitario · ${incident.kind.replaceAll('_', ' ')}`,
        source: 'Comunidad local',
        latitude: incident.location.latitude,
        longitude: incident.location.longitude,
        observedAt: Date.parse(incident.lastReportedAt),
        severity: ['accident', 'fire', 'flood', 'road_closure'].includes(incident.kind) ? 'critical' : 'warning',
      });
    }
    return buildOperationalCases(signals);
  }, [communityIncidents, data.earthquakes, data.news]);

  useEffect(() => {
    if (!navigationActive || navigationSimulationActive || !routeSnapshot || typeof navigator === 'undefined' || !navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const rawLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        const heading = typeof position.coords.heading === 'number' && Number.isFinite(position.coords.heading)
          ? position.coords.heading
          : null;
        const accuracy = Number.isFinite(position.coords.accuracy) ? position.coords.accuracy : null;
        const speedKmh = typeof position.coords.speed === 'number' && Number.isFinite(position.coords.speed)
          ? Math.max(0, position.coords.speed * 3.6)
          : null;

        const previous = lastNavigationLocationRef.current;
        const now = Date.now();
        const elapsedMs = lastAcceptedGpsAtRef.current > 0 ? now - lastAcceptedGpsAtRef.current : 1_000;
        if (!shouldAcceptNavigationFix({
          previous,
          next: rawLocation,
          gpsAccuracyMeters: accuracy,
          speedKmh,
          elapsedMs,
        })) {
          setGpsAccuracyMeters(accuracy);
          setNavigationGpsStatus(accuracy !== null && accuracy > 40 ? 'degraded' : 'acquiring');
          return;
        }
        lastAcceptedGpsAtRef.current = now;

        const kalman = filterGpsWithKalman({
          state: gpsKalmanRef.current,
          measurement: rawLocation,
          accuracyMeters: accuracy,
          elapsedMs,
        });
        gpsKalmanRef.current = kalman.state;
        const stabilizedLocation = stabilizeNavigationCoordinate(previous, kalman.coordinate, accuracy, speedKmh);
        const routeMatch = snapNavigationToRoute(stabilizedLocation, routeSnapshot.coordinates, accuracy);
        const nextLocation = routeMatch.coordinate;

        setUserLocation(nextLocation);
        setGpsAccuracyMeters(accuracy);
        setNavigationGpsStatus(accuracy !== null && accuracy > 40 ? 'degraded' : 'live');
        setNavigationSpeedKmh(speedKmh);

        const computedBearing = resolveNavigationBearing({
          previousBearing: lastNavigationBearingRef.current,
          deviceHeading: heading,
          previousCoordinate: previous,
          currentCoordinate: nextLocation,
          gpsAccuracyMeters: accuracy,
          speedKmh,
        });
        if (computedBearing !== null) {
          lastNavigationBearingRef.current = computedBearing;
          setNavigationBearing(computedBearing);
        }

        if (routeSnapshot.steps.length > 0) {
          const closestStepIndex = getClosestStepIndex(nextLocation, routeSnapshot.steps);
          setCurrentRouteStepIndex(Math.max(currentRouteStepIndex, Math.min(currentRouteStepIndex + 1, closestStepIndex)));
        }

        // Deviation is measured from the stabilized raw fix, never the snapped marker,
        // so map matching cannot hide a genuine departure from the route.
        const offRouteDistance = distanceToRoutePath(stabilizedLocation, routeSnapshot.coordinates);
        const gpsReliable = accuracy !== null && accuracy <= 45;
        if (gpsReliable && offRouteDistance > 85) {
          offRouteFixCountRef.current += 1;
          offRouteSinceRef.current ??= Date.now();
          const deviationDuration = Date.now() - offRouteSinceRef.current;
          const rerouteCooldownElapsed = Date.now() - lastRerouteAtRef.current > 30_000;
          if (shouldRerouteNavigation({
            offRouteDistanceMeters: offRouteDistance,
            gpsAccuracyMeters: accuracy,
            deviationDurationMs: deviationDuration,
            cooldownElapsedMs: Date.now() - lastRerouteAtRef.current,
            consecutiveOffRouteFixes: offRouteFixCountRef.current,
          }) && rerouteCooldownElapsed && !navigationRerouting) {
            lastRerouteAtRef.current = Date.now();
            offRouteSinceRef.current = null;
            offRouteFixCountRef.current = 0;
            setNavigationRerouting(true);
            void handleRouteRequest({
              origin: { lat: stabilizedLocation.lat, lng: stabilizedLocation.lng },
              destination: { ...routeSnapshot.destination, label: routeSnapshot.destination.label ?? 'Destination' } as SearchResult,
              mode: routeSnapshot.mode,
              waypoints: routeSnapshot.waypoints.map(w => ({ ...w, label: w.label ?? 'Waypoint' } as SearchResult)),
              startImmediately: true,
            }).finally(() => setNavigationRerouting(false));
          }
        } else {
          offRouteSinceRef.current = null;
          offRouteFixCountRef.current = 0;
        }

        const arrivalThreshold = getArrivalThresholdMeters(routeSnapshot.mode, accuracy, speedKmh);
        if (distanceMetersBetween(stabilizedLocation, routeSnapshot.destination) <= arrivalThreshold) {
          setNavigationArrived(true);
          setNavigationActive(false);
        }

        lastNavigationLocationRef.current = nextLocation;
      },
      (error) => {
        setNavigationGpsStatus(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable');
        logWarn('[AEGIS] Navigation watch failed', { error: error.message });
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 10000,
      },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [handleRouteRequest, navigationActive, navigationRerouting, navigationSimulationActive, routeSnapshot, currentRouteStepIndex, setCurrentRouteStepIndex, setNavigationActive, setNavigationArrived, setNavigationBearing, setNavigationGpsStatus, setNavigationRerouting, setNavigationSpeedKmh, setUserLocation, setGpsAccuracyMeters]);

  useEffect(() => {
    if (
      navigationActive
      || !uiRouteAlertPreferences.localMonitoring
      || typeof navigator === 'undefined'
      || !navigator.geolocation
    ) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const accuracy = Number.isFinite(position.coords.accuracy) ? position.coords.accuracy : null;
        if (!isAcceptableLocalRiskFix(accuracy)) return;
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setGpsAccuracyMeters(accuracy);
      },
      (error) => {
        logWarn('[AEGIS] Local risk watch failed', { error: error.message });
      },
      {
        enableHighAccuracy: false,
        maximumAge: 60_000,
        timeout: 20_000,
      },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [navigationActive, uiRouteAlertPreferences.localMonitoring, setUserLocation, setGpsAccuracyMeters]);

  useEffect(() => {
    if (!navigationSimulationActive || !navigationActive || !routeSnapshot || routeSnapshot.coordinates.length < 2) return;
    const timer = window.setInterval(() => {
      const currentIndex = simulationIndexRef.current;
      const nextIndex = getNextSimulationIndex(currentIndex, routeSnapshot.coordinates.length);
      const [lng, lat] = routeSnapshot.coordinates[nextIndex];
      const [previousLng, previousLat] = routeSnapshot.coordinates[Math.max(0, nextIndex - 1)];
      const nextLocation = { lat, lng };

      setUserLocation(nextLocation);
      setGpsAccuracyMeters(4);
      setNavigationSpeedKmh(routeSnapshot.mode === 'walking' ? 5 : routeSnapshot.mode === 'cycling' ? 18 : 42);
      setNavigationBearing(computeBearing({ lat: previousLat, lng: previousLng }, nextLocation));
      const closestStepIndex = getClosestStepIndex(nextLocation, routeSnapshot.steps);
      setCurrentRouteStepIndex(Math.max(currentRouteStepIndex, Math.min(currentRouteStepIndex + 1, closestStepIndex)));
      simulationIndexRef.current = nextIndex;

      if (nextIndex >= routeSnapshot.coordinates.length - 1) {
        setNavigationArrived(true);
        setNavigationSimulationActive(false);
        setNavigationActive(false);
      }
    }, 900);
    return () => window.clearInterval(timer);
  }, [navigationActive, navigationSimulationActive, routeSnapshot, currentRouteStepIndex, setUserLocation, setGpsAccuracyMeters, setNavigationSpeedKmh, setNavigationBearing, setCurrentRouteStepIndex, setNavigationArrived, setNavigationSimulationActive, setNavigationActive]);

  const clearNavigationState = useCallback(() => {
    setRouteSnapshot(null);
    setUserLocation(null);
    setRouteError(null);
    setTrafficInsight(null);
    setNavigationActive(false);
    setNavigationCameraFollowing(true);
    setNavigationBearing(null);
    setCurrentRouteStepIndex(0);
    setGpsAccuracyMeters(null);
    setNavigationGpsStatus('idle');
    setNavigationSpeedKmh(null);
    setNavigationRerouting(false);
    setNavigationSimulationActive(false);
    setNavigationArrived(false);
    simulationIndexRef.current = 0;
    offRouteSinceRef.current = null;
    offRouteFixCountRef.current = 0;
    lastNavigationLocationRef.current = null;
    lastNavigationBearingRef.current = null;
    lastAcceptedGpsAtRef.current = 0;
    gpsKalmanRef.current = null;
    const previousMapState = preNavigationMapStateRef.current;
    if (previousMapState) {
      setMapProjection(previousMapState.projection);
      setMapStyle(previousMapState.style);
      preNavigationMapStateRef.current = null;
    }
  }, [setRouteSnapshot, setUserLocation, setRouteError, setTrafficInsight, setNavigationActive, setNavigationCameraFollowing, setNavigationBearing, setCurrentRouteStepIndex, setGpsAccuracyMeters, setNavigationGpsStatus, setNavigationSpeedKmh, setNavigationRerouting, setNavigationSimulationActive, setNavigationArrived, setMapProjection, setMapStyle]);

  const selectRouteOption = useCallback((routeId: string) => {
    const current = routeSnapshot;
    if (!current) return;
    const option = current.alternatives.find((candidate) => candidate.id === routeId);
    if (!option) return;
    setCurrentRouteStepIndex(0);
    setNavigationBearing(option.steps?.[0]?.maneuver.bearingAfter ?? null);
    setFlyToLocation({
      lat: current.destination.lat,
      lng: current.destination.lng,
      zoom: current.destination.zoom ?? 11,
      bbox: option.bbox ?? current.destination.bbox ?? null,
      label: current.destination.label,
      ts: Date.now(),
    });
    setRouteSnapshot({
      ...current,
      activeRouteId: option.id,
      coordinates: option.coordinates,
      bbox: option.bbox ?? current.destination.bbox ?? null,
      distanceMeters: option.distanceMeters,
      durationSeconds: option.durationSeconds,
      steps: option.steps,
    });
  }, [routeSnapshot, setCurrentRouteStepIndex, setNavigationBearing, setFlyToLocation, setRouteSnapshot]);

  const toggleNavigationFollow = useCallback(() => {
    if (!routeSnapshot) return;
    const nextValue = !navigationActive;
    setNavigationActive(nextValue);
    if (nextValue) {
      setNavigationCameraFollowing(true);
      setNavigationGpsStatus('acquiring');
    } else {
      setNavigationGpsStatus('idle');
    }
  }, [routeSnapshot, navigationActive, setNavigationActive, setNavigationCameraFollowing, setNavigationGpsStatus]);

  const releaseNavigationCamera = useCallback(() => {
    setNavigationCameraFollowing(false);
  }, [setNavigationCameraFollowing]);

  const resumeNavigationCamera = useCallback(() => {
    if (!navigationActive || !userLocation) return;
    setNavigationCameraFollowing(true);
  }, [navigationActive, userLocation, setNavigationCameraFollowing]);

  const toggleNavigationSimulation = useCallback(() => {
    if (!routeSnapshot) return;
    setNavigationArrived(false);
    setNavigationActive(true);
    const nextSimulationActive = !navigationSimulationActive;
    if (!navigationSimulationActive) simulationIndexRef.current = 0;
    setNavigationSimulationActive(nextSimulationActive);
  }, [routeSnapshot, navigationSimulationActive, setNavigationArrived, setNavigationActive, setNavigationSimulationActive]);

  const toggleNavigationVoice = useCallback(() => {
    const nextVoiceEnabled = !navigationVoiceEnabled;
    if (navigationVoiceEnabled && typeof window !== 'undefined') window.speechSynthesis?.cancel();
    setNavigationVoiceEnabled(nextVoiceEnabled);
  }, [navigationVoiceEnabled, setNavigationVoiceEnabled]);

  const currentRouteStep = routeSnapshot?.steps?.[currentRouteStepIndex] ?? null;
  const nextRouteStep = routeSnapshot?.steps?.[currentRouteStepIndex + 1] ?? null;
  const currentStepDistanceMeters = currentRouteStep?.maneuver.location && userLocation
    ? Math.round(distanceMetersBetween(userLocation, { lat: currentRouteStep.maneuver.location[1], lng: currentRouteStep.maneuver.location[0] }))
    : currentRouteStep?.distanceMeters ?? null;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    const refreshCommunityIncidents = async () => {
      try {
        const service = createBrowserCommunityIncidentService(window.localStorage);
        const now = new Date().toISOString();
        await service.cleanup(now);
        const incidents = await service.active(now);
        if (!cancelled) setCommunityIncidents(incidents.filter(({ status }) => status === 'active'));
      } catch {
        if (!cancelled) setCommunityIncidents([]);
      }
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === COMMUNITY_INCIDENTS_STORAGE_KEY) void refreshCommunityIncidents();
    };
    const handleIncidentChange = () => void refreshCommunityIncidents();

    void refreshCommunityIncidents();
    window.addEventListener('storage', handleStorage);
    window.addEventListener(COMMUNITY_INCIDENTS_CHANGED_EVENT, handleIncidentChange);
    return () => {
      cancelled = true;
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(COMMUNITY_INCIDENTS_CHANGED_EVENT, handleIncidentChange);
    };
  }, [setCommunityIncidents]);

  useEffect(() => {
    const monitoringRisks = shouldMonitorLocalRisks(navigationActive, uiRouteAlertPreferences.localMonitoring);
    if (!monitoringRisks || !userLocation || !uiRouteAlertPreferences.earthquakes) {
      queueMicrotask(() => setNearbyEarthquakeAlert(null));
      return;
    }

    const now = Date.now();
    const nearby = (data.earthquakes || [])
      .flatMap((earthquake) => {
        if (typeof earthquake.lat !== 'number' || typeof earthquake.lng !== 'number' || typeof earthquake.magnitude !== 'number' || typeof earthquake.time !== 'number') return [];
        const ageMs = now - earthquake.time;
        if (ageMs < -300000 || ageMs > 86400000) return [];
        const directDistanceMeters = Math.round(distanceMetersBetween(userLocation, { lat: earthquake.lat!, lng: earthquake.lng! }));
        const routePosition = navigationActive && routeSnapshot
          ? resolveRouteAlertPosition({
              user: userLocation,
              alert: { ...earthquake, lat: earthquake.lat!, lng: earthquake.lng! },
              routeCoordinates: routeSnapshot.coordinates,
              corridorMeters: 25_000,
              maxAheadMeters: 25_000,
            })
          : null;
        if (navigationActive && routeSnapshot && !routePosition) return [];
        const distanceMeters = directDistanceMeters;
        if (distanceMeters > 25_000) return [];
        return [{
          id: earthquake.id || `${earthquake.time}-${earthquake.lat}-${earthquake.lng}`,
          magnitude: earthquake.magnitude,
          place: earthquake.place || 'ubicación sin nombre',
          distanceMeters,
          depth: earthquake.depth,
          time: earthquake.time,
          source: 'USGS' as const,
        }];
      })
      .sort((a, b) => a.distanceMeters - b.distanceMeters || b.magnitude - a.magnitude)[0];

    if (!nearby) {
      queueMicrotask(() => setNearbyEarthquakeAlert(null));
      return;
    }

    setNearbyEarthquakeAlert((current) => {
      if (current?.id === nearby.id) return nearby;
      if (alertedEarthquakeIdsRef.current.has(nearby.id)) return current;
      alertedEarthquakeIdsRef.current.add(nearby.id);

      return nearby;
    });
  }, [data.earthquakes, navigationActive, uiRouteAlertPreferences.earthquakes, uiRouteAlertPreferences.localMonitoring, routeSnapshot, userLocation]);

  useEffect(() => {
    const monitoringRisks = shouldMonitorLocalRisks(navigationActive, uiRouteAlertPreferences.localMonitoring);
    if (!monitoringRisks || !userLocation) {
      queueMicrotask(() => setNearbyContextAlert(null));
      return;
    }

    const candidates: Array<NearbyContextAlert & { priority: number }> = [];
    const now = Date.now();
    const alertDistance = (entity: DashboardEntity, corridorMeters: number, maxAheadMeters: number) => {
      if (typeof entity.lat !== 'number' || typeof entity.lng !== 'number') return null;
      if (navigationActive && routeSnapshot) {
        const routePosition = resolveRouteAlertPosition({
          user: userLocation,
          alert: entity as Coordinate,
          routeCoordinates: routeSnapshot.coordinates,
          corridorMeters,
          maxAheadMeters,
        });
        if (!routePosition) return null;
        const directDistanceMeters = Math.round(distanceMetersBetween(userLocation, entity as Coordinate));
        if (directDistanceMeters > maxAheadMeters) return null;
        return corridorMeters <= 100 ? routePosition.distanceAheadMeters : directDistanceMeters;
      }
      const distanceMeters = Math.round(distanceMetersBetween(userLocation, entity as Coordinate));
      return distanceMeters <= maxAheadMeters ? distanceMeters : null;
    };
    const near = (entity: DashboardEntity, latDelta: number, lngDelta: number) =>
      typeof entity.lat === 'number' && typeof entity.lng === 'number'
      && Math.abs(entity.lat - userLocation.lat) <= latDelta
      && Math.abs(entity.lng - userLocation.lng) <= lngDelta;

    for (const camera of navigationActive ? data.cameras || [] : []) {
      if (!uiRouteAlertPreferences.trafficCameras || !near(camera, 0.006, 0.009)) continue;
      const distanceMeters = alertDistance(camera, 100, 500);
      if (distanceMeters === null) continue;
      const id = `camera-${String(camera.id || `${camera.lat}-${camera.lng}`)}`;
      candidates.push({
        id,
        kind: 'traffic-camera',
        title: 'Cámara de tráfico próxima',
        detail: String(camera.name || camera.city || 'Punto de observación vial'),
        distanceMeters,
        source: String(camera.source || 'organismo vial'),
        severity: 'info',
        observedAt: now,
        priority: 1,
      });
    }

    const communityMeta: Record<CommunityIncidentKind, {
      title: string;
      detail: string;
      severity: NearbyContextAlert['severity'];
      priority: number;
    }> = {
      accident: { title: 'Accidente reportado', detail: 'Reduce la velocidad y mantén distancia', severity: 'critical', priority: 5 },
      camera: { title: 'Cámara reportada', detail: 'Punto señalado por la comunidad local', severity: 'info', priority: 1 },
      fire: { title: 'Incendio reportado', detail: 'Posible humo o intervención de emergencia', severity: 'critical', priority: 5 },
      flood: { title: 'Inundación reportada', detail: 'La vía podría no ser transitable', severity: 'critical', priority: 5 },
      road_closure: { title: 'Cierre de vía reportado', detail: 'Prepárate para una posible ruta alternativa', severity: 'critical', priority: 6 },
      road_hazard: { title: 'Peligro en la vía', detail: 'Circula con precaución', severity: 'warning', priority: 4 },
    };

    for (const incident of navigationActive ? communityIncidents : []) {
      const entity = {
        lat: incident.location.latitude,
        lng: incident.location.longitude,
      };
      const distanceMeters = alertDistance(entity, 120, 3_000);
      if (distanceMeters === null) continue;
      const meta = communityMeta[incident.kind];
      candidates.push({
        id: incident.id,
        kind: `community-${incident.kind}`,
        title: meta.title,
        detail: `${meta.detail} · confianza ${Math.round(incident.confidence * 100)}%`,
        distanceMeters,
        source: 'Comunidad local',
        severity: meta.severity,
        observedAt: Date.parse(incident.lastReportedAt),
        priority: meta.priority,
      });
    }

    for (const event of data.fires || []) {
      if (!near(event, 0.55, 0.75)) continue;
      const isVolcano = event.type === 'volcano';
      if (isVolcano ? !uiRouteAlertPreferences.volcanoes : !uiRouteAlertPreferences.wildfires) continue;
      const limit = isVolcano ? 50_000 : 20_000;
      const distanceMeters = alertDistance(event, limit, limit);
      if (distanceMeters === null) continue;
      const id = `${isVolcano ? 'volcano' : 'fire'}-${String(event.date || '')}-${event.lat}-${event.lng}`;
      const observedAt = getAlertObservedAt(event);
      if (!isRouteAlertFresh(isVolcano ? 'volcano' : 'wildfire', observedAt, now)) continue;
      candidates.push({
        id,
        kind: isVolcano ? 'volcano' : 'wildfire',
        title: isVolcano ? 'Actividad volcánica registrada' : 'Foco térmico registrado',
        detail: String(event.title || (isVolcano ? 'Evento activo NASA EONET' : `Confianza ${String(event.confidence || 'sin clasificar')}`)),
        distanceMeters,
        source: isVolcano ? 'NASA EONET' : 'NASA FIRMS',
        severity: 'critical',
        observedAt,
        priority: 4,
      });
    }

    for (const event of data.weather_events || []) {
      if (!uiRouteAlertPreferences.severeWeather || !near(event, 0.75, 1)) continue;
      const severity = String(event.severity || 'low');
      if (severity !== 'high' && severity !== 'medium') continue;
      const limit = severity === 'high' ? 60_000 : 25_000;
      const distanceMeters = alertDistance(event, limit, limit);
      if (distanceMeters === null) continue;
      const observedAt = getAlertObservedAt(event);
      if (!isRouteAlertFresh('severe-weather', observedAt, now)) continue;
      candidates.push({
        id: `weather-${String(event.id || `${event.lat}-${event.lng}-${event.title || ''}`)}`,
        kind: 'severe-weather',
        title: String(event.type || 'Alerta meteorológica'),
        detail: String(event.title || event.area || 'Evento meteorológico activo'),
        distanceMeters,
        source: String(event.provider || 'NASA/NOAA'),
        severity: severity === 'high' ? 'critical' : 'warning',
        observedAt,
        priority: severity === 'high' ? 3 : 2,
      });
    }

    const selected = candidates
      .sort((a, b) => b.priority - a.priority || a.distanceMeters - b.distanceMeters)[0];

    if (!selected) {
      queueMicrotask(() => setNearbyContextAlert(null));
      return;
    }

    const { priority: _priority, ...alert } = selected;
    void _priority;
    setNearbyContextAlert((current) => {
      if (current?.id === alert.id) return alert;
      if (alertedContextIdsRef.current.has(alert.id)) return current;
      alertedContextIdsRef.current.add(alert.id);
      return alert;
    });
  }, [communityIncidents, data.cameras, data.fires, data.weather_events, navigationActive, uiRouteAlertPreferences.localMonitoring, uiRouteAlertPreferences.severeWeather, uiRouteAlertPreferences.trafficCameras, uiRouteAlertPreferences.volcanoes, uiRouteAlertPreferences.wildfires, routeSnapshot, userLocation]);

  const visibleRouteAlertChannel = useMemo(() => chooseRouteAlertChannel(
    nearbyEarthquakeAlert ? {
      channel: 'earthquake',
      id: nearbyEarthquakeAlert.id,
      severity: nearbyEarthquakeAlert.magnitude >= 5 ? 'critical' : 'warning',
      distanceMeters: nearbyEarthquakeAlert.distanceMeters,
      source: nearbyEarthquakeAlert.source,
      observedAt: nearbyEarthquakeAlert.time,
      magnitude: nearbyEarthquakeAlert.magnitude,
    } : null,
    nearbyContextAlert ? {
      channel: 'context',
      id: nearbyContextAlert.id,
      severity: nearbyContextAlert.severity,
      distanceMeters: nearbyContextAlert.distanceMeters,
      source: nearbyContextAlert.source,
      observedAt: nearbyContextAlert.observedAt,
    } : null,
  ), [nearbyContextAlert, nearbyEarthquakeAlert]);

  const visibleNearbyEarthquakeAlert = visibleRouteAlertChannel === 'earthquake' ? nearbyEarthquakeAlert : null;
  const visibleNearbyContextAlert = visibleRouteAlertChannel === 'context' ? nearbyContextAlert : null;

  useEffect(() => {
    const visibleAlert = visibleNearbyEarthquakeAlert || visibleNearbyContextAlert;
    if (!uiRouteAlertPreferences.haptics || !visibleAlert || hapticRouteAlertIdsRef.current.has(visibleAlert.id)) return;
    hapticRouteAlertIdsRef.current.add(visibleAlert.id);

    vibrateForRouteAlert(
      visibleNearbyEarthquakeAlert
        ? (visibleNearbyEarthquakeAlert.magnitude >= 5 ? 'critical' : 'warning')
        : visibleNearbyContextAlert?.severity ?? 'info',
      visibleNearbyEarthquakeAlert ? 'earthquake' : 'context',
    );
  }, [uiRouteAlertPreferences.haptics, visibleNearbyContextAlert, visibleNearbyEarthquakeAlert]);

  useEffect(() => {
    const visibleAlert = visibleNearbyEarthquakeAlert || visibleNearbyContextAlert;
    if (!uiRouteAlertPreferences.notifications || !visibleAlert || notifiedRouteAlertIdsRef.current.has(visibleAlert.id)) return;
    notifiedRouteAlertIdsRef.current.add(visibleAlert.id);
    if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return;

    const distance = visibleAlert.distanceMeters < 1000
      ? `${visibleAlert.distanceMeters} m`
      : `${(visibleAlert.distanceMeters / 1000).toFixed(1)} km`;
    if (visibleNearbyEarthquakeAlert) {
      new Notification(`AEGIS · Terremoto M${visibleNearbyEarthquakeAlert.magnitude}`, {
        body: `Registrado a ${distance}. Fuente: USGS.`,
        tag: `aegis-earthquake-${visibleNearbyEarthquakeAlert.id}`,
      });
      return;
    }

    if (visibleNearbyContextAlert) {
      new Notification(`AEGIS · ${visibleNearbyContextAlert.title}`, {
        body: `${distance} · ${formatRouteAlertAge(visibleNearbyContextAlert.observedAt)} · Fuente: ${visibleNearbyContextAlert.source}`,
        tag: `aegis-context-${visibleNearbyContextAlert.id}`,
      });
    }
  }, [uiRouteAlertPreferences.notifications, visibleNearbyContextAlert, visibleNearbyEarthquakeAlert]);

  const speakNavigationMessage = useCallback((message: string) => {
    if (!navigationVoiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = 'es-ES';
    utterance.rate = 0.96;
    utterance.pitch = 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }, [navigationVoiceEnabled]);

  useEffect(() => {
    if (!visibleNearbyEarthquakeAlert) return;
    const guidance = getRouteAlertGuidance({
      distanceMeters: visibleNearbyEarthquakeAlert.distanceMeters,
      speedKmh: navigationSpeedKmh,
      severity: visibleNearbyEarthquakeAlert.magnitude >= 5 ? 'critical' : 'warning',
    });
    if (!guidance.shouldSpeak || !shouldAnnounceRouteAlertPhase(
      spokenEarthquakePhasesRef.current,
      visibleNearbyEarthquakeAlert.id,
      guidance.phase,
    )) return;
    speakNavigationMessage(buildRouteAlertVoiceMessage({
      title: `terremoto de magnitud ${visibleNearbyEarthquakeAlert.magnitude}`,
      distanceMeters: visibleNearbyEarthquakeAlert.distanceMeters,
      guidance,
    }));
  }, [navigationSpeedKmh, visibleNearbyEarthquakeAlert, speakNavigationMessage]);

  useEffect(() => {
    if (!visibleNearbyContextAlert) return;
    const guidance = getRouteAlertGuidance({
      distanceMeters: visibleNearbyContextAlert.distanceMeters,
      speedKmh: navigationSpeedKmh,
      severity: visibleNearbyContextAlert.severity,
    });
    if (!guidance.shouldSpeak || !shouldAnnounceRouteAlertPhase(
      spokenContextPhasesRef.current,
      visibleNearbyContextAlert.id,
      guidance.phase,
    )) return;
    speakNavigationMessage(buildRouteAlertVoiceMessage({
      title: visibleNearbyContextAlert.title,
      distanceMeters: visibleNearbyContextAlert.distanceMeters,
      guidance,
    }));
  }, [navigationSpeedKmh, visibleNearbyContextAlert, speakNavigationMessage]);

  useEffect(() => {
    if (!navigationActive || !currentRouteStep || lastSpokenStepRef.current === currentRouteStep.index) return;
    lastSpokenStepRef.current = currentRouteStep.index;
    lastNearSpokenStepRef.current = null;
    arrivalSpokenRef.current = false;
    const distanceMeters = currentStepDistanceMeters ?? currentRouteStep.distanceMeters;
    const distance = `${Math.max(10, Math.round(distanceMeters / 10) * 10)} metros. `;
    speakNavigationMessage(`${distance}${localizeRouteInstruction(currentRouteStep.instruction)}`);
  }, [currentRouteStep, currentStepDistanceMeters, navigationActive, speakNavigationMessage]);

  useEffect(() => {
    if (!navigationActive || !currentRouteStep || currentStepDistanceMeters === null || currentStepDistanceMeters > 90 || currentStepDistanceMeters < 12) return;
    if (lastNearSpokenStepRef.current === currentRouteStep.index) return;
    lastNearSpokenStepRef.current = currentRouteStep.index;
    speakNavigationMessage(`En ${Math.max(20, Math.round(currentStepDistanceMeters / 10) * 10)} metros, ${localizeRouteInstruction(currentRouteStep.instruction)}`);
  }, [currentRouteStep, currentStepDistanceMeters, navigationActive, speakNavigationMessage]);

  useEffect(() => {
    if (!navigationArrived) {
      arrivalSpokenRef.current = false;
      return;
    }
    if (arrivalSpokenRef.current) return;
    arrivalSpokenRef.current = true;
    speakNavigationMessage('Has llegado a tu destino. La ruta ha finalizado.');
  }, [navigationArrived, speakNavigationMessage]);

  useEffect(() => {
    if ((!navigationActive || !navigationVoiceEnabled) && typeof window !== 'undefined') window.speechSynthesis?.cancel();
  }, [navigationActive, navigationVoiceEnabled]);
  const remainingRouteDistance = routeSnapshot
    ? routeSnapshot.steps.slice(currentRouteStepIndex).reduce((sum, step) => sum + step.distanceMeters, 0)
    : 0;
  const completedRouteDistance = routeSnapshot
    ? Math.max(0, routeSnapshot.distanceMeters - (remainingRouteDistance || routeSnapshot.distanceMeters))
    : 0;
  const routeProgressLabel = routeSnapshot
    ? formatProgressLabel(completedRouteDistance, routeSnapshot.distanceMeters)
    : '0%';
  const routeEtaLabel = routeSnapshot
    ? formatEtaLabel(applyLiveTrafficToDurationSeconds(Math.max(0, routeSnapshot.durationSeconds), trafficInsight))
    : '--:--';
  const routeTrafficSegments = useMemo(() => paintRouteWithLiveTraffic({
    route: routeSnapshot?.coordinates ?? [],
    live: trafficInsight?.status === 'live',
    overallLevel: trafficInsight?.level ?? 'clear',
    tomtomPoints: trafficInsight?.status === 'live' ? trafficInsight.points ?? null : null,
    sections: trafficInsight?.status === 'live' ? parseTomTomTrafficSections(trafficInsight.sections) : null,
  }), [routeSnapshot?.coordinates, trafficInsight]);
  const routeRiskSummary = useMemo<RouteRiskSummary | null>(() => {
    if (!routeSnapshot || routeSnapshot.coordinates.length < 2) return null;

    const incidents = countSignalsNearRoute([...(data.news || []), ...(data.gdelt || [])] as unknown[], routeSnapshot.coordinates, 20000) as number;
    const earthquakes = countSignalsNearRoute(data.earthquakes as unknown[], routeSnapshot.coordinates, 50000) as number;
    const weather = countSignalsNearRoute(data.weather_events as unknown[], routeSnapshot.coordinates, 35000) as number;
    const fires = countSignalsNearRoute(data.fires as unknown[], routeSnapshot.coordinates, 25000) as number;
    const jamming = countSignalsNearRoute(data.gps_jamming as unknown[], routeSnapshot.coordinates, 60000) as number;
    const nearbySignals = incidents + earthquakes + weather + fires + jamming;
    const score = incidents * 3 + earthquakes * 4 + weather * 2 + fires * 2 + jamming * 5;
    const level: RouteRiskSummary['level'] = score >= 14 ? 'high' : score >= 6 ? 'elevated' : 'low';

    return {
      score,
      level,
      nearbySignals,
      counts: { incidents, earthquakes, weather, fires, jamming },
    };
  }, [routeSnapshot, data.news, data.gdelt, data.earthquakes, data.weather_events, data.fires, data.gps_jamming]);

  const routeRecommendation = useMemo<RouteRecommendation | null>(() => {
    if (!routeSnapshot?.alternatives?.length) return null;
    const candidates = routeSnapshot.alternatives.map((option) => {
      const incidents = countSignalsNearRoute([...(data.news || []), ...(data.gdelt || [])] as unknown[], option.coordinates, 20000) as number;
      const earthquakes = countSignalsNearRoute(data.earthquakes as unknown[], option.coordinates, 50000) as number;
      const weather = countSignalsNearRoute(data.weather_events as unknown[], option.coordinates, 35000) as number;
      const fires = countSignalsNearRoute(data.fires as unknown[], option.coordinates, 25000) as number;
      const jamming = countSignalsNearRoute(data.gps_jamming as unknown[], option.coordinates, 60000) as number;
      const nearbyCases = operationalCases.filter((operationalCase) => (
        distanceToRoutePath(
          { lat: operationalCase.latitude, lng: operationalCase.longitude },
          option.coordinates,
        ) <= 50_000
      ));
      const criticalCases = nearbyCases.filter(({ severity }) => severity === 'critical').length;
      const caseRiskWeight = nearbyCases.reduce(
        (sum, operationalCase) => sum + (operationalCase.severity === 'critical' ? 5 : 3),
        0,
      );
      const nearbySignals = incidents + earthquakes + weather + fires + jamming;
      return {
        id: option.id,
        label: option.label || 'Ruta alternativa',
        durationSeconds: option.durationSeconds,
        nearbySignals,
        criticalCases,
        riskWeight: nearbySignals + caseRiskWeight,
      };
    });

    return recommendRoute({
      activeRouteId: routeSnapshot.activeRouteId,
      candidates,
    });
  }, [operationalCases, routeSnapshot, data.news, data.gdelt, data.earthquakes, data.weather_events, data.fires, data.gps_jamming]);

  useEffect(() => {
    if (!navigationActive || !routeRecommendation?.shouldSwitch) return;
    const recommendationKey = `${routeRecommendation.routeId}:${routeRecommendation.reason}`;
    if (spokenRouteRecommendationRef.current === recommendationKey) return;
    spokenRouteRecommendationRef.current = recommendationKey;
    speakNavigationMessage(`AEGIS recomienda una ruta más segura. ${routeRecommendation.reason}.`);
  }, [navigationActive, routeRecommendation, speakNavigationMessage]);
  const earthNavigationMode = selectedCelestialBody === 'earth' && (navigationActive || routeSnapshot !== null || routeLoading);
  const mobileVectorStatusLabel = routeLoading
    ? 'CALCULANDO'
    : navigationActive
      ? 'SIGUIENDO'
      : routeSnapshot
        ? 'RUTA LISTA'
        : userLocation
          ? 'GPS LISTO'
          : 'GPS REQUERIDO';

  const isEarthOps = dashboardMode === 'earth';
  const isSolarView = dashboardMode === 'solar';
  const isFocusView = dashboardMode === 'focus';
  const showEarthOperationalShell = selectedCelestialBody === 'earth' && !isSolarView;
  const showDesktopRails = !isMobile && isEarthOps && selectedCelestialBody === 'earth';
  const showDesktopBottomBar = !isMobile && isEarthOps && selectedCelestialBody === 'earth' && !earthNavigationMode;
  const showAuxiliaryHud = isEarthOps && selectedCelestialBody === 'earth';
  const operatorCountryCode = resolveOperatorCountryCode(
    appearancePreferences.countryCode,
    userLocation ? { lat: userLocation.lat, lng: userLocation.lng } : null,
  );
  const copy = getDashboardCopy(locale);

  const operationalModeLabel = selectedCelestialBody !== 'earth'
    ? locale === 'es' ? `MODO VISUAL ${selectedCelestialBody.toUpperCase()}` : `${selectedCelestialBody.toUpperCase()} VISUAL MODE`
    : backendStatus === 'connected'
      ? activeIntelAlerts > 0 || maritimePressure > 0
        ? locale === 'es' ? 'VIGILIA ELEVADA' : 'HEIGHTENED WATCH'
        : locale === 'es' ? 'SEGUIMIENTO ESTABLE' : 'STEADY TRACKING'
      : backendStatus === 'error'
        ? locale === 'es' ? 'ESTADO DE FEEDS DEGRADADO' : 'DEGRADED FEED STATE'
        : locale === 'es' ? 'ENLAZANDO MALLA DE DATOS' : 'LINKING DATA MESH';

  const commandRailFocus = selectedCelestialBody !== 'earth'
    ? locale === 'es' ? 'DATOS DE TIERRA EN ESPERA' : 'EARTH DATA STANDBY'
    : backendStatus === 'connected'
      ? activeIntelAlerts > 0
        ? locale === 'es' ? 'SEÑALES PRIORITARIAS' : 'PRIORITY SIGNALS'
        : maritimePressure > 0
          ? locale === 'es' ? 'VIGILIA DE CADENA DE SUMINISTRO' : 'SUPPLY-CHAIN WATCH'
          : locale === 'es' ? 'RECON RUTINARIO' : 'ROUTINE RECON'
      : backendStatus === 'error'
        ? locale === 'es' ? 'COBERTURA DEGRADADA' : 'DEGRADED COVERAGE'
        : locale === 'es' ? 'SINCRONIZANDO FUENTES' : 'SYNCING SOURCES';

  const backendStatusLabel = backendStatus === 'connected'
    ? copy.focus.live
    : backendStatus === 'error'
      ? copy.focus.degraded
      : copy.focus.syncing;

  const backendStatusAccentClass = backendStatus === 'connected'
    ? 'text-[var(--alert-green)]'
    : backendStatus === 'error'
      ? 'text-[var(--alert-red)]'
      : 'text-[var(--gold-primary)]';

  const mobilePanelTitle = mobilePanel === 'layers'
    ? copy.status.layersStats
    : mobilePanel === 'markets'
      ? copy.status.macroAtlas
      : mobilePanel === 'intel'
        ? copy.status.signalLedger
        : mobilePanel === 'alerts'
          ? (locale === 'es' ? 'CENTRO DE ALERTAS' : 'ALERT CENTER')
          : mobilePanel === 'recon'
            ? 'AEGIS RECON'
            : copy.status.search;

  const mobileNavTabs = useMemo<Array<{ id: MobilePanel; icon: ComponentType<MobileNavGlyphProps>; label: string; accent?: boolean }>>(() => ([
    { id: 'layers', icon: AegisLayersGlyph, label: locale === 'es' ? 'CAPAS' : 'LAYERS' },
    { id: 'markets', icon: AegisMarketsGlyph, label: copy.status.markets },
    { id: 'intel', icon: AegisIntelGlyph, label: copy.status.intel },
    { id: 'alerts', icon: Bell, label: locale === 'es' ? 'ALERTAS' : 'ALERTS', accent: true },
    { id: 'recon', icon: AegisReconGlyph, label: 'CORTEX' },
    { id: 'search', icon: AegisVectorGlyph, label: locale === 'es' ? 'GPS' : 'VECTOR' },
  ]), [copy.status.intel, copy.status.markets, locale]);

  const dismissIntro = useCallback(() => setUiShowSplash(false), [setUiShowSplash]);

  return (
    <main className="fixed inset-0 w-full h-full bg-[var(--bg-void)] overflow-hidden">
      <SplashScreen
        showSplash={uiShowSplash}
        onComplete={dismissIntro}
      />



      {/* ── MAP ── */}
      <ErrorBoundary name="Map">
        <AegisMap
          data={mapData}
          activeLayers={activeLayers}
          projection={mapProjection}
          mapStyle={mapStyle}
          mapTileProvider={mapTileProvider}
          customMapStyleUrl={customMapStyleUrl}
          nasaLayers={nasaLayers}
          nasaLayerTime={nasaLayerTime}
          onEntityClick={handleEntityClick}
          onMouseCoords={handleMouseCoords}
          onRightClick={handleRightClick}
          onViewStateChange={setMapView}
          flyToLocation={flyToLocation}
          sweepData={sweepData}
          scanTargets={scanTargets}
          currentLocation={userLocation}
          gpsAccuracyMeters={gpsAccuracyMeters}
          routeDestination={routeSnapshot?.destination ? { lat: routeSnapshot.destination.lat, lng: routeSnapshot.destination.lng } : null}
          routePath={routeSnapshot?.coordinates ?? []}
          routeTrafficSegments={routeTrafficSegments}
          navigationActive={navigationActive}
          navigationCameraFollowing={navigationCameraFollowing}
          onNavigationCameraRelease={releaseNavigationCamera}
          navigationBearing={navigationBearing}
          navigationMode={routeSnapshot?.mode ?? 'driving'}
          ambientMotionEnabled={
            ambientMotionEnabled
            && mobilePanel === null
            && !vectorDockOpen
            && routeSnapshot === null
            && dashboardMode === 'earth'
            && selectedCelestialBody === 'earth'
          }
          nearbyPlaces={nearbyPlaces}
          worldPulsePins={worldPulsePins}
          onWorldPulsePinClick={(lat, lng) => setFlyToLocation({ lat, lng, ts: Date.now() })}
        />
      </ErrorBoundary>

      <AmbientSky
        weather={localWeather}
        navigationActive={navigationActive}
        visible={isEarthOps && !uiShowSplash}
      />

      <WeatherAtmosphere
        weather={localWeather}
        navigationActive={navigationActive}
        visible={isEarthOps && !uiShowSplash}
      />

      <SolarSystemMode />

      {!isMobile && <ModeDock
        mode={dashboardMode}
        locale={locale}
        isMobile={isMobile}
        collapsed={isMobile && mobileModeDockCollapsed}
        onToggleCollapsed={() => setMobileModeDockCollapsed(!mobileModeDockCollapsed)}
        onLocaleChange={setLocale}
        appearanceMode={appearancePreferences.mode}
        onAppearanceModeChange={(mode) => setAppearancePreferences({ ...appearancePreferences, mode })}
        onEarthOps={() => {
          setDashboardMode('earth');
          setSelectedCelestialBody('earth');
          setMobileModeDockCollapsed(isMobile);
        }}
        onSolarView={() => {
          setUiShowSplash(false);
          setDashboardMode('solar');
          setSelectedCelestialBody(selectedCelestialBody === 'earth' ? 'mars' : selectedCelestialBody);
          setMobileModeDockCollapsed(isMobile);
        }}
        onFocus={() => {
          setUiShowSplash(false);
          setDashboardMode('focus');
          setSelectedCelestialBody('earth');
          setMobileModeDockCollapsed(isMobile);
        }}
      />}

      {!isMobile && isEarthOps && selectedCelestialBody === 'earth' && !routeSnapshot && (
        <>
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 3.15, duration: 0.35 }}
            onClick={() => setVectorDockOpen(!vectorDockOpen)}
            className="desktop-only absolute bottom-[8.7rem] left-[18.6rem] z-[214] pointer-events-auto rounded-full border border-cyan-300/35 bg-[rgba(6,18,27,0.82)] px-3 py-2 text-[8px] font-mono uppercase tracking-[0.2em] text-cyan-100 shadow-[0_10px_30px_rgba(0,0,0,0.24),0_0_18px_rgba(34,211,238,0.10)] backdrop-blur-md transition-all hover:border-cyan-300/60 hover:bg-cyan-400/[0.12] xl:left-[20rem]"
            aria-label="Open AEGIS VECTOR GPS navigation"
          >
            <span className="flex items-center gap-2">
              <span className="relative h-5 w-5 rounded-full border border-cyan-300/35 bg-cyan-300/10">
                <span className="absolute inset-[5px] rounded-full border border-cyan-200/35" />
                <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.9)]" />
              </span>
              <span className="leading-tight">
                <span className="block">NAV / GPS</span>
                <span className="block text-[6px] tracking-[0.22em] text-cyan-100/55">Earth clear</span>
              </span>
            </span>
          </motion.button>

          <AnimatePresence>
            {!isMobile && vectorDockOpen && (
              <motion.div
                initial={{ opacity: 0, x: -12, scale: 0.98 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -12, scale: 0.98 }}
                transition={{ duration: 0.22 }}
                className="desktop-only absolute left-[18.6rem] top-[10.5rem] z-[214] w-[min(22rem,calc(100vw-39rem))] min-w-[18rem] pointer-events-auto xl:left-[20rem]"
              >
                <div className="relative overflow-hidden rounded-[1.2rem] border border-cyan-300/28 bg-[linear-gradient(135deg,rgba(7,15,24,0.94),rgba(5,22,32,0.88)_52%,rgba(34,211,238,0.08))] px-3 py-2.5 shadow-[0_18px_54px_rgba(0,0,0,0.26),0_0_22px_rgba(34,211,238,0.10)] backdrop-blur-lg">
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent" />
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[8px] font-mono uppercase tracking-[0.24em] text-cyan-200">AEGIS GPS</div>
                      <div className="mt-1 text-[10px] font-semibold tracking-[0.04em] text-white">
                        {routeLoading ? 'Calculando ruta…' : 'Buscar destino y abrir ruta'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVectorDockOpen(false)}
                      className="rounded-full border border-white/10 px-2 py-1 text-[8px] font-mono text-[var(--text-muted)] hover:text-white"
                      aria-label="Cerrar panel GPS"
                    >
                      Cerrar
                    </button>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <SearchBar defaultOpen onLocate={(result) => setFlyToLocation({ lat: result.lat, lng: result.lng, zoom: result.zoom, bbox: result.bbox, label: result.label, ts: Date.now() })} onRoute={async (request) => { await handleRouteRequest(request); setVectorDockOpen(false); }} />
                    </div>
                    <div className="relative shrink-0">
                      <SharePanel mapView={mapView} activeLayers={activeLayers} mouseCoords={null} />
                    </div>
                  </div>
                  {routeError && (
                    <div className="mt-2 rounded-2xl border border-rose-400/20 bg-rose-500/8 px-3 py-2 text-[7px] font-mono uppercase tracking-[0.15em] text-rose-300">
                      {routeError}
                    </div>
                  )}

                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}

      {isFocusView && (
        <FocusModeOverlay
          backendStatus={backendStatus}
          trackedEntityCount={trackedEntityCount}
          activeIntelAlerts={activeIntelAlerts}
          postureLabel={operationalModeLabel}
          locale={locale}
        />
      )}

      {/* ── MAP VIEW CONTROLS (Earth ops) / return control (planet vista) ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 3.5 }}
        className={`absolute z-[200] hidden md:flex items-center gap-2 pointer-events-none ${isEarthOps ? 'bottom-[75px] md:bottom-6 left-3 md:left-[19rem] xl:left-[20rem]' : 'bottom-[88px] md:bottom-8 left-1/2 -translate-x-1/2'}`}
      >
        {(showEarthOperationalShell || isFocusView) ? (
          <>
            <button
              onClick={() => setMapProjection(mapProjection === 'globe' ? 'mercator' : 'globe')}
              className="glass-panel flex min-w-[4.5rem] flex-col items-center gap-1 px-2.5 py-2 pointer-events-auto hover:border-[var(--gold-primary)]/40 transition-colors group relative"
              title={mapProjection === 'globe' ? copy.controls.switch2d : copy.controls.switch3d}
            >
              {mapProjection === 'globe' ? (
                <MapPinned className="w-4 h-4 text-[var(--gold-primary)] group-hover:scale-110 transition-transform" />
              ) : (
                <Globe className="w-4 h-4 text-[var(--cyan-primary)] group-hover:scale-110 transition-transform" />
              )}
              <span className="text-[7px] font-mono font-bold tracking-[0.14em] text-[var(--text-primary)] leading-none">
                {mapProjection === 'globe' ? 'MAPA' : 'GLOBO'}
              </span>
              <span className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 text-[9px] font-mono text-[var(--text-muted)] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity glass-panel px-2 py-1 z-[300]">
                {mapProjection === 'globe' ? copy.controls.map2d : copy.controls.globe3d}
              </span>
            </button>

            <button
              onClick={() => setMapStyle(mapStyle === 'dark' ? 'satellite' : 'dark')}
              className="glass-panel flex min-w-[4.8rem] flex-col items-center gap-1 px-2.5 py-2 pointer-events-auto hover:border-[var(--gold-primary)]/40 transition-colors group relative"
              title={mapStyle === 'dark' ? copy.controls.satelliteView : copy.controls.nightView}
            >
              {mapStyle === 'dark' ? (
                <Satellite className="w-4 h-4 text-[var(--alert-green)] group-hover:scale-110 transition-transform" />
              ) : (
                <Moon className="w-4 h-4 text-[var(--cyan-primary)] group-hover:scale-110 transition-transform" />
              )}
              <span className="text-[7px] font-mono font-bold tracking-[0.14em] text-[var(--text-primary)] leading-none">
                {mapStyle === 'dark' ? 'COLOR' : 'NOCHE'}
              </span>
              <span className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 text-[9px] font-mono text-[var(--text-muted)] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity glass-panel px-2 py-1 z-[300]">
                {mapStyle === 'dark' ? copy.controls.satellite : copy.controls.nightMode}
              </span>
            </button>
          </>
        ) : isSolarView ? (
          <button
            onClick={() => {
              setSelectedCelestialBody('earth');
              setDashboardMode('earth');
            }}
            className="glass-panel px-3 py-2 pointer-events-auto hover:border-[var(--cyan-primary)]/40 transition-colors group relative text-[8px] font-mono tracking-[0.2em] text-[var(--cyan-primary)]"
            title={copy.controls.returnEarth}
          >
            {copy.controls.returnEarth}
          </button>
        ) : (
          <button
            onClick={() => setDashboardMode('earth')}
            className="glass-panel px-3 py-2 pointer-events-auto hover:border-[var(--gold-primary)]/40 transition-colors group relative text-[8px] font-mono tracking-[0.2em] text-[var(--gold-primary)]"
            title={copy.controls.exitFocus}
          >
            {copy.controls.exitFocus}
          </button>
        )}
      </motion.div>

      {!isMobile && earthNavigationMode && routeSnapshot && (
        <RouteCockpitDesktop
          routeSnapshot={routeSnapshot}
          navigationActive={navigationActive}
          remainingRouteDistance={remainingRouteDistance}
          routeEtaLabel={routeEtaLabel}
          routeProgressLabel={routeProgressLabel}
          routeRiskSummary={routeRiskSummary}
          currentRouteStep={currentRouteStep}
          onToggleNavigationFollow={toggleNavigationFollow}
          onClearNavigationState={clearNavigationState}
          onSelectRouteOption={selectRouteOption}
        />
      )}

      <TopHudOverlays
        showAuxiliaryHud={showAuxiliaryHud && !isMobile}
        isMobile={isMobile}
        headerBadge={copy.header.badge}
        headerSubtitle={copy.header.subtitle}
        systemLabel={copy.status.sys}
        feedsLabel={copy.status.feeds}
        liveLabel={copy.status.live}
        alertsLabel={copy.status.alerts}
        backendStatus={backendStatus}
        backendStatusLabel={backendStatusLabel}
        backendStatusAccentClass={backendStatusAccentClass}
        activeLayerCount={activeLayerCount}
        activeIntelAlerts={activeIntelAlerts}
        onlineCount={onlineCount}
        presenceStatus={presenceStatus}
        spaceWeather={spaceWeather}
        zuluClock={<ZuluClock />}
        uptimeClock={<UptimeClock />}
      />

      {isEarthOps && !uiShowSplash && isMobile && (
        <WeatherCapsule
          weather={localWeather}
          status={localWeatherStatus}
          navigationActive={navigationActive}
        />
      )}



      <DesktopOpsRails
        showDesktopRails={showDesktopRails}
        showLayers={showLayers}
        leftRailFocus={leftRailFocus}
        rightRailFocus={rightRailFocus}
        onLeftRailFocusChange={setLeftRailFocus}
        onRightRailFocusChange={setRightRailFocus}
        focusedDeskLabel={copy.status.focusedDesk}
        focusedDeskHint={copy.status.focusedDeskHint}
        commandRailLabel={copy.status.commandRail}
        commandRailFocus={commandRailFocus}
        searchShareReconLabel={copy.status.searchShareRecon}
        searchRailHint={copy.status.searchRailHint}
        deskStackLabel={copy.status.deskStack}
        deskStackHint={copy.status.deskStackHint}
        newswireLabel={copy.status.newswire}
        reconLabel={copy.status.recon}
        showScmPanel={showScmPanel}
        showMarkets={showMarkets}
        showIntel={showIntel}
        leftLayersContent={(
          <>
            <LayerPanel
              data={dataWithSdk}
              activeLayers={activeLayers as Record<string, boolean>}
              setActiveLayers={setActiveLayersForPanel as React.Dispatch<React.SetStateAction<Record<string, boolean>>>}
              locale={locale}
              cctvViewMode={cctvViewMode as CctvViewMode}
              onCctvViewModeChange={handleCctvViewModeChange}
              mapTileProvider={mapTileProvider}
              setMapTileProvider={setMapTileProvider}
              customMapStyleUrl={customMapStyleUrl}
              setCustomMapStyleUrl={setCustomMapStyleUrl}
              nasaLayers={nasaLayers}
              setNasaLayers={setNasaLayers}
              nasaLayerTime={nasaLayerTime}
              setNasaLayerTime={setNasaLayerTime}
              routingProvider={routingProvider}
              setRoutingProvider={setRoutingProvider}
            />
            <ViewPresets locale={locale} onNavigate={(lat, lng, zoom) => { setFlyToLocation({ lat, lng, ts: Date.now() }); setMapView({ ...mapView, zoom }); }} />
          </>
        )}
        flowContent={<ScmPanel data={{
          scm_suppliers: dataWithSdk.scm_suppliers as { name: string; city: string; lat: number; lng: number; risk_level: string; active_threats?: string }[] | undefined,
          maritime_ports: (dataWithSdk.maritime_ports || []).map(p => ({
            name: (p.name ?? 'Port') as string,
            congestion: (p as { congestion?: string }).congestion ?? 'NORMAL',
            dwell_time: (p as { dwell_time?: string }).dwell_time,
            volume: (p as { volume?: string }).volume,
          })),
          maritime_chokepoints: (dataWithSdk.maritime_chokepoints || []).map(c => ({
            name: (c.name ?? 'Chokepoint') as string,
            risk: (c as { risk?: string }).risk ?? 'LOW',
            traffic: (c as { traffic?: string }).traffic,
          })),
          markets: { scm_alerts: (dataWithSdk.markets as unknown[])?.map(m => String(m)) ?? [] },
        }} />}
        marketsContent={<MarketsPanel data={{
          markets: (() => {
            const marketsArray = dataWithSdk.markets as unknown[];
            const scm_alerts = marketsArray?.map(m => String(m)) ?? [];
            const additionalMarkets = marketsArray?.reduce((acc: Record<string, Record<string, unknown>>, m) => {
              if (m && typeof m === 'object' && 'symbol' in m) {
                acc[m.symbol as string] = m as Record<string, unknown>;
              }
              return acc;
            }, {} as Record<string, Record<string, unknown>>);
            return { scm_alerts, ...additionalMarkets };
          })()
        }} spaceWeather={spaceWeather ? {
            storm_color: spaceWeather.storm_color ?? '',
            kp_index: spaceWeather.kp_index ?? 0,
            storm_level: (spaceWeather as { storm_level?: string }).storm_level ?? 'quiet',
            solar_flares: (spaceWeather as { solar_flares?: Array<{ class: string }> }).solar_flares,
          } : undefined} />}
        intelContent={<IntelFeed data={{
          news: (dataWithSdk.news || []).map((n, i) => ({
            id: n.id ?? `news-${dataWithSdk.news?.length ?? 0}-${i}`,
            title: n.title ?? 'Untitled',
            description: undefined,
            link: undefined,
            published: n.published ?? new Date().toISOString(),
            source: n.source ?? 'Unknown',
            risk_score: n.risk_score ?? 0,
            coords: n.coords ?? null,
            machine_assessment: undefined,
          })) as IntelFeedItem[],
        }} onLocate={(lat, lng) => setFlyToLocation({ lat, lng, ts: Date.now() })} />}
        incidentFusionStrip={(
          <IncidentFusionStrip
            backendStatus={backendStatus}
            trackedEntityCount={trackedEntityCount}
            activeIntelAlerts={activeIntelAlerts}
            maritimePressure={maritimePressure}
            newsCount={data.news?.length || 0}
            earthquakeCount={data.earthquakes?.length || 0}
            gdeltCount={data.gdelt?.length || 0}
            operationalModeLabel={operationalModeLabel}
            topOperationalCase={operationalCases[0] ?? null}
            onLocateOperationalCase={(lat, lng) => setFlyToLocation({ lat, lng, zoom: 8, ts: Date.now() })}
            variant="rail"
          />
        )}
        nasaMissionStrip={(() => {
          const transformNasaEvents = (events: NasaEventItem[]): NasaMissionStripEvent[] => {
            return events.map((event) => ({
              id: event.id,
              title: event.title,
              category: event.category || 'Uncategorized',
              source: event.source || 'NASA EONET',
              date: event.date ?? undefined,
              link: event.link ?? undefined,
            }));
          };
          return (
            <NasaMissionStrip
              locale={locale}
              events={transformNasaEvents(nasaEventMesh?.events || [])}
              source={nasaEventMesh?.source}
              updatedAt={nasaEventMesh?.fetched_at}
              totalOpen={nasaEventMesh?.total_open}
            />
          );
        })()}
        sharePanel={<SharePanel mapView={mapView} activeLayers={activeLayers} mouseCoords={null} />}
        alertsContent={(
          <>
            <WorldPulsePanel
              onLocate={(lat, lng) => setFlyToLocation({ lat, lng, ts: Date.now() })}
              mapPinsEnabled={worldPulsePinsEnabled}
              onMapPinsEnabledChange={setWorldPulsePinsEnabled}
              feed={worldPulseFeed}
              kindFilter={worldPulseKindFilter}
              onKindFilterChange={setWorldPulseKindFilter}
            />
            <LiveAlerts
              data={{
                news: dataWithSdk.news,
                earthquakes: (dataWithSdk.earthquakes || []).filter(e => e.magnitude != null).map(e => ({
                  id: e.id,
                  magnitude: e.magnitude!,
                  place: e.place ?? 'Unknown',
                  lat: e.lat ?? 0,
                  lng: e.lng ?? 0,
                  depth: e.depth,
                  tsunami: e.tsunami as boolean | undefined,
                  url: e.url as string | undefined,
                  time: e.time as string | number | undefined,
                })),
              }}
              onLocate={(lat, lng) => setFlyToLocation({ lat, lng, ts: Date.now() })}
              onWatchFeed={(url, name) => { setLiveFeedUrl(url); setLiveFeedName(name); }}
              routeCoordinates={routeSnapshot?.coordinates ?? []}
              userLocation={userLocation}
              routeAlertPreferences={uiRouteAlertPreferences}
              navigationActive={navigationActive}
            />
          </>
        )}
        reconContent={<OsintPanel onSweepVisualize={setSweepData as (_data: import('@/lib/osint-utils').SweepResult | null) => void} onScanGeolocate={(_target: string, payload: OsintGeolocatePayload) => {
          const newTargets = [{ id: _target, timestamp: Date.now(), ...payload }, ...scanTargets.filter(t => t.id !== _target)].slice(0, 10);
          setScanTargets(newTargets);
          setFlyToLocation({ lat: payload.lat, lng: payload.lng, ts: Date.now() });
        }} />}
        routeSnapshot={routeSnapshot}
        routeLoading={routeLoading}
        navigationActive={navigationActive}
        routeEtaLabel={routeEtaLabel}
        routeProgressLabel={routeProgressLabel}
        remainingRouteDistance={remainingRouteDistance}
        routeRiskSummary={routeRiskSummary}
        currentRouteStep={currentRouteStep}
        onToggleNavigationFollow={toggleNavigationFollow}
        onClearNavigationState={clearNavigationState}
        onSelectRouteOption={selectRouteOption}
      />

      {showAuxiliaryHud && !isMobile && <AiAnalyst data={{
        ...dataWithSdk,
        earthquakes: (dataWithSdk.earthquakes || []).slice(0, 20).map((eq, i) => ({
          id: eq.id ?? `eq-${dataWithSdk.earthquakes?.length ?? 0}-${i}`,
          magnitude: eq.magnitude ?? 0,
          location: eq.place ?? 'Unknown',
          lat: eq.lat ?? 0,
          lng: eq.lng ?? 0,
          depth: eq.depth ?? 0,
          time: eq.time ? (typeof eq.time === 'number' ? new Date(eq.time).toISOString() : eq.time) : new Date().toISOString(),
          tsunami: (eq as { tsunami?: boolean }).tsunami ?? false,
          felt: (eq as { felt?: number | null }).felt ?? null,
          alert: (eq as { alert?: string | null }).alert ?? null,
        })),
        news: (dataWithSdk.news || []).map((n, i) => ({
          id: n.id ?? `news-${dataWithSdk.news?.length ?? 0}-${i}`,
          title: n.title ?? 'Untitled',
          description: (n.description as string) ?? '',
          link: (n.link as string) ?? '',
          published: n.published ?? new Date().toISOString(),
          source: (n.source as string) ?? 'Unknown',
          risk_score: (n.risk_score as number) ?? 0,
          coords: n.coords ?? null,
          machine_assessment: (n.machine_assessment as string | null) ?? null,
        })),
        gdelt: (dataWithSdk.gdelt || []).map((g, i) => {
          const time = (g as { time?: string | number }).time;
          const date = time ? (typeof time === 'number' ? new Date(time).toISOString() : time) : new Date().toISOString();
          return {
            id: `gdelt-${i}`,
            title: (g as { name?: string }).name ?? 'Event',
            type: (g as { type?: string }).type ?? 'INCIDENT',
            lat: (g as { lat?: number }).lat ?? 0,
            lng: (g as { lng?: number }).lng ?? 0,
            date,
            source: (g as { source?: string }).source ?? 'GDELT',
            tone: (g as { tone?: number }).tone ?? 0,
            severity: ((g as { severity?: string }).severity ?? 'LOW') as 'critical' | 'high' | 'elevated' | 'low' | undefined,
            theme: (g as { theme?: string }).theme ?? '',
            mentions: (g as { mentions?: number }).mentions ?? 0,
          };
        }),
        markets: (() => {
          const marketsData = dataWithSdk.markets;
          if (!marketsData) return undefined;
          // markets API returns an object with indices and commodities, not an array
          if (Array.isArray(marketsData)) {
            return marketsData[0] as { indices?: { name: string; value: number; change: number; changePercent: number }[]; commodities?: { name: string; price: number; change: number }[] } | undefined;
          }
          return marketsData as { indices?: { name: string; value: number; change: number; changePercent: number }[]; commodities?: { name: string; price: number; change: number }[] } | undefined;
        })(),
      }} hideMobileTrigger />}

      <LiveFeedOverlay
        liveFeedUrl={liveFeedUrl}
        liveFeedName={liveFeedName}
        liveFeedEmbedAllowed={liveFeedEmbedAllowed}
        liveStreamLabel={copy.status.liveStream}
        externalOnlyLabel={copy.status.externalOnly}
        openInYouTubeLabel={copy.status.openInYouTube}
        watchUrl={liveFeedUrl ? getYouTubeWatchUrl(liveFeedUrl) : ''}
        onClose={() => setLiveFeedUrl(null)}
      />

      {/* ═══ MOBILE UI ═══ */}
      {isMobile && isEarthOps && !uiShowSplash && (
        <>
          {(routeSnapshot || routeLoading) && (
            <RouteCockpitMobile
              routeLoading={routeLoading}
              routeSnapshot={routeSnapshot}
              navigationActive={navigationActive}
              mobileVectorStatusLabel={mobileVectorStatusLabel}
              routeEtaLabel={routeEtaLabel}
              routeProgressLabel={routeProgressLabel}
              remainingRouteDistance={remainingRouteDistance}
              routeRiskSummary={routeRiskSummary}
              currentRouteStep={currentRouteStep}
              nextRouteStep={nextRouteStep}
              currentStepDistanceMeters={currentStepDistanceMeters}
              gpsAccuracyMeters={gpsAccuracyMeters}
              gpsSignalStatus={navigationGpsStatus}
              navigationSpeedKmh={navigationSpeedKmh}
              navigationRerouting={navigationRerouting}
              navigationSimulationActive={navigationSimulationActive}
              navigationArrived={navigationArrived}
              navigationVoiceEnabled={navigationVoiceEnabled}
              onToggleNavigationFollow={toggleNavigationFollow}
              onClearNavigationState={clearNavigationState}
              onOpenSearch={() => setMobilePanel('search')}
              onToggleSimulation={toggleNavigationSimulation}
              onToggleVoice={toggleNavigationVoice}
              onSelectRouteOption={selectRouteOption}
              nearbyEarthquakeAlert={visibleNearbyEarthquakeAlert}
              onDismissNearbyEarthquake={() => setNearbyEarthquakeAlert(null)}
              nearbyContextAlert={visibleNearbyContextAlert}
              onDismissNearbyContext={() => setNearbyContextAlert(null)}
              recommendedRouteId={routeRecommendation?.routeId ?? null}
              routeRecommendationLabel={routeRecommendation?.reason ?? null}
              trafficInsight={trafficInsight}
              currentLocation={userLocation}
              navigationCameraFollowing={navigationCameraFollowing}
              onResumeNavigationCamera={resumeNavigationCamera}
              weatherSummary={localWeather ? `${weatherEmoji(localWeather.icon)} ${Math.round(localWeather.temperatureC)}°` : null}
            />
          )}

          {!navigationActive && <MobileCommandDrawer
            mobileNavTabs={mobileNavTabs}
            mobilePanel={mobilePanel}
            onTogglePanel={(panel) => setMobilePanel(mobilePanel === panel ? null : panel)}
            onOpenVoiceSearch={() => {
              incrementVoiceSearchToken();
              setMobilePanel('search');
            }}
            isGlobeView={mapProjection === 'globe'}
            isSatelliteView={mapStyle === 'satellite'}
            onToggleProjection={() => setMapProjection(mapProjection === 'globe' ? 'mercator' : 'globe')}
            onToggleMapStyle={() => setMapStyle(mapStyle === 'dark' ? 'satellite' : 'dark')}
            ambientMotionEnabled={ambientMotionEnabled}
            onToggleAmbientMotion={() => setAmbientMotionEnabled(!ambientMotionEnabled)}
            onlineCount={onlineCount}
            presenceStatus={presenceStatus}
            alertBadgeCount={worldPulseAlertCount}
            headerSummary={(
              <MobileDrawerHeaderSummary
                commandPanelLabel={copy.status.mobileCommandPanel}
                panelTitle={mobilePanelTitle}
                backendStatusLabel={backendStatusLabel}
                modeLabel={copy.status.mode}
                alertsLabel={copy.status.alerts}
                trackedLabel={copy.status.tracked}
                operationalModeLabel={operationalModeLabel}
                activeIntelAlerts={activeIntelAlerts}
                trackedEntityCount={trackedEntityCount}
                onClose={() => setMobilePanel(null)}
              />
            )}
            layersContent={(
              <MobileLayersPanel
                metrics={(
                  <MobileLayersMetrics
                    totalFlights={totalFlights}
                    satelliteCount={data.satellites?.length || 0}
                    cameraCount={data.cameras?.length || 0}
                    weatherEventCount={data.weather_events?.length || 0}
                    infrastructureCount={data.infrastructure?.length || 0}
                  />
                )}
                layerPanel={(
                  <LayerPanel
                    data={data}
                    activeLayers={activeLayers as Record<string, boolean>}
                    setActiveLayers={setActiveLayersForPanel as React.Dispatch<React.SetStateAction<Record<string, boolean>>>}
                    locale={locale}
                    cctvViewMode={cctvViewMode as CctvViewMode}
                    onCctvViewModeChange={handleCctvViewModeChange}
                    mapTileProvider={mapTileProvider}
                    setMapTileProvider={setMapTileProvider}
                    customMapStyleUrl={customMapStyleUrl}
                    setCustomMapStyleUrl={setCustomMapStyleUrl}
                    nasaLayers={nasaLayers}
                    setNasaLayers={setNasaLayers}
                    nasaLayerTime={nasaLayerTime}
                    setNasaLayerTime={setNasaLayerTime}
                    routingProvider={routingProvider}
                    setRoutingProvider={setRoutingProvider}
                  />
                )}
                presets={<ViewPresets locale={locale} onNavigate={(lat, lng, zoom) => { setFlyToLocation({ lat, lng, ts: Date.now() }); setMapView({ ...mapView, zoom }); setMobilePanel(null); }} />}
              />
            )}
            marketsContent={<MarketsPanel data={{
              markets: {
                scm_alerts: (data.markets as unknown[])?.map(m => String(m)) ?? [],
              }
            }} spaceWeather={spaceWeather ? {
            storm_color: spaceWeather.storm_color ?? '',
            kp_index: spaceWeather.kp_index ?? 0,
            storm_level: (spaceWeather as { storm_level?: string }).storm_level ?? 'quiet',
            solar_flares: (spaceWeather as { solar_flares?: Array<{ class: string }> }).solar_flares,
          } : undefined} />}
            intelContent={<IntelFeed data={{
              news: (data.news || []).map((n, i) => ({
                id: n.id ?? `news-${data.news?.length ?? 0}-${i}`,
                title: n.title ?? 'Untitled',
                description: undefined,
                link: undefined,
                published: n.published ?? new Date().toISOString(),
                source: n.source ?? 'Unknown',
                risk_score: n.risk_score ?? 0,
                coords: n.coords ?? null,
                machine_assessment: undefined,
              })) as IntelFeedItem[],
            }} onLocate={(lat, lng) => { setFlyToLocation({ lat, lng, ts: Date.now() }); setMobilePanel(null); }} />}
            alertsContent={(
              <>
                <OperationalCasesPanel
                  cases={operationalCases}
                  currentLocation={userLocation}
                  onLocate={(lat, lng) => {
                    setFlyToLocation({ lat, lng, zoom: 8, ts: Date.now() });
                    setMobilePanel(null);
                  }}
                />
                <AppearanceSettingsPanel
                  value={appearancePreferences}
                  onChange={setAppearancePreferences}
                  detectedCountryCode={operatorCountryCode}
                />
                <RouteAlertPreferencesPanel value={uiRouteAlertPreferences} onChange={setUiRouteAlertPreferences} />
                <>
                  <WorldPulsePanel
                    onLocate={(lat, lng) => { setFlyToLocation({ lat, lng, ts: Date.now() }); setMobilePanel(null); }}
                    mapPinsEnabled={worldPulsePinsEnabled}
                    onMapPinsEnabledChange={setWorldPulsePinsEnabled}
                    feed={worldPulseFeed}
                    kindFilter={worldPulseKindFilter}
                    onKindFilterChange={setWorldPulseKindFilter}
                  />
                  <LiveAlerts
                    data={{
                      news: dataWithSdk.news,
                      earthquakes: (dataWithSdk.earthquakes || []).filter(e => e.magnitude != null).map(e => ({
                        id: e.id,
                        magnitude: e.magnitude!,
                        place: e.place ?? 'Unknown',
                        lat: e.lat ?? 0,
                        lng: e.lng ?? 0,
                        depth: e.depth,
                        tsunami: e.tsunami as boolean | undefined,
                        url: e.url as string | undefined,
                        time: e.time as string | number | undefined,
                      })),
                    }}
                    onLocate={(lat, lng) => { setFlyToLocation({ lat, lng, ts: Date.now() }); setMobilePanel(null); }}
                    onWatchFeed={(url, name) => { setLiveFeedUrl(url); setLiveFeedName(name); }}
                    routeCoordinates={routeSnapshot?.coordinates ?? []}
                    userLocation={userLocation}
                    routeAlertPreferences={uiRouteAlertPreferences}
                    navigationActive={navigationActive}
                  />
                </>
              </>
            )}
            searchContent={(
              <MobileSearchPanel
                routeError={routeError}
                searchBar={<SearchBar variant="mobile-nav" defaultOpen autoStartVoiceToken={voiceSearchRequestToken} onLocate={(result) => { setFlyToLocation({ lat: result.lat, lng: result.lng, zoom: result.zoom, bbox: result.bbox, label: result.label, ts: Date.now() }); setMobilePanel(null); }} onRoute={async (request) => { await handleRouteRequest(request); setMobilePanel(null); }} />}
              />
            )}
            reconContent={(
              <MobileReconPanel
                osintPanel={(
                  <>
                    <OsintPanel isOpen={true} onClose={() => setMobilePanel(null)} isMobile={true} onSweepVisualize={setSweepData as (_data: import('@/lib/osint-utils').SweepResult | null) => void} />
                  </>
                )}
              />
            )}
          />}
        </>
      )}

      <BottomDesktopHud
        showDesktopBottomBar={showDesktopBottomBar}
        coordsDisplayRef={coordsDisplayRef}
        locationLabel={locationLabel}
        zoom={mapView.zoom}
        activeLayerCount={activeLayerCount}
        entityCount={<ActiveEntityCount data={data} />}
        scaleBar={<ScaleBar zoom={mapView.zoom} latitude={mapView.latitude} />}
      />

      <RegionDossierOverlay
        regionDossier={regionDossier}
        dossierLoading={dossierLoading}
        onClose={() => { setRegionDossier(null); setDossierLoading(false); }}
      />

      {/* ── Camera Viewer ── */}
      <CameraViewer
        camera={activeCamera}
        onClose={() => setActiveCamera(null)}
        onLocate={(lat, lng) => setFlyToLocation({ lat, lng, ts: Date.now() })}
      />


      {/* ── OVERLAYS ── */}
      <div className="vignette absolute inset-0 pointer-events-none z-[2]" />
      <div className="crt-scanlines absolute inset-0 pointer-events-none z-[3] opacity-[0.02]" />
      {/* Corner frames — using explicit classes for Tailwind JIT compatibility */}
      {[
        { pos: 'top-0 left-0', vAnchor: 'top-0', hAnchor: 'left-0', hGrad: 'bg-gradient-to-r', vGrad: 'bg-gradient-to-b' },
        { pos: 'top-0 right-0', vAnchor: 'top-0', hAnchor: 'right-0', hGrad: 'bg-gradient-to-l', vGrad: 'bg-gradient-to-b' },
        { pos: 'bottom-0 left-0', vAnchor: 'bottom-0', hAnchor: 'left-0', hGrad: 'bg-gradient-to-r', vGrad: 'bg-gradient-to-t' },
        { pos: 'bottom-0 right-0', vAnchor: 'bottom-0', hAnchor: 'right-0', hGrad: 'bg-gradient-to-l', vGrad: 'bg-gradient-to-t' },
      ].map((c, i) => (
        <div key={i} className={`absolute ${c.pos} w-16 h-16 pointer-events-none z-[1]`}>
          <div className={`absolute ${c.vAnchor} ${c.hAnchor} w-full h-[1px] ${c.hGrad} from-[var(--gold-primary)]/30 to-transparent`} />
          <div className={`absolute ${c.vAnchor} ${c.hAnchor} w-[1px] h-full ${c.vGrad} from-[var(--gold-primary)]/30 to-transparent`} />
        </div>
      ))}

      {/* Keyboard Shortcuts Overlay */}
      <KeyboardShortcuts />

      {/* ── GLOBAL STATUS TICKER (bottom) ── */}
      {showAuxiliaryHud && !isMobile && <GlobalStatusBar />}

      {/* Shortcut hint */}
      <div className="desktop-only absolute bottom-[26px] right-5 z-[200] pointer-events-none text-[6px] font-mono text-[var(--text-muted)]/40 tracking-widest">
        [?] SHORTCUTS · [F] FULLSCREEN · [S] SHARE · [R] RESET VIEW
      </div>


    </main>
  );
}
