/**
 * @module lib/godseyeview/algorithms/satellite
 * @description Satellite orbital algorithms extracted from gods-eye-view
 */

import { propagate, twoline2satrec, json2satrec } from 'satellite.js';
import { satrecFromElements, parseOrbitalElements, elementsCatalogNumber, elementsCosparId, elementsLaunchYear } from '../../sources/orbitalElements';
import { greatCircleKm, isGeoPoint } from '../../geo/geoDistance';

export interface SatellitePosition {
  latitude: number;
  longitude: number;
  altitudeKm: number;
  velocityKmS: number;
  epoch: Date;
}

export interface SatelliteInfo {
  name: string;
  catalogNumber: number;
  cosparId: string | null;
  launchYear: number | null;
  tle: { line1: string; line2: string } | null;
  omm: Record<string, unknown> | null;
}

export interface SatellitePass {
  satellite: SatelliteInfo;
  rise: { time: Date; azimuth: number; elevation: number };
  peak: { time: Date; azimuth: number; elevation: number };
  set: { time: Date; azimuth: number; elevation: number };
  visible: boolean;
  maxElevation: number;
}

/**
 * Propagate satellite position using SGP4
 */
export function propagateSatellite(
  satellite: { line1: string; line2: string } | Record<string, unknown>,
  date: Date
): SatellitePosition | null {
  try {
    const satrec = typeof satellite.line1 === 'string' 
      ? twoline2satrec(satellite.line1, satellite.line2)
      : json2satrec(satellite);
    
    if (satrec.error !== 0) return null;
    
    const result = propagate(satrec, date);
    if (!result.position || !result.velocity) return null;
    
    // Convert ECI to lat/lon/alt
    const position = result.position;
    const velocity = result.velocity;
    
    // Convert ECI to geographic coordinates
    // This is simplified - real implementation would use proper ECI to ECEF conversion
    const gmst = greenwichMeanSiderealTime(new Date());
    const x = position.x;
    const y = position.y;
    const z = position.z;
    
    const lon = Math.atan2(y, x) - gmst;
    const lat = Math.atan2(z, Math.sqrt(x*x + y*y));
    const alt = Math.sqrt(x*x + y*y + z*z) - 6371.0088; // km above Earth
    
    const speed = Math.sqrt(velocity.x**2 + velocity.y**2 + velocity.z**2);
    
    return {
      latitude: lat * 180 / Math.PI,
      longitude: wrapLongitude(lon * 180 / Math.PI),
      altitudeKm: Math.max(0, alt),
      velocityKmS: speed,
      epoch: new Date(),
    };
  } catch {
    return null;
  }
}

/**
 * Calculate satellite passes for a given location
 */
export function calculatePasses(
  satellite: { line1: string; line2: string } | Record<string, unknown>,
  observerLat: number,
  observerLon: number,
  observerAlt: number,
  startTime: Date,
  endTime: Date,
  minElevation: number = 10
): SatellitePass[] {
  const passes: SatellitePass[] = [];
  const stepMs = 60000; // 1 minute steps
  
  let currentTime = new Date(startTime);
  let inPass = false;
  let passStart: Date | null = null;
  let peakElevation = 0;
  let peakTime: Date | null = null;
  let peakAzimuth = 0;
  
  while (currentTime < endTime) {
    const pos = propagateSatellite(satellite, currentTime);
    if (pos) {
      const elevation = calculateElevation(
        observerLat, observerLon, observerAlt,
        pos.latitude, pos.longitude, pos.altitudeKm
      );
      
      if (elevation >= minElevation) {
        if (!inPass) {
          inPass = true;
          passStart = new Date(currentTime);
          peakElevation = elevation;
          peakTime = new Date(currentTime);
        } else if (elevation > peakElevation) {
          peakElevation = elevation;
          peakTime = new Date(currentTime);
        }
      } else if (inPass) {
        // Pass ended
        inPass = false;
        if (passStart && peakTime) {
          // Calculate rise/set times
          passes.push({
            satellite: { name: '', catalogNumber: 0, cosparId: null, launchYear: null, tle: null, omm: null },
            rise: { time: passStart, azimuth: 0, elevation: minElevation },
            peak: { time: peakTime, azimuth: 0, elevation: peakElevation },
            set: { time: new Date(currentTime), azimuth: 0, elevation: minElevation },
            visible: true,
            maxElevation: peakElevation,
          });
        }
        inPass = false;
        passStart = null;
        peakElevation = 0;
        peakTime = null;
      }
    }
    
    return passes;
  }

/**
 * Calculate elevation angle from observer to satellite
 */
function calculateElevation(
  obsLat: number, obsLon: number, obsAlt: number,
  satLat: number, satLon: number, satAlt: number
): number {
  const R = 6371.0088; // Earth radius in km
  const obsLatRad = obsLat * Math.PI / 180;
  const obsLonRad = obsLon * Math.PI / 180;
  const satLatRad = satLat * Math.PI / 180;
  const satLonRad = satLon * Math.PI / 180;
  
  const dLon = (satLon - obsLon) * Math.PI / 180;
  const dLat = (satLat - obsLat) * Math.PI / 180;
  
  const a = Math.sin(dLat/2)**2 + Math.cos(obsLatRad) * Math.cos(satLatRad) * Math.sin(dLon/2)**2;
  const centralAngle = 2 * Math.asin(Math.sqrt(a));
  
  const satDistance = R + satAlt;
  const obsDistance = R + obsAlt/1000;
  
  const elevation = Math.asin(
    (satDistance * Math.sin(centralAngle)) / 
    Math.sqrt(satDistance**2 + obsDistance**2 - 2*satDistance*obsDistance*Math.cos(centralAngle))
  );
  
  return elevation * 180 / Math.PI;
}

/**
 * Calculate Greenwich Mean Sidereal Time
 */
function greenwichMeanSiderealTime(date: Date): number {
  const jd = (date.getTime() / 86400000) + 2440587.5;
  const t = (jd - 2451545.0) / 36525.0;
  let gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * t*t - t*t*t/38710000;
  return (gmst % 360) * Math.PI / 180;
}

/**
 * Wrap longitude to [-180, 180]
 */
function wrapLongitude(lon: number): number {
  return ((lon + 180) % 360) - 180;
}

/**
 * Parse satellite catalog (TLE or OMM)
 */
export function parseSatelliteCatalog(text: string): Array<{ name: string; line1?: string; line2?: string; omm?: Record<string, unknown> }> {
  return parseOrbitalElements(text);
}

/**
 * Get satellite info from parsed elements
 */
export function getSatelliteInfo(entry: { name: string; line1?: string; line2?: string; omm?: Record<string, unknown> }): SatelliteInfo {
  const catalogNumber = entry.omm ? entry.omm.NORAD_CAT_ID : null;
  const cosparId = entry.omm ? entry.omm.OBJECT_ID : null;
  const launchYear = entry.omm ? parseInt(entry.omm.OBJECT_ID?.slice(0,4) || '0') : null;
  
  return {
    name: entry.name,
    catalogNumber: catalogNumber || 0,
    cosparId: cosparId || null,
    launchYear: launchYear || null,
    tle: entry.line1 && entry.line2 ? { line1: entry.line1, line2: entry.line2 } : null,
    omm: entry.omm || null,
  };
}

/**
 * Filter satellites by criteria
 */
export function filterSatellites(
  satellites: SatelliteInfo[],
  criteria: {
    minAltitudeKm?: number;
    maxAltitudeKm?: number;
    minInclinationDeg?: number;
    maxInclinationDeg?: number;
    launchYearAfter?: number;
    launchYearBefore?: number;
  }
): SatelliteInfo[] {
  return satellites.filter(sat => {
    // Would need TLE/OMM data to filter by orbital parameters
    // This is a placeholder for the filtering logic
    return true;
  });
}

export default {
  propagateSatellite,
  calculatePasses,
  parseSatelliteCatalog,
  getSatelliteInfo,
  filterSatellites,
};
