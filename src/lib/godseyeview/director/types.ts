/**
 * @module lib/godseyeview/director/types
 * @description Type definitions for the Director/Scene system
 */

/**
 * Camera pose for cinematic shots
 */
export interface CameraPose {
  anchorId?: string;
  lat: number;
  lon: number;
  alt: number;
  heading: number;
  pitch: number;
  roll: number;
}

/**
 * Camera move between two poses
 */
export interface CameraMove {
  from: CameraPose | { anchorId: string };
  to: CameraPose | { anchorId: string };
  easing: 'linear' | 'ease-in-out';
  durationSec: number;
}

/**
 * Shot in a scene
 */
export interface Shot {
  id: string;
  title: string;
  camera: CameraPose | { anchorId: string };
  move?: CameraMove;
  durationSec: number;
  holdSec: number;
  dataPackIds: string[];
  interactions?: Array<{
    type: string;
    target: string;
    action: string;
  }>;
}

/**
 * Scene in a scene document
 */
export interface Scene {
  id: string;
  title: string;
  anchors: Array<{ id: string; lat: number; lon: number; alt: number; name?: string }>;
  shots: Shot[];
  dataPacks?: SceneDataPack[];
}

/**
 * Data pack for scene data
 */
export interface DataPack {
  id: string;
  type: string;
  title: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
  data: Record<string, unknown>;
  version: number;
}

/**
 * Scene document structure
 */
export interface SceneDocument {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  anchors: Array<{ id: string; lat: number; lon: number; alt: number; name?: string }>;
  dataPacks: DataPack[];
  scenes: Scene[];
}

/**
 * Scene pack for sharing
 */
export interface ScenePack {
  id: string;
  title: string;
  description?: string;
  version: number;
  createdAt: number;
  updatedAt: number;
  sceneDocument: SceneDocument;
  thumbnail?: string;
  tags?: string[];
  author?: string;
}

/**
 * Data pack types
 */
export type DataPackType = 'camera' | 'route' | 'weather' | 'layer' | 'annotation' | 'data';

/**
 * Playback state
 */
export interface PlaybackState {
  playing: boolean;
  currentTime: number;
  duration: number;
  progress: number;
  currentShot: string | null;
  speed: number;
}

/**
 * Shot timeline entry
 */
export interface ShotTimeline {
  shotId: string;
  startTime: number;
  endTime: number;
  duration: number;
  holdSec: number;
}

/**
 * Director clock interface
 */
export interface DirectorClock {
  now: () => number;
  start: () => void;
  stop: () => void;
  reset: () => void;
  isRunning: () => boolean;
  getElapsed: () => number;
}

/**
 * Renderer interface (minimal for director controller)
 */
export interface DirectorRenderer {
  camera: {
    setView: (_view: {
      lat: number;
      lon: number;
      alt: number;
      heading: number;
      pitch: number;
      roll: number;
    }) => void;
  };
}

/**
 * Scene anchor
 */
export interface SceneAnchor {
  id: string;
  lat: number;
  lon: number;
  alt: number;
  name?: string;
}

/**
 * Scene data pack reference
 */
export interface SceneDataPack {
  id: string;
  type: string;
  data: Record<string, unknown>;
}

/**
 * Shot detail keys that can be updated
 */
export type ShotDetailKey = 
  | 'camera' 
  | 'move' 
  | 'durationSec' 
  | 'holdSec' 
  | 'dataPackIds' 
  | 'interactions';

/**
 * Scene detail keys that can be updated
 */
export type SceneDetailKey = 'anchors' | 'dataPacks';

/**
 * Updates for shot details
 */
export interface ShotUpdates {
  title?: string;
  camera?: CameraPose | { anchorId: string };
  move?: CameraMove;
  durationSec?: number;
  holdSec?: number;
  dataPackIds?: string[];
  interactions?: Array<{ type: string; target: string; action: string }>;
}

/**
 * Updates for scene details
 */
export interface SceneUpdates {
  anchors?: SceneAnchor[];
  dataPacks?: SceneDataPack[];
}

/**
 * Validation result
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}