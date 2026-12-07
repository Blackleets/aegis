/**
 * AEGIS — Geospatial Utilities
 * Shared distance and coordinate utilities for maritime, routing, and incident systems.
 */

const EARTH_RADIUS_METERS = 6_371_000;
const EARTH_RADIUS_KM = 6_371;
const DEG_TO_RAD = Math.PI / 180;

/**
 * Fast flat-earth distance approximation in kilometers.
 * Suitable for short distances (< 500 km) where performance matters.
 * Error < 1% for distances under 100 km.
 */
export function getDistanceKmFast(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dx = (lng1 - lng2) * Math.cos((lat1 + lat2) * 0.5 * DEG_TO_RAD);
  const dy = lat1 - lat2;
  return Math.sqrt(dx * dx + dy * dy) * EARTH_RADIUS_KM / 111.32; // 111.32 km per degree at equator
}

/**
 * Accurate Haversine distance in meters.
 * Use when precision matters (incident deduping, operational cases).
 */
export function getDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const lat1Rad = lat1 * DEG_TO_RAD;
  const lat2Rad = lat2 * DEG_TO_RAD;
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLng = (lng2 - lng1) * DEG_TO_RAD;

  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Accurate Haversine distance in kilometers.
 */
export function getDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  return getDistanceMeters(lat1, lng1, lat2, lng2) / 1000;
}

/**
 * Check if two coordinates are within a given radius (meters).
 * Uses accurate Haversine formula.
 */
export function isWithinRadius(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
  radiusMeters: number
): boolean {
  return getDistanceMeters(lat1, lng1, lat2, lng2) <= radiusMeters;
}

/**
 * Check if two coordinates are within a given radius (kilometers).
 * Uses fast approximation for performance.
 */
export function isWithinRadiusKmFast(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
  radiusKm: number
): boolean {
  return getDistanceKmFast(lat1, lng1, lat2, lng2) <= radiusKm;
}
