/**
 * @module geo/vector
 * @description Type declarations for geo/vector.js
 */

export const TWO_PI: number;
export const PI_OVER_TWO: number;
export const EPSILON14: number;

export function vec(x?: number, y?: number, z?: number): { x: number; y: number; z: number };
export function finiteVector(v: unknown): boolean;
export class Vec3 {
  constructor(x?: number, y?: number, z?: number);
  x: number;
  y: number;
  z: number;
}
export function clone(a: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function add(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function sub(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function scale(a: { x: number; y: number; z: number }, s: number): { x: number; y: number; z: number };
export function negate(a: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function dot(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number;
export function cross(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function magnitude(a: { x: number; y: number; z: number }): number;
export function distance(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number;
export function distanceSquared(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number;
export function poseMoved(previous: unknown, now: unknown, fraction: number, minCos: number): boolean;
export function copyInto(from: { x: number; y: number; z: number }, out: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function lerpInto(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, t: number, out: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function normalize(a: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export const RADIANS_PER_DEGREE: number;
export const DEGREES_PER_RADIAN: number;
export function toRadians(degrees: number): number;
export function toDegrees(radians: number): number;
export function unitVector(lat: number, lon: number, out?: { x: number; y: number; z: number }): { x: number; y: number; z: number };
export function clamp(v: number, lo: number, hi: number): number;
export function lerp(a: number, b: number, t: number): number;
export function smoothstep(edge0: number, edge1: number, x: number): number;
export function norm360(deg: number): number;
export function norm180(deg: number): number;
export function wrapLongitude(lon: number): number;
export function acosClamped(v: number): number;
export function equalsEpsilon(a: number, b: number, eps: number): boolean;
export function zeroToTwoPi(angle: number): number;
export function negativePiToPi(angle: number): number;