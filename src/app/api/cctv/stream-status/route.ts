import { NextResponse, NextRequest } from 'next/server';
import { safeFetch } from '@/lib/ssrf-guard';
import { withObservability } from '@/lib/observability';

export const dynamic = 'force-dynamic';

/** rtsp.me shows this when the camera owner's quota is exhausted */
const RTSP_BLOCKED = /temporarily limited|Top up/i;

async function streamStatusHandler(request: NextRequest) {
  const url = new URL(request.url).searchParams.get('url');

  if (!url || !/rtsp\.me\/embed/i.test(url)) {
    return NextResponse.json({ available: false, blocked: false, reason: 'not_rtsp_me' });
  }

  try {
    const res = await safeFetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AEGIS/1.0; +https://github.com/Blackleets/aegis)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });

    if (!res.ok) {
      return NextResponse.json({ available: false, blocked: true, provider: 'rtsp.me' });
    }

    const html = await res.text();
    const blocked = RTSP_BLOCKED.test(html);

    return NextResponse.json({
      available: !blocked,
      blocked,
      provider: 'rtsp.me',
    }, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch {
    return NextResponse.json({ available: null, blocked: null, provider: 'rtsp.me' }, { status: 502 });
  }
}

export const GET = withObservability(streamStatusHandler);
