/**
 * @module lib/godseyeview/director/camera
 * @description Camera pose and motion utilities for cinematic tours
 */

import type { CameraPose, SceneAnchor } from './types';

/** Longitude in [-180, 180). */
function wrapLongitude(lon: number): number {
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}

type ResolvedPose = { lat: number; lon: number; alt: number; heading: number; pitch: number; roll: number };

type CameraInput = { anchorId?: string; lat?: number; lon?: number; alt?: number; heading?: number; pitch?: number; roll?: number } | null;

type PositionInput = { lat: number; lon: number; alt: number; heading?: number; pitch?: number; roll?: number };

/**
 * Resolve a camera pose from an anchor or inline position
 */
export function resolveCameraPose(
  scene: { anchors?: SceneAnchor[] },
  camera: CameraInput
): ResolvedPose | null {
  if (!camera) return null;
  
  let position: PositionInput | undefined;
  
  if (camera.anchorId) {
    position = scene?.anchors?.find((a) => a.id === camera.anchorId);
  } else if (Number.isFinite(camera.lat) && Number.isFinite(camera.lon) && Number.isFinite(camera.alt)) {
    position = camera as PositionInput;
  }
    
  if (!position || !Number.isFinite(position.lat) || !Number.isFinite(position.lon) || !Number.isFinite(position.alt)) {
    throw new Error('Camera anchor is unavailable');
  }
  
  return {
    lat: position.lat,
    lon: position.lon,
    alt: position.alt,
    heading: position.heading ?? camera.heading ?? 0,
    pitch: position.pitch ?? camera.pitch ?? -35,
    roll: position.roll ?? camera.roll ?? 0,
  };
}

/**
 * Resolve both endpoints of a camera move
 */
export function resolveCameraMove(
  scene: { anchors?: SceneAnchor[] },
  shot: { move?: { from: CameraPose | { anchorId: string }; to: CameraPose | { anchorId: string }; easing?: string; durationSec?: number }; camera: CameraPose | { anchorId: string } }
): { from: ResolvedPose; to: ResolvedPose; easing: string; durationSec: number } | null {
  if (!shot?.move) return null;
  
  const from = resolveCameraPose(scene, shot.move.from);
  const to = resolveCameraPose(scene, shot.camera);
  
  if (!from || !to) return null;
  
  return {
    from,
    to,
    easing: shot.move.easing ?? 'ease-in-out',
    durationSec: shot.move.durationSec ?? 10,
  };
}

/**
 * Sample a camera move at a given progress (0-1)
 */
export function sampleCameraMove(
  move: { from: ResolvedPose; to: ResolvedPose; easing: string; durationSec: number },
  progress: number
): ResolvedPose {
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
    pitch: _lerp(from.pitch, to.pitch),
    roll: angle(from.roll, to.roll),
  };
}

/**
 * Interpolate between two values
 */
function _lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

const cameraExports = {
  resolveCameraPose,
  resolveCameraMove,
  sampleCameraMove,
};

export default cameraExports;
