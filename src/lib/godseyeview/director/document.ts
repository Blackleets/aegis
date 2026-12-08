/**
 * @module lib/godseyeview/director/document
 * @description Scene document serialization for cinematic tours
 */

import type { SceneDocument, ValidationResult, DataPack, SceneAnchor } from './types';

const SCENE_DOCUMENT_VERSION = 1;

/**
 * Parse a scene document from JSON string
 */
export function parseSceneDocument(json: string): SceneDocument {
  const doc = JSON.parse(json);
  if (!doc || typeof doc !== 'object') throw new Error('Invalid scene document');
  if (doc.version !== SCENE_DOCUMENT_VERSION) throw new Error(`Unsupported scene document version: ${doc.version}`);
  return doc as SceneDocument;
}

/**
 * Stringify a scene document to JSON
 */
export function stringifySceneDocument(doc: SceneDocument): string {
  return JSON.stringify({
    version: SCENE_DOCUMENT_VERSION,
    ...doc,
  }, null, 2);
}

/**
 * Create a new empty scene document
 */
export function createSceneDocument(overrides: Partial<SceneDocument> = {}): SceneDocument {
  return {
    version: SCENE_DOCUMENT_VERSION,
    id: generateId(),
    title: overrides.title || 'Untitled Scene',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    anchors: [],
    dataPacks: [],
    scenes: [],
    ...overrides,
  } as SceneDocument;
}

/**
 * Generate a unique ID
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Validate a scene document
 */
export function validateSceneDocument(doc: unknown): ValidationResult {
  const errors: string[] = [];
  
  if (!doc || typeof doc !== 'object') {
    errors.push('Document must be an object');
    return { valid: false, errors };
  }
  
  const d = doc as Record<string, unknown>;
  
  if (d.version !== SCENE_DOCUMENT_VERSION) {
    errors.push(`Unsupported version: ${d.version}`);
  }
  
  if (!d.id || typeof d.id !== 'string') {
    errors.push('Missing or invalid id');
  }
  
  if (!d.title || typeof d.title !== 'string') {
    errors.push('Missing or invalid title');
  }
  
  if (!Array.isArray(d.scenes)) {
    errors.push('Missing or invalid scenes array');
  } else {
    for (let i = 0; i < d.scenes.length; i++) {
      const scene = d.scenes[i];
      if (!scene || typeof scene !== 'object') {
        errors.push(`Scene ${i}: invalid scene object`);
        continue;
      }
      const s = scene as Record<string, unknown>;
      if (!s.id || typeof s.id !== 'string') {
        errors.push(`Scene ${i}: missing or invalid id`);
      }
      if (!Array.isArray(s.shots)) {
        errors.push(`Scene ${i}: missing or invalid shots array`);
      } else {
        for (let j = 0; j < s.shots.length; j++) {
          const shot = s.shots[j];
          if (!shot || typeof shot !== 'object') {
            errors.push(`Scene ${i} shot ${j}: invalid shot object`);
            continue;
          }
          const sh = shot as Record<string, unknown>;
          if (!sh.id || typeof sh.id !== 'string') {
            errors.push(`Scene ${i} shot ${j}: missing or invalid id`);
          }
          if (typeof sh.durationSec !== 'number' || sh.durationSec <= 0) {
            errors.push(`Scene ${i} shot ${j}: invalid durationSec`);
          }
        }
      }
    }
    
    if (!Array.isArray(d.anchors)) {
      errors.push('Missing or invalid anchors array');
    }
    
    if (!Array.isArray(d.dataPacks)) {
      errors.push('Missing or invalid dataPacks array');
    }
    
    return { valid: errors.length === 0, errors };
  }
}

export default {
  parseSceneDocument,
  stringifySceneDocument,
  createSceneDocument,
  validateSceneDocument,
  SCENE_DOCUMENT_VERSION,
};
