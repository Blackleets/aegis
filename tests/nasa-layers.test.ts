import { describe, it, expect } from 'vitest';

describe('nasa-layers', () => {
  it('exports NASA_LAYERS array with 24 layers', async () => {
    const { NASA_LAYERS } = await import('@/lib/nasa-layers');
    expect(NASA_LAYERS).toHaveLength(24);
  });

  it('each layer has required fields', async () => {
    const { NASA_LAYERS } = await import('@/lib/nasa-layers');

    NASA_LAYERS.forEach((layer) => {
      expect(layer.id).toBeTruthy();
      expect(layer.category).toBeTruthy();
      expect(layer.name).toBeTruthy();
      expect(layer.name.en).toBeTruthy();
      expect(layer.name.es).toBeTruthy();
      expect(layer.description).toBeTruthy();
      expect(layer.description.en).toBeTruthy();
      expect(layer.description.es).toBeTruthy();
      expect(layer.source).toBeTruthy();
      expect(layer.url).toBeTruthy();
      expect(layer.format).toMatch(/^(wmts|wms|geojson|csv)$/);
      expect(layer.attribution).toBeTruthy();
      expect(typeof layer.opacity).toBe('number');
      expect(layer.opacity).toBeGreaterThan(0);
      expect(layer.opacity).toBeLessThanOrEqual(1);
    });
  });

  it('exports NASA_CATEGORIES with 8 unique categories', async () => {
    const { NASA_CATEGORIES, NASA_LAYERS } = await import('@/lib/nasa-layers');
    const expectedCategories = [
      'FIRMS',
      'GIBS/WMTS',
      'Air Quality',
      'Precipitation',
      'Ocean',
      'Space Weather',
      'EONET',
    ];

    expect(NASA_CATEGORIES).toEqual(expect.arrayContaining(expectedCategories));
    expect(new Set(NASA_CATEGORIES).size).toBe(NASA_CATEGORIES.length);

    // Verify all layers' categories are in NASA_CATEGORIES
    NASA_LAYERS.forEach((layer) => {
      expect(NASA_CATEGORIES).toContain(layer.category);
    });
  });

  it('FIRMS category has 3 layers', async () => {
    const { NASA_LAYERS } = await import('@/lib/nasa-layers');
    const firmsLayers = NASA_LAYERS.filter((l) => l.category === 'FIRMS');
    expect(firmsLayers).toHaveLength(3);
    expect(firmsLayers.map((l) => l.id)).toEqual([
      'firms_modis_nrt',
      'firms_viirs_nrt',
      'firms_viirs_24h',
    ]);
  });

  it('GIBS/WMTS category has 7 layers', async () => {
    const { NASA_LAYERS } = await import('@/lib/nasa-layers');
    const gibsLayers = NASA_LAYERS.filter((l) => l.category === 'GIBS/WMTS');
    expect(gibsLayers).toHaveLength(7);
  });

  it('Air Quality category has 4 layers', async () => {
    const { NASA_LAYERS } = await import('@/lib/nasa-layers');
    const aqLayers = NASA_LAYERS.filter((l) => l.category === 'Air Quality');
    expect(aqLayers).toHaveLength(4);
  });

  it('Precipitation category has 2 layers', async () => {
    const { NASA_LAYERS } = await import('@/lib/nasa-layers');
    const precipLayers = NASA_LAYERS.filter((l) => l.category === 'Precipitation');
    expect(precipLayers).toHaveLength(2);
  });

  it('Ocean category has 3 layers', async () => {
    const { NASA_LAYERS } = await import('@/lib/nasa-layers');
    const oceanLayers = NASA_LAYERS.filter((l) => l.category === 'Ocean');
    expect(oceanLayers).toHaveLength(3);
  });

  it('Space Weather category has 4 layers', async () => {
    const { NASA_LAYERS } = await import('@/lib/nasa-layers');
    const swLayers = NASA_LAYERS.filter((l) => l.category === 'Space Weather');
    expect(swLayers).toHaveLength(4);
  });

  it('EONET category has 4 layers', async () => {
    const { NASA_LAYERS } = await import('@/lib/nasa-layers');
    const eonetLayers = NASA_LAYERS.filter((l) => l.category === 'EONET');
    expect(eonetLayers).toHaveLength(4);
  });

  it('layers requiring API key have apiKeyEnv', async () => {
    const { NASA_LAYERS } = await import('@/lib/nasa-layers');
    const keyLayers = NASA_LAYERS.filter((l) => l.requiresApiKey);
    keyLayers.forEach((layer) => {
      expect(layer.apiKeyEnv).toBeTruthy();
    });
    // DONKI CME, DONKI FLR require NASA_API_KEY
    expect(keyLayers.map((l) => l.id)).toEqual(expect.arrayContaining(['donki_cme', 'donki_flr']));
  });

  it('exports NASA_LAYER_CONFIGS compatibility layer', async () => {
    const { NASA_LAYER_CONFIGS, NASA_LAYERS } = await import('@/lib/nasa-layers');
    expect(Object.keys(NASA_LAYER_CONFIGS)).toHaveLength(NASA_LAYERS.length);

    NASA_LAYERS.forEach((layer) => {
      const config = NASA_LAYER_CONFIGS[layer.id];
      expect(config).toBeDefined();
      expect(config.id).toBe(layer.id);
      expect(config.name).toBe(layer.name.en);
      expect(config.layerName).toBeTruthy();
      expect(config.timeDimension).toBe(layer.timeDimension ?? false);
      expect(config.opacity).toBe(layer.opacity ?? 0.8);
      expect(config.attribution).toBe(layer.attribution);
    });
  });

  it('WMTS layers have wmtsUrl in config', async () => {
    const { NASA_LAYER_CONFIGS, NASA_LAYERS } = await import('@/lib/nasa-layers');
    const wmtsLayers = NASA_LAYERS.filter((l) => l.format === 'wmts');
    wmtsLayers.forEach((layer) => {
      const config = NASA_LAYER_CONFIGS[layer.id];
      expect(config.wmtsUrl).toBe(layer.url);
    });
  });

  it('WMS layers have wmsUrl in config', async () => {
    const { NASA_LAYER_CONFIGS, NASA_LAYERS } = await import('@/lib/nasa-layers');
    const wmsLayers = NASA_LAYERS.filter((l) => l.format === 'wms');
    wmsLayers.forEach((layer) => {
      const config = NASA_LAYER_CONFIGS[layer.id];
      expect(config.wmsUrl).toBe(layer.url);
    });
  });

  it('colorScale is set for relevant layers', async () => {
    const { NASA_LAYERS } = await import('@/lib/nasa-layers');
    const fireLayers = NASA_LAYERS.filter((l) => l.colorScale === 'fire');
    expect(fireLayers.length).toBeGreaterThan(0);

    const ndviLayers = NASA_LAYERS.filter((l) => l.colorScale === 'ndvi');
    expect(ndviLayers.length).toBeGreaterThan(0);

    const tempLayers = NASA_LAYERS.filter((l) => l.colorScale === 'temperature');
    expect(tempLayers.length).toBeGreaterThan(0);
  });
});
