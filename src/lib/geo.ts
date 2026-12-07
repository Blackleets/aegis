/**
 * AEGIS — Geospatial Utilities
 * Shared distance and coordinate utilities for maritime, routing, and incident systems.
 */

const EARTH_RADIUS_METERS = 6_371_000;
const _EARTH_RADIUS_KM = 6_371; // Retained for reference; fast formula uses 111.32 km/deg directly
const DEG_TO_RAD = Math.PI / 180;

/**
 * Fast flat-earth distance approximation in kilometers.
 * Suitable for short distances (< 500 km) where performance matters.
 * Error < 1% for distances under 100 km.
 */
export function getDistanceKmFast(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dx = (lng1 - lng2) * Math.cos((lat1 + lat2) * 0.5 * DEG_TO_RAD);
  const dy = lat1 - lat2;
  // 1 degree ≈ 111.32 km at equator (2π * 6371 / 360)
  return Math.sqrt(dx * dx + dy * dy) * 111.32;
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

/**
 * Validate a latitude/longitude pair.
 * Returns true if both are finite numbers within valid ranges.
 */
export function isValidCoordinate(lat: number, lng: number): boolean {
  return Number.isFinite(lat) &&
         Number.isFinite(lng) &&
         lat >= -90 && lat <= 90 &&
         lng >= -180 && lng <= 180;
}

/**
 * Clamp latitude to valid range [-90, 90].
 */
export function clampLatitude(lat: number): number {
  return Math.max(-90, Math.min(90, lat));
}

/**
 * Normalize longitude to valid range [-180, 180].
 */
export function normalizeLongitude(lng: number): number {
  let normalized = lng % 360;
  if (normalized < -180) normalized += 360;
  if (normalized > 180) normalized -= 360;
  return normalized;
}

/**
 * Parse and validate a coordinate value from string or number.
 * Returns the validated number if within range, null otherwise.
 * Useful for parsing query parameters (lat, lng) from URLs.
 */
export function parseCoordinate(value: string | number | null | undefined, min: number, max: number): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) && parsed >= min && parsed <= max ? parsed : null;
}

/**
 * Parse and validate latitude from string or number.
 * Returns validated latitude in range [-90, 90] or null.
 */
export function parseLatitude(value: string | number | null | undefined): number | null {
  return parseCoordinate(value, -90, 90);
}

/**
 * Parse and validate longitude from string or number.
 * Returns validated longitude in range [-180, 180] or null.
 */
export function parseLongitude(value: string | number | null | undefined): number | null {
  return parseCoordinate(value, -180, 180);
}

/**
 * Calculate the initial bearing (forward azimuth) from point A to point B.
 * Returns bearing in degrees [0, 360), where 0 = North, 90 = East.
 * Uses spherical trigonometry (same formula as routing-shell.ts).
 */
export function computeBearing(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const lat1Rad = lat1 * DEG_TO_RAD;
  const lat2Rad = lat2 * DEG_TO_RAD;
  const dLng = (lng2 - lng1) * DEG_TO_RAD;

  const y = Math.sin(dLng) * Math.cos(lat2Rad);
  const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) - Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLng);

  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

/**
 * Calculate the destination point given a starting point, bearing, and distance.
 * Returns { latitude, longitude } of the destination point.
 * Uses spherical trigonometry (same formula as vector-navigation.ts).
 */
export function computeDestinationPoint(
  lat: number, lng: number,
  bearingDegrees: number, distanceMeters: number
): { latitude: number; longitude: number } {
  if (!Number.isFinite(bearingDegrees) || distanceMeters <= 0) {
    return { latitude: lat, longitude: lng };
  }

  const angularDistance = distanceMeters / EARTH_RADIUS_METERS;
  const bearing = bearingDegrees * DEG_TO_RAD;
  const lat1Rad = lat * DEG_TO_RAD;
  const lng1Rad = lng * DEG_TO_RAD;

  const lat2Rad = Math.asin(
    Math.sin(lat1Rad) * Math.cos(angularDistance)
      + Math.cos(lat1Rad) * Math.sin(angularDistance) * Math.cos(bearing)
  );
  const lng2Rad = lng1Rad + Math.atan2(
    Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(lat1Rad),
    Math.cos(angularDistance) - Math.sin(lat1Rad) * Math.sin(lat2Rad)
  );

  return {
    latitude: lat2Rad * 180 / Math.PI,
    longitude: ((lng2Rad * 180 / Math.PI + 540) % 360) - 180,
  };
}
