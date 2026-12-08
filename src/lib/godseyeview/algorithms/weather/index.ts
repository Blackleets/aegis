/**
 * @module lib/godseyeview/algorithms/weather
 * @description Weather algorithms extracted from gods-eye-view
 */

// No imports needed; geo utilities are not used in this module

export interface WeatherData {
  temperature: number; // Celsius
  humidity: number; // percentage
  pressure: number; // hPa
  windSpeed: number; // m/s
  windDirection: number; // degrees
  precipitation: number; // mm/h
  cloudCover: number; // percentage
  visibility: number; // km
}

export interface RadarData {
  reflectivity: number; // dBZ
  latitude: number;
  longitude: number;
  timestamp: number;
}

export interface LightningData {
  latitude: number;
  longitude: number;
  timestamp: number;
  density: number; // strikes/km²/min
}

/**
 * Calculate radar altitude opacity factor
 * Based on gods-eye-view radar altitude opacity logic
 */
export interface RadarAltitudeOptions {
  manualFloor?: number;
}

export function radarAltitudeOpacityFactor(
  altitudeM: number,
  options: RadarAltitudeOptions = {}
): number {
  const { manualFloor = 0.55 } = options;
  
  if (!Number.isFinite(altitudeM) || altitudeM <= 0) return 1;
  
  const floor = Math.max(0, Math.min(1, manualFloor));
  
  const RADAR_ALTITUDE_TOP_FULL_M = 1_400_000;
  const RADAR_ALTITUDE_TOP_GONE_M = 2_100_000;
  const RADAR_ALTITUDE_BOTTOM_FULL_M = 350_000;
  const RADAR_ALTITUDE_BOTTOM_GONE_M = 100_000;
  
  function logSmoothstep(lo: number, hi: number, value: number): number {
    if (!(value > lo)) return 0;
    if (value >= hi) return 1;
    const t = Math.log(value / lo) / Math.log(hi / lo);
    return t * t * (3 - 2 * t);
  }
  
  const upper = 1 - logSmoothstep(
    RADAR_ALTITUDE_TOP_FULL_M,
    RADAR_ALTITUDE_TOP_GONE_M,
    altitudeM
  );
  
  const lower = logSmoothstep(
    RADAR_ALTITUDE_BOTTOM_GONE_M,
    RADAR_ALTITUDE_BOTTOM_FULL_M,
    altitudeM
  );
  
  return Math.max(floor, upper * lower);
}

/**
 * Calculate lightning altitude opacity factor
 */
export interface LightningAltitudeOptions {
  manualFloor?: number;
}

export function lightningAltitudeOpacityFactor(
  altitudeM: number,
  options: LightningAltitudeOptions = {}
): number {
  const { manualFloor = 0.55 } = options;
  
  if (!Number.isFinite(altitudeM) || altitudeM <= 0) return 1;
  
  const floor = Math.max(0, Math.min(1, manualFloor));
  
  const LIGHTNING_ALTITUDE_BOTTOM_FULL_M = 350_000;
  const LIGHTNING_ALTITUDE_BOTTOM_GONE_M = 120_000;
  
  function logSmoothstep(lo: number, hi: number, value: number): number {
    if (!(value > lo)) return 0;
    if (value >= hi) return 1;
    const t = Math.log(value / lo) / Math.log(hi / lo);
    return t * t * (3 - 2 * t);
  }
  
  const lower = logSmoothstep(
    LIGHTNING_ALTITUDE_BOTTOM_GONE_M,
    LIGHTNING_ALTITUDE_BOTTOM_FULL_M,
    altitudeM
  );
  
  return Math.max(floor, lower);
}

/**
 * Radar color stops (dBZ values)
 */
export const RADAR_STOPS = [
  [10, '#00ecec'],
  [20, '#0000f6'],
  [30, '#00c800'],
  [40, '#ffff00'],
  [50, '#ff9000'],
  [60, '#dc0000'],
  [70, '#ff00ff'],
  [80, '#05ede0'],
] as const;

/**
 * Lightning density color stops
 */
export const LIGHTNING_STOPS = [
  ['0.1', '#FFFFCC'],
  ['1', '#FFA400'],
  ['5', '#FF4500'],
  ['10', '#FF0000'],
  ['50', '#FF00FF'],
  ['100', '#4000C0'],
  ['200', '#00C7FF'],
  ['300+', '#00FF00'],
] as const;

/**
 * Get radar color for dBZ value
 */
export function getRadarColor(dBZ: number): string {
  if (dBZ <= 10) return RADAR_STOPS[0][1];
  if (dBZ >= 80) return RADAR_STOPS[RADAR_STOPS.length - 1][1];
  
  for (let i = 0; i < RADAR_STOPS.length - 1; i++) {
    const [val1, color1] = RADAR_STOPS[i];
    const [val2, color2] = RADAR_STOPS[i + 1];
    if (dBZ >= val1 && dBZ < val2) {
      // Interpolate color
      const t = (dBZ - val1) / (val2 - val1);
      return interpolateColor(color1, color2, t);
    }
  }
  return RADAR_STOPS[RADAR_STOPS.length - 1][1];
}

/**
 * Get lightning color for density value
 */
export function getLightningColor(density: number): string {
  if (density <= 0.1) return LIGHTNING_STOPS[0][1];
  if (density >= 300) return LIGHTNING_STOPS[LIGHTNING_STOPS.length - 1][1];
  
  for (let i = 0; i < LIGHTNING_STOPS.length - 1; i++) {
    const [val1, color1] = LIGHTNING_STOPS[i];
    const [val2, color2] = LIGHTNING_STOPS[i + 1];
    const num1 = parseFloat(val1);
    const num2 = val2.endsWith('+') ? Infinity : parseFloat(val2);
    
    if (density >= num1 && density < num2) {
      const t = (density - num1) / (num2 - num1);
      return interpolateColor(color1, color2, t);
    }
  }
  return LIGHTNING_STOPS[LIGHTNING_STOPS.length - 1][1];
}

/**
 * Interpolate between two hex colors
 */
function interpolateColor(color1: string, color2: string, t: number): string {
  const c1 = hexToRgb(color1);
  const c2 = hexToRgb(color2);
  if (!c1 || !c2) return color1;
  
  const r = Math.round(c1.r + (c2.r - c1.r) * t);
  const g = Math.round(c1.g + (c2.g - c1.g) * t);
  const b = Math.round(c1.b + (c2.b - c1.b) * t);
  
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

/**
 * Calculate radar coverage at a given altitude
 */
export function getRadarCoverage(altitudeM: number): {
  visible: boolean;
  opacity: number;
  reason: string;
} {
  const RADAR_ALTITUDE_TOP_GONE_M = 2_100_000;
  const RADAR_ALTITUDE_BOTTOM_GONE_M = 100_000;
  
  if (altitudeM > RADAR_ALTITUDE_TOP_GONE_M) {
    return { visible: false, opacity: 0, reason: 'Above radar coverage ceiling' };
  }
  
  if (altitudeM < RADAR_ALTITUDE_BOTTOM_GONE_M) {
    return { visible: false, opacity: 0, reason: 'Below radar coverage floor' };
  }
  
  const opacity = radarAltitudeOpacityFactor(altitudeM);
  return { visible: opacity > 0, opacity, reason: 'Within radar coverage' };
}

/**
 * Get lightning coverage at a given altitude
 */
export function getLightningCoverage(altitudeM: number): {
  visible: boolean;
  opacity: number;
  reason: string;
} {
  const LIGHTNING_ALTITUDE_BOTTOM_GONE_M = 120_000;
  
  if (altitudeM < LIGHTNING_ALTITUDE_BOTTOM_GONE_M) {
    return { visible: false, opacity: 0, reason: 'Below lightning coverage floor' };
  }
  
  const opacity = lightningAltitudeOpacityFactor(altitudeM);
  return { visible: opacity > 0, opacity, reason: 'Within lightning coverage' };
}

/**
 * Format radar value for display
 */
export function formatRadarValue(dBZ: number): string {
  return `${Math.round(dBZ)} dBZ`;
}

/**
 * Format lightning density for display
 */
export function formatLightningDensity(density: number): string {
  if (density < 1) return `${(density * 1000).toFixed(1)} strikes/km²/min`;
  return `${Math.round(density)} strikes/km²/min`;
}

const weatherExports = {
  radarAltitudeOpacityFactor,
  lightningAltitudeOpacityFactor,
  getRadarColor,
  getLightningColor,
  getRadarCoverage,
  getLightningCoverage,
  formatRadarValue,
  formatLightningDensity,
  RADAR_STOPS,
  LIGHTNING_STOPS,
};

export default weatherExports;
