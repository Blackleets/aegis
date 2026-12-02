/** Routing Providers — Unified interface for multiple routing engines */

export type RoutingProviderId = 'osrm' | 'valhalla' | 'graphhopper' | 'ors' | 'tomtom';

export type RoutingProfile = 'driving' | 'walking' | 'cycling' | 'hiking' | 'motorcycle';

export interface RoutingProvider {
  id: RoutingProviderId;
  name: string;
  description: string;
  supportsAlternatives: boolean;
  supportsWaypoints: boolean;
  supportsProfiles: RoutingProfile[];
  requiresApiKey: boolean;
  apiKeyEnv?: string;
  baseUrl: string;
  defaultProfile: RoutingProfile;
}

export const ROUTING_PROVIDERS: RoutingProvider[] = [
  {
    id: 'osrm',
    name: 'OSRM',
    description: 'Free, open-source, good for car/bike/foot',
    supportsAlternatives: true,
    supportsWaypoints: true,
    supportsProfiles: ['driving', 'walking', 'cycling'],
    requiresApiKey: false,
    baseUrl: process.env.OSRM_BASE_URL || 'https://router.project-osrm.org',
    defaultProfile: 'driving',
  },
  {
    id: 'valhalla',
    name: 'Valhalla',
    description: 'Elevation, time-dependent traffic, multimodal',
    supportsAlternatives: true,
    supportsWaypoints: true,
    supportsProfiles: ['driving', 'walking', 'cycling', 'hiking', 'motorcycle'],
    requiresApiKey: false,
    baseUrl: process.env.VALHALLA_BASE_URL || 'https://valhalla1.openstreetmap.de',
    defaultProfile: 'driving',
  },
  {
    id: 'graphhopper',
    name: 'GraphHopper',
    description: 'Custom profiles, requires API key',
    supportsAlternatives: true,
    supportsWaypoints: true,
    supportsProfiles: ['driving', 'walking', 'cycling', 'hiking'],
    requiresApiKey: true,
    apiKeyEnv: 'GRAPHHOPPER_API_KEY',
    baseUrl: 'https://graphhopper.com/api/1',
    defaultProfile: 'driving',
  },
  {
    id: 'ors',
    name: 'OpenRouteService',
    description: 'Isochrones, matrix, elevation, requires API key',
    supportsAlternatives: true,
    supportsWaypoints: true,
    supportsProfiles: ['driving', 'walking', 'cycling', 'hiking', 'wheelchair'],
    requiresApiKey: true,
    apiKeyEnv: 'ORS_API_KEY',
    baseUrl: 'https://api.openrouteservice.org/v2',
    defaultProfile: 'driving',
  },
  {
    id: 'tomtom',
    name: 'TomTom',
    description: 'Traffic-aware, server-side proxy, requires API key',
    supportsAlternatives: true,
    supportsWaypoints: true,
    supportsProfiles: ['driving', 'truck'],
    requiresApiKey: true,
    apiKeyEnv: 'TOMTOM_API_KEY',
    baseUrl: '/api/tomtom', // Our proxy
    defaultProfile: 'driving',
  },
];

export function getRoutingProvider(id: RoutingProviderId): RoutingProvider | undefined {
  return ROUTING_PROVIDERS.find(p => p.id === id);
}

export function getDefaultProvider(): RoutingProvider {
  return ROUTING_PROVIDERS.find(p => !p.requiresApiKey) || ROUTING_PROVIDERS[0];
}

export interface RoutingRequest {
  coordinates: Array<[number, number]>; // [lng, lat]
  profile?: RoutingProfile;
  alternatives?: boolean;
  steps?: boolean;
  geometry?: boolean;
  annotations?: string[];
}

export interface RoutingResponse {
  routes: Array<{
    geometry: string; // Encoded polyline or GeoJSON
    distance: number; // meters
    duration: number; // seconds
    weight?: number;
    legs?: Array<{
      distance: number;
      duration: number;
      steps?: Array<{
        distance: number;
        duration: number;
        geometry: string;
        maneuver?: {
          type: string;
          instruction: string;
          bearing_before: number;
          bearing_after: number;
        };
      }>;
      annotation?: {
        distance?: number[];
        duration?: number[];
        speed?: number[];
      };
    }>;
  }>;
  waypoints?: Array<{
    location: [number, number];
    name?: string;
  }>;
  metadata?: {
    provider: RoutingProviderId;
    profile: RoutingProfile;
    timestamp: string;
  };
}

export async function routeWithProvider(
  providerId: RoutingProviderId,
  request: RoutingRequest
): Promise<RoutingResponse> {
  const provider = getRoutingProvider(providerId);
  if (!provider) {
    throw new Error(`Unknown routing provider: ${providerId}`);
  }

  const apiKey = provider.requiresApiKey ? process.env[provider.apiKeyEnv || ''] : undefined;
  if (provider.requiresApiKey && !apiKey) {
    throw new Error(`API key required for ${provider.name} (set ${provider.apiKeyEnv})`);
  }

  const coords = request.coordinates.map(([lng, lat]) => `${lng},${lat}`).join(';');
  const profile = request.profile || provider.defaultProfile;
  const alternatives = request.alternatives ? 'true' : 'false';
  const steps = request.steps ? 'true' : 'false';
  const geometry = request.geometry ? 'true' : 'false';

  let url: string;
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    'User-Agent': 'AEGIS/1.0',
  };

  switch (providerId) {
    case 'osrm': {
      url = `${provider.baseUrl}/route/v1/${profile}/${coords}?alternatives=${alternatives}&steps=${steps}&geometries=polyline&overview=full`;
      break;
    }
    case 'valhalla': {
      const body = {
        locations: request.coordinates.map(([lng, lat]) => ({ lon: lng, lat })),
        costing: profile === 'driving' ? 'auto' : profile === 'walking' ? 'pedestrian' : 'bicycle',
        directions_options: { units: 'kilometers' },
        alternate_routes: { count: request.alternatives ? 3 : 0 },
        shape_match: 'map_snap',
      };
      url = `${provider.baseUrl}/trace_route`;
      // Valhalla uses POST
      const response = await fetch(url, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error(`Valhalla error: ${response.status}`);
      const data = await response.json();
      return normalizeValhallaResponse(data, providerId, profile);
    }
    case 'graphhopper': {
      const params = new URLSearchParams({
        point: request.coordinates.map(([lng, lat]) => `${lat},${lng}`).join('&point='),
        profile,
        points_encoded: 'true',
        instructions: steps,
        calc_points: 'true',
        elevation: 'true',
        alternative_route: request.alternatives ? 'true' : 'false',
        key: apiKey!,
      });
      url = `${provider.baseUrl}/route?${params}`;
      break;
    }
    case 'ors': {
      const body = {
        coordinates: request.coordinates,
        profile: profile === 'driving' ? 'driving-car' : profile === 'walking' ? 'foot-walking' : 'cycling-regular',
        format: 'geojson',
        geometry: true,
        instructions: steps,
        elevation: true,
        alternative_routes: { target_count: request.alternatives ? 3 : 0, weight_factor: 1.4, share_factor: 0.6 },
      };
      url = `${provider.baseUrl}/directions/${body.profile}/geojson`;
      headers['Authorization'] = apiKey!;
      const response = await fetch(url, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error(`ORS error: ${response.status}`);
      const data = await response.json();
      return normalizeORSResponse(data, providerId, profile);
    }
    case 'tomtom': {
      // Use our server-side proxy
      const locations = request.coordinates.map(([lng, lat]) => `${lat},${lng}`).join(':');
      const params = new URLSearchParams({
        endpoint: 'routing/1/calculateRoute',
        locations,
        travelMode: profile === 'truck' ? 'truck' : 'car',
        routeType: 'fastest',
        traffic: 'true',
        travelMode: profile === 'truck' ? 'truck' : 'car',
        departAt: 'now',
        computeTravelTimeFor: 'all',
        routeRepresentation: 'polyline',
        sectionType: 'traffic',
        alternatives: request.alternatives ? 'true' : 'false',
      });
      url = `${provider.baseUrl}/route?${params}`;
      break;
    }
    default:
      throw new Error(`Unsupported provider: ${providerId}`);
  }

  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    const error = await response.text().catch(() => 'Unknown error');
    throw new Error(`${provider.name} error: ${response.status} - ${error}`);
  }

  const data = await response.json();

  switch (providerId) {
    case 'osrm':
      return normalizeOSRMResponse(data, providerId, profile);
    case 'graphhopper':
      return normalizeGraphHopperResponse(data, providerId, profile);
    case 'tomtom':
      return normalizeTomTomResponse(data, providerId, profile);
    default:
      throw new Error(`No normalizer for ${providerId}`);
  }
}

function normalizeOSRMResponse(data: unknown, providerId: RoutingProviderId, profile: RoutingProfile): RoutingResponse {
  const d = data as { routes?: Array<{ geometry: string; distance: number; duration: number; legs?: unknown[] }> };
  return {
    routes: (d.routes || []).map(r => ({
      geometry: r.geometry,
      distance: r.distance,
      duration: r.duration,
      legs: r.legs?.map(leg => ({
        distance: (leg as { distance: number }).distance,
        duration: (leg as { duration: number }).duration,
        steps: [],
      })) || [],
    })),
    metadata: { provider: providerId, profile, timestamp: new Date().toISOString() },
  };
}

function normalizeGraphHopperResponse(data: unknown, providerId: RoutingProviderId, profile: RoutingProfile): RoutingResponse {
  const d = data as { paths?: Array<{ points: string; distance: number; time: number; instructions?: unknown[] }> };
  return {
    routes: (d.paths || []).map(p => ({
      geometry: p.points,
      distance: p.distance,
      duration: p.time / 1000,
      legs: p.instructions?.map(inst => ({
        distance: (inst as { distance: number }).distance || 0,
        duration: ((inst as { time: number }).time || 0) / 1000,
        geometry: '',
        maneuver: (inst as { instruction?: string; sign?: number })?.instruction ? {
          type: 'turn',
          instruction: (inst as { instruction: string }).instruction,
          bearing_before: 0,
          bearing_after: (inst as { sign: number }).sign * 90 || 0,
        } : undefined,
      })) || [],
    })),
    metadata: { provider: providerId, profile, timestamp: new Date().toISOString() },
  };
}

function normalizeTomTomResponse(data: unknown, providerId: RoutingProviderId, profile: RoutingProfile): RoutingResponse {
  const d = data as { routes?: Array<{ summary: { lengthInMeters: number; travelTimeInSeconds: number }; legs?: Array<{ points: Array<{ latitude: number; longitude: number }> }> }> };
  return {
    routes: (d.routes || []).map(r => ({
      geometry: r.legs?.[0]?.points?.map(p => [p.longitude, p.latitude]).flat() || [],
      distance: r.summary?.lengthInMeters || 0,
      duration: r.summary?.travelTimeInSeconds || 0,
      legs: r.legs?.map(leg => ({
        distance: leg.points?.reduce((sum, p, i, arr) => i > 0 ? sum + haversine(arr[i-1], p) : 0, 0) || 0,
        duration: r.summary?.travelTimeInSeconds || 0,
        steps: [],
      })) || [],
    })),
    metadata: { provider: providerId, profile, timestamp: new Date().toISOString() },
  };
}

function normalizeValhallaResponse(data: unknown, providerId: RoutingProviderId, profile: RoutingProfile): RoutingResponse {
  const d = data as { trip?: { legs?: Array<{ shape: string; summary: { length: number; time: number } }> } };
  return {
    routes: [{
      geometry: d.trip?.legs?.[0]?.shape || '',
      distance: (d.trip?.legs?.[0]?.summary?.length || 0) * 1000,
      duration: d.trip?.legs?.[0]?.summary?.time || 0,
      legs: d.trip?.legs?.map(leg => ({
        distance: (leg.summary?.length || 0) * 1000,
        duration: leg.summary?.time || 0,
        steps: [],
      })) || [],
    }],
    metadata: { provider: providerId, profile, timestamp: new Date().toISOString() },
  };
}

function normalizeORSResponse(data: unknown, providerId: RoutingProviderId, profile: RoutingProfile): RoutingResponse {
  const d = data as { routes?: Array<{ geometry: { coordinates: number[][] }; properties: { distance: number; duration: number; segments?: unknown[] } }> };
  return {
    routes: (d.routes || []).map(r => ({
      geometry: JSON.stringify(r.geometry.coordinates),
      distance: r.properties?.distance || 0,
      duration: r.properties?.duration || 0,
      legs: r.properties?.segments?.map(seg => ({
        distance: (seg as { distance: number }).distance || 0,
        duration: (seg as { duration: number }).duration || 0,
        steps: [],
      })) || [],
    })),
    metadata: { provider: providerId, profile, timestamp: new Date().toISOString() },
  };
}

function haversine(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const R = 6371000;
  const lat1 = a.latitude * Math.PI / 180;
  const lat2 = b.latitude * Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * Math.PI / 180;
  const dLon = (b.longitude - a.longitude) * Math.PI / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const a_ = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  return 2 * R * Math.atan2(Math.sqrt(a_), Math.sqrt(1 - a_));
}