/**
 * @module lib/godseyeview/director/sharing
 * @description Scene sharing utilities for cinematic tours
 */

import type { SceneDocument, ScenePack } from './types';

/**
 * Share a scene pack via URL
 */
export function createShareUrl(pack: { id: string; sceneDocument: SceneDocument }): string {
  const data = {
    v: 1,
    scene: pack.sceneDocument,
  };
  
  const encoded = btoa(JSON.stringify(data));
  return `${window.location.origin}/director?scene=${encoded}`;
}

/**
 * Parse a shared scene URL
 */
export function parseShareUrl(url: string): { scene: SceneDocument } | null {
  try {
    const urlObj = new URL(url);
    const encoded = urlObj.searchParams.get('scene');
    if (!encoded) return null;
    
    const decoded = atob(encoded);
    const data = JSON.parse(decoded);
    
    if (data.v !== 1 || !data.scene) return null;
    
    return { scene: data.scene as SceneDocument };
  } catch {
    return null;
  }
}

/**
 * Generate a QR code for a scene share URL
 */
export async function generateShareQrCode(url: string, size = 256): Promise<string> {
  // This would use a QR code library
  // For now, return a placeholder
  return `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle">QR Code for ${url}</text></svg>`;
}

/**
 * Share a scene via Web Share API
 */
export async function shareScene(pack: ScenePack): Promise<boolean> {
  const url = createShareUrl({ id: pack.id, sceneDocument: pack.sceneDocument });
  
  if (navigator.share) {
    try {
      await navigator.share({
        title: pack.title,
        text: `Check out this AEGIS scene: ${pack.title}`,
        url,
      });
      return true;
    } catch {
      return false;
    }
  }
  
  // Fallback: copy to clipboard
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Create a scene embed code for embedding in websites
 */
export function createEmbedCode(pack: { id: string; title: string }, options: { width?: number; height?: number; allowFullscreen?: boolean } = {}): string {
  const url = createShareUrl({ id: pack.id, sceneDocument: {} as SceneDocument });
  const width = options.width || 800;
  const height = options.height || 600;
  const allowFullscreen = options.allowFullscreen !== false;
  
  return `<iframe src="${url}?embed=1" width="${width}" height="${height}" ${allowFullscreen ? 'allowfullscreen' : ''} frameborder="0" style="border: none; border-radius: 8px;"></iframe>`;
}

/**
 * Create a scene preview image
 */
export async function createScenePreview(sceneDoc: SceneDocument, options: { width?: number; height?: number } = {}): Promise<string> {
  // This would render the scene to a canvas and return a data URL
  // For now, return a placeholder
  const width = options.width || 800;
  const height = options.height || 450;
  
  return `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#1a1a1a"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" fill="white" font-family="system-ui" font-size="16">${sceneDoc.title || 'Scene Preview'}</text></svg>`;
}

const sharingExports = {
  createShareUrl,
  parseShareUrl,
  generateShareQrCode,
  shareScene,
  createEmbedCode,
  createScenePreview,
};

export default sharingExports;
