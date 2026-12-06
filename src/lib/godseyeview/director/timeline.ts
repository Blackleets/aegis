/**
 * @module lib/godseyeview/director/timeline
 * @description Timeline utilities for cinematic tours
 */

/**
 * Timeline utilities for managing shot timing
 */

export interface ShotTimeline {
  shotId: string;
  startTime: number; // seconds from scene start
  endTime: number;   // seconds from scene start
  duration: number;
  holdSec: number;
}

/**
 * Build a timeline from a scene's shots
 */
export function buildTimeline(scene: { shots: Array<{ id: string; durationSec: number; holdSec: number }> }): ShotTimeline[] {
  let currentTime = 0;
  return scene.shots.map(shot => {
    const startTime = currentTime;
    const endTime = currentTime + shot.durationSec + shot.holdSec;
    currentTime = endTime;
    return {
      shotId: shot.id,
      startTime,
      endTime,
      duration: shot.durationSec,
      holdSec: shot.holdSec,
    };
  });
}

/**
 * Get the shot at a given time
 */
export function getShotAtTime(timeline: Array<{ shotId: string; startTime: number; endTime: number }>, timeSec: number): string | null {
  for (const entry of timeline) {
    if (timeSec >= entry.startTime && timeSec < entry.endTime) {
      return entry.shotId;
    }
  }
  return null;
}

/**
 * Get the progress within a shot (0-1)
 */
export function getShotProgress(timeline: Array<{ shotId: string; startTime: number; endTime: number; duration: number }>, shotId: string, timeSec: number): number {
  const entry = timeline.find(e => e.shotId === shotId);
  if (!entry) return 0;
  
  const elapsed = timeSec - entry.startTime;
  if (elapsed <= 0) return 0;
  if (elapsed >= entry.duration) return 1;
  return Math.min(1, Math.max(0, elapsed / entry.duration));
}

/**
 * Get total scene duration
 */
export function getSceneDuration(timeline: Array<{ endTime: number }>): number {
  return Math.max(...timeline.map(e => e.endTime), 0);
}

/**
 * Find next/previous shot
 */
export function getAdjacentShot(timeline: Array<{ shotId: string }>, currentShotId: string, direction: 'next' | 'prev'): string | null {
  const index = timeline.findIndex(e => e.shotId === currentShotId);
  if (index === -1) return null;
  
  const targetIndex = direction === 'next' ? index + 1 : index - 1;
  if (targetIndex < 0 || targetIndex >= timeline.length) return null;
  
  return timeline[targetIndex].shotId;
}

export default {
  buildTimeline,
  getShotAtTime,
  getShotProgress,
  getSceneDuration,
  getAdjacentShot,
};
