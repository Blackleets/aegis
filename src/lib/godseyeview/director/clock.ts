/**
 * @module lib/godseyeview/director/clock
 * @description Clock utilities for cinematic tours
 */

/**
 * Clock utilities for managing playback timing
 */

export interface DirectorClock {
  now: () => number;
  start: () => void;
  stop: () => void;
  reset: () => void;
  isRunning: () => boolean;
  getElapsed: () => number;
}

/**
 * Create a director clock
 */
export function createDirectorClock(): DirectorClock {
  let startTime = 0;
  let pausedTime = 0;
  let running = false;
  
  return {
    now: () => Date.now(),
    start: () => {
      if (!running) {
        startTime = Date.now() - pausedTime;
        running = true;
      }
    },
    stop: () => {
      if (running) {
        pausedTime = Date.now() - startTime;
        running = false;
      }
    },
    reset: () => {
      pausedTime = 0;
      running = false;
    },
    isRunning: () => running,
    getElapsed: () => running ? Date.now() - startTime : pausedTime,
  };
}

/**
 * Frame rate controller for smooth animation
 */
export class FrameRateController {
  private targetFps: number;
  private lastFrameTime: number = 0;
  private frameCount: number = 0;
  private lastFpsUpdate: number = 0;
  private currentFps: number = 60;
  
  constructor(targetFps: number = 60) {
    this.targetFps = targetFps;
  }
  
  tick(): { shouldRender: boolean; deltaTime: number; fps: number } {
    const now = performance.now();
    const deltaTime = now - this.lastFrameTime;
    this.lastFrameTime = now;
    
    this.frameCount++;
    if (now - this.lastFpsUpdate >= 1000) {
      this.currentFps = this.frameCount;
      this.frameCount = 0;
      this.lastFpsUpdate = now;
    }
    
    const frameTime = 1000 / this.targetFps;
    const shouldRender = deltaTime >= frameTime * 0.9; // Allow 10% margin
    
    return { shouldRender, deltaTime, fps: this.currentFps };
  }
  
  getFps(): number {
    return this.currentFps;
  }
  
  setTargetFps(fps: number) {
    this.targetFps = Math.max(1, Math.min(120, fps));
  }
}

/**
 * Animation frame scheduler
 */
export class AnimationScheduler {
  private callbacks: Map<number, { callback: (time: number) => void; running: boolean }> = new Map();
  private nextId = 1;
  private running = false;
  private animationFrame: number | null = null;
  
  start(): void {
    if (this.running) return;
    this.running = true;
    this.tick();
  }
  
  stop(): void {
    this.running = false;
    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }
  
  add(callback: (time: number) => void): number {
    const id = Date.now() + Math.random();
    this.callbacks.set(id, { callback, running: true });
    if (!this.running) this.start();
    return id;
  }
  
  remove(id: number): boolean {
    return this.callbacks.delete(id);
  }
  
  private tick = (time: number) => {
    if (!this.running) return;
    
    for (const [, { callback, running }] of this.callbacks) {
      if (running) callback(time);
    }
    
    this.animationFrame = requestAnimationFrame(this.tick);
  }
  
  pause(id: number): void {
    const entry = this.callbacks.get(id);
    if (entry) entry.running = false;
  }
  
  resume(id: number): void {
    const entry = this.callbacks.get(id);
    if (entry) entry.running = true;
  }
  
  clear(): void {
    this.callbacks.clear();
    this.stop();
  }
}

export default {
  createDirectorClock,
  FrameRateController,
  AnimationScheduler,
};
