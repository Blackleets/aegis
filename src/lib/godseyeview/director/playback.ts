/**
 * @module lib/godseyeview/director/playback
 * @description Playback controller for cinematic tours
 */

import type { PlaybackState, ShotTimeline, SceneDocument, Shot, DirectorRenderer } from './types';

/**
 * Playback controller for cinematic tours
 */
export class PlaybackController {
  private scene: SceneDocument | null = null;
  private timeline: ShotTimeline[] = [];
  private state: PlaybackState = {
    playing: false,
    currentTime: 0,
    duration: 0,
    progress: 0,
    currentShot: null,
    speed: 1,
  };
  
  private animationFrame: number | null = null;
  private startTime = 0;
  private pausedTime = 0;
  private listeners: Set<(_state: PlaybackState) => void> = new Set();
  
  constructor(private _renderer: DirectorRenderer) {}
  
  loadScene(scene: SceneDocument): void {
    this.scene = scene;
    this.timeline = this.buildTimeline(scene);
    this.state.duration = this.getSceneDuration();
    this.state.currentTime = 0;
    this.state.progress = 0;
    this.state.currentShot = this.timeline[0]?.shotId || null;
    this.notify();
  }
  
  private buildTimeline(scene: SceneDocument): ShotTimeline[] {
    let currentTime = 0;
    return scene.scenes.flatMap(s => 
      s.shots.map((shot: Shot) => {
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
      })
    );
  }
  
  private getSceneDuration(): number {
    return Math.max(...this.timeline.map(e => e.endTime), 0);
  }
  
  play(): void {
    if (this.state.playing) return;
    this.state.playing = true;
    this.animate();
    this.notify();
  }
  
  pause(): void {
    if (!this.state.playing) return;
    this.state.playing = false;
    this.notify();
  }
  
  stop(): void {
    this.pause();
    this.seek(0);
  }
  
  seek(timeSec: number): void {
    const clamped = Math.max(0, Math.min(this.state.duration, timeSec));
    this.state.currentTime = clamped;
    this.state.progress = clamped / this.state.duration;
    this.state.currentShot = this.getShotAtTime(clamped);
    this.renderFrame(clamped);
    this.notify();
  }
  
  setSpeed(speed: number): void {
    this.state.speed = Math.max(0.1, Math.min(4, speed));
    this.notify();
  }
  
  nextShot(): void {
    const currentIndex = this.timeline.findIndex(e => e.shotId === this.state.currentShot);
    if (currentIndex >= 0 && currentIndex < this.timeline.length - 1) {
      this.seek(this.timeline[currentIndex + 1].startTime);
    }
  }
  
  previousShot(): void {
    const currentIndex = this.timeline.findIndex(e => e.shotId === this.state.currentShot);
    if (currentIndex > 0) {
      this.seek(this.timeline[currentIndex - 1].startTime);
    }
  }
  
  onChange(listener: (_state: PlaybackState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  
  getState(): Readonly<PlaybackState> {
    return { ...this.state };
  }
  
  private animate = () => {
    if (!this.state.playing || !this.scene) return;
    
    const now = performance.now();
    if (!this.startTime) this.startTime = now;
    
    const elapsed = (now - this.startTime) / 1000 * this.state.speed;
    this.state.currentTime = Math.min(this.state.duration, this.pausedTime + elapsed);
    this.state.progress = this.state.currentTime / this.state.duration;
    this.state.currentShot = this.getShotAtTime(this.state.currentTime);
    
    this.renderFrame(this.state.currentTime);
    this.notify();
    
    if (this.state.currentTime >= this.state.duration) {
      this.pause();
      return;
    }
    
    requestAnimationFrame(this.animate);
  }
  
  private getShotAtTime(timeSec: number): string | null {
    for (const entry of this.timeline) {
      if (timeSec >= entry.startTime && timeSec < entry.endTime) {
        return entry.shotId;
      }
    }
    return this.timeline[this.timeline.length - 1]?.shotId || null;
  }
  
  private renderFrame(timeSec: number): void {
    const shotId = this.getShotAtTime(timeSec);
    if (!shotId || !this.scene) return;
    
    // Find shot across all scenes
    let shot: Shot | undefined;
    for (const scene of this.scene.scenes) {
      shot = scene.shots.find((s: Shot) => s.id === shotId);
      if (shot) break;
    }
    if (!shot) return;
    
    // Calculate progress within the shot
    const entry = this.timeline.find(e => e.shotId === shotId);
    if (!entry) return;
    
    const shotElapsed = timeSec - entry.startTime;
    const progress = Math.min(1, Math.max(0, shotElapsed / entry.duration));
    
    // Render the shot at this progress
    // This would call the renderer's camera.setView with interpolated pose
    // For now, just log in development
    if (process.env.NODE_ENV === 'development') {
      console.info('Rendering shot:', shotId, 'progress:', progress);
    }
  }
  
  private notify(): void {
    for (const listener of this.listeners) {
      listener({ ...this.state });
    }
  }
}

export default { PlaybackController };
