import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';

type EonetGeometry = {
  date?: string;
  type?: string;
  coordinates?: number[];
};

type EonetEvent = {
  id?: string;
  title?: string;
  link?: string;
  categories?: Array<{ id?: string; title?: string }>;
  sources?: Array<{ id?: string; url?: string }>;
  geometry?: EonetGeometry[];
};

type EonetResponse = {
  events?: EonetEvent[];
};

async function fetchWithRetry(url: string, options: RequestInit, maxRetries = 3, baseDelay = 1000): Promise<Response> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, options);
      if (res.ok || res.status < 500) {
        return res;
      }
      lastError = new Error(`HTTP ${res.status}: ${res.statusText}`);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
    
    if (attempt < maxRetries) {
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 500;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError || new Error('Fetch failed after retries');
}

async function eonetHandler(_request: NextRequest) {
  try {
    const res = await fetchWithRetry(
      'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=8',
      {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(12000),
        next: { revalidate: 1800 },
      },
      3,
      1000
    );

    if (!res.ok) {
      return NextResponse.json({
        source: 'NASA EONET',
        status: 'error',
        total_open: 0,
        events: [],
        fetched_at: new Date().toISOString(),
      }, { status: 502 });
    }

    const data = await res.json() as EonetResponse;
    const events = (data.events || []).slice(0, 8).map((event) => {
      const latestGeometry = [...(event.geometry || [])]
        .filter(Boolean)
        .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())[0];

      const coords = latestGeometry?.coordinates || [];
      const lng = typeof coords[0] === 'number' ? coords[0] : null;
      const lat = typeof coords[1] === 'number' ? coords[1] : null;

      return {
        id: event.id || `eonet-${Math.random().toString(36).slice(2)}`,
        title: event.title || 'Unnamed event',
        category: event.categories?.[0]?.title || 'Natural event',
        category_id: event.categories?.[0]?.id || null,
        source: event.sources?.[0]?.id || 'NASA EONET',
        source_url: event.sources?.[0]?.url || event.link || null,
        date: latestGeometry?.date || null,
        geometry_type: latestGeometry?.type || null,
        lat,
        lng,
        link: event.link || null,
      };
    });

    return NextResponse.json({
      source: 'NASA EONET',
      status: 'ok',
      total_open: events.length,
      fetched_at: new Date().toISOString(),
      events,
    }, { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200' } });
  } catch {
    return NextResponse.json({
      source: 'NASA EONET',
      status: 'error',
      total_open: 0,
      fetched_at: new Date().toISOString(),
      events: [],
      error: 'Failed to fetch NASA EONET data',
    }, { 
      status: 500, 
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } 
    });
  }
}

export const GET = withObservability(eonetHandler);
