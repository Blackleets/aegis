import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getClientIp } from '@/lib/ssrf-guard';
import { osintBgpRateLimiter } from '@/lib/rate-limiter';
import { withObservability } from '@/lib/observability';

// BGP/ASN Lookup via bgpview.io (free, no key)
async function bgpHandler(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('query'); // Can be IP, ASN, or prefix
  if (!query) return NextResponse.json({ error: 'Missing query parameter (IP, ASN number, or prefix)' }, { 
    status: 400,
    headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' }
  });

  const clientIp = getClientIp(request);
  const rateLimit = osintBgpRateLimiter.check(clientIp);
  if (!rateLimit.allowed) {
    const retryAfter = Math.ceil(rateLimit.resetIn / 1000);
    return NextResponse.json({ error: 'Rate limit exceeded' }, {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
    });
  }

  try {
    const results: Record<string, unknown> = { query, timestamp: new Date().toISOString() };

    // Detect query type
    const isIP = /^(\d{1,3}\.){3}\d{1,3}$/.test(query);
    const isASN = /^(AS)?\d+$/i.test(query);
    const asnNum = isASN ? query.replace(/^AS/i, '') : null;

    if (isIP) {
      // IP → ASN lookup
      const res = await fetch(`https://api.bgpview.io/ip/${query}`, {
        signal: AbortSignal.timeout(8000),
        headers: { 'Accept': 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'ok') {
          results.ip = data.data;
          results.type = 'ip';
        }
      }
    } else if (asnNum) {
      // ASN details
      const [asnRes, prefixRes, peersRes] = await Promise.allSettled([
        fetch(`https://api.bgpview.io/asn/${asnNum}`, { signal: AbortSignal.timeout(8000) }),
        fetch(`https://api.bgpview.io/asn/${asnNum}/prefixes`, { signal: AbortSignal.timeout(8000) }),
        fetch(`https://api.bgpview.io/asn/${asnNum}/peers`, { signal: AbortSignal.timeout(8000) }),
      ]);

      if (asnRes.status === 'fulfilled' && asnRes.value.ok) {
        const d = await asnRes.value.json();
        if (d.status === 'ok') results.asn = d.data;
      }
      if (prefixRes.status === 'fulfilled' && prefixRes.value.ok) {
        const d = await prefixRes.value.json();
        if (d.status === 'ok') {
          results.prefixes = {
            ipv4: (d.data?.ipv4_prefixes || []).slice(0, 20),
            ipv6: (d.data?.ipv6_prefixes || []).slice(0, 10),
            total_v4: d.data?.ipv4_prefixes?.length || 0,
            total_v6: d.data?.ipv6_prefixes?.length || 0,
          };
        }
      }
      if (peersRes.status === 'fulfilled' && peersRes.value.ok) {
        const d = await peersRes.value.json();
        if (d.status === 'ok') {
          results.peers = {
            upstream: (d.data?.ipv4_peers || []).slice(0, 10),
            total: d.data?.ipv4_peers?.length || 0,
          };
        }
      }
      results.type = 'asn';
    } else {
      return NextResponse.json({ error: 'Unrecognized query format. Use IP address or AS number.' }, { 
        status: 400,
        headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' }
      });
    }

    return NextResponse.json(results, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' } });
  } catch (_) {
    return NextResponse.json({ error: 'BGP lookup failed' }, { 
      status: 500, 
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } 
    });
  }
}

export const GET = withObservability(bgpHandler);
