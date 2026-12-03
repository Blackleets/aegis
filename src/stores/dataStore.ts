'use client';

import { create } from 'zustand';
import type { DashboardEntity, DashboardNews, Coordinate } from '@/app/page';
import type { NearbyPlace } from '@/lib/nearby-places';
import type { ActiveCamera, SweepData, ScanTarget } from '@/components/AegisMap';
import type { SpaceWeather } from '@/app/page';
import type { NasaEventMesh, NasaEventItem } from '@/components/dashboard/NasaMissionStrip';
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

interface DataState {
  // Core entity data
  data: DashboardData;
  setData: (data: Partial<DashboardData>) => void;
  mergeData: (data: Partial<DashboardData>) => void;
  clearData: () => void;

  // Specific entity arrays (for easier access)
  commercialFlights: DashboardEntity[];
  setCommercialFlights: (flights: DashboardEntity[]) => void;
  privateFlights: DashboardEntity[];
  setPrivateFlights: (flights: DashboardEntity[]) => void;
  privateJets: DashboardEntity[];
  setPrivateJets: (jets: DashboardEntity[]) => void;
  militaryFlights: DashboardEntity[];
  setMilitaryFlights: (flights: DashboardEntity[]) => void;
  maritimeShips: DashboardEntity[];
  setMaritimeShips: (ships: DashboardEntity[]) => void;
  maritimePorts: DashboardEntity[];
  setMaritimePorts: (ports: DashboardEntity[]) => void;
  maritimeChokepoints: DashboardEntity[];
  setMaritimeChokepoints: (chokepoints: DashboardEntity[]) => void;
  earthquakes: (DashboardEntity & { id?: string; magnitude?: number; place?: string; depth?: number; time?: number })[];
  setEarthquakes: (eq: DataState['earthquakes']) => void;
  gdelt: (DashboardEntity & { name?: string })[];
  setGdelt: (gdelt: DataState['gdelt']) => void;
  news: DashboardNews[];
  setNews: (news: DashboardNews[]) => void;
  satellites: DashboardEntity[];
  setSatellites: (sats: DashboardEntity[]) => void;
  cameras: DashboardEntity[];
  setCameras: (cameras: DashboardEntity[]) => void;
  weatherEvents: DashboardEntity[];
  setWeatherEvents: (events: DashboardEntity[]) => void;
  infrastructure: DashboardEntity[];
  setInfrastructure: (infra: DashboardEntity[]) => void;
  balloons: DashboardEntity[];
  setBalloons: (balloons: DashboardEntity[]) => void;
  radiation: DashboardEntity[];
  setRadiation: (radiation: DashboardEntity[]) => void;
  fires: DashboardEntity[];
  setFires: (fires: DashboardEntity[]) => void;
  gpsJamming: DashboardEntity[];
  setGpsJamming: (jamming: DashboardEntity[]) => void;
  aviationAlerts: DashboardEntity[];
  setAviationAlerts: (alerts: DashboardEntity[]) => void;
  sdkEntities: unknown[];
  setSdkEntities: (entities: unknown[]) => void;

  // Live feeds
  liveFeeds: DashboardEntity[];
  setLiveFeeds: (feeds: DashboardEntity[]) => void;
  activeCamera: ActiveCamera | null;
  setActiveCamera: (camera: ActiveCamera | null) => void;
  liveFeedUrl: string | null;
  setLiveFeedUrl: (url: string | null) => void;
  liveFeedName: string;
  setLiveFeedName: (name: string) => void;
  liveFeedEmbedAllowed: boolean;
  setLiveFeedEmbedAllowed: (allowed: boolean) => void;

  // Backend status
  backendStatus: 'connecting' | 'connected' | 'error';
  setBackendStatus: (status: DataState['backendStatus']) => void;

  // Region dossier
  regionDossier: RegionDossierData | null;
  setRegionDossier: (dossier: RegionDossierData | null) => void;
  dossierLoading: boolean;
  setDossierLoading: (loading: boolean) => void;

  // Space weather
  spaceWeather: SpaceWeather | null;
  setSpaceWeather: (weather: SpaceWeather | null) => void;

  // NASA events
  nasaEventMesh: NasaEventMesh | null;
  setNasaEventMesh: (mesh: NasaEventMesh | null) => void;

  // CCTV view mode
  cctvViewMode: 'all' | 'traffic' | 'weather' | 'security';
  setCctvViewMode: (mode: DataState['cctvViewMode']) => void;

  // OSINT
  sweepData: SweepData | null;
  setSweepData: (data: SweepData | null) => void;
  scanTargets: ScanTarget[];
  setScanTargets: (targets: ScanTarget[]) => void;

  // Nearby places
  nearbyPlaces: NearbyPlace[];
  setNearbyPlaces: (places: NearbyPlace[]) => void;

  // Community incidents
  communityIncidents: CommunityIncident[];
  setCommunityIncidents: (incidents: CommunityIncident[]) => void;

  // World Pulse
  worldPulseFeed: { payload: { events: unknown[] } | null; status: 'loading' | 'ok' | 'error' };
  setWorldPulseFeed: (feed: DataState['worldPulseFeed']) => void;

  // User location
  userLocation: Coordinate | null;
  setUserLocation: (location: Coordinate | null) => void;
}

const EMPTY_DATA: DashboardData = {};

export const useDataStore = create<DataState>((set) => ({
  // Core entity data
  data: EMPTY_DATA,
  setData: (data) => set({ data }),
  mergeData: (data) => set((state) => ({ data: { ...state.data, ...data } })),
  clearData: () => set({ data: EMPTY_DATA }),

  // Specific entity arrays
  commercialFlights: [],
  setCommercialFlights: (flights) => set({ commercialFlights: flights }),
  privateFlights: [],
  setPrivateFlights: (flights) => set({ privateFlights: flights }),
  privateJets: [],
  setPrivateJets: (jets) => set({ privateJets: jets }),
  militaryFlights: [],
  setMilitaryFlights: (flights) => set({ militaryFlights: flights }),
  maritimeShips: [],
  setMaritimeShips: (ships) => set({ maritimeShips: ships }),
  maritimePorts: [],
  setMaritimePorts: (ports) => set({ maritimePorts: ports }),
  maritimeChokepoints: [],
  setMaritimeChokepoints: (chokepoints) => set({ maritimeChokepoints: chokepoints }),
  earthquakes: [],
  setEarthquakes: (eq) => set({ earthquakes: eq }),
  gdelt: [],
  setGdelt: (gdelt) => set({ gdelt: gdelt }),
  news: [],
  setNews: (news) => set({ news: news }),
  satellites: [],
  setSatellites: (sats) => set({ satellites: sats }),
  cameras: [],
  setCameras: (cameras) => set({ cameras: cameras }),
  weatherEvents: [],
  setWeatherEvents: (events) => set({ weatherEvents: events }),
  infrastructure: [],
  setInfrastructure: (infra) => set({ infrastructure: infra }),
  balloons: [],
  setBalloons: (balloons) => set({ balloons: balloons }),
  radiation: [],
  setRadiation: (radiation) => set({ radiation: radiation }),
  fires: [],
  setFires: (fires) => set({ fires: fires }),
  gpsJamming: [],
  setGpsJamming: (jamming) => set({ gpsJamming: jamming }),
  aviationAlerts: [],
  setAviationAlerts: (alerts) => set({ aviationAlerts: alerts }),
  sdkEntities: [],
  setSdkEntities: (entities) => set({ sdkEntities: entities }),

  // Live feeds
  liveFeeds: [],
  setLiveFeeds: (feeds) => set({ liveFeeds: feeds }),
  activeCamera: null,
  setActiveCamera: (camera) => set({ activeCamera: camera }),
  liveFeedUrl: null,
  setLiveFeedUrl: (url) => set({ liveFeedUrl: url }),
  liveFeedName: '',
  setLiveFeedName: (name) => set({ liveFeedName: name }),
  liveFeedEmbedAllowed: true,
  setLiveFeedEmbedAllowed: (allowed) => set({ liveFeedEmbedAllowed: allowed }),

  // Backend status
  backendStatus: 'connecting',
  setBackendStatus: (status) => set({ backendStatus: status }),

  // Region dossier
  regionDossier: null,
  setRegionDossier: (dossier) => set({ regionDossier: dossier }),
  dossierLoading: false,
  setDossierLoading: (loading) => set({ dossierLoading: loading }),

  // Space weather
  spaceWeather: null,
  setSpaceWeather: (weather) => set({ spaceWeather: weather }),

  // NASA events
  nasaEventMesh: null,
  setNasaEventMesh: (mesh) => set({ nasaEventMesh: mesh }),

  // CCTV view mode
  cctvViewMode: 'all',
  setCctvViewMode: (mode) => set({ cctvViewMode: mode }),

  // OSINT
  sweepData: null,
  setSweepData: (data) => set({ sweepData: data }),
  scanTargets: [],
  setScanTargets: (targets) => set({ scanTargets: targets }),

  // Nearby places
  nearbyPlaces: [],
  setNearbyPlaces: (places) => set({ nearbyPlaces: places }),

  // Community incidents
  communityIncidents: [],
  setCommunityIncidents: (incidents) => set({ communityIncidents: incidents }),

  // World Pulse
  worldPulseFeed: { payload: null, status: 'loading' },
  setWorldPulseFeed: (feed) => set({ worldPulseFeed: feed }),

  // User location
  userLocation: null,
  setUserLocation: (location) => set({ userLocation: location }),
}));