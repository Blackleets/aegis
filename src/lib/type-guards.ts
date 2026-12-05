/**
 * Shared type guards for runtime validation.
 * Reduces duplication across modules that validate unknown input.
 */

/** Narrow `unknown` to `boolean`. */
export function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

/** Narrow `unknown` to finite `number`. */
export function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** Narrow `unknown` to non-empty `string`. */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Narrow `unknown` to `string` (empty allowed). */
export function isString(value: unknown): value is string {
  return typeof value === 'string';
}

/** Parse a timestamp from various formats (ms, s, ISO string) to ms since epoch. */
export function parseTimestamp(value: unknown): number | null {
  if (isNumber(value)) {
    const milliseconds = value < 10_000_000_000 ? value * 1000 : value;
    return milliseconds > 0 ? milliseconds : null;
  }
  if (isString(value)) {
    const numeric = Number(value);
    if (Number.isFinite(numeric) && numeric > 0) return parseTimestamp(numeric);
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** Extract first valid timestamp from an object using common keys. */
export function getFirstTimestamp(entity: Record<string, unknown>): number | null {
  const timestampKeys = ['observedAt', 'updatedAt', 'updated_at', 'timestamp', 'time', 'date', 'start'] as const;
  for (const key of timestampKeys) {
    const parsed = parseTimestamp(entity[key]);
    if (parsed !== null) return parsed;
  }
  return null;
}

/** Validate object has a non-empty string source and a valid timestamp. */
export function hasUsableProvenance(entity: Record<string, unknown>): boolean {
  const source = isNonEmptyString(entity.source) ? entity.source.trim() : '';
  const observedAt = getFirstTimestamp(entity);
  return Boolean(source) && observedAt !== null;
}

/** Validate object has finite lat/lng coordinates. */
export function hasUsableCoords(entity: Record<string, unknown>): entity is Record<string, unknown> & { lat: number; lng: number } {
  return isNumber(entity.lat) && Number.isFinite(entity.lat) && isNumber(entity.lng) && Number.isFinite(entity.lng);
}

/** Validate weather severity value. */
export function isValidWeatherSeverity(value: unknown): value is 'all' | 'moderate+' | 'severe' {
  return value === 'all' || value === 'moderate+' || value === 'severe';
}

/** Validate traffic threshold value. */
export function isValidTrafficThreshold(value: unknown): value is 'any' | 'moderate+' | 'heavy' {
  return value === 'any' || value === 'moderate+' || value === 'heavy';
}