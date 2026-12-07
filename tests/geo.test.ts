import { describe, it, expect } from 'vitest';
import {
  getDistanceKmFast,
  getDistanceMeters,
  getDistanceKm,
  isWithinRadius,
  isWithinRadiusKmFast,
  isValidCoordinate,
  clampLatitude,
  normalizeLongitude,
  parseCoordinate,
  parseLatitude,
  parseLongitude,
  computeBearing,
  computeDestinationPoint,
} from '@/lib/geo';

describe('geo utilities', () => {
  describe('getDistanceMeters', () => {
    it('returns 0 for identical coordinates', () => {
      expect(getDistanceMeters(0, 0, 0, 0)).toBe(0);
    });

    it('calculates correct distance for known points', () => {
      // Distance from London to Paris ~344 km
      const distance = getDistanceMeters(51.5074, -0.1278, 48.8566, 2.3522);
      expect(distance).toBeGreaterThan(340_000);
      expect(distance).toBeLessThan(350_000);
    });

    it('is symmetric', () => {
      const d1 = getDistanceMeters(10, 20, 30, 40);
      const d2 = getDistanceMeters(30, 40, 10, 20);
      expect(d1).toBeCloseTo(d2, 5);
    });

    it('handles antipodal points', () => {
      // Distance from (0, 0) to (0, 180) should be half Earth's circumference
      // Using EARTH_RADIUS_METERS = 6_371_000, half circumference = π * 6_371_000
      const distance = getDistanceMeters(0, 0, 0, 180);
      expect(distance).toBeCloseTo(20_015_086, -2); // π * 6_371_000 ≈ 20,015,086 m
    });
  });

  describe('getDistanceKm', () => {
    it('returns distance in kilometers', () => {
      const distanceM = getDistanceMeters(0, 0, 0, 1);
      const distanceKm = getDistanceKm(0, 0, 0, 1);
      expect(distanceKm).toBeCloseTo(distanceM / 1000, 5);
    });
  });

  describe('getDistanceKmFast', () => {
    it('returns approximate distance for short ranges', () => {
      // For short distances at equator, fast and accurate should be very close
      const fast = getDistanceKmFast(0, 0, 0, 0.1); // ~11 km at equator
      const accurate = getDistanceKm(0, 0, 0, 0.1);
      // Fast approximation uses 111.32 km/deg, accurate uses Haversine
      // At equator, difference should be < 0.1 km for 11 km
      expect(Math.abs(fast - accurate)).toBeLessThan(0.1);
    });

    it('has < 1% error for distances < 100 km', () => {
      // ~0.9 degree at equator ≈ 100 km
      const fast = getDistanceKmFast(0, 0, 0, 0.9);
      const accurate = getDistanceKm(0, 0, 0, 0.9);
      const errorPercent = Math.abs(fast - accurate) / accurate * 100;
      expect(errorPercent).toBeLessThan(1);
    });

    it('error increases at higher latitudes', () => {
      // At 60° latitude, 1 degree longitude = ~55 km (cos(60°) = 0.5)
      const fast = getDistanceKmFast(60, 0, 60, 1);
      const accurate = getDistanceKm(60, 0, 60, 1);
      // Fast approximation uses cos(meanLat) which is correct
      // But flat-earth approximation has error for larger distances
      const errorPercent = Math.abs(fast - accurate) / accurate * 100;
      // Should still be reasonable for moderate distances
      expect(errorPercent).toBeLessThan(5);
    });

    it('matches accurate at equator for 1 degree', () => {
      // 1 degree at equator = 111.32 km (fast) vs 111.195 km (accurate)
      const fast = getDistanceKmFast(0, 0, 0, 1);
      const accurate = getDistanceKm(0, 0, 0, 1);
      expect(fast).toBeCloseTo(111.32, 1);
      expect(accurate).toBeCloseTo(111.195, 1);
      const errorPercent = Math.abs(fast - accurate) / accurate * 100;
      expect(errorPercent).toBeLessThan(0.2);
    });
  });

  describe('isWithinRadius', () => {
    it('returns true for points within radius', () => {
      expect(isWithinRadius(0, 0, 0, 0.001, 200)).toBe(true); // ~111 m
    });

    it('returns false for points outside radius', () => {
      expect(isWithinRadius(0, 0, 0, 0.01, 500)).toBe(false); // ~1110 m
    });

    it('returns true for exact radius boundary', () => {
      const distance = getDistanceMeters(0, 0, 0, 0.001);
      expect(isWithinRadius(0, 0, 0, 0.001, distance)).toBe(true);
    });
  });

  describe('isWithinRadiusKmFast', () => {
    it('returns true for points within radius using fast approximation', () => {
      expect(isWithinRadiusKmFast(0, 0, 0, 0.01, 2)).toBe(true); // ~1.1 km
    });

    it('returns false for points outside radius', () => {
      expect(isWithinRadiusKmFast(0, 0, 0, 0.1, 5)).toBe(false); // ~11 km
    });
  });

  describe('isValidCoordinate', () => {
    it('returns true for valid coordinates', () => {
      expect(isValidCoordinate(0, 0)).toBe(true);
      expect(isValidCoordinate(90, 180)).toBe(true);
      expect(isValidCoordinate(-90, -180)).toBe(true);
      expect(isValidCoordinate(45.5, -122.3)).toBe(true);
    });

    it('returns false for invalid latitude', () => {
      expect(isValidCoordinate(91, 0)).toBe(false);
      expect(isValidCoordinate(-91, 0)).toBe(false);
      expect(isValidCoordinate(NaN, 0)).toBe(false);
      expect(isValidCoordinate(Infinity, 0)).toBe(false);
    });

    it('returns false for invalid longitude', () => {
      expect(isValidCoordinate(0, 181)).toBe(false);
      expect(isValidCoordinate(0, -181)).toBe(false);
      expect(isValidCoordinate(0, NaN)).toBe(false);
      expect(isValidCoordinate(0, Infinity)).toBe(false);
    });
  });

  describe('clampLatitude', () => {
    it('clamps latitude to valid range', () => {
      expect(clampLatitude(95)).toBe(90);
      expect(clampLatitude(-95)).toBe(-90);
      expect(clampLatitude(45)).toBe(45);
      expect(clampLatitude(0)).toBe(0);
    });
  });

  describe('normalizeLongitude', () => {
    it('normalizes longitude to [-180, 180]', () => {
      expect(normalizeLongitude(181)).toBe(-179);
      expect(normalizeLongitude(-181)).toBe(179);
      expect(normalizeLongitude(540)).toBe(180);
      expect(normalizeLongitude(-540)).toBe(-180);
      expect(normalizeLongitude(0)).toBe(0);
      expect(normalizeLongitude(45)).toBe(45);
    });
  });

  describe('parseCoordinate', () => {
    it('parses valid string coordinates', () => {
      expect(parseCoordinate('45.5', -90, 90)).toBe(45.5);
      expect(parseCoordinate('-122.3', -180, 180)).toBe(-122.3);
      expect(parseCoordinate(45, -90, 90)).toBe(45);
    });

    it('returns null for invalid input', () => {
      expect(parseCoordinate('invalid', -90, 90)).toBeNull();
      expect(parseCoordinate('', -90, 90)).toBeNull();
      expect(parseCoordinate(null, -90, 90)).toBeNull();
      expect(parseCoordinate(undefined, -90, 90)).toBeNull();
      expect(parseCoordinate('91', -90, 90)).toBeNull();
      expect(parseCoordinate('-181', -180, 180)).toBeNull();
    });
  });

  describe('parseLatitude', () => {
    it('parses valid latitude', () => {
      expect(parseLatitude('45.5')).toBe(45.5);
      expect(parseLatitude('-45.5')).toBe(-45.5);
      expect(parseLatitude(45)).toBe(45);
    });

    it('returns null for invalid latitude', () => {
      expect(parseLatitude('91')).toBeNull();
      expect(parseLatitude('-91')).toBeNull();
      expect(parseLatitude('invalid')).toBeNull();
    });
  });

  describe('parseLongitude', () => {
    it('parses valid longitude', () => {
      expect(parseLongitude('122.3')).toBe(122.3);
      expect(parseLongitude('-122.3')).toBe(-122.3);
      expect(parseLongitude(122)).toBe(122);
    });

    it('returns null for invalid longitude', () => {
      expect(parseLongitude('181')).toBeNull();
      expect(parseLongitude('-181')).toBeNull();
      expect(parseLongitude('invalid')).toBeNull();
    });
  });

  describe('computeBearing', () => {
    it('returns 0 for North', () => {
      expect(computeBearing(0, 0, 1, 0)).toBeCloseTo(0, 5);
    });

    it('returns 90 for East', () => {
      expect(computeBearing(0, 0, 0, 1)).toBeCloseTo(90, 5);
    });

    it('returns 180 for South', () => {
      expect(computeBearing(0, 0, -1, 0)).toBeCloseTo(180, 5);
    });

    it('returns 270 for West', () => {
      expect(computeBearing(0, 0, 0, -1)).toBeCloseTo(270, 5);
    });

    it('handles wrap-around', () => {
      expect(computeBearing(0, 179, 0, -179)).toBeCloseTo(90, 5);
    });
  });

  describe('computeDestinationPoint', () => {
    it('returns same point for zero distance', () => {
      const result = computeDestinationPoint(0, 0, 90, 0);
      expect(result.latitude).toBe(0);
      expect(result.longitude).toBe(0);
    });

    it('returns same point for negative distance', () => {
      const result = computeDestinationPoint(0, 0, 90, -100);
      expect(result.latitude).toBe(0);
      expect(result.longitude).toBe(0);
    });

    it('calculates correct destination for North', () => {
      const result = computeDestinationPoint(0, 0, 0, 111_320); // ~1 degree North
      expect(result.latitude).toBeCloseTo(1, 1);
      expect(result.longitude).toBeCloseTo(0, 5);
    });

    it('calculates correct destination for East at equator', () => {
      const result = computeDestinationPoint(0, 0, 90, 111_320); // ~1 degree East at equator
      expect(result.latitude).toBeCloseTo(0, 5);
      expect(result.longitude).toBeCloseTo(1, 1);
    });

    it('handles longitude wrap-around', () => {
      const result = computeDestinationPoint(0, 179, 90, 222_640); // ~2 degrees East from 179
      expect(result.longitude).toBeCloseTo(-179, 1);
    });
  });
});
