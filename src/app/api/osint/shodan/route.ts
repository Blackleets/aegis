import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { withObservability } from '@/lib/observability';

const getErrorMessage = (error: unknown) => error instanceof Error ? error.message : 'Unknown error';

async function shodanHandler(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const ip = searchParams.get('ip');

  if (!ip) {
    return NextResponse.json({ error: 'Missing IP parameter' }, { 
      status: 400,
      headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' }
    });
  }

  try {
    const res = await fetch(`https://internetdb.shodan.io/${encodeURIComponent(ip)}`, {
      signal: AbortSignal.timeout(8000),
      cache: 'no-store'
    });

    if (res.status === 404) {
      return NextResponse.json({
        ip,
        status: 'No Shodan InternetDB records found',
        ports: [],
        cpes: [],
        hostnames: [],
        tags: [],
        vulns: []
      });
    }

    if (!res.ok) {
      throw new Error(`Shodan HTTP ${res.status}`);
    }

    const data: unknown = await res.json();
    return NextResponse.json(data, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' } });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'Shodan lookup failed', detail: getErrorMessage(error) }, { 
      status: 502,
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } 
    });
  }
}

export const GET = withObservability(shodanHandler);
