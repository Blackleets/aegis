/**
 * @module lib/godseyeview/director/authoring
 * @description Scene authoring utilities for cinematic tours
 */

import { parseSceneDocument, stringifySceneDocument } from './document';

/**
 * Build a validated immutable edit while preserving IDs, existing content and provenance
 */
export function editSceneDetails(
  project: any,
  sceneId: string,
  shotId: string,
  sceneDetails: Record<string, any>,
  shotDetails: Record<string, any>,
) {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s: any) => s.id === sceneId);
  const shot = scene?.shots.find((s: any) => s.id === shotId);
  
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
  
  for (const key of ['anchors', 'dataPacks']) {
    delete scene[key];
    if (Object.hasOwn(sceneDetails, key)) scene[key] = sceneDetails[key];
  }
  
  for (const key of ['camera', 'move', 'durationSec', 'holdSec', 'dataPackIds', 'interactions']) {
    delete shot[key];
    if (Object.hasOwn(shotDetails, key)) shot[key] = shotDetails[key];
  }
  
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Export exactly one authored scene; no live state or service configuration is consulted.
 */
export function selectSceneDocument(project: any, sceneId: string): any {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s: any) => s.id === sceneId);
  if (!scene) throw new Error('Select a scene first');
  return { ...copy, scenes: [scene] };
}

/**
 * Add a new shot to a scene
 */
export function addShot(
  project: any,
  sceneId: string,
  shot: {
    id: string;
    title: string;
    camera: any;
    move?: any;
    durationSec: number;
    holdSec: number;
    dataPackIds: string[];
    interactions?: any[];
  }
): any {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s: any) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  scene.shots.push(shot);
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Remove a shot from a scene
 */
export function removeShot(project: any, sceneId: string, shotId: string): any {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s: any) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  scene.shots = scene.shots.filter((s: any) => s.id !== shotId);
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Reorder shots in a scene
 */
export function reorderShots(project: any, sceneId: string, shotIds: string[]): any {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s: any) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  const shotMap = new Map(scene.shots.map((s: any) => [s.id, s]));
  scene.shots = shotIds.map(id => shotMap.get(id)).filter(Boolean);
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Update shot details
 */
export function updateShot(
  project: any,
  sceneId: string,
  shotId: string,
  updates: Partial<{
    title: string;
    camera: any;
    move: any;
    durationSec: number;
    holdSec: number;
    dataPackIds: string[];
    interactions: any[];
  }>
): any {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s: any) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  const shot = scene.shots.find((s: any) => s.id === shotId);
  if (!shot) throw new Error('Shot not found');
  
  Object.assign(shot, updates);
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Add an anchor to a scene
 */
export function addAnchor(
  project: any,
  sceneId: string,
  anchor: { id: string; lat: number; lon: number; alt: number; name?: string }
): any {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s: any) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  if (!scene.anchors) scene.anchors = [];
  scene.anchors.push(anchor);
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Remove an anchor from a scene
 */
export function removeAnchor(project: any, sceneId: string, anchorId: string): any {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s: any) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  if (scene.anchors) {
    scene.anchors = scene.anchors.filter((a: any) => a.id !== anchorId);
  }
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Add a data pack to a scene
 */
export function addDataPack(
  project: any,
  sceneId: string,
  dataPack: { id: string; type: string; data: Record<string, any> }
): any {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s: any) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  if (!scene.dataPacks) scene.dataPacks = [];
  scene.dataPacks.push(dataPack);
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

/**
 * Remove a data pack from a scene
 */
export function removeDataPack(project: any, sceneId: string, dataPackId: string): any {
  const copy = parseSceneDocument(stringifySceneDocument(project));
  const scene = copy.scenes.find((s: any) => s.id === sceneId);
  if (!scene) throw new Error('Scene not found');
  
  if (scene.dataPacks) {
    scene.dataPacks = scene.dataPacks.filter((d: any) => d.id !== dataPackId);
  }
  copy.updatedAt = Date.now();
  return parseSceneDocument(stringifySceneDocument(copy));
}

export default {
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
