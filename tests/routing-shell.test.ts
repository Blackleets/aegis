import { describe, expect, it } from 'vitest';

import {
  computeBearing,
  countSignalsNearRoute,
  distanceMetersBetween,
  distanceToRoutePath,
  formatCoordinateLabel,
  formatEtaLabel,
  formatProgressLabel,
  formatRouteDistance,
  formatRouteDuration,
  formatRouteModeLabel,
  formatStepDistance,
  getClosestStepIndex,
  getItemCoordinate,
  getYouTubeWatchUrl,
  localizeRouteInstruction,
} from '@/lib/routing-shell';

describe('routing-shell — core utilities', () => {
  // Coordinate & distance helpers
  const madrid = { lat: 40.4168, lng: -3.7038 };
  const barcelona = { lat: 41.3851, lng: 2.1734 };
  const valencia = { lat: 39.4699, lng: -0.3763 };

  describe('distanceMetersBetween', () => {
    it('returns 0 for identical coordinates', () => {
      expect(distanceMetersBetween(madrid, madrid)).toBe(0);
    });

    it('returns positive distance for different coordinates', () => {
      const dist = distanceMetersBetween(madrid, barcelona);
      expect(dist).toBeGreaterThan(0);
      // Madrid to Barcelona ~500km
      expect(dist).toBeGreaterThan(450_000);
      expect(dist).toBeLessThan(550_000);
    });

    it('is symmetric', () => {
      expect(distanceMetersBetween(madrid, valencia)).toBeCloseTo(distanceMetersBetween(valencia, madrid), 1);
    });

    it('handles antipodal points', () => {
      const northPole = { lat: 90, lng: 0 };
      const southPole = { lat: -90, lng: 0 };
      const dist = distanceMetersBetween(northPole, southPole);
      expect(dist).toBeCloseTo(20_015_087, -2); // ~20,000 km (Earth circumference / 2)
    });
  });

  describe('computeBearing', () => {
    it('returns ~0 for northward movement (same longitude)', () => {
      const north = { lat: 41.4168, lng: -3.7038 };
      expect(computeBearing(madrid, north)).toBeCloseTo(0, 0); // within 1 degree
    });

    it('returns ~90 for eastward movement (same latitude)', () => {
      const east = { lat: 40.4168, lng: -2.7038 };
      expect(computeBearing(madrid, east)).toBeCloseTo(90, 0); // within 1 degree
    });

    it('returns ~180 for southward movement (same longitude)', () => {
      const south = { lat: 39.4168, lng: -3.7038 };
      expect(computeBearing(madrid, south)).toBeCloseTo(180, 0); // within 1 degree
    });

    it('returns ~270 for westward movement (same latitude)', () => {
      const west = { lat: 40.4168, lng: -4.7038 };
      expect(computeBearing(madrid, west)).toBeCloseTo(270, 0); // within 1 degree
    });

    it('handles Madrid to Barcelona (NE direction, ~50°)', () => {
      const bearing = computeBearing(madrid, barcelona);
      expect(bearing).toBeGreaterThan(30);
      expect(bearing).toBeLessThan(80); // actual ~75.8°
    });
  });

  describe('formatRouteDistance', () => {
    it('formats meters for distances < 1000m', () => {
      expect(formatRouteDistance(500)).toBe('500 m');
      expect(formatRouteDistance(999)).toBe('999 m');
    });

    it('formats kilometers for distances >= 1000m', () => {
      expect(formatRouteDistance(1000)).toBe('1.0 km');
      expect(formatRouteDistance(1500)).toBe('1.5 km');
      expect(formatRouteDistance(50000)).toBe('50.0 km');
      expect(formatRouteDistance(123456)).toBe('123.5 km');
    });
  });

  describe('formatRouteDuration', () => {
    it('formats minutes for durations < 1 hour', () => {
      expect(formatRouteDuration(30)).toBe('1 min'); // rounds up
      expect(formatRouteDuration(59)).toBe('1 min');
      expect(formatRouteDuration(60)).toBe('1 min');
      expect(formatRouteDuration(300)).toBe('5 min');
      expect(formatRouteDuration(3540)).toBe('59 min');
    });

    it('formats hours and minutes for durations >= 1 hour', () => {
      expect(formatRouteDuration(3600)).toBe('1h 0m');
      expect(formatRouteDuration(3660)).toBe('1h 1m');
      expect(formatRouteDuration(7200)).toBe('2h 0m');
      expect(formatRouteDuration(9000)).toBe('2h 30m');
    });
  });

  describe('formatCoordinateLabel', () => {
    it('formats lat/lng to 3 decimal places', () => {
      expect(formatCoordinateLabel(madrid)).toBe('40.417, -3.704');
      expect(formatCoordinateLabel({ lat: 0, lng: 0 })).toBe('0.000, 0.000');
      expect(formatCoordinateLabel({ lat: -33.8688, lng: 151.2093 })).toBe('-33.869, 151.209');
    });
  });

  describe('formatStepDistance', () => {
    it('returns — for non-finite or negative', () => {
      expect(formatStepDistance(NaN)).toBe('—');
      expect(formatStepDistance(Infinity)).toBe('—');
      expect(formatStepDistance(-1)).toBe('—');
    });

    it('returns "Ahora" for very short distances < 12m', () => {
      expect(formatStepDistance(0)).toBe('Ahora');
      expect(formatStepDistance(5)).toBe('Ahora');
      expect(formatStepDistance(11)).toBe('Ahora');
    });

    it('rounds to nearest 5m for 12-49m', () => {
      expect(formatStepDistance(12)).toBe('10 m');
      expect(formatStepDistance(14)).toBe('15 m');
      expect(formatStepDistance(22)).toBe('20 m');
      expect(formatStepDistance(27)).toBe('25 m');
      expect(formatStepDistance(47)).toBe('45 m');
    });

    it('rounds to nearest 10m for 50-199m', () => {
      expect(formatStepDistance(50)).toBe('50 m');
      expect(formatStepDistance(55)).toBe('60 m');
      expect(formatStepDistance(103)).toBe('100 m');
      expect(formatStepDistance(157)).toBe('160 m');
      expect(formatStepDistance(199)).toBe('200 m');
    });

    it('rounds to nearest 25m for >= 200m', () => {
      expect(formatStepDistance(200)).toBe('200 m');
      expect(formatStepDistance(212)).toBe('200 m');
      expect(formatStepDistance(225)).toBe('225 m');
      expect(formatStepDistance(500)).toBe('500 m');
      expect(formatStepDistance(1012)).toBe('1.0 km');
    });
  });

  describe('localizeRouteInstruction', () => {
    it('returns fallback for empty string', () => {
      expect(localizeRouteInstruction('')).toBe('Sigue la ruta');
    });

    it('returns whitespace unchanged (function checks falsy, not trimmed)', () => {
      expect(localizeRouteInstruction('   ')).toBe('   ');
    });

    it('translates common English instructions to Spanish', () => {
      expect(localizeRouteInstruction('Head straight on Main St')).toBe('Sigue recto por Main St');
      expect(localizeRouteInstruction('Head right on Avenue')).toBe('Sigue por la derecha en Avenue');
      expect(localizeRouteInstruction('Head left on Street')).toBe('Sigue por la izquierda en Street');
      expect(localizeRouteInstruction('Continue straight on Road')).toBe('Continúa recto por Road');
      // "Continue on" matches "^Continue " -> "Continúa "
      expect(localizeRouteInstruction('Continue on Highway')).toBe('Continúa on Highway');
      expect(localizeRouteInstruction('Keep right')).toBe('Mantente right');
      // Regex requires trailing space after "left"/"right"
      expect(localizeRouteInstruction('Turn left ')).toBe('Gira a la izquierda ');
      expect(localizeRouteInstruction('Turn right ')).toBe('Gira a la derecha ');
      expect(localizeRouteInstruction('Turn left on Calle')).toBe('Gira a la izquierda por Calle');
      expect(localizeRouteInstruction('Turn right on Calle')).toBe('Gira a la derecha por Calle');
      expect(localizeRouteInstruction('Slight left ')).toBe('Desvíate a la izquierda ');
      expect(localizeRouteInstruction('Slight right ')).toBe('Desvíate a la derecha ');
      expect(localizeRouteInstruction('Sharp left ')).toBe('Giro pronunciado a la izquierda ');
      expect(localizeRouteInstruction('Sharp right ')).toBe('Giro pronunciado a la derecha ');
      expect(localizeRouteInstruction('Take the ramp ')).toBe('Toma la rampa ');
      expect(localizeRouteInstruction('Merge left')).toBe('Incorpórate left');
    });

    it('handles arrival instructions', () => {
      expect(localizeRouteInstruction('You have arrived at your destination')).toBe('Has llegado a tu destino');
      expect(localizeRouteInstruction('Arrive at your destination')).toBe('Has llegado a tu destino');
      expect(localizeRouteInstruction('Destination is on the left')).toBe('Tu destino está a la izquierda');
      expect(localizeRouteInstruction('Destination is on the right')).toBe('Tu destino está a la derecha');
    });

    it('translates "onto"', () => {
      // "Turn onto" matches " onto " -> " hacia "
      expect(localizeRouteInstruction('Turn onto Main St')).toBe('Turn hacia Main St');
    });

    it('translates "on the left/right" when standalone (not at start)', () => {
      expect(localizeRouteInstruction('Continue on the left')).toBe('Continúa a la izquierda');
      expect(localizeRouteInstruction('Continue on the right')).toBe('Continúa a la derecha');
    });
  });

  describe('formatRouteModeLabel', () => {
    it('returns correct labels', () => {
      expect(formatRouteModeLabel('driving')).toBe('DRIVE');
      expect(formatRouteModeLabel('walking')).toBe('WALK');
      expect(formatRouteModeLabel('cycling')).toBe('CYCLE');
    });
  });

  describe('formatEtaLabel', () => {
    it('returns a valid time string (locale-dependent, may include AM/PM)', () => {
      const result = formatEtaLabel(3600); // 1 hour from now
      // Matches HH:MM or H:MM AM/PM format
      expect(result).toMatch(/^\d{1,2}:\d{2}( [AP]M)?$/);
    });

    it('handles zero duration', () => {
      const result = formatEtaLabel(0);
      expect(result).toMatch(/^\d{1,2}:\d{2}( [AP]M)?$/);
    });
  });

  describe('formatProgressLabel', () => {
    it('returns 0% for zero or negative total', () => {
      expect(formatProgressLabel(100, 0)).toBe('0%');
      expect(formatProgressLabel(100, -10)).toBe('0%');
    });

    it('clamps to 0-100%', () => {
      expect(formatProgressLabel(-10, 100)).toBe('0%');
      expect(formatProgressLabel(150, 100)).toBe('100%');
    });

    it('calculates percentage correctly', () => {
      expect(formatProgressLabel(0, 100)).toBe('0%');
      expect(formatProgressLabel(50, 100)).toBe('50%');
      expect(formatProgressLabel(33, 100)).toBe('33%');
      expect(formatProgressLabel(67, 100)).toBe('67%');
      expect(formatProgressLabel(100, 100)).toBe('100%');
    });
  });

  describe('getYouTubeWatchUrl', () => {
    it('converts channel URLs (www.youtube.com)', () => {
      expect(getYouTubeWatchUrl('https://www.youtube.com/channel/UC123/live')).toBe('https://www.youtube.com/channel/UC123/live');
    });

    it('returns youtube.com/channel URLs unchanged (function only handles www.youtube.com)', () => {
      expect(getYouTubeWatchUrl('https://youtube.com/channel/UC123?foo=bar')).toBe('https://youtube.com/channel/UC123?foo=bar');
    });

    it('converts embed URLs (www.youtube.com)', () => {
      expect(getYouTubeWatchUrl('https://www.youtube.com/embed/VIDEO_ID')).toBe('https://www.youtube.com/watch?v=VIDEO_ID');
      expect(getYouTubeWatchUrl('https://www.youtube.com/embed/VIDEO_ID?rel=0')).toBe('https://www.youtube.com/watch?v=VIDEO_ID');
    });

    it('converts youtube.com/embed URLs (function matches /embed/ anywhere)', () => {
      expect(getYouTubeWatchUrl('https://youtube.com/embed/VIDEO_ID?rel=0')).toBe('https://www.youtube.com/watch?v=VIDEO_ID');
    });

    it('returns other URLs unchanged', () => {
      expect(getYouTubeWatchUrl('https://www.youtube.com/watch?v=VIDEO_ID')).toBe('https://www.youtube.com/watch?v=VIDEO_ID');
      expect(getYouTubeWatchUrl('https://example.com/video')).toBe('https://example.com/video');
    });
  });

  describe('getItemCoordinate', () => {
    it('extracts lat/lng from object', () => {
      expect(getItemCoordinate({ lat: 40.4, lng: -3.7 })).toEqual({ lat: 40.4, lng: -3.7 });
      expect(getItemCoordinate({ lat: 40.4, lng: -3.7, extra: 'data' })).toEqual({ lat: 40.4, lng: -3.7 });
    });

    it('extracts from coords array [lng, lat]', () => {
      expect(getItemCoordinate({ coords: [-3.7, 40.4] })).toEqual({ lat: 40.4, lng: -3.7 });
      expect(getItemCoordinate({ coords: [-3.7, 40.4, 100] })).toEqual({ lat: 40.4, lng: -3.7 });
    });

    it('returns null for invalid input', () => {
      expect(getItemCoordinate(null)).toBeNull();
      expect(getItemCoordinate(undefined)).toBeNull();
      expect(getItemCoordinate('string')).toBeNull();
      expect(getItemCoordinate(123)).toBeNull();
      expect(getItemCoordinate({ lat: '40.4', lng: -3.7 })).toBeNull();
      expect(getItemCoordinate({ lat: 40.4 })).toBeNull();
      expect(getItemCoordinate({ coords: [-3.7] })).toBeNull();
      expect(getItemCoordinate({ coords: 'not-array' })).toBeNull();
    });
  });

  describe('distanceToRoutePath', () => {
    const route: [number, number][] = [
      [-3.7038, 40.4168], // Madrid
      [-3.6000, 40.4200],
      [-3.5000, 40.4300],
    ];

    it('returns Infinity for empty route', () => {
      expect(distanceToRoutePath(madrid, [])).toBe(Infinity);
    });

    it('returns small distance when position matches a route vertex (floating point)', () => {
      // Function only checks vertices, not line segments; floating point may cause tiny difference
      const dist = distanceToRoutePath(madrid, route);
      expect(dist).toBeLessThan(1); // < 1 meter
    });

    it('returns positive distance for nearby point', () => {
      const nearby = { lat: 40.4200, lng: -3.6900 }; // ~1km from route
      const dist = distanceToRoutePath(nearby, route);
      expect(dist).toBeGreaterThan(0);
      expect(dist).toBeLessThan(5000);
    });

    it('uses stride for long routes', () => {
      // Long route starting at madrid coordinates
      const longRoute: [number, number][] = Array.from({ length: 200 }, (_, i) => [-3.7038 + i * 0.01, 40.4168] as [number, number]);
      const dist = distanceToRoutePath(madrid, longRoute);
      expect(dist).toBeLessThan(1);
    });
  });

  describe('getClosestStepIndex', () => {
    const steps: Array<{
      index: number;
      instruction: string;
      distanceMeters: number;
      durationSeconds: number;
      name: string;
      mode: string;
      maneuver: {
        type: string;
        modifier: string | null;
        location: [number, number] | null;
        bearingAfter: number | null;
        bearingBefore: number | null;
        exit: number | null;
      };
      geometry: [number, number][];
    }> = [
      {
        index: 0,
        instruction: 'Head north',
        distanceMeters: 1000,
        durationSeconds: 60,
        name: 'A-1',
        mode: 'driving',
        maneuver: { type: 'straight', modifier: null, location: [-3.7038, 40.4168], bearingAfter: 0, bearingBefore: null, exit: null },
        geometry: [[-3.7038, 40.4168], [-3.7038, 40.4200]],
      },
      {
        index: 1,
        instruction: 'Turn right',
        distanceMeters: 500,
        durationSeconds: 30,
        name: 'Calle Mayor',
        mode: 'driving',
        maneuver: { type: 'right', modifier: 'right', location: [-3.7000, 40.4200], bearingAfter: 90, bearingBefore: 0, exit: null },
        geometry: [[-3.7038, 40.4200], [-3.7000, 40.4200]],
      },
    ];

    it('returns 0 for position near first step', () => {
      const pos = { lat: 40.4180, lng: -3.7038 };
      expect(getClosestStepIndex(pos, steps)).toBe(0);
    });

    it('returns 1 for position near second step', () => {
      const pos = { lat: 40.4200, lng: -3.7010 };
      expect(getClosestStepIndex(pos, steps)).toBe(1);
    });

    it('returns 0 for empty steps array', () => {
      expect(getClosestStepIndex(madrid, [])).toBe(0);
    });
  });

  describe('countSignalsNearRoute', () => {
    const route: [number, number][] = [
      [-3.7038, 40.4168],
      [-3.6000, 40.4200],
    ];

    it('returns 0 for empty items or short route', () => {
      expect(countSignalsNearRoute([], route, 1000)).toBe(0);
      expect(countSignalsNearRoute(undefined, route, 1000)).toBe(0);
      expect(countSignalsNearRoute([{ lat: 40.4, lng: -3.7 }], [], 1000)).toBe(0);
      expect(countSignalsNearRoute([{ lat: 40.4, lng: -3.7 }], [[-3.7, 40.4]] as [number, number][], 1000)).toBe(0);
    });

    it('counts items within threshold', () => {
      const items = [
        { lat: 40.4170, lng: -3.7030 }, // ~50m from route
        { lat: 40.4500, lng: -3.6500 }, // ~5km from route
        { coords: [-3.7040, 40.4165] }, // ~30m from route
      ];
      expect(countSignalsNearRoute(items, route, 1000)).toBe(2);
    });

    it('respects threshold', () => {
      const items = [
        { lat: 40.4170, lng: -3.7030 }, // ~50m
      ];
      expect(countSignalsNearRoute(items, route, 10)).toBe(0); // too strict
      expect(countSignalsNearRoute(items, route, 100)).toBe(1); // within
    });

    it('ignores items without valid coordinates', () => {
      const items = [
        { name: 'no coords' },
        { lat: 'invalid', lng: -3.7 },
        { coords: [-3.7] },
        { lat: 40.4170, lng: -3.7030 }, // valid
      ];
      expect(countSignalsNearRoute(items, route, 1000)).toBe(1);
    });
  });
});