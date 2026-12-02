'use client';

export type RoutingProvider = 'osrm' | 'valhalla' | 'graphhopper' | 'ors' | 'custom';

export interface RoutingProfile {
  id: string;
  name: string;
  modes: ('driving' | 'walking' | 'cycling')[];
  description: string;
}

export interface RoutingProviderConfig {
  id: RoutingProvider;
  name: string;
  baseUrl: string;
  profiles: RoutingProfile[];
  requiresKey: boolean;
  keyEnvVar?: string;
  keyHeader?: string;
  description: string;
  supportsAlternatives: boolean;
  supportsWaypoints: boolean;
  maxDistanceKm?: number;
}

export const ROUTING_PROVIDER_CONFIGS: Record<RoutingProvider, RoutingProviderConfig> = {
  osrm: {
    id: 'osrm',
    name: 'OSRM (Open Source Routing Machine)',
    baseUrl: 'https://router.project-osrm.org',
    profiles: [
      { id: 'driving', name: 'Car', modes: ['driving'], description: 'Car routing with traffic-aware profiles' },
      { id: 'walking', name: 'Walking', modes: ['walking'], description: 'Pedestrian routing' },
      { id: 'cycling', name: 'Cycling', modes: ['cycling'], description: 'Bicycle routing' },
    ],
    requiresKey: false,
    description: 'Free, open-source routing engine. Good for car/bike/foot. Public instance has rate limits.',
    supportsAlternatives: true,
    supportsWaypoints: true,
    maxDistanceKm: 5000,
  },
  valhalla: {
    id: 'valhalla',
    name: 'Valhalla',
    baseUrl: 'https://valhalla1.openstreetmap.de',
    profiles: [
      { id: 'auto', name: 'Car', modes: ['driving'], description: 'Automobile routing with time-dependent traffic' },
      { id: 'pedestrian', name: 'Walking', modes: ['walking'], description: 'Pedestrian routing with elevation' },
      { id: 'bicycle', name: 'Cycling', modes: ['cycling'], description: 'Bicycle routing with road class preferences' },
      { id: 'multimodal', name: 'Multimodal', modes: ['driving', 'walking', 'cycling'], description: 'Transit + walk/bike combinations' },
    ],
    requiresKey: false,
    description: 'Advanced routing with elevation, time-dependent traffic, multimodal. Public instance available.',
    supportsAlternatives: true,
    supportsWaypoints: true,
    maxDistanceKm: 10000,
  },
  graphhopper: {
    id: 'graphhopper',
    name: 'GraphHopper',
    baseUrl: 'https://graphhopper.com/api/1',
    profiles: [
      { id: 'car', name: 'Car', modes: ['driving'], description: 'Car routing with custom vehicle profiles' },
      { id: 'foot', name: 'Walking', modes: ['walking'], description: 'Pedestrian routing' },
      { id: 'bike', name: 'Cycling', modes: ['cycling'], description: 'Bicycle routing with road type preferences' },
      { id: 'mtb', name: 'Mountain Bike', modes: ['cycling'], description: 'Off-road cycling' },
    ],
    requiresKey: true,
    keyEnvVar: 'GRAPHHOPPER_API_KEY',
    keyHeader: 'Authorization',
    description: 'High-performance routing with custom profiles. Requires API key (free tier available).',
    supportsAlternatives: true,
    supportsWaypoints: true,
    maxDistanceKm: 2000,
  },
  ors: {
    id: 'ors',
    name: 'OpenRouteService',
    baseUrl: 'https://api.openrouteservice.org',
    profiles: [
      { id: 'driving-car', name: 'Car', modes: ['driving'], description: 'Car routing with traffic' },
      { id: 'foot-walking', name: 'Walking', modes: ['walking'], description: 'Pedestrian routing' },
      { id: 'cycling-regular', name: 'Cycling', modes: ['cycling'], description: 'Road cycling' },
      { id: 'cycling-mountain', name: 'MTB', modes: ['cycling'], description: 'Mountain biking' },
      { id: 'cycling-electric', name: 'E-Bike', modes: ['cycling'], description: 'Electric bicycle' },
    ],
    requiresKey: true,
    keyEnvVar: 'ORS_API_KEY',
    keyHeader: 'Authorization',
    description: 'Comprehensive routing with isochrones, matrix, elevation. Requires API key (free tier).',
    supportsAlternatives: true,
    supportsWaypoints: true,
    maxDistanceKm: 5000,
  },
  custom: {
    id: 'custom',
    name: 'Custom Provider',
    baseUrl: '',
    profiles: [
      { id: 'custom', name: 'Custom', modes: ['driving', 'walking', 'cycling'], description: 'Custom routing endpoint' },
    ],
    requiresKey: false,
    description: 'Enter your own routing API endpoint',
    supportsAlternatives: false,
    supportsWaypoints: false,
  },
};

export function getRoutingProviderConfig(provider: RoutingProvider): RoutingProviderConfig {
  return ROUTING_PROVIDER_CONFIGS[provider] || ROUTING_PROVIDER_CONFIGS.osrm;
}

export function getDefaultRoutingProvider(): RoutingProvider {
  return 'osrm';
}

export function getAvailableRoutingProviders(): RoutingProviderConfig[] {
  return Object.values(ROUTING_PROVIDER_CONFIGS);
}