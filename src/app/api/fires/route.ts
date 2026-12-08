import { NextResponse } from 'next/server';
import { logWarn, logError, withObservability } from '@/lib/observability';

export const dynamic = 'force-dynamic';

interface FirePoint {
  lat: number;
  lng: number;
  brightness: number;
  confidence: string;
  date: string;
  time: string;
  frp: number;
  title?: string;
  type: 'fire' | 'volcano';
}

interface EonetVolcanoResponse {
  events?: Array<{
    title: string;
    geometry?: Array<{
      date?: string;
      coordinates?: [number, number];
    }>;
  }>;
}

interface FirmsSource {
  url: string;
  name: string;
  key: string;
}

async function fetchWithRetry(url: string, options: RequestInit, maxRetries = 3, baseDelay = 1000): Promise<Response | null> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, options);
      if (res.ok) return res;
    } catch {
      // continue to retry
    }
    
    if (attempt < maxRetries) {
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 500;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  return null;
}

/**
 * AEGIS — Active Fire & Wildfire Tracking
 * Multi-source: NASA FIRMS Open Data (VIIRS + MODIS), NASA EONET (volcanoes)
 */

async function firesHandler() {
  try {
    const allFires: FirePoint[] = [];
    const sources: string[] = [];

    // Source 1: NASA FIRMS Open Data (Global 24h CSV) - no API key needed
    const firmsSources: FirmsSource[] = [
      {
        url: 'https://firms.modaps.eosdis.nasa.gov/data/active_fire/suomi-npp-viirs-c2/csv/SUOMI_VIIRS_C2_Global_24h.csv',
        name: 'NASA-FIRMS (VIIRS)',
        key: 'viirs'
      },
      {
        url: 'https://firms.modaps.eosdis.nasa.gov/data/active_fire/modis-c6.1/csv/MODIS_C6_1_Global_24h.csv',
        name: 'NASA-FIRMS (MODIS)',
        key: 'modis'
      }
    ];

    // Fetch from both FIRMS sources in parallel with retry
    const firmsResults = await Promise.allSettled(
      firmsSources.map(async (src) => {
        const res = await fetchWithRetry(src.url, {
          signal: AbortSignal.timeout(15000),
          headers: { 'User-Agent': 'AEGIS-Intelligence-Platform/3.5' },
        }, 2, 1500);
        
        if (!res) return { source: src, fires: [] as FirePoint[] };
        
        const text = await res.text();
        if (text && text.includes('latitude') && text.length > 200) {
          const parsed = parseCSV(text, src.key);
          return { source: src, fires: parsed };
        }
        return { source: src, fires: [] as FirePoint[] };
      })
    );

    for (const result of firmsResults) {
      if (result.status === 'fulfilled' && result.value.fires.length > 0) {
        allFires.push(...result.value.fires);
        sources.push(result.value.source.name);
      }
    }

    // Source 2: Pull volcanoes from EONET for richer data (with retry)
    try {
      const volcRes = await fetchWithRetry(
        'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&category=volcanoes&limit=50',
        { signal: AbortSignal.timeout(10000) },
        2,
        1000
      );
      
      if (volcRes?.ok) {
        const volcData = await volcRes.json();
        const volcanoes = ((volcData as EonetVolcanoResponse).events || [])
          .map((e): FirePoint | null => {
            const geo = e.geometry?.[e.geometry.length - 1];
            if (!geo?.coordinates) return null;
            return {
              lat: geo.coordinates[1],
              lng: geo.coordinates[0],
              brightness: 500,
              confidence: 'high',
              date: geo.date?.split('T')[0] || '',
              time: '',
              frp: 100,
              title: `[VOLCANO] ${e.title}`,
              type: 'volcano',
            };
          })
          .filter((event): event is FirePoint => event !== null);
        allFires.push(...volcanoes);
        if (volcanoes.length > 0) sources.push('NASA-EONET');
      }
    } catch (e) {
      logWarn('Suppressed EONET error', { error: e instanceof Error ? e.message : String(e) });
    }

    // Deduplicate by coordinate proximity (within ~1km)
    const uniqueFires = deduplicateFires(allFires);

    return NextResponse.json({
      fires: uniqueFires,
      total: uniqueFires.length,
      source: sources.join(' + ') || 'Unknown',
      timestamp: new Date().toISOString(),
    }, {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200',
      },
    });
  } catch (error) {
    logError('Fire fetch error', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ fires: [], error: 'Failed to fetch fire data' }, { status: 500, headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } });
  }
}

function parseCSV(csv: string, sourceKey: string): FirePoint[] {
  const lines = csv.trim().split('\n');
  if (lines.length < 2) return [];

  const firstLine = lines[0];
  if (!firstLine) return [];
  const header = firstLine.split(',');
  const latIdx = header.indexOf('latitude');
  const lngIdx = header.indexOf('longitude');
  const brightIdx = header.indexOf('bright_ti4') !== -1 ? header.indexOf('bright_ti4') : header.indexOf('brightness');
  const confIdx = header.indexOf('confidence');
  const dateIdx = header.indexOf('acq_date');
  const timeIdx = header.indexOf('acq_time');
  const frpIdx = header.indexOf('frp');

  // Validate required indices exist
  if (latIdx === -1 || lngIdx === -1) return [];

  const fires: FirePoint[] = [];
  // Sample the data if there are too many rows to avoid browser lag. Limit to ~2000 points globally per source.
  const maxPoints = 2000;
  const step = lines.length > maxPoints ? Math.ceil(lines.length / maxPoints) : 1;

  for (let i = 1; i < lines.length; i += step) {
    const line = lines[i];
    if (!line) continue;
    const cols = line.split(',');
    const latStr = cols[latIdx];
    const lngStr = cols[lngIdx];
    if (!latStr || !lngStr) continue;
    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);
    if (isNaN(lat) || isNaN(lng)) continue;

    fires.push({
      lat: Math.round(lat * 1000) / 1000,
      lng: Math.round(lng * 1000) / 1000,
      brightness: brightIdx !== -1 ? (parseFloat(cols[brightIdx] ?? '0') || 0) : 0,
      confidence: confIdx !== -1 ? (cols[confIdx] ?? 'unknown') : 'unknown',
      date: dateIdx !== -1 ? (cols[dateIdx] ?? '') : '',
      time: timeIdx !== -1 ? (cols[timeIdx] ?? '') : '',
      frp: frpIdx !== -1 ? (parseFloat(cols[frpIdx] ?? '0') || 0) : 0,
      type: 'fire',
      title: `${sourceKey.toUpperCase()} Fire`,
    });
  }

  return fires;
}

function deduplicateFires(fires: FirePoint[]): FirePoint[] {
  const seen = new Set<string>();
  const unique: FirePoint[] = [];
  
  for (const fire of fires) {
    // Round to ~1km precision for deduplication
    const key = `${Math.round(fire.lat * 100) / 100},${Math.round(fire.lng * 100) / 100}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(fire);
    }
  }
  
  return unique;
}

export const GET = withObservability(firesHandler);
