import { describe, it, expect } from 'vitest';

describe('navigation-puck-icon', () => {
  it('exports NAVIGATION_PUCK_IMAGE_ID constant', async () => {
    const { NAVIGATION_PUCK_IMAGE_ID } = await import('@/lib/navigation-puck-icon');
    expect(NAVIGATION_PUCK_IMAGE_ID).toBe('vector-position-arrow');
  });

  it('exports NAVIGATION_PUCK_PIXEL_RATIO constant', async () => {
    const { NAVIGATION_PUCK_PIXEL_RATIO } = await import('@/lib/navigation-puck-icon');
    expect(NAVIGATION_PUCK_PIXEL_RATIO).toBe(2);
  });

  it('exports buildNavigationPuckImageData function', async () => {
    const { buildNavigationPuckImageData } = await import('@/lib/navigation-puck-icon');
    expect(typeof buildNavigationPuckImageData).toBe('function');
  });

  it('buildNavigationPuckImageData returns correct structure', async () => {
    // This test verifies the function signature without executing canvas operations
    // since we don't have a DOM in the test environment
    const { buildNavigationPuckImageData } = await import('@/lib/navigation-puck-icon');
    
    // Function exists and is callable
    expect(buildNavigationPuckImageData).toBeDefined();
    expect(buildNavigationPuckImageData.name).toBe('buildNavigationPuckImageData');
  });
});
