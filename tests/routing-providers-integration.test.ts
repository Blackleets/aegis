import { describe, expect, it, vi } from 'vitest';

import { routeWithProvider, normalizeOSRMResponse } from '@/lib/routing-providers';

describe('routing-providers — routeWithProvider integration', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe('routeWithProvider — OSRM', () => {
    it('builds correct URL and normalizes response', async () => {
      const mockResponse = {
        routes: [
          {
            geometry: 'test_polyline',
            distance: 10000,
            duration: 600,
            legs: [],
          },
        ],
      };

      (global.fetch as vi.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await routeWithProvider('osrm', {
        coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        profile: 'driving',
        alternatives: true,
        steps: true,
      });

      expect(global.fetch).toHaveBeenCalledTimes(1);
      const callUrl = (global.fetch as vi.Mock).mock.calls[0][0];
      expect(callUrl).toContain('router.project-osrm.org');
      expect(callUrl).toContain('/driving/'); // profile in path
      expect(callUrl).toContain('alternatives=true');
      expect(callUrl).toContain('steps=true');
      expect(callUrl).toContain('geometries=polyline');

      expect(result.routes).toHaveLength(1);
      expect(result.routes[0].geometry).toBe('test_polyline');
      expect(result.routes[0].distance).toBe(10000);
      expect(result.routes[0].duration).toBe(600);
      expect(result.metadata.provider).toBe('osrm');
      expect(result.metadata.profile).toBe('driving');
    });

    it('throws on HTTP error', async () => {
      (global.fetch as vi.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        text: async () => 'Internal Server Error',
      });

      await expect(
        routeWithProvider('osrm', {
          coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        })
      ).rejects.toThrow('OSRM error: 500');
    });

    it('throws on network error', async () => {
      (global.fetch as vi.Mock).mockRejectedValue(new Error('Network error'));

      await expect(
        routeWithProvider('osrm', {
          coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        })
      ).rejects.toThrow('Network error');
    });
  });

  describe('routeWithProvider — Valhalla', () => {
    it('uses POST and correct body', async () => {
      const mockResponse = {
        trip: {
          legs: [
            { shape: 'valhalla_shape', summary: { length: 10, time: 600 } },
          ],
        },
      };

      (global.fetch as vi.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await routeWithProvider('valhalla', {
        coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        profile: 'walking',
      });

      expect(global.fetch).toHaveBeenCalledTimes(1);
      const call = (global.fetch as vi.Mock).mock.calls[0];
      expect(call[1]?.method).toBe('POST');
      expect(call[1]?.headers?.['Content-Type']).toBe('application/json');
      const body = JSON.parse(call[1]?.body as string);
      expect(body.locations).toHaveLength(2);
      expect(body.costing).toBe('pedestrian');
      expect(body.directions_options.units).toBe('kilometers');

      expect(result.routes).toHaveLength(1);
      expect(result.routes[0].geometry).toBe('valhalla_shape');
      expect(result.routes[0].distance).toBe(10000);
    });

    it('maps driving to auto costing', async () => {
      (global.fetch as vi.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ trip: { legs: [{ shape: '', summary: { length: 0, time: 0 } }] } }),
      });

      await routeWithProvider('valhalla', {
        coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        profile: 'driving',
      });

      const body = JSON.parse((global.fetch as vi.Mock).mock.calls[0][1]?.body as string);
      expect(body.costing).toBe('auto');
    });

    it('maps cycling to bicycle costing', async () => {
      (global.fetch as vi.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ trip: { legs: [{ shape: '', summary: { length: 0, time: 0 } }] } }),
      });

      await routeWithProvider('valhalla', {
        coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        profile: 'cycling',
      });

      const body = JSON.parse((global.fetch as vi.Mock).mock.calls[0][1]?.body as string);
      expect(body.costing).toBe('bicycle');
    });
  });

  describe('routeWithProvider — GraphHopper', () => {
    it('requires API key', async () => {
      const originalEnv = process.env.GRAPHHOPPER_API_KEY;
      delete process.env.GRAPHHOPPER_API_KEY;

      await expect(
        routeWithProvider('graphhopper', {
          coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        })
      ).rejects.toThrow('API key required for GraphHopper');

      if (originalEnv) process.env.GRAPHHOPPER_API_KEY = originalEnv;
    });

    it('builds correct URL with API key', async () => {
      process.env.GRAPHHOPPER_API_KEY = 'test-key';

      (global.fetch as vi.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          paths: [
            { points: 'gh_polyline', distance: 5000, time: 300000, instructions: [] },
          ],
        }),
      });

      const result = await routeWithProvider('graphhopper', {
        coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        profile: 'cycling',
      });

      const callUrl = (global.fetch as vi.Mock).mock.calls[0][0];
      expect(callUrl).toContain('graphhopper.com/api/1/route');
      expect(callUrl).toContain('key=test-key');
      expect(callUrl).toContain('profile=cycling');
      expect(callUrl).toContain('points_encoded=true');

      expect(result.routes[0].geometry).toBe('gh_polyline');
      expect(result.routes[0].distance).toBe(5000);
    });
  });

  describe('routeWithProvider — ORS', () => {
    it('requires API key', async () => {
      const originalEnv = process.env.ORS_API_KEY;
      delete process.env.ORS_API_KEY;

      await expect(
        routeWithProvider('ors', {
          coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        })
      ).rejects.toThrow('API key required for OpenRouteService');

      if (originalEnv) process.env.ORS_API_KEY = originalEnv;
    });

    it('uses POST with Authorization header', async () => {
      process.env.ORS_API_KEY = 'ors-test-key';

      (global.fetch as vi.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          routes: [
            {
              geometry: { coordinates: [[-3.7, 40.4], [-3.6, 40.5]] },
              properties: { distance: 20000, duration: 1200, segments: [] },
            },
          ],
        }),
      });

      const result = await routeWithProvider('ors', {
        coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        profile: 'driving',
      });

      const call = (global.fetch as vi.Mock).mock.calls[0];
      expect(call[1]?.method).toBe('POST');
      expect(call[1]?.headers?.Authorization).toBe('ors-test-key');
      expect(call[1]?.headers?.['Content-Type']).toBe('application/json');

      expect(result.routes[0].distance).toBe(20000);
    });

    it('maps profiles correctly', async () => {
      process.env.ORS_API_KEY = 'test';

      (global.fetch as vi.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          routes: [{ geometry: { coordinates: [] }, properties: { distance: 0, duration: 0, segments: [] } }],
        }),
      });

      await routeWithProvider('ors', {
        coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        profile: 'walking',
      });

      const body = JSON.parse((global.fetch as vi.Mock).mock.calls[0][1]?.body as string);
      expect(body.profile).toBe('foot-walking');

      await routeWithProvider('ors', {
        coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        profile: 'cycling',
      });

      const body2 = JSON.parse((global.fetch as vi.Mock).mock.calls[1][1]?.body as string);
      expect(body2.profile).toBe('cycling-regular');
    });
  });

  describe('routeWithProvider — TomTom', () => {
    it('uses proxy endpoint and correct params', async () => {
      process.env.TOMTOM_API_KEY = 'tomtom-test-key';

      (global.fetch as vi.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          routes: [
            {
              summary: { lengthInMeters: 15000, travelTimeInSeconds: 900 },
              legs: [{ points: [{ latitude: 40.4, longitude: -3.7 }, { latitude: 40.5, longitude: -3.6 }] }],
            },
          ],
        }),
      });

      const result = await routeWithProvider('tomtom', {
        coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        profile: 'driving',
      });

      const callUrl = (global.fetch as vi.Mock).mock.calls[0][0];
      expect(callUrl).toContain('/api/tomtom/route');
      expect(callUrl).toContain('endpoint=routing%2F1%2FcalculateRoute');
      expect(callUrl).toContain('travelMode=car');
      expect(callUrl).toContain('traffic=true');

      expect(result.routes[0].distance).toBe(15000);
      expect(result.routes[0].duration).toBe(900);
    });

    it('uses truck mode for truck profile', async () => {
      process.env.TOMTOM_API_KEY = 'test';

      (global.fetch as vi.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          routes: [
            { summary: { lengthInMeters: 0, travelTimeInSeconds: 0 }, legs: [{ points: [] }] },
          ],
        }),
      });

      await routeWithProvider('tomtom', {
        coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        profile: 'truck',
      });

      const callUrl = (global.fetch as vi.Mock).mock.calls[0][0];
      expect(callUrl).toContain('travelMode=truck');
    });
  });

  describe('routeWithProvider — unknown provider', () => {
    it('throws for unsupported provider', async () => {
      await expect(
        routeWithProvider('unknown' as never, {
          coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
        })
      ).rejects.toThrow('Unknown routing provider: unknown');
    });
  });

  describe('normalizeOSRMResponse edge cases', () => {
    it('handles missing legs gracefully', () => {
      const result = normalizeOSRMResponse(
        { routes: [{ geometry: 'g1', distance: 1000, duration: 100 }] },
        'osrm',
        'driving'
      );
      expect(result.routes[0].legs).toEqual([]);
    });

    it('handles legs with steps', () => {
      const result = normalizeOSRMResponse(
        {
          routes: [
            {
              geometry: 'g1',
              distance: 1000,
              duration: 100,
              legs: [{ distance: 500, duration: 50, steps: [{ distance: 100, duration: 10 }] }],
            },
          ],
        },
        'osrm',
        'driving'
      );
      expect(result.routes[0].legs).toHaveLength(1);
    });
  });
});
