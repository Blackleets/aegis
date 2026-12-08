import { json2satrec, twoline2satrec, type OMMJsonObjectV3 } from 'satellite.js';
import { parseTleText, tleCatalogNumber, tleLineLaunchYear } from './tle';

export interface OrbitalElementEntry {
  name: string;
  line1?: string;
  line2?: string;
  omm?: OMMJsonObjectV3;
}

/**
 * Parse a CelesTrak GP catalog into `{ name, omm }` or `{ name, line1, line2 }`
 * entries. OMM JSON carries the six-digit catalog numbers TLE cannot; TLE text
 * stays accepted for caches written before the switch. Records without a
 * catalog number or epoch are skipped without dropping the ones that follow.
 */
export function parseOrbitalElements(text: string): OrbitalElementEntry[] {
  const body = String(text).trim();
  if (!body.startsWith('[')) return parseTleText(body);
  let records: unknown;
  try {
    records = JSON.parse(body);
  } catch {
    return [];
  }
  if (!Array.isArray(records)) return [];
  return records.flatMap((omm: unknown) => {
    const o = omm as OMMJsonObjectV3 & { NORAD_CAT_ID?: number; EPOCH?: string; OBJECT_NAME?: string };
    return Number.isSafeInteger(Number(o.NORAD_CAT_ID)) && typeof o.EPOCH === 'string'
      ? [{ name: String(o.OBJECT_NAME ?? '').trim(), omm: o }]
      : [];
  });
}

/** The SGP4 record for a parsed entry; callers check `satrec.error`. */
export function satrecFromElements(entry: OrbitalElementEntry) {
  return entry.omm
    ? json2satrec(entry.omm)
    : twoline2satrec(entry.line1!, entry.line2!);
}

/** The NORAD catalog number of a parsed entry, or null. */
export function elementsCatalogNumber(entry: OrbitalElementEntry): number | null {
  if (!entry.omm) return tleCatalogNumber(entry.line1!);
  const catId = entry.omm.NORAD_CAT_ID;
  return typeof catId === 'number' ? catId : catId ? Number(catId) : null;
}

/** The launch year from a parsed entry's international designator, or null. */
export function elementsLaunchYear(entry: OrbitalElementEntry): number | null {
  if (entry.omm) {
    const match = /^(\d{4})-/.exec(String(entry.omm.OBJECT_ID ?? ''));
    return match ? Number(match[1]) : null;
  }
  return tleLineLaunchYear(entry.line1!);
}

/**
 * The COSPAR ID (`1998-067A`) of an OMM entry, or null. TLE line 1 only
 * carries a two-digit year; `cosparIdFromTleLine1` reads that form.
 */
export function elementsCosparId(entry: OrbitalElementEntry): string | null {
  const id = String(entry.omm?.OBJECT_ID ?? '').trim();
  return /^\d{4}-\d{3}[A-Z]{1,3}$/.test(id) ? id : null;
}
