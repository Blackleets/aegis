/**
 * Icon motion segments packed for the GPU (`iconSegment.js`): one row per
 * icon, read by `ICON_SEGMENT_GLSL` as `iconPosition` draws it.
 */
import type { Ecef } from '../../contracts/contract/index';

/** Floats per packed row. */
export const SEGMENT_STRIDE: number;
export const SEGMENT_HOLD: number;
export const SEGMENT_LERP: number;
export const SEGMENT_ARC: number;
/** GLSL that evaluates a packed row. */
export const ICON_SEGMENT_GLSL: string;

/** Stay at `position` facing `courseDeg`. */
export function writeHoldSegment(
  _out: Float32Array,
  _row: number,
  _position: Ecef,
  _courseDeg: number,
): void;
export function writeLerpSegment(
  _out: Float32Array,
  _row: number,
  _segment: {
    from: Ecef;
    to: Ecef;
    t0: number;
    t1: number;
    course0Deg: number;
    courseSlopeDeg: number;
  },
): void;
export function writeArcSegment(
  _out: Float32Array,
  _row: number,
  _segment: {
    fix: Ecef;
    t0: number;
    minDt: number;
    maxDt: number;
    speedMps: number;
    trackDeg: number;
    turnRateDps: number;
    climbMps?: number;
  },
): void;
/**
 * Glide row `row`'s drawn course from `fromCourseDeg` onto its segment's,
 * at most `rateDps` from `t0` (seconds, as its times were packed).
 */
export function writeCourseGlide(
  _out: Float32Array,
  _row: number,
  _fromCourseDeg: number,
  _t0: number,
  _rateDps: number,
  _offsetDeg?: number,
): void;
/** Move a row's stored times by `deltaSec`. */
export function shiftSegmentTimes(
  _out: Float32Array,
  _row: number,
  _deltaSec: number,
): void;
/** The displayed course at `tau`, degrees clockwise from north. */
export function segmentCourse(
  _seg: Float32Array,
  _row: number,
  _tau: number,
): number;
/** The course the row glides toward at `tau`. */
export function segmentTargetCourse(
  _seg: Float32Array,
  _row: number,
  _tau: number,
): number;
/** Where the row is at `tau`, ECEF, into `result`. */
export function segmentPosition(
  _seg: Float32Array,
  _row: number,
  _tau: number,
  _result?: Ecef,
): Ecef;
