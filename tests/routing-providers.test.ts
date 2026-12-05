import { describe, expect, it } from 'vitest';

import {
  getRoutingProvider,
  haversine,
  normalizeOSRMResponse,
  normalizeGraphHopperResponse,
  normalizeTomTomResponse,
  normalizeValhallaResponse,
  normalizeORSResponse,
  type RoutingProviderId,
} from '@/lib/routing-providers';

describe('routing-providers — core utilities', () => {
  describe('getRoutingProvider', () => {
    it('returns provider for valid OSRM id', () => {
      const provider = getRoutingProvider('osrm');
      expect(provider).toBeDefined();
      expect(provider?.id).toBe('osrm');
      expect(provider?.name).toBe('OSRM');
      expect(provider?.requiresApiKey).toBe(false);
    });

    it('returns provider for valid Valhalla id', () => {
      const provider = getRoutingProvider('valhalla');
      expect(provider).toBeDefined();
      expect(provider?.id).toBe('valhalla');
      expect(provider?.supportsProfiles).toContain('hiking');
    });

    it('returns provider for valid GraphHopper id', () => {
      const provider = getRoutingProvider('graphhopper');
      expect(provider).toBeDefined();
      expect(provider?.id).toBe('graphhopper');
      expect(provider?.requiresApiKey).toBe(true);
      expect(provider?.apiKeyEnv).toBe('GRAPHHOPPER_API_KEY');
    });

    it('returns provider for valid ORS id', () => {
      const provider = getRoutingProvider('ors');
      expect(provider).toBeDefined();
      expect(provider?.id).toBe('ors');
      expect(provider?.requiresApiKey).toBe(true);
      expect(provider?.supportsProfiles).toContain('wheelchair');
    });

    it('returns provider for valid TomTom id', () => {
      const provider = getRoutingProvider('tomtom');
      expect(provider).toBeDefined();
      expect(provider?.id).toBe('tomtom');
      expect(provider?.requiresApiKey).toBe(true);
      expect(provider?.supportsProfiles).toContain('truck');
    });

    it('returns undefined for unknown provider', () => {
      const provider = getRoutingProvider('unknown' as RoutingProviderId);
      expect(provider).toBeUndefined();
    });
  });

  describe('haversine', () => {
    it('returns 0 for identical coordinates', () => {
      const a = { latitude: 40.4168, longitude: -3.7038 };
      expect(haversine(a, a)).toBe(0);
    });

    it('returns positive distance for different coordinates', () => {
      const madrid = { latitude: 40.4168, longitude: -3.7038 };
      const barcelona = { latitude: 41.3851, longitude: 2.1734 };
      const dist = haversine(madrid, barcelona);
      expect(dist).toBeGreaterThan(0);
      // Madrid to Barcelona ~500km
      expect(dist).toBeGreaterThan(450_000);
      expect(dist).toBeLessThan(550_000);
    });

    it('is symmetric', () => {
      const madrid = { latitude: 40.4168, longitude: -3.7038 };
      const valencia = { latitude: 39.4699, longitude: -0.3763 };
      expect(haversine(madrid, valencia)).toBeCloseTo(haversine(valencia, madrid), 1);
    });

    it('handles antipodal points', () => {
      const northPole = { latitude: 90, longitude: 0 };
      const southPole = { latitude: -90, longitude: 0 };
      const dist = haversine(northPole, southPole);
      expect(dist).toBeCloseTo(20_015_087, -2); // ~20,000 km (Earth circumference / 2)
    });
  });

  describe('normalizeOSRMResponse', () => {
    it('returns empty routes for empty response', () => {
      const result = normalizeOSRMResponse({}, 'osrm', 'driving');
      expect(result.routes).toEqual([]);
      expect(result.metadata.provider).toBe('osrm');
      expect(result.metadata.profile).toBe('driving');
      expect(result.metadata.timestamp).toBeDefined();
    });

    it('normalizes single route', () => {
      const mockResponse = {
        routes: [
          {
            geometry: 'polyline_string',
            distance: 10000,
            duration: 600,
            legs: [],
          },
        ],
      };
      const result = normalizeOSRMResponse(mockResponse, 'osrm', 'driving');
      expect(result.routes).toHaveLength(1);
      expect(result.routes[0].geometry).toBe('polyline_string');
      expect(result.routes[0].distance).toBe(10000);
      expect(result.routes[0].duration).toBe(600);
    });

    it('normalizes multiple routes', () => {
      const mockResponse = {
        routes: [
          { geometry: 'g1', distance: 1000, duration: 100, legs: [] },
          { geometry: 'g2', distance: 2000, duration: 200, legs: [] },
        ],
      };
      const result = normalizeOSRMResponse(mockResponse, 'osrm', 'walking');
      expect(result.routes).toHaveLength(2);
      expect(result.routes[0].distance).toBe(1000);
      expect(result.routes[1].distance).toBe(2000);
    });
  });

  describe('normalizeGraphHopperResponse', () => {
    it('returns empty routes for empty response', () => {
      const result = normalizeGraphHopperResponse({}, 'graphhopper', 'driving');
      expect(result.routes).toEqual([]);
    });

    it('normalizes single path', () => {
      const mockResponse = {
        paths: [
          {
            points: 'encoded_polyline',
            distance: 5000,
            time: 300000, // milliseconds
            instructions: [
              { distance: 100, time: 5000, instruction: 'Turn left', sign: -1 },
            ],
          },
        ],
      };
      const result = normalizeGraphHopperResponse(mockResponse, 'graphhopper', 'cycling');
      expect(result.routes).toHaveLength(1);
      expect(result.routes[0].geometry).toBe('encoded_polyline');
      expect(result.routes[0].distance).toBe(5000);
      expect(result.routes[0].duration).toBe(300); // seconds
      expect(result.routes[0].legs).toHaveLength(1);
      expect(result.routes[0].legs[0].maneuver).toBeDefined();
    });
  });

  describe('normalizeTomTomResponse', () => {
    it('returns empty routes for empty response', () => {
      const result = normalizeTomTomResponse({}, 'tomtom', 'driving');
      expect(result.routes).toEqual([]);
    });

    it('normalizes route with legs', () => {
      const mockResponse = {
        routes: [
          {
            summary: { lengthInMeters: 15000, travelTimeInSeconds: 900 },
            legs: [
              { points: [{ latitude: 40.4, longitude: -3.7 }, { latitude: 40.5, longitude: -3.6 }] },
            ],
          },
        ],
      };
      const result = normalizeTomTomResponse(mockResponse, 'tomtom', 'truck');
      expect(result.routes).toHaveLength(1);
      expect(result.routes[0].distance).toBe(15000);
      expect(result.routes[0].duration).toBe(900);
    });
  });

  describe('normalizeValhallaResponse', () => {
    it('returns empty routes for empty response', () => {
      const result = normalizeValhallaResponse({}, 'valhalla', 'driving');
      expect(result.routes).toHaveLength(1);
      expect(result.routes[0].geometry).toBe('');
      expect(result.routes[0].distance).toBe(0);
      expect(result.routes[0].duration).toBe(0);
    });

    it('normalizes trip with legs', () => {
      const mockResponse = {
        trip: {
          legs: [
            { shape: 'valhalla_shape', summary: { length: 10, time: 600 } }, // km, seconds
          ],
        },
      };
      const result = normalizeValhallaResponse(mockResponse, 'valhalla', 'hiking');
      expect(result.routes).toHaveLength(1);
      expect(result.routes[0].geometry).toBe('valhalla_shape');
      expect(result.routes[0].distance).toBe(10_000); // converted to meters
      expect(result.routes[0].duration).toBe(600);
    });
  });

  describe('normalizeORSResponse', () => {
    it('returns empty routes for empty response', () => {
      const result = normalizeORSResponse({}, 'ors', 'driving');
      expect(result.routes).toEqual([]);
    });

    it('normalizes route with segments', () => {
      const mockResponse = {
        routes: [
          {
            geometry: { coordinates: [[-3.7, 40.4], [-3.6, 40.5]] },
            properties: { distance: 20000, duration: 1200, segments: [{ distance: 10000, duration: 600 }] },
          },
        ],
      };
      const result = normalizeORSResponse(mockResponse, 'ors', 'cycling');
      expect(result.routes).toHaveLength(1);
      expect(result.routes[0].distance).toBe(20000);
      expect(result.routes[0].duration).toBe(1200);
      expect(result.routes[0].legs).toHaveLength(1);
    });
  });
});