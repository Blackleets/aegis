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
  setActiveLayers: (_layers: ActiveLayers) => void;
  toggleLayer: (_key: keyof ActiveLayers) => void;
  setLayer: (_key: keyof ActiveLayers, _value: boolean) => void;

  // Map settings
  mapStyle: MapStyle;
  setMapStyle: (_style: MapStyle) => void;
  mapProjection: MapProjection;
  setMapProjection: (_projection: MapProjection) => void;
  mapTileProvider: MapTileProvider;
  setMapTileProvider: (_provider: MapTileProvider) => void;
  customMapStyleUrl: string;
  setCustomMapStyleUrl: (_url: string) => void;

  // NASA layers
  nasaLayers: string[];
  setNasaLayers: (_layers: string[]) => void;
  nasaLayerTime: string;
  setNasaLayerTime: (_time: string) => void;

  // Dashboard mode
  dashboardMode: DashboardMode;
  setDashboardMode: (_mode: DashboardMode) => void;
  selectedCelestialBody: CelestialBodyId;
  setSelectedCelestialBody: (_body: CelestialBodyId) => void;

  // Routing provider
  routingProvider: 'osrm' | 'valhalla' | 'graphhopper' | 'ors';
  setRoutingProvider: (_provider: 'osrm' | 'valhalla' | 'graphhopper' | 'ors') => void;

  // Map view
  mapView: MapView;
  setMapView: (_view: MapView) => void;
  flyToLocation: FlyToLocation | null;
  setFlyToLocation: (_location: FlyToLocation | null) => void;

  // URL sync
  skipSplash: boolean;
  setSkipSplash: (_skip: boolean) => void;

  // Layer fetch tracking
  layerFetched: Set<string>;
  markLayerFetched: (_key: string) => void;
  isLayerFetched: (_key: string) => boolean;
  clearLayerFetched: () => void;
}

type MapView = { zoom: number; latitude: number };
type FlyToLocation = { lat: number; lng: number; ts: number; zoom?: number; bbox?: [number, number, number, number] | null; label?: string } | null;

export const useLayersStore = create<LayersState>()(
  persist(
    (set, get) => ({
      // Initial state
      activeLayers: DEFAULT_ACTIVE_LAYERS,
      setActiveLayers: (_layers) => set({ activeLayers: _layers }),
      toggleLayer: (_key) =>
        set((state) => ({
          activeLayers: { ...state.activeLayers, [_key]: !state.activeLayers[_key] },
        })),
      setLayer: (_key, _value) =>
        set((state) => ({
          activeLayers: { ...state.activeLayers, [_key]: _value },
        })),

      mapStyle: 'dark',
      setMapStyle: (_style) => set({ mapStyle: _style }),
      mapProjection: 'mercator',
      setMapProjection: (_projection) => set({ mapProjection: _projection }),
      mapTileProvider: 'carto-dark',
      setMapTileProvider: (_provider) => set({ mapTileProvider: _provider }),
      customMapStyleUrl: '',
      setCustomMapStyleUrl: (_url) => set({ customMapStyleUrl: _url }),

      nasaLayers: [],
      setNasaLayers: (_layers) => set({ nasaLayers: _layers }),
      nasaLayerTime: new Date().toISOString(),
      setNasaLayerTime: (_time) => set({ nasaLayerTime: _time }),

      dashboardMode: 'earth',
      setDashboardMode: (_mode) => set({ dashboardMode: _mode }),
      selectedCelestialBody: 'earth',
      setSelectedCelestialBody: (_body) => set({ selectedCelestialBody: _body }),

      routingProvider: 'osrm',
      setRoutingProvider: (_provider) => set({ routingProvider: _provider }),

      mapView: { zoom: 2.5, latitude: 20 },
      setMapView: (_view) => set({ mapView: _view }),
      flyToLocation: null,
      setFlyToLocation: (_location) => set({ flyToLocation: _location }),

      skipSplash: false,
      setSkipSplash: (_skip) => set({ skipSplash: _skip }),

      layerFetched: new Set(),
      markLayerFetched: (_key) =>
        set((state) => {
          const next = new Set(state.layerFetched);
          next.add(_key);
          return { layerFetched: next };
        }),
      isLayerFetched: (_key) => get().layerFetched.has(_key),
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