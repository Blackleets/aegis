/**
 * @module lib/godseyeview/director/packs
 * @description Scene packs and data packs for cinematic tours
 */

import { parseSceneDocument, stringifySceneDocument } from './document';

/**
 * Data pack types
 */
export type DataPackType = 'camera' | 'route' | 'weather' | 'layer' | 'annotation' | 'data';

/**
 * Data pack structure
 */
export interface DataPack {
  id: string;
  type: DataPackType;
  title: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
  data: Record<string, unknown>;
  version: number;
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
  sceneDocument: any;
  thumbnail?: string;
  tags?: string[];
  author?: string;
}

/**
 * Create a data pack
 */
export function createDataPack(type: DataPackType, title: string, data: Record<string, unknown>): DataPack {
  return {
    id: generateId(),
    type,
    title,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    data,
    version: 1,
  };
}

/**
 * Create a scene pack from a scene document
 */
export function createScenePack(sceneDoc: any, metadata: Partial<ScenePack> = {}): ScenePack {
  return {
    id: generateId(),
    title: metadata.title || sceneDoc.title || 'Untitled Scene',
    description: metadata.description,
    version: 1,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    sceneDocument: sceneDoc,
    thumbnail: metadata.thumbnail,
    tags: metadata.tags,
    author: metadata.author,
  };
}

/**
 * Serialize a scene pack for sharing
 */
export function serializeScenePack(pack: ScenePack): string {
  return JSON.stringify({
    ...pack,
    sceneDocument: pack.sceneDocument,
  }, null, 2);
}

/**
 * Deserialize a scene pack
 */
export function deserializeScenePack(json: string): ScenePack {
  const data = JSON.parse(json);
  if (!data.id || !data.sceneDocument) {
    throw new Error('Invalid scene pack');
  }
  return data;
}

/**
 * Export a scene pack as a downloadable file
 */
export function exportScenePack(pack: ScenePack, filename?: string): void {
  const json = serializeScenePack(pack);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `${pack.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.gevscene`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Import a scene pack from a file
 */
export function importScenePack(file: File): Promise<ScenePack> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = reader.result as string;
        const pack = deserializeScenePack(json);
        resolve(pack);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

/**
 * Generate a unique ID
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Pack registry for managing installed packs
 */
export class PackRegistry {
  private packs = new Map<string, ScenePack>();
  private storageKey = 'aegis.director.packs';
  
  constructor() {
    this.load();
  }
  
  load(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const packs = JSON.parse(stored);
        for (const pack of packs) {
          this.packs.set(pack.id, pack);
        }
      }
    } catch {}
  }
  
  save(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(Array.from(this.packs.values())));
    } catch {}
  }
  
  add(pack: ScenePack): void {
    this.packs.set(pack.id, pack);
    this.save();
  }
  
  remove(id: string): boolean {
    const result = this.packs.delete(id);
    if (result) this.save();
    return result;
  }
  
  get(id: string): ScenePack | undefined {
    return this.packs.get(id);
  }
  
  list(): ScenePack[] {
    return Array.from(this.packs.values());
  }
  
  clear(): void {
    this.packs.clear();
    this.save();
  }
}

export default {
  createDataPack,
  createScenePack,
  serializeScenePack,
  deserializeScenePack,
  exportScenePack,
  importScenePack,
  PackRegistry,
};
