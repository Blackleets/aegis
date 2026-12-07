import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getClientIp } from '@/lib/ssrf-guard';
import { osintCertsRateLimiter } from '@/lib/rate-limiter';
import { withObservability } from '@/lib/observability';

// Certificate Transparency lookup via crt.sh (free, no key)
async function certsHandler(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const domain = searchParams.get('domain');
  if (!domain) return NextResponse.json({ error: 'Missing domain parameter' }, { 
    status: 400,
    headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' }
  });

  const clientIp = getClientIp(request);
  const rateLimit = osintCertsRateLimiter.check(clientIp);
  if (!rateLimit.allowed) {
    const retryAfter = Math.ceil(rateLimit.resetIn / 1000);
    return NextResponse.json({ error: 'Rate limit exceeded' }, {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
    });
  }

  if (!/^[a-zA-Z0-9][a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(domain)) {
    return NextResponse.json({ error: 'Invalid domain format' }, { 
      status: 400,
      headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' }
    });
  }

  try {
    const res = await fetch(`https://crt.sh/?q=%25.${encodeURIComponent(domain)}&output=json`, {
      signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'Aegis-OSINT/4.0' },
    });

    if (!res.ok) {
      return NextResponse.json({ domain, certificates: [], error: 'crt.sh unavailable' });
    }

    const certs = await res.json();
    
    // Deduplicate by common name and extract subdomains
    const seen = new Set<string>();
    const subdomains = new Set<string>();
    const uniqueCerts = [];

    for (const cert of certs.slice(0, 200)) {
      const key = `${cert.common_name}-${cert.serial_number}`;
      if (seen.has(key)) continue;
      seen.add(key);

      // Extract subdomains
      const name = cert.name_value || '';
      name.split('\n').forEach((n: string) => {
        const clean = n.trim().replace(/^\*\./, '');
        if (clean.endsWith(domain)) subdomains.add(clean);
      });

      uniqueCerts.push({
        id: cert.id,
        issuer: cert.issuer_name,
        common_name: cert.common_name,
        name_value: cert.name_value,
        not_before: cert.not_before,
        not_after: cert.not_after,
        serial: cert.serial_number,
      });
    }

    return NextResponse.json({
      domain,
      certificates: uniqueCerts.slice(0, 50),
      subdomains: Array.from(subdomains).sort(),
      total_certs: certs.length,
      unique_subdomains: subdomains.size,
      timestamp: new Date().toISOString(),
    }, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' } });
  } catch (_) {
    return NextResponse.json({ domain, certificates: [], subdomains: [], error: 'Lookup failed' }, { 
      status: 500, 
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } 
    });
  }
}

export const GET = withObservability(certsHandler);
