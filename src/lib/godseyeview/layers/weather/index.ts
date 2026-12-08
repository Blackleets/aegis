/**
 * @module lib/godseyeview/layers/weather
 * @description Weather layer components extracted from gods-eye-view
 */

// Weather rendering
export { createWeatherRendering } from './rendering';

// Weather shell placement
export { globeImageryHost } from './shellPlacement';

// Weather frame source
export { weatherFrameSource } from './source';

// Imagery host status
export { imageryHostStatus } from '../../maps/imageryHost';

// Weather display
export { weatherDisplay, weatherSourceName, insideExtent } from './display';

// Weather clock
export { 
  RADAR_MAX_GAP_MS,
  REGIONAL_INFRARED_MAX_GAP_MS,
  GLOBAL_INFRARED_MAX_GAP_MS,
  LIGHTNING_MAX_GAP_MS,
  atLeastFrameSpacing,
  createWeatherClock,
} from './clock';

// World clock
export { worldClock } from '../../time/worldClock';

// i18n
export { formatUtcDayMonth, t, msg } from '../../i18n/index';

// Unit labels
export { formatScaleLabel } from '../../ui/unitLabels';

// Status text
export { translateFeedError } from '../../ui/statusText';

// Camera
export { cameraOf, findCamera } from '../../render/rendererOf';

// View centre
export { groundAtViewCentre } from '../../render/viewCentre';

/**
 * Altitude envelope (metres) for rain radar opacity: dissolves in smoothly
 * across Country arrival (2,100 → 1,400 km), holds across Country/Regional
 * (1,400 → 350 km), and dissolves smoothly out before Metro/City (350 → 100 km).
 */
export const RADAR_ALTITUDE_TOP_GONE_M = 2_100_000;
export const RADAR_ALTITUDE_TOP_FULL_M = 1_400_000;
export const RADAR_ALTITUDE_BOTTOM_FULL_M = 350_000;
export const RADAR_ALTITUDE_BOTTOM_GONE_M = 100_000;

/** Floor factor kept outside the auto altitude window when radar is manually enabled or pinned, so an explicit user toggle never looks invisible. */
export const RADAR_MANUAL_ALTITUDE_FLOOR = 0.55;

/** Lightning density fades smoothly out across Regional → Metro on descent. */
export const LIGHTNING_ALTITUDE_BOTTOM_FULL_M = 350_000;
export const LIGHTNING_ALTITUDE_BOTTOM_GONE_M = 120_000;

function logSmoothstep(lo: number, hi: number, value: number): number {
  if (!(value > lo)) return 0;
  if (value >= hi) return 1;
  const t = Math.log(value / lo) / Math.log(hi / lo);
  return t * t * (3 - 2 * t);
}

/**
 * Pure altitude-driven opacity factor (0–1) for lightning density. Full at and
 * above 350 km (Country/Regional), fading smoothly to 0 by 120 km (Metro) when
 * auto-managed, or holding `manualFloor` when manually enabled.
 */
export function lightningAltitudeOpacityFactor(
  altitudeM: number,
  { manualFloor = RADAR_MANUAL_ALTITUDE_FLOOR } = {}
): number {
  if (!Number.isFinite(altitudeM) || altitudeM <= 0) return 1;
  const floor = Number.isFinite(manualFloor)
    ? Math.max(0, Math.min(1, manualFloor))
    : 0;
  const lower = logSmoothstep(
    LIGHTNING_ALTITUDE_BOTTOM_GONE_M,
    LIGHTNING_ALTITUDE_BOTTOM_FULL_M,
    altitudeM,
  );
  return Math.max(floor, lower);
}

/**
 * Pure altitude-driven opacity factor (0–1) for rain radar. Non-finite or
 * non-positive heights return 1 so headless harnesses without camera poses keep
 * base alpha.
 */
export function radarAltitudeOpacityFactor(
  altitudeM: number,
  { manualFloor = RADAR_MANUAL_ALTITUDE_FLOOR } = {}
): number {
  if (!Number.isFinite(altitudeM) || altitudeM <= 0) return 1;
  const floor = Number.isFinite(manualFloor)
    ? Math.max(0, Math.min(1, manualFloor))
    : 0;
  
  const upper = logSmoothstep(
    RADAR_ALTITUDE_TOP_FULL_M,
    RADAR_ALTITUDE_TOP_GONE_M,
    altitudeM,
  );
  const lower = logSmoothstep(
    RADAR_ALTITUDE_BOTTOM_GONE_M,
    RADAR_ALTITUDE_BOTTOM_FULL_M,
    altitudeM,
  );
  return Math.max(floor, Math.max(upper, lower));
}
