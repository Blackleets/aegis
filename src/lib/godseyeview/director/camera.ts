/**
 * @module lib/godseyeview/director/camera
 * @description Camera pose and motion utilities for cinematic tours
 */

import { wrapLongitude } from '../../geo/vector';

/**
 * Resolve a camera pose from an anchor or inline position
 */
export function resolveCameraPose(
  scene: { anchors?: Array<{ id: string; lat: number; lon: number; alt: number }> },
  camera: { anchorId?: string; lat?: number; lon?: number; alt?: number; heading?: number; pitch?: number; roll?: number } | null
): { lat: number; lon: number; alt: number; heading: number; pitch: number; roll: number } | null {
  if (!camera) return null;
  
  const position = camera.anchorId
    ? scene?.anchors?.find((a: any) => a.id === camera.anchorId)
    : camera;
    
  if (!position) throw new Error('Camera anchor is unavailable');
  
  return {
    lat: position.lat,
    lon: position.lon,
    alt: position.alt,
    heading: camera.heading ?? 0,
    pitch: camera.pitch ?? -35,
    roll: camera.roll ?? 0,
  };
}

/**
 * Resolve both endpoints of a camera move
 */
export function resolveCameraMove(
  scene: { anchors?: Array<{ id: string; lat: number; lon: number; alt: number }> },
  shot: { move?: { from: any; to: any; easing?: string; durationSec?: number }; camera: any }
): { from: any; to: any; easing: string; durationSec: number } | null {
  if (!shot?.move) return null;
  
  return {
    from: resolveCameraPose(scene, shot.move.from),
    to: resolveCameraPose(scene, shot.camera),
    easing: shot.move.easing ?? 'ease-in-out',
    durationSec: shot.durationSec ?? 10,
  };
}

/**
 * Sample a camera move at a given progress (0-1)
 */
export function sampleCameraMove(
  move: { from: { lat: number; lon: number; alt: number; heading: number; pitch: number; roll: number }; to: { lat: number; lon: number; alt: number; heading: number; pitch: number; roll: number }; easing: string; durationSec: number },
  progress: number
): { lat: number; lon: number; alt: number; heading: number; pitch: number; roll: number } {
  const t = Math.max(0, Math.min(1, progress || 0));
  if (t === 0) return { ...move.from };
  if (t === 1) return { ...move.to };
  
  const easing = move.easing === 'linear' ? t : t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  
  const lerp = (a: number, b: number) => a + (b - a) * easing;
  
  const angle = (a: number, b: number) => a + (((((b - a + 540) % 360) + 360) % 360) - 180) * easing;
  
  const { from, to } = move;
  return {
    lat: lerp(from.lat, to.lat),
    lon: wrapLongitude(angle(from.lon, to.lon)),
    alt: lerp(from.alt, to.alt),
    heading: angle(from.heading, to.heading),
    pitch: lerp(from.pitch, to.pitch),
    roll: angle(from.roll, to.roll),
  };
}

/**
 * Interpolate between two values
 */
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export default {
  resolveCameraPose,
  resolveCameraMove,
  sampleCameraMove,
};
