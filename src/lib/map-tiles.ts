'use client';

export type MapTileProvider = 'carto-dark' | 'carto-light' | 'stadia-alidade-smooth-dark' | 'stadia-alidade-smooth' | 'stadia-osm-bright' | 'maptiler-dark' | 'maptiler-basic' | 'maptiler-satellite' | 'custom';

export interface MapTileConfig {
  id: MapTileProvider;
  name: string;
  styleUrl: string;
  attribution: string;
  isDark: boolean;
  requiresKey: boolean;
  keyEnvVar?: string;
  description: string;
}

export const MAP_TILE_CONFIGS: Record<MapTileProvider, MapTileConfig> = {
  'carto-dark': {
    id: 'carto-dark',
    name: 'Carto Dark Matter',
    styleUrl: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
    attribution: '© OpenStreetMap contributors, © CARTO',
    isDark: true,
    requiresKey: false,
    description: 'Classic dark theme, good contrast for data overlays',
  },
  'carto-light': {
    id: 'carto-light',
    name: 'Carto Voyager (Light)',
    styleUrl: 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json',
    attribution: '© OpenStreetMap contributors, © CARTO',
    isDark: false,
    requiresKey: false,
    description: 'Clean light theme with subtle terrain',
  },
  'stadia-alidade-smooth-dark': {
    id: 'stadia-alidade-smooth-dark',
    name: 'Stadia Alidade Smooth Dark',
    styleUrl: 'https://tiles.stadiamaps.com/styles/alidade_smooth_dark.json',
    attribution: '© Stadia Maps, © OpenMapTiles, © OpenStreetMap contributors',
    isDark: true,
    requiresKey: false,
    description: 'Modern dark theme, excellent for data visualization',
  },
  'stadia-alidade-smooth': {
    id: 'stadia-alidade-smooth',
    name: 'Stadia Alidade Smooth (Light)',
    styleUrl: 'https://tiles.stadiamaps.com/styles/alidade_smooth.json',
    attribution: '© Stadia Maps, © OpenMapTiles, © OpenStreetMap contributors',
    isDark: false,
    requiresKey: false,
    description: 'Clean light theme with smooth labels',
  },
  'stadia-osm-bright': {
    id: 'stadia-osm-bright',
    name: 'Stadia OSM Bright',
    styleUrl: 'https://tiles.stadiamaps.com/styles/osm_bright.json',
    attribution: '© Stadia Maps, © OpenMapTiles, © OpenStreetMap contributors',
    isDark: false,
    requiresKey: false,
    description: 'Bright OpenStreetMap style with vivid colors',
  },
  'maptiler-dark': {
    id: 'maptiler-dark',
    name: 'MapTiler Dark Matter',
    styleUrl: 'https://api.maptiler.com/maps/dark-matter/style.json?key={key}',
    attribution: '© MapTiler, © OpenStreetMap contributors',
    isDark: true,
    requiresKey: true,
    keyEnvVar: 'MAPTILER_API_KEY',
    description: 'High-quality dark theme, requires MapTiler API key',
  },
  'maptiler-basic': {
    id: 'maptiler-basic',
    name: 'MapTiler Basic (Light)',
    styleUrl: 'https://api.maptiler.com/maps/basic-v2/style.json?key={key}',
    attribution: '© MapTiler, © OpenStreetMap contributors',
    isDark: false,
    requiresKey: true,
    keyEnvVar: 'MAPTILER_API_KEY',
    description: 'Clean light theme, requires MapTiler API key',
  },
  'maptiler-satellite': {
    id: 'maptiler-satellite',
    name: 'MapTiler Satellite',
    styleUrl: 'https://api.maptiler.com/maps/satellite/style.json?key={key}',
    attribution: '© MapTiler, © OpenStreetMap contributors',
    isDark: false,
    requiresKey: true,
    keyEnvVar: 'MAPTILER_API_KEY',
    description: 'High-resolution satellite imagery',
  },
  'custom': {
    id: 'custom',
    name: 'Custom Style URL',
    styleUrl: '',
    attribution: 'Custom',
    isDark: true,
    requiresKey: false,
    description: 'Enter your own MapLibre GL style JSON URL',
  },
};

export function getMapTileConfig(provider: MapTileProvider): MapTileConfig {
  return MAP_TILE_CONFIGS[provider] || MAP_TILE_CONFIGS['carto-dark'];
}

export function getDefaultMapTileProvider(): MapTileProvider {
  return 'carto-dark';
}

export function getAvailableMapTileProviders(): MapTileConfig[] {
  return Object.values(MAP_TILE_CONFIGS);
}