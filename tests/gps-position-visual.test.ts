import { beforeEach, describe, expect, it } from 'vitest';

import { getGpsPulseFrame, resetGpsVisualSmoothing } from '../src/lib/gps-position-visual';

describe('GPS position visual', () => {
  beforeEach(() => {
    resetGpsVisualSmoothing();
  });

  it('maps real accuracy into clear quality states', () => {
    expect(getGpsPulseFrame(0, 8).quality).toBe('precise');
    expect(getGpsPulseFrame(0, 30).quality).toBe('usable');
    expect(getGpsPulseFrame(0, 80).quality).toBe('weak');
    expect(getGpsPulseFrame(0, null).quality).toBe('unknown');
  });

  it('expands and fades during a pulse cycle', () => {
    const start = getGpsPulseFrame(0, 10);
    const middle = getGpsPulseFrame(900, 10);
    expect(middle.pulseRadius).toBeGreaterThan(start.pulseRadius);
    expect(middle.pulseOpacity).toBeLessThan(start.pulseOpacity);
  });

  it('clamps the visual accuracy radius for precise quality', () => {
    // precise: base=6, multiplier=0.25, max=28
    // accuracy=1 -> 6 + 1*0.25 = 6.25
    expect(getGpsPulseFrame(0, 1).accuracyRadius).toBeCloseTo(6.25, 1);
    // accuracy=1000 -> weak quality (base=10, max=40)
    expect(getGpsPulseFrame(0, 1000).accuracyRadius).toBe(40);
  });
});
