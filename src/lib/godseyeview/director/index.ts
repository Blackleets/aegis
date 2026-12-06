/**
 * @module lib/godseyeview/director
 * @description Director/Scene system extracted from gods-eye-view
 * Provides cinematic camera tours and scene authoring
 */

export * from './camera';
export * from './document';
export * from './authoring';
export * from './timeline';
export * from './clock';
export * from './packs';
export * from './sharing';
export * from './playback';

import { resolveCameraPose, resolveCameraMove, sampleCameraMove } from './camera';
import { parseSceneDocument, stringifySceneDocument } from './document';
import { editSceneDetails, selectSceneDocument } from './authoring';

export {
  resolveCameraPose,
  resolveCameraMove,
  sampleCameraMove,
  parseSceneDocument,
  stringifySceneDocument,
  editSceneDetails,
  selectSceneDocument,
};

/**
 * Scene document structure
 */
export interface SceneDocument {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  anchors: Array<{
    id: string;
    lat: number;
    lon: number;
    alt: number;
    name?: string;
  }>;
  dataPacks: Array<{
    id: string;
    type: string;
    data: Record<string, unknown>;
  }>;
  scenes: Array<{
    id: string;
    title: string;
    anchors: Array<{ id: string; lat: number; lon: number; alt: number }>;
    shots: Shot[];
  }>;
}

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

export interface CameraPose {
  anchorId?: string;
  lat: number;
  lon: number;
  alt: number;
  heading: number;
  pitch: number;
  roll: number;
}

export interface CameraMove {
  from: CameraPose | { anchorId: string };
  to: CameraPose | { anchorId: string };
  easing: 'linear' | 'ease-in-out';
  durationSec: number;
}

/**
 * Create a director controller for cinematic tours
 */
export function createDirectorController(config: {
  renderer: any;
  scenes: SceneDocument[];
}) {
  let currentScene: SceneDocument | null = null;
  let currentShotIndex = 0;
  let isPlaying = false;
  let startTime = 0;
  let animationFrame: number | null = null;
  
  function loadScene(sceneId: string) {
    const scene = config.scenes.find(s => s.id === sceneId);
    if (!scene) throw new Error(`Scene not found: ${sceneId}`);
    currentScene = scene;
    currentShotIndex = 0;
  }
  
  function play() {
    if (!currentScene || isPlaying) return;
    isPlaying = true;
    startTime = Date.now();
    animate();
  }
  
  function pause() {
    isPlaying = false;
    if (animationFrame) cancelAnimationFrame(animationFrame);
  }
  
  function seek(timeSec: number) {
    if (!currentScene) return;
    // Find shot at time
    let elapsed = 0;
    for (let i = 0; i < currentScene.shots.length; i++) {
      const shot = currentScene.shots[i];
      if (elapsed + shot.durationSec >= timeSec) {
        currentShotIndex = i;
        break;
      }
      elapsed += shot.durationSec + shot.holdSec;
    }
    renderShot(currentShotIndex, (timeSec - elapsed) / currentScene.shots[currentShotIndex].durationSec);
  }
  
  function animate() {
    if (!isPlaying || !currentScene) return;
    
    const shot = currentScene.shots[currentShotIndex];
    if (!shot) { pause(); return; }
    
    const elapsed = (Date.now() - startTime) / 1000;
    const shotElapsed = elapsed - getShotStartTime(currentShotIndex);
    
    if (shotElapsed >= shot.durationSec + shot.holdSec) {
      currentShotIndex++;
      if (currentShotIndex >= currentScene!.shots.length) { pause(); return; }
      startTime = Date.now();
      animate();
      return;
    }
    
    const progress = Math.min(1, Math.max(0, shotElapsed / shot.durationSec));
    renderShot(currentShotIndex, progress);
    
    animationFrame = requestAnimationFrame(animate);
  }
  
  function getShotStartTime(index: number): number {
    if (!currentScene) return 0;
    let time = 0;
    for (let i = 0; i < index; i++) {
      time += currentScene!.shots[i].durationSec + currentScene!.shots[i].holdSec;
    }
    return time;
  }
  
  function renderShot(index: number, progress: number) {
    const scene = currentScene!;
    const shot = scene.shots[index];
    const move = resolveCameraMove(scene, shot);
    if (!move) return;
    
    const pose = sampleCameraMove(move, progress);
    config.renderer.camera.setView({
      lat: pose.lat,
      lon: pose.lon,
      alt: pose.alt * 1000, // convert km to m
      heading: pose.heading,
      pitch: pose.pitch,
      roll: pose.roll,
    });
  }
  
  return {
    loadScene,
    play,
    pause,
    seek,
    getCurrentScene: () => currentScene,
    getCurrentShot: () => currentScene?.shots[currentShotIndex] ?? null,
    isPlaying: () => isPlaying,
  };
}

export default {
  createDirectorController,
  resolveCameraPose,
  resolveCameraMove,
  sampleCameraMove,
  parseSceneDocument,
  stringifySceneDocument,
  editSceneDetails,
  selectSceneDocument,
};
