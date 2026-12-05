import { describe, it, expect } from 'vitest';

describe('map-tiles', () => {
  it('exports MapTileProvider type with all providers', () => {
    const providers: import('@/lib/map-tiles').MapTileProvider[] = [
      'carto-dark',
      'carto-light',
      'stadia-alidade-smooth-dark',
      'stadia-alidade-smooth',
      'stadia-osm-bright',
      'maptiler-dark',
      'maptiler-basic',
      'maptiler-satellite',
      'custom',
    ];
    expect(providers).toHaveLength(9);
  });

  it('exports MAP_TILE_CONFIGS with all providers', async () => {
    const { MAP_TILE_CONFIGS } = await import('@/lib/map-tiles');
    const providers: import('@/lib/map-tiles').MapTileProvider[] = [
      'carto-dark',
      'carto-light',
      'stadia-alidade-smooth-dark',
      'stadia-alidade-smooth',
      'stadia-osm-bright',
      'maptiler-dark',
      'maptiler-basic',
      'maptiler-satellite',
      'custom',
    ];

    providers.forEach((provider) => {
      const config = MAP_TILE_CONFIGS[provider];
      expect(config).toBeDefined();
      expect(config.id).toBe(provider);
      expect(config.name).toBeTruthy();
      // custom provider has empty styleUrl
      if (provider !== 'custom') {
        expect(config.styleUrl).toBeTruthy();
      }
      expect(config.attribution).toBeTruthy();
      expect(typeof config.isDark).toBe('boolean');
      expect(typeof config.requiresKey).toBe('boolean');
      expect(config.description).toBeTruthy();
    });
  });

  it('Carto providers do not require API key', async () => {
    const { MAP_TILE_CONFIGS } = await import('@/lib/map-tiles');
    expect(MAP_TILE_CONFIGS['carto-dark'].requiresKey).toBe(false);
    expect(MAP_TILE_CONFIGS['carto-light'].requiresKey).toBe(false);
  });

  it('Stadia providers do not require API key', async () => {
    const { MAP_TILE_CONFIGS } = await import('@/lib/map-tiles');
    expect(MAP_TILE_CONFIGS['stadia-alidade-smooth-dark'].requiresKey).toBe(false);
    expect(MAP_TILE_CONFIGS['stadia-alidade-smooth'].requiresKey).toBe(false);
    expect(MAP_TILE_CONFIGS['stadia-osm-bright'].requiresKey).toBe(false);
  });

  it('MapTiler providers require API key', async () => {
    const { MAP_TILE_CONFIGS } = await import('@/lib/map-tiles');
    expect(MAP_TILE_CONFIGS['maptiler-dark'].requiresKey).toBe(true);
    expect(MAP_TILE_CONFIGS['maptiler-dark'].keyEnvVar).toBe('MAPTILER_API_KEY');
    expect(MAP_TILE_CONFIGS['maptiler-basic'].requiresKey).toBe(true);
    expect(MAP_TILE_CONFIGS['maptiler-satellite'].requiresKey).toBe(true);
  });

  it('Custom provider has empty styleUrl and no key requirement', async () => {
    const { MAP_TILE_CONFIGS } = await import('@/lib/map-tiles');
    expect(MAP_TILE_CONFIGS['custom'].styleUrl).toBe('');
    expect(MAP_TILE_CONFIGS['custom'].requiresKey).toBe(false);
  });

  it('Dark providers are correctly marked', async () => {
    const { MAP_TILE_CONFIGS } = await import('@/lib/map-tiles');
    expect(MAP_TILE_CONFIGS['carto-dark'].isDark).toBe(true);
    expect(MAP_TILE_CONFIGS['stadia-alidade-smooth-dark'].isDark).toBe(true);
    expect(MAP_TILE_CONFIGS['maptiler-dark'].isDark).toBe(true);
    expect(MAP_TILE_CONFIGS['carto-light'].isDark).toBe(false);
    expect(MAP_TILE_CONFIGS['stadia-alidade-smooth'].isDark).toBe(false);
  });
});
