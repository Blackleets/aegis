import { NextResponse } from 'next/server';
import { logWarn, withObservability } from '@/lib/observability';
import { isValidCoordinate } from '@/lib/geo';

type SentinelFeature = {
  id?: string;
  bbox?: number[];
  geometry?: { type?: string };
  properties?: Record<string, unknown> & {
    datetime?: string;
    platform?: string;
    orbitDirection?: string;
    polarisation?: string;
    productType?: string;
  };
  assets?: {
    thumbnail?: { href?: string };
    preview?: { href?: string };
  };
};

// Sentinel-1 SAR Satellite — STAC Catalog via Element84 Earth Search + Copernicus fallback
async function sentinelHandler(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = parseFloat(searchParams.get('lat') || '0');
  const lng = parseFloat(searchParams.get('lng') || '0');
  const radius = parseFloat(searchParams.get('radius') || '2');
  const days = parseInt(searchParams.get('days') || '30');

  if (isNaN(lat) || isNaN(lng) || !isValidCoordinate(lat, lng)) {
    return NextResponse.json({ error: 'Invalid coordinates. Latitude must be between -90 and 90, longitude between -180 and 180.' }, { 
      status: 400,
      headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' }
    });
  }

  try {
    const bbox = [lng - radius, lat - radius, lng + radius, lat + radius];
    const now = new Date();
    const from = new Date(now.getTime() - days * 86400000);
    const datetime = `${from.toISOString().split('.')[0]}Z/${now.toISOString().split('.')[0]}Z`;

    let scenes: ReturnType<typeof formatScene>[] = [];
    let source = '';
    let total = 0;

    try {
      const res = await fetch('https://earth-search.aws.element84.com/v1/search', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          collections: ['sentinel-1-grd'],
          bbox,
          datetime,
          limit: 20,
          sortby: [{ field: 'datetime', direction: 'desc' }],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        scenes = (data.features || []).map(formatScene);
        total = data.numberMatched || scenes.length;
        source = 'element84';
      }
    } catch (e) { logWarn('Suppressed error (element84 sentinel-1)', { error: e instanceof Error ? e.message : String(e) }); }

    if (scenes.length === 0) {
      try {
        const res = await fetch('https://earth-search.aws.element84.com/v1/search', { 
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify({
            collections: ['sentinel-2-l2a'],
            bbox,
            datetime,
            limit: 20,
            sortby: [{ field: 'datetime', direction: 'desc' }],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          scenes = (data.features || []).map(formatScene);
          total = data.numberMatched || scenes.length;
          source = 'element84-s2';
        }
      } catch (e) { logWarn('Suppressed error (element84 sentinel-2)', { error: e instanceof Error ? e.message : String(e) }); }
    }

    if (scenes.length === 0) {
      try {
        const fallbackRes = await fetch('https://catalogue.dataspace.copernicus.eu/stac/search', { 
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify({
            collections: ['SENTINEL-1'],
            bbox,
            datetime,
            limit: 10,
          }),
        });
        if (fallbackRes.ok) {
          const data = await fallbackRes.json();
          scenes = (data.features || []).map(formatScene);
          total = data.numberMatched || scenes.length;
          source = 'copernicus';
        }
      } catch (e) { logWarn('Suppressed error (copernicus)', { error: e instanceof Error ? e.message : String(e) }); }
    }

    return NextResponse.json({
      source,
      scenes,
      total,
      bbox,
      datetime,
      timestamp: new Date().toISOString(),
    }, {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
    });
  } catch (_) {
    return NextResponse.json({ error: 'Sentinel lookup failed', scenes: [] }, { status: 500, headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } });
  }
}

export const GET = withObservability(sentinelHandler);

function formatScene(feature: SentinelFeature) {
  const props = feature.properties || {};
  return {
    id: feature.id,
    datetime: props.datetime,
    platform: props.platform || props['sar:instrument_mode'] || 'Sentinel',
    orbit: props['sat:orbit_state'] || props.orbitDirection,
    polarization: props['sar:polarizations'] || props.polarisation,
    mode: props['sar:instrument_mode'] || props.productType,
    resolution: props['sar:resolution_range'] || null,
    pass_direction: props['sat:relative_orbit'] || null,
    cloud_cover: props['eo:cloud_cover'] ?? null,
    bbox: feature.bbox,
    thumbnail: feature.assets?.thumbnail?.href || null,
    preview: feature.assets?.preview?.href || null,
    geometry_type: feature.geometry?.type,
    area_km2: feature.bbox ? estimateArea(feature.bbox) : null,
  };
}

function estimateArea(bbox: number[]): number {
  if (bbox.length < 4) return 0;
  const minLng = bbox[0] ?? 0;
  const minLat = bbox[1] ?? 0;
  const maxLng = bbox[2] ?? 0;
  const maxLat = bbox[3] ?? 0;
  const latDiff = Math.abs(maxLat - minLat) * 111;
  const lngDiff = Math.abs(maxLng - minLng) * 111 * Math.cos((minLat + maxLat) / 2 * Math.PI / 180);
  return Math.round(latDiff * lngDiff);
}
