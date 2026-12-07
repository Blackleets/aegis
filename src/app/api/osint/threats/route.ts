import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getClientIp } from '@/lib/ssrf-guard';
import { osintThreatsRateLimiter } from '@/lib/rate-limiter';
import { logWarn, withObservability } from '@/lib/observability';

type OtxPulse = {
  name?: string;
  description?: string;
  created?: string;
  modified?: string;
  tags?: string[];
  adversary?: string;
  targeted_countries?: string[];
  indicator_count?: number;
};

type OtxActivityResponse = {
  results?: OtxPulse[];
};

type OtxIpIndicatorResponse = {
  reputation?: number;
  pulse_info?: { count?: number };
  country_name?: string;
  asn?: string;
};

type OtxDomainIndicatorResponse = {
  pulse_info?: { count?: number };
  whois?: {
    registrar?: string;
    creation_date?: string;
    expiration_date?: string;
  };
};

type ThreatResults = {
  timestamp: string;
  pulses?: Array<{
    name?: string;
    description?: string;
    created?: string;
    modified?: string;
    tags?: string[];
    adversary?: string;
    targeted_countries?: string[];
    indicators_count?: number;
  }>;
  tor_exit_node?: boolean | null;
  otx?: {
    reputation?: number;
    pulse_count: number;
    country?: string;
    asn?: string;
    whois?: {
      registrar?: string;
      creation_date?: string;
      expiration_date?: string;
    } | null;
  };
  threat_level?: 'HIGH' | 'MEDIUM' | 'LOW';
};

// Threat Intelligence — AlienVault OTX public pulse feed + Tor exit nodes
async function handler(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('query'); // Optional: IP or domain to check
  
  const clientIp = getClientIp(req);
  const rateLimit = osintThreatsRateLimiter.check(clientIp);
  if (!rateLimit.allowed) {
    const retryAfter = Math.ceil(rateLimit.resetIn / 1000);
    return NextResponse.json({ error: 'Rate limit exceeded' }, {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
    });
  }
  
  try {
    const results: ThreatResults = { timestamp: new Date().toISOString() };

    // 1. AlienVault OTX — public pulse feed (no key needed for public data)
    try {
      const res = await fetch('https://otx.alienvault.com/api/v1/pulses/subscribed?limit=10&page=1', {
        signal: AbortSignal.timeout(8000),
        headers: { 'Accept': 'application/json' },
      });
      // Public endpoint may require auth, fall back to activity feed
      if (!res.ok) {
        const actRes = await fetch('https://otx.alienvault.com/api/v1/pulses/activity?limit=10', {
          signal: AbortSignal.timeout(8000),
        });
        if (actRes.ok) {
          const data: OtxActivityResponse = await actRes.json();
          results.pulses = (data.results || []).slice(0, 10).map((p) => ({
            name: p.name,
            description: p.description?.slice(0, 200),
            created: p.created,
            modified: p.modified,
            tags: p.tags?.slice(0, 5),
            adversary: p.adversary,
            targeted_countries: p.targeted_countries,
            indicators_count: p.indicator_count,
          }));
        }
      }
    } catch (e) { logWarn('Suppressed error (OTX activity feed)', { error: e instanceof Error ? e.message : String(e) }); }

    // 2. Check specific IP/domain if provided
    if (query) {
      const isIP = /^(\d{1,3}\.){3}\d{1,3}$/.test(query);
      
      if (isIP) {
        // Check against Tor exit node list
        try {
          const torRes = await fetch('https://check.torproject.org/torbulkexitlist', {
            signal: AbortSignal.timeout(5000),
          });
          if (torRes.ok) {
            const torList = await torRes.text();
            results.tor_exit_node = torList.includes(query);
          }
        } catch {
          results.tor_exit_node = null;
        }

        // AlienVault OTX IP reputation (public)
        try {
          const res = await fetch(`https://otx.alienvault.com/api/v1/indicators/IPv4/${query}/general`, {
            signal: AbortSignal.timeout(5000),
          });
          if (res.ok) {
            const data: OtxIpIndicatorResponse = await res.json();
            results.otx = {
              reputation: data.reputation,
              pulse_count: data.pulse_info?.count || 0,
              country: data.country_name,
              asn: data.asn,
            };
          }
        } catch (e) { logWarn('Suppressed error (OTX IP reputation)', { error: e instanceof Error ? e.message : String(e) }); }
      } else {
        // Domain check
        try {
          const res = await fetch(`https://otx.alienvault.com/api/v1/indicators/domain/${encodeURIComponent(query)}/general`, {
            signal: AbortSignal.timeout(5000),
          });
          if (res.ok) {
            const data: OtxDomainIndicatorResponse = await res.json();
            results.otx = {
              pulse_count: data.pulse_info?.count || 0,
              whois: data.whois ? {
                registrar: data.whois.registrar,
                creation_date: data.whois.creation_date,
                expiration_date: data.whois.expiration_date,
              } : null,
            };
          }
        } catch (e) { logWarn('Suppressed error (OTX domain)', { error: e instanceof Error ? e.message : String(e) }); }
      }
    }

    results.threat_level = (results.otx?.pulse_count || 0) > 5 ? 'HIGH' :
                           (results.otx?.pulse_count || 0) > 0 ? 'MEDIUM' : 'LOW';

    return NextResponse.json(results, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' } });
  } catch (_) {
    return NextResponse.json({ error: 'Threat lookup failed' }, { 
      status: 500, 
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } 
    });
  }
}

export const GET = withObservability(handler);
