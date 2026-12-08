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
export * from './types';

import { resolveCameraPose, resolveCameraMove, sampleCameraMove } from './camera';
import { parseSceneDocument, stringifySceneDocument } from './document';
import { editSceneDetails, selectSceneDocument } from './authoring';
import type { SceneDocument, DirectorRenderer } from './types';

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
 * Create a director controller for cinematic tours
 */
export function createDirectorController(config: {
  renderer: DirectorRenderer;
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
    const scene = currentScene.scenes[0];
    if (!scene) return;
    // Find shot at time
    let elapsed = 0;
    for (let i = 0; i < scene.shots.length; i++) {
      const shot = scene.shots[i];
      if (elapsed + shot.durationSec >= timeSec) {
        currentShotIndex = i;
        break;
      }
      elapsed += shot.durationSec + shot.holdSec;
    }
    renderShot(currentShotIndex, (timeSec - elapsed) / scene.shots[currentShotIndex].durationSec);
  }
  
  function animate() {
    if (!isPlaying || !currentScene) return;
    
    const scene = currentScene.scenes[0];
    if (!scene) { pause(); return; }
    const shot = scene.shots[currentShotIndex];
    if (!shot) { pause(); return; }
    
    const elapsed = (Date.now() - startTime) / 1000;
    const shotElapsed = elapsed - getShotStartTime(currentShotIndex);
    
    if (shotElapsed >= shot.durationSec + shot.holdSec) {
      currentShotIndex++;
      if (currentShotIndex >= scene.shots.length) { pause(); return; }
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
    const scene = currentScene.scenes[0];
    if (!scene) return 0;
    let time = 0;
    for (let i = 0; i < index; i++) {
      time += scene.shots[i].durationSec + scene.shots[i].holdSec;
    }
    return time;
  }
  
  function renderShot(index: number, progress: number) {
    const scene = currentScene!;
    const scene0 = scene.scenes[0];
    if (!scene0) return;
    const shot = scene0.shots[index];
    const move = resolveCameraMove(scene0, shot);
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
    getCurrentShot: () => currentScene?.scenes[0]?.shots[currentShotIndex] ?? null,
    isPlaying: () => isPlaying,
  };
}

const indexExports = {
  createDirectorController,
  resolveCameraPose,
  resolveCameraMove,
  sampleCameraMove,
  parseSceneDocument,
  stringifySceneDocument,
  editSceneDetails,
  selectSceneDocument,
};

export default indexExports;
