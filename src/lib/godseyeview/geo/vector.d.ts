/**
 * @module geo/vector
 * @description Type declarations for geo/vector.js
 */

export const TWO_PI: number;
export const PI_OVER_TWO: number;
export const EPSILON14: number;

export function vec(_x?: number, _y?: number, _z?: number): { x: number; y: number; z: number };
export function finiteVector(_v: unknown): boolean;
export class Vec3 {
  constructor(_x?: number, _y?: number, _z?: number);
  x: number;
  y: number;
  z: number;
}
export function clone(_a: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function add(_a: { x: number; y: number; z: number }, _b: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function sub(_a: { x: number; y: number; z: number }, _b: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function scale(_a: { x: number; y: number; z: number }, _s: number): { x: number; y: number; z: number };
export function negate(_a: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function dot(_a: { x: number; y: number; z: number }, _b: { x: number; y: number; z: number }): number;
export function cross(_a: { x: number; y: number; z: number }, _b: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function magnitude(_a: { x: number; y: number; z: number }): number;
export function distance(_a: { x: number; y: number; z: number }, _b: { x: number; y: number; z: number }): number;
export function distanceSquared(_a: { x: number; y: number; z: number }, _b: { x: number; y: number; z: number }): number;
export function poseMoved(_previous: unknown, _now: unknown, _fraction: number, _minCos: number): boolean;
export function copyInto(_from: { x: number; y: number; z: number }, _out: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function lerpInto(_a: { x: number; y: number; z: number }, _b: { x: number; y: number; z: number }, _t: number, _out: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function normalize(_a: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export const RADIANS_PER_DEGREE: number;
export const DEGREES_PER_RADIAN: number;
export function toRadians(_degrees: number): number;
export function toDegrees(_radians: number): number;
export function unitVector(_lat: number, _lon: number, _out?: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function clamp(_v: number, _lo: number, _hi: number): number;
export function lerp(_a: number, _b: number, _t: number): number;
export function smoothstep(_edge0: number, _edge1: number, _x: number): number;
export function norm360(_deg: number): number;
export function norm180(_deg: number): number;
export function wrapLongitude(_lon: number): number;
export function acosClamped(_v: number): number;
export function equalsEpsilon(_a: number, _b: number, _eps: number): boolean;
export function zeroToTwoPi(_angle: number): number;
export function negativePiToPi(_angle: number): number;