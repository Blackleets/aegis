'use client';

import { create } from 'zustand';
import type { DashboardEntity, DashboardNews, SpaceWeather, NasaEventMesh } from '@/lib/dashboard-types';
import type { Coordinate } from '@/lib/routing-shell';
import type { NearbyPlace } from '@/lib/nearby-places';
import type { ActiveCamera, SweepData, ScanTarget } from '@/lib/dashboard-shell';
import type { RegionDossierData } from '@/components/dashboard/RegionDossierOverlay';
import type { CommunityIncident } from '@/lib/community-incidents';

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
}

export interface DataState {
  // Core entity data
  data: DashboardData;
  setData: (_data: Partial<DashboardData>) => void;
  mergeData: (_data: Partial<DashboardData>) => void;
  clearData: () => void;

  // Specific entity arrays (for easier access)
  commercialFlights: DashboardEntity[];
  setCommercialFlights: (_flights: DashboardEntity[]) => void;
  privateFlights: DashboardEntity[];
  setPrivateFlights: (_flights: DashboardEntity[]) => void;
  privateJets: DashboardEntity[];
  setPrivateJets: (_jets: DashboardEntity[]) => void;
  militaryFlights: DashboardEntity[];
  setMilitaryFlights: (_flights: DashboardEntity[]) => void;
  maritimeShips: DashboardEntity[];
  setMaritimeShips: (_ships: DashboardEntity[]) => void;
  maritimePorts: DashboardEntity[];
  setMaritimePorts: (_ports: DashboardEntity[]) => void;
  maritimeChokepoints: DashboardEntity[];
  setMaritimeChokepoints: (_chokepoints: DashboardEntity[]) => void;
  earthquakes: (DashboardEntity & { id?: string; magnitude?: number; place?: string; depth?: number; time?: number })[];
  setEarthquakes: (_eq: DataState['earthquakes']) => void;
  gdelt: (DashboardEntity & { name?: string })[];
  setGdelt: (_gdelt: DataState['gdelt']) => void;
  news: DashboardNews[];
  setNews: (_news: DashboardNews[]) => void;
  satellites: DashboardEntity[];
  setSatellites: (_sats: DashboardEntity[]) => void;
  cameras: DashboardEntity[];
  setCameras: (_cameras: DashboardEntity[]) => void;
  weatherEvents: DashboardEntity[];
  setWeatherEvents: (_events: DashboardEntity[]) => void;
  infrastructure: DashboardEntity[];
  setInfrastructure: (_infra: DashboardEntity[]) => void;
  balloons: DashboardEntity[];
  setBalloons: (_balloons: DashboardEntity[]) => void;
  radiation: DashboardEntity[];
  setRadiation: (_radiation: DashboardEntity[]) => void;
  fires: DashboardEntity[];
  setFires: (_fires: DashboardEntity[]) => void;
  gpsJamming: DashboardEntity[];
  setGpsJamming: (_jamming: DashboardEntity[]) => void;
  aviationAlerts: DashboardEntity[];
  setAviationAlerts: (_alerts: DashboardEntity[]) => void;
  sdkEntities: unknown[];
  setSdkEntities: (_entities: unknown[]) => void;

  // Live feeds
  liveFeeds: DashboardEntity[];
  setLiveFeeds: (_feeds: DashboardEntity[]) => void;
  activeCamera: ActiveCamera | null;
  setActiveCamera: (_camera: ActiveCamera | null) => void;
  liveFeedUrl: string | null;
  setLiveFeedUrl: (_url: string | null) => void;
  liveFeedName: string;
  setLiveFeedName: (_name: string) => void;
  liveFeedEmbedAllowed: boolean;
  setLiveFeedEmbedAllowed: (_allowed: boolean) => void;

  // Backend status
  backendStatus: 'connecting' | 'connected' | 'error';
  setBackendStatus: (_status: DataState['backendStatus']) => void;

  // Region dossier
  regionDossier: RegionDossierData | null;
  setRegionDossier: (_dossier: RegionDossierData | null) => void;
  dossierLoading: boolean;
  setDossierLoading: (_loading: boolean) => void;

  // Space weather
  spaceWeather: SpaceWeather | null;
  setSpaceWeather: (_weather: SpaceWeather | null) => void;

  // NASA events
  nasaEventMesh: NasaEventMesh | null;
  setNasaEventMesh: (_mesh: NasaEventMesh | null) => void;

  // CCTV view mode
  cctvViewMode: 'all' | 'traffic' | 'weather' | 'security';
  setCctvViewMode: (_mode: DataState['cctvViewMode']) => void;

  // OSINT
  sweepData: SweepData | null;
  setSweepData: (_data: SweepData | null) => void;
  scanTargets: ScanTarget[];
  setScanTargets: (_targets: ScanTarget[]) => void;

  // Nearby places
  nearbyPlaces: NearbyPlace[];
  setNearbyPlaces: (_places: NearbyPlace[]) => void;

  // Community incidents
  communityIncidents: CommunityIncident[];
  setCommunityIncidents: (_incidents: CommunityIncident[]) => void;

  // World Pulse
  worldPulseFeed: { payload: { events: unknown[] } | null; status: 'loading' | 'ok' | 'error' };
  setWorldPulseFeed: (_feed: DataState['worldPulseFeed']) => void;

  // User location
  userLocation: Coordinate | null;
  setUserLocation: (_location: Coordinate | null) => void;
}

const EMPTY_DATA: DashboardData = {};

export const useDataStore = create<DataState>((set) => ({
  // Core entity data
  data: EMPTY_DATA,
  setData: (_data) => set({ data: _data }),
  mergeData: (_data) => set((state) => ({ data: { ...state.data, ..._data } })),
  clearData: () => set({ data: EMPTY_DATA }),

  // Specific entity arrays
  commercialFlights: [],
  setCommercialFlights: (_flights) => set({ commercialFlights: _flights }),
  privateFlights: [],
  setPrivateFlights: (_flights) => set({ privateFlights: _flights }),
  privateJets: [],
  setPrivateJets: (_jets) => set({ privateJets: _jets }),
  militaryFlights: [],
  setMilitaryFlights: (_flights) => set({ militaryFlights: _flights }),
  maritimeShips: [],
  setMaritimeShips: (_ships) => set({ maritimeShips: _ships }),
  maritimePorts: [],
  setMaritimePorts: (_ports) => set({ maritimePorts: _ports }),
  maritimeChokepoints: [],
  setMaritimeChokepoints: (_chokepoints) => set({ maritimeChokepoints: _chokepoints }),
  earthquakes: [],
  setEarthquakes: (_eq) => set({ earthquakes: _eq }),
  gdelt: [],
  setGdelt: (_gdelt) => set({ gdelt: _gdelt }),
  news: [],
  setNews: (_news) => set({ news: _news }),
  satellites: [],
  setSatellites: (_sats) => set({ satellites: _sats }),
  cameras: [],
  setCameras: (_cameras) => set({ cameras: _cameras }),
  weatherEvents: [],
  setWeatherEvents: (_events) => set({ weatherEvents: _events }),
  infrastructure: [],
  setInfrastructure: (_infra) => set({ infrastructure: _infra }),
  balloons: [],
  setBalloons: (_balloons) => set({ balloons: _balloons }),
  radiation: [],
  setRadiation: (_radiation) => set({ radiation: _radiation }),
  fires: [],
  setFires: (_fires) => set({ fires: _fires }),
  gpsJamming: [],
  setGpsJamming: (_jamming) => set({ gpsJamming: _jamming }),
  aviationAlerts: [],
  setAviationAlerts: (_alerts) => set({ aviationAlerts: _alerts }),
  sdkEntities: [],
  setSdkEntities: (_entities) => set({ sdkEntities: _entities }),

  // Live feeds
  liveFeeds: [],
  setLiveFeeds: (_feeds) => set({ liveFeeds: _feeds }),
  activeCamera: null,
  setActiveCamera: (_camera) => set({ activeCamera: _camera }),
  liveFeedUrl: null,
  setLiveFeedUrl: (_url) => set({ liveFeedUrl: _url }),
  liveFeedName: '',
  setLiveFeedName: (_name) => set({ liveFeedName: _name }),
  liveFeedEmbedAllowed: true,
  setLiveFeedEmbedAllowed: (_allowed) => set({ liveFeedEmbedAllowed: _allowed }),

  // Backend status
  backendStatus: 'connecting',
  setBackendStatus: (_status) => set({ backendStatus: _status }),

  // Region dossier
  regionDossier: null,
  setRegionDossier: (_dossier) => set({ regionDossier: _dossier }),
  dossierLoading: false,
  setDossierLoading: (_loading) => set({ dossierLoading: _loading }),

  // Space weather
  spaceWeather: null,
  setSpaceWeather: (_weather) => set({ spaceWeather: _weather }),

  // NASA events
  nasaEventMesh: null,
  setNasaEventMesh: (_mesh) => set({ nasaEventMesh: _mesh }),

  // CCTV view mode
  cctvViewMode: 'all',
  setCctvViewMode: (_mode) => set({ cctvViewMode: _mode }),

  // OSINT
  sweepData: null,
  setSweepData: (_data) => set({ sweepData: _data }),
  scanTargets: [],
  setScanTargets: (_targets) => set({ scanTargets: _targets }),

  // Nearby places
  nearbyPlaces: [],
  setNearbyPlaces: (_places) => set({ nearbyPlaces: _places }),

  // Community incidents
  communityIncidents: [],
  setCommunityIncidents: (_incidents) => set({ communityIncidents: _incidents }),

  // World Pulse
  worldPulseFeed: { payload: null, status: 'loading' },
  setWorldPulseFeed: (_feed) => set({ worldPulseFeed: _feed }),

  // User location
  userLocation: null,
  setUserLocation: (_location) => set({ userLocation: _location }),
}));
