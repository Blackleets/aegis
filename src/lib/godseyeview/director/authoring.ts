/**
 * @module lib/godseyeview/director/authoring
 * @description Scene authoring utilities for cinematic tours
 */

import { parseSceneDocument, stringifySceneDocument } from './document';
import type { SceneDocument, Shot, SceneAnchor, SceneDataPack, SceneUpdates, ShotUpdates } from './types';

/**
 * Build a validated immutable edit while preserving IDs, existing content and provenance
 */
export function editSceneDetails(
  project: SceneDocument,
  sceneId: string,
  shotId: string,
  sceneDetails: SceneUpdates,
  shotDetails: ShotUpdates,
): SceneDocument {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s) => s.id === sceneId);
  const shot = scene?.shots.find((s) => s.id === shotId);
  
  if (!scene || !shot) throw new Error('Select a scene and shot first');
  
  for (const key of Object.keys(sceneDetails)) {
    if (!['anchors', 'dataPacks'].includes(key)) {
      throw new Error('Unsupported scene detail: ' + key);
    }
  }
  
  for (const key of Object.keys(shotDetails)) {
    if (!['camera', 'move', 'durationSec', 'holdSec', 'dataPackIds', 'interactions'].includes(key)) {
      throw new Error('Unsupported shot detail: ' + key);
    }
  }
  
  for (const key of ['anchors', 'dataPacks'] as const) {
    delete scene[key];
    if (Object.hasOwn(sceneDetails, key)) scene[key] = sceneDetails[key] as never;
  }
  
  for (const key of ['camera', 'move', 'durationSec', 'holdSec', 'dataPackIds', 'interactions'] as const) {
    delete shot[key];
    if (Object.hasOwn(shotDetails, key)) shot[key] = shotDetails[key] as never;
  }
  
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Export exactly one authored scene; no live state or service configuration is consulted.
 */
export function selectSceneDocument(project: SceneDocument, sceneId: string): SceneDocument {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s) => s.id === sceneId);
  if (!scene) throw new Error('Select a scene first');
  return { ...copy, scenes: [scene] };
}

/**
 * Add a new shot to a scene
 */
export function addShot(
  project: SceneDocument,
  sceneId: string,
  shot: Shot
): SceneDocument {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  scene.shots.push(shot);
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Remove a shot from a scene
 */
export function removeShot(project: SceneDocument, sceneId: string, shotId: string): SceneDocument {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  scene.shots = scene.shots.filter((s) => s.id !== shotId);
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Reorder shots in a scene
 */
export function reorderShots(project: SceneDocument, sceneId: string, shotIds: string[]): SceneDocument {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  const shotMap = new Map(scene.shots.map((s) => [s.id, s]));
  scene.shots = shotIds.map(id => shotMap.get(id)).filter(Boolean) as Shot[];
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Update shot details
 */
export function updateShot(
  project: SceneDocument,
  sceneId: string,
  shotId: string,
  updates: ShotUpdates
): SceneDocument {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  const shot = scene.shots.find((s) => s.id === shotId);
  if (!shot) throw new Error('Shot not found');
  
  Object.assign(shot, updates);
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Add an anchor to a scene
 */
export function addAnchor(
  project: SceneDocument,
  sceneId: string,
  anchor: SceneAnchor
): SceneDocument {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  if (!scene.anchors) scene.anchors = [];
  scene.anchors.push(anchor);
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Remove an anchor from a scene
 */
export function removeAnchor(project: SceneDocument, sceneId: string, anchorId: string): SceneDocument {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  if (scene.anchors) {
    scene.anchors = scene.anchors.filter((a) => a.id !== anchorId);
  }
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Add a data pack to a scene
 */
export function addDataPack(
  project: SceneDocument,
  sceneId: string,
  dataPack: SceneDataPack
): SceneDocument {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  if (!scene.dataPacks) scene.dataPacks = [];
  scene.dataPacks.push(dataPack);
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Remove a data pack from a scene
 */
export function removeDataPack(project: SceneDocument, sceneId: string, dataPackId: string): SceneDocument {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  if (scene.dataPacks) {
    scene.dataPacks = scene.dataPacks.filter((d) => d.id !== dataPackId);
  }
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

const authoringApi = {
  editSceneDetails,
  selectSceneDocument,
  addShot,
  removeShot,
  reorderShots,
  updateShot,
  addAnchor,
  removeAnchor,
  addDataPack,
  removeDataPack,
};

export default authoringApi;
