import { describe, it, expect, vi, beforeEach } from 'vitest';

interface MockMap {
  getSource: ReturnType<typeof vi.fn>;
  getLayer: ReturnType<typeof vi.fn>;
  getStyle: ReturnType<typeof vi.fn>;
  addSource: ReturnType<typeof vi.fn>;
  addLayer: ReturnType<typeof vi.fn>;
  setLayoutProperty: ReturnType<typeof vi.fn>;
  setTerrain: ReturnType<typeof vi.fn>;
  setSky: ReturnType<typeof vi.fn>;
  setFog: ReturnType<typeof vi.fn>;
  setLight: ReturnType<typeof vi.fn>;
}

// Mock maplibre-gl
const mockMap: MockMap = {
  getSource: vi.fn((id: string) => (id === 'carto' ? { type: 'vector' } : undefined)),
  getLayer: vi.fn((id: string) => (id === 'user-route-glow' ? { id: 'user-route-glow' } : undefined)),
  getStyle: vi.fn(() => ({ layers: [{ type: 'symbol', id: 'first-symbol' }] })),
  addSource: vi.fn(),
  addLayer: vi.fn(),
  setLayoutProperty: vi.fn(),
  setTerrain: vi.fn(),
  setSky: vi.fn(),
  setFog: vi.fn(),
  setLight: vi.fn(),
};

vi.mock('maplibre-gl', () => ({
  Map: vi.fn(() => mockMap),
}));

describe('navigation-terrain', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMap.getSource.mockImplementation((id: string) => (id === 'carto' ? { type: 'vector' } : undefined));
    mockMap.getLayer.mockImplementation((id: string) => (id === 'user-route-glow' ? { id: 'user-route-glow' } : undefined));
  });

  it('exports applyNavigationAtmosphere function', async () => {
    const { applyNavigationAtmosphere } = await import('@/lib/navigation-terrain');
    expect(typeof applyNavigationAtmosphere).toBe('function');
  });

  it('exports ensureNavigationTerrain function', async () => {
    const { ensureNavigationTerrain } = await import('@/lib/navigation-terrain');
    expect(typeof ensureNavigationTerrain).toBe('function');
  });

  it('exports clearNavigationTerrain function', async () => {
    const { clearNavigationTerrain } = await import('@/lib/navigation-terrain');
    expect(typeof clearNavigationTerrain).toBe('function');
  });

  it('applyNavigationAtmosphere calls setSky with correct config', async () => {
    const { applyNavigationAtmosphere } = await import('@/lib/navigation-terrain');
    applyNavigationAtmosphere(mockMap as unknown as Parameters<typeof applyNavigationAtmosphere>[0]);

    expect(mockMap.setSky).toHaveBeenCalledWith({
      'sky-color': '#071422',
      'sky-horizon-blend': 0.72,
      'horizon-color': '#1c5b78',
      'horizon-fog-blend': 0.82,
      'fog-color': '#0c1c28',
      'fog-ground-blend': 0.46,
      'atmosphere-blend': 0.68,
    });
  });

  it('applyNavigationAtmosphere calls setFog with correct config', async () => {
    const { applyNavigationAtmosphere } = await import('@/lib/navigation-terrain');
    applyNavigationAtmosphere(mockMap as unknown as Parameters<typeof applyNavigationAtmosphere>[0]);

    expect(mockMap.setFog).toHaveBeenCalledWith({
      color: 'rgba(8, 22, 32, 0.42)',
      'high-color': 'rgba(28, 84, 110, 0.28)',
      'space-color': 'rgba(4, 10, 18, 0.9)',
      'horizon-blend': 0.18,
      'star-intensity': 0,
    });
  });

  it('applyNavigationAtmosphere calls setLight with correct config', async () => {
    const { applyNavigationAtmosphere } = await import('@/lib/navigation-terrain');
    applyNavigationAtmosphere(mockMap as unknown as Parameters<typeof applyNavigationAtmosphere>[0]);

    expect(mockMap.setLight).toHaveBeenCalledWith({
      anchor: 'viewport',
      color: '#d7eef2',
      intensity: 0.52,
      position: [1.18, 210, 42],
    });
  });

  it('ensureNavigationTerrain adds terrain source when missing', async () => {
    const { ensureNavigationTerrain } = await import('@/lib/navigation-terrain');
    ensureNavigationTerrain(mockMap as unknown as Parameters<typeof ensureNavigationTerrain>[0]);

    expect(mockMap.addSource).toHaveBeenCalledWith('aegis-nav-terrain', {
      type: 'raster-dem',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      encoding: 'terrarium',
      tileSize: 256,
      maxzoom: 15,
    });
  });

  it('ensureNavigationTerrain adds hillshade layer when missing', async () => {
    const { ensureNavigationTerrain } = await import('@/lib/navigation-terrain');
    ensureNavigationTerrain(mockMap as unknown as Parameters<typeof ensureNavigationTerrain>[0]);

    expect(mockMap.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'aegis-nav-hillshade',
        type: 'hillshade',
        source: 'aegis-nav-terrain',
      }),
      'first-symbol'
    );
  });

  it('ensureNavigationTerrain adds road boost layer', async () => {
    const { ensureNavigationTerrain } = await import('@/lib/navigation-terrain');
    ensureNavigationTerrain(mockMap as unknown as Parameters<typeof ensureNavigationTerrain>[0]);

    // Road boost layer should be added after hillshade
    const addLayerCalls = mockMap.addLayer.mock.calls;
    expect(addLayerCalls.length).toBeGreaterThanOrEqual(2);
    
    const roadBoostCall = addLayerCalls.find(call => 
      call[0] && typeof call[0] === 'object' && 'id' in call[0] && call[0].id === 'aegis-nav-road-boost'
    );
    expect(roadBoostCall).toBeDefined();
    expect(roadBoostCall![0]).toMatchObject({
      id: 'aegis-nav-road-boost',
      type: 'line',
      source: 'carto',
      'source-layer': 'transportation',
      minzoom: 12,
      layout: {
        visibility: 'none',
        'line-cap': 'round',
        'line-join': 'round',
      },
      paint: {
        'line-color': '#4b6b7a',
        'line-opacity': 0.42,
        'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.1, 15, 3.2, 17, 6.4, 19, 12],
      },
    });
    // beforeId is 'user-route-glow' because that layer exists in mock
    expect(roadBoostCall![1]).toBe('user-route-glow');
  });

  it('ensureNavigationTerrain sets terrain with exaggeration', async () => {
    const { ensureNavigationTerrain } = await import('@/lib/navigation-terrain');
    ensureNavigationTerrain(mockMap as unknown as Parameters<typeof ensureNavigationTerrain>[0]);

    expect(mockMap.setTerrain).toHaveBeenCalledWith({
      source: 'aegis-nav-terrain',
      exaggeration: 2.8,
    });
  });

  it('clearNavigationTerrain clears terrain and hides road boost', async () => {
    const { clearNavigationTerrain } = await import('@/lib/navigation-terrain');
    mockMap.getLayer.mockReturnValue({ id: 'aegis-nav-road-boost' });

    clearNavigationTerrain(mockMap as unknown as Parameters<typeof clearNavigationTerrain>[0]);

    expect(mockMap.setTerrain).toHaveBeenCalledWith(null);
    expect(mockMap.setLayoutProperty).toHaveBeenCalledWith('aegis-nav-road-boost', 'visibility', 'none');
  });

  it('constants are correctly defined', async () => {
    const mod = await import('@/lib/navigation-terrain');
    // These are not exported but we can verify the module loads
    expect(mod.applyNavigationAtmosphere).toBeDefined();
    expect(mod.ensureNavigationTerrain).toBeDefined();
    expect(mod.clearNavigationTerrain).toBeDefined();
  });
});
