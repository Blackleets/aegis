export type GpsVisualQuality = 'precise' | 'usable' | 'weak' | 'unknown';

export interface GpsPulseFrame {
  quality: GpsVisualQuality;
  color: string;
  pulseRadius: number;
  pulseOpacity: number;
  accuracyRadius: number;
  coreRadius: number;
  coreOpacity: number;
  strokeWidth: number;
}

const QUALITY_CONFIG: Record<GpsVisualQuality, {
  color: string;
  basePulseRadius: number;
  maxPulseRadius: number;
  accuracyMultiplier: number;
  accuracyBase: number;
  accuracyMax: number;
  coreRadius: number;
  coreOpacity: number;
  strokeWidth: number;
}> = {
  precise: {
    color: '#22D3EE',      // cyan-400
    basePulseRadius: 8,
    maxPulseRadius: 22,
    accuracyMultiplier: 0.25,
    accuracyBase: 6,
    accuracyMax: 28,
    coreRadius: 2.8,
    coreOpacity: 0.95,
    strokeWidth: 1.5,
  },
  usable: {
    color: '#34D399',      // emerald-400
    basePulseRadius: 9,
    maxPulseRadius: 26,
    accuracyMultiplier: 0.3,
    accuracyBase: 8,
    accuracyMax: 34,
    coreRadius: 3.0,
    coreOpacity: 0.9,
    strokeWidth: 1.5,
  },
  weak: {
    color: '#FBBF24',      // amber-400
    basePulseRadius: 10,
    maxPulseRadius: 30,
    accuracyMultiplier: 0.35,
    accuracyBase: 10,
    accuracyMax: 40,
    coreRadius: 3.2,
    coreOpacity: 0.85,
    strokeWidth: 1.5,
  },
  unknown: {
    color: '#94A3B8',      // slate-400
    basePulseRadius: 7,
    maxPulseRadius: 18,
    accuracyMultiplier: 0.0,
    accuracyBase: 12,
    accuracyMax: 12,
    coreRadius: 2.5,
    coreOpacity: 0.7,
    strokeWidth: 1,
  },
};

const PULSE_CYCLE_MS = 2000; // 2 second cycle for smoother feel
const ACCURACY_SMOOTHING = 0.08; // Smooth accuracy radius changes

let lastAccuracyRadius = 0;
let lastAccuracyTime = 0;

/**
 * Returns the current GPS pulse frame with smooth interpolation.
 * Uses easing for organic feel, clamps values to config ranges.
 */
export function getGpsPulseFrame(elapsedMs: number, accuracyMeters: number | null): GpsPulseFrame {
  const safeElapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  const cycle = (safeElapsed % PULSE_CYCLE_MS) / PULSE_CYCLE_MS;
  
  // Smooth easing for pulse (ease-out for organic feel)
  const easedCycle = 1 - Math.pow(1 - cycle, 2.5);
  
  const quality = accuracyMeters === null || !Number.isFinite(accuracyMeters)
    ? 'unknown'
    : accuracyMeters <= 12
      ? 'precise'
      : accuracyMeters <= 35
        ? 'usable'
        : 'weak';
  
  const config = QUALITY_CONFIG[quality];
  
  // Pulse radius with easing
  const pulseRadius = config.basePulseRadius + easedCycle * (config.maxPulseRadius - config.basePulseRadius);
  // Pulse opacity: fade out smoothly
  const pulseOpacity = Math.max(0, 0.35 * (1 - easedCycle) ** 1.5);
  
  // Accuracy radius with temporal smoothing
  let accuracyRadius = config.accuracyBase;
  if (quality !== 'unknown' && accuracyMeters !== null) {
    const targetRadius = Math.min(
      config.accuracyMax,
      Math.max(config.accuracyBase, config.accuracyBase + accuracyMeters * config.accuracyMultiplier)
    );
    
    const now = Date.now();
    if (lastAccuracyTime > 0) {
      const dt = Math.min(now - lastAccuracyTime, 200);
      const alpha = 1 - Math.exp(-ACCURACY_SMOOTHING * dt);
      accuracyRadius = lastAccuracyRadius + (targetRadius - lastAccuracyRadius) * alpha;
    } else {
      accuracyRadius = targetRadius;
    }
    lastAccuracyRadius = accuracyRadius;
    lastAccuracyTime = now;
  }
  
  return {
    quality,
    color: config.color,
    pulseRadius,
    pulseOpacity,
    accuracyRadius,
    coreRadius: config.coreRadius,
    coreOpacity: config.coreOpacity,
    strokeWidth: config.strokeWidth,
  };
}

/**
 * Reset the accuracy smoothing state (call when GPS source changes).
 */
export function resetGpsVisualSmoothing(): void {
  lastAccuracyRadius = 0;
  lastAccuracyTime = 0;
}

/**
 * Get quality label for display.
 */
export function getGpsQualityLabel(quality: GpsVisualQuality, locale: 'en' | 'es' = 'es'): string {
  const labels: Record<GpsVisualQuality, { en: string; es: string }> = {
    precise: { en: 'Precise', es: 'Preciso' },
    usable: { en: 'Good', es: 'Bueno' },
    weak: { en: 'Weak', es: 'Débil' },
    unknown: { en: 'No signal', es: 'Sin señal' },
  };
  return labels[quality][locale];
}