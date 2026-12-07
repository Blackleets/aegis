import { NextResponse } from 'next/server';
import { logError, withObservability } from '@/lib/observability';

/**
 * AEGIS — Ukraine Frontline API
 * Fetches live warfront GeoJSON from DeepState Map
 */

async function frontlinesHandler() {
  try {
    const url = 'https://deepstatemap.live/api/history/last';
    const res = await fetch(url, {
      signal: AbortSignal.timeout(10000), // Cache 30 min
    });

    if (!res.ok) {
      return NextResponse.json({ frontlines: null, error: 'DeepState unavailable' });
    }

    const data = await res.json();

    return NextResponse.json({
      frontlines: data,
      timestamp: new Date().toISOString(),
    }, {
      headers: {
        'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
      },
    });
  } catch (error) {
    logError('Frontlines fetch error', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ frontlines: null, error: 'Failed to fetch frontline data' }, { status: 500, headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } });
  }
}

export const GET = withObservability(frontlinesHandler);
