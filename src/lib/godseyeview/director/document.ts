/**
 * @module lib/godseyeview/director/document
 * @description Scene document serialization for cinematic tours
 */

const SCENE_DOCUMENT_VERSION = 1;

/**
 * Parse a scene document from JSON string
 */
export function parseSceneDocument(json: string): any {
  const doc = JSON.parse(json);
  if (!doc || typeof doc !== 'object') throw new Error('Invalid scene document');
  if (doc.version !== SCENE_DOCUMENT_VERSION) throw new Error(`Unsupported scene document version: ${doc.version}`);
  return doc;
}

/**
 * Stringify a scene document to JSON
 */
export function stringifySceneDocument(doc: any): string {
  return JSON.stringify({
    version: SCENE_DOCUMENT_VERSION,
    ...doc,
  }, null, 2);
}

/**
 * Create a new empty scene document
 */
export function createSceneDocument(overrides: Partial<any> = {}): any {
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
  };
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
export function validateSceneDocument(doc: any): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (!doc || typeof doc !== 'object') {
    errors.push('Document must be an object');
    return { valid: false, errors };
  }
  
  if (doc.version !== SCENE_DOCUMENT_VERSION) {
    errors.push(`Unsupported version: ${doc.version}`);
  }
  
  if (!doc.id || typeof doc.id !== 'string') {
    errors.push('Missing or invalid id');
  }
  
  if (!doc.title || typeof doc.title !== 'string') {
    errors.push('Missing or invalid title');
  }
  
  if (!Array.isArray(doc.scenes)) {
    errors.push('Missing or invalid scenes array');
  } else {
    for (let i = 0; i < doc.scenes.length; i++) {
      const scene = doc.scenes[i];
      if (!scene.id || typeof scene.id !== 'string') {
        errors.push(`Scene ${i}: missing or invalid id`);
      }
      if (!Array.isArray(scene.shots)) {
        errors.push(`Scene ${i}: missing or invalid shots array`);
      } else {
        for (let j = 0; j < scene.shots.length; j++) {
          const shot = scene.shots[j];
          if (!shot.id || typeof shot.id !== 'string') {
            errors.push(`Scene ${i} shot ${j}: missing or invalid id`);
          }
          if (typeof shot.durationSec !== 'number' || shot.durationSec <= 0) {
            errors.push(`Scene ${i} shot ${j}: invalid durationSec`);
          }
        }
      }
    }
    
    if (!Array.isArray(doc.anchors)) {
      errors.push('Missing or invalid anchors array');
    }
    
    if (!Array.isArray(doc.dataPacks)) {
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
