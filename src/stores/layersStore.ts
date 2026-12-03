'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type ActiveLayers = {
  flights: boolean;
  private: boolean;
  jets: boolean;
  military: boolean;
  maritime: boolean;
  satellites: boolean;
  balloons: boolean;
  cctv: boolean;
  live_news: boolean;
  news_intel: boolean;
  earthquakes: boolean;
  fires: boolean;
  weather: boolean;
  radiation: boolean;
  infrastructure: boolean;
  global_incidents: boolean;
  war_alerts: boolean;
  gps_jamming: boolean;
  day_night: boolean;
  sdk_stream: boolean;
};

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

export type MapStyle = 'dark' | 'satellite';
export type MapProjection = 'globe' | 'mercator';
export type MapTileProvider =
  | 'carto-dark'
  | 'carto-light'
  | 'stadia-alidade-smooth-dark'
  | 'stadia-alidade-smooth'
  | 'stadia-osm-bright'
  | 'maptiler-dark'
  | 'maptiler-basic'
  | 'maptiler-satellite'
  | 'custom';

export type DashboardMode = 'earth' | 'solar' | 'focus';
export type CelestialBodyId = 'earth' | 'moon' | 'mars' | 'venus' | 'jupiter' | 'saturn' | 'neptune';

export interface LayersState {
  // Layer toggles
  activeLayers: ActiveLayers;
  setActiveLayers: (layers: ActiveLayers) => void;
  toggleLayer: (key: keyof ActiveLayers) => void;
  setLayer: (key: keyof ActiveLayers, value: boolean) => void;

  // Map settings
  mapStyle: MapStyle;
  setMapStyle: (style: MapStyle) => void;
  mapProjection: MapProjection;
  setMapProjection: (projection: MapProjection) => void;
  mapTileProvider: MapTileProvider;
  setMapTileProvider: (provider: MapTileProvider) => void;
  customMapStyleUrl: string;
  setCustomMapStyleUrl: (url: string) => void;

  // NASA layers
  nasaLayers: string[];
  setNasaLayers: (layers: string[]) => void;
  nasaLayerTime: string;
  setNasaLayerTime: (time: string) => void;

  // Dashboard mode
  dashboardMode: DashboardMode;
  setDashboardMode: (mode: DashboardMode) => void;
  selectedCelestialBody: CelestialBodyId;
  setSelectedCelestialBody: (body: CelestialBodyId) => void;

  // Routing provider
  routingProvider: 'osrm' | 'valhalla' | 'graphhopper' | 'ors';
  setRoutingProvider: (provider: 'osrm' | 'valhalla' | 'graphhopper' | 'ors') => void;

  // Map view
  mapView: MapView;
  setMapView: (view: MapView) => void;
  flyToLocation: FlyToLocation | null;
  setFlyToLocation: (location: FlyToLocation | null) => void;

  // URL sync
  skipSplash: boolean;
  setSkipSplash: (skip: boolean) => void;

  // Layer fetch tracking
  layerFetched: Set<string>;
  markLayerFetched: (key: string) => void;
  isLayerFetched: (key: string) => boolean;
  clearLayerFetched: () => void;
}

type MapView = { zoom: number; latitude: number };
type FlyToLocation = { lat: number; lng: number; ts: number; zoom?: number; bbox?: [number, number, number, number] | null; label?: string } | null;

export const useLayersStore = create<LayersState>()(
  persist(
    (set, get) => ({
      // Initial state
      activeLayers: DEFAULT_ACTIVE_LAYERS,
      setActiveLayers: (layers) => set({ activeLayers: layers }),
      toggleLayer: (key) =>
        set((state) => ({
          activeLayers: { ...state.activeLayers, [key]: !state.activeLayers[key] },
        })),
      setLayer: (key, value) =>
        set((state) => ({
          activeLayers: { ...state.activeLayers, [key]: value },
        })),

      mapStyle: 'dark',
      setMapStyle: (style) => set({ mapStyle: style }),
      mapProjection: 'mercator',
      setMapProjection: (projection) => set({ mapProjection: projection }),
      mapTileProvider: 'carto-dark',
      setMapTileProvider: (provider) => set({ mapTileProvider: provider }),
      customMapStyleUrl: '',
      setCustomMapStyleUrl: (url) => set({ customMapStyleUrl: url }),

      nasaLayers: [],
      setNasaLayers: (layers) => set({ nasaLayers: layers }),
      nasaLayerTime: new Date().toISOString(),
      setNasaLayerTime: (time) => set({ nasaLayerTime: time }),

      dashboardMode: 'earth',
      setDashboardMode: (mode) => set({ dashboardMode: mode }),
      selectedCelestialBody: 'earth',
      setSelectedCelestialBody: (body) => set({ selectedCelestialBody: body }),

      routingProvider: 'osrm',
      setRoutingProvider: (provider) => set({ routingProvider: provider }),

      mapView: { zoom: 2.5, latitude: 20 },
      setMapView: (view) => set({ mapView: view }),
      flyToLocation: null,
      setFlyToLocation: (location) => set({ flyToLocation: location }),

      skipSplash: false,
      setSkipSplash: (skip) => set({ skipSplash: skip }),

      layerFetched: new Set(),
      markLayerFetched: (key) =>
        set((state) => {
          const next = new Set(state.layerFetched);
          next.add(key);
          return { layerFetched: next };
        }),
      isLayerFetched: (key) => get().layerFetched.has(key),
      clearLayerFetched: () => set({ layerFetched: new Set() }),
    }),
    {
      name: 'aegis.layers.v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        activeLayers: state.activeLayers,
        mapStyle: state.mapStyle,
        mapProjection: state.mapProjection,
        mapTileProvider: state.mapTileProvider,
        customMapStyleUrl: state.customMapStyleUrl,
        nasaLayers: state.nasaLayers,
        nasaLayerTime: state.nasaLayerTime,
        dashboardMode: state.dashboardMode,
        selectedCelestialBody: state.selectedCelestialBody,
        routingProvider: state.routingProvider,
        skipSplash: state.skipSplash,
      }),
    }
  )
);