import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getClientIp } from '@/lib/ssrf-guard';
import { osintDnsRateLimiter } from '@/lib/rate-limiter';
import { withObservability } from '@/lib/observability';

type DnsAnswer = {
  name: string;
  type: number;
  TTL: number;
  data: string;
};

type DnsResolveResponse = {
  Answer?: DnsAnswer[];
  Status?: number;
};

type DnsRecord = {
  name: string;
  type: number;
  ttl: number;
  data: string;
};

type DnsResults = {
  domain: string;
  records: Record<string, DnsRecord[]>;
  timestamp: string;
  summary?: {
    ip_addresses: string[];
    mail_servers: string[];
    nameservers: string[];
    total_records: number;
  };
};

// DNS Lookup via Google DNS-over-HTTPS (free, no key)
async function dnsHandler(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const domain = searchParams.get('domain');
  if (!domain) return NextResponse.json({ error: 'Missing domain parameter' }, { 
    status: 400,
    headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' }
  });

  const clientIp = getClientIp(request);
  const rateLimit = osintDnsRateLimiter.check(clientIp);
  if (!rateLimit.allowed) {
    const retryAfter = Math.ceil(rateLimit.resetIn / 1000);
    return NextResponse.json({ error: 'Rate limit exceeded' }, {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
    });
  }

  // Basic domain validation
  if (!/^[a-zA-Z0-9][a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(domain)) {
    return NextResponse.json({ error: 'Invalid domain format' }, { 
      status: 400,
      headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' }
    });
  }

  try {
    const types = ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME', 'SOA'];
    const results: DnsResults = { domain, records: {}, timestamp: new Date().toISOString() };

    const lookups = await Promise.allSettled(
      types.map(async (type) => {
        const res = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${type}`, {
          signal: AbortSignal.timeout(5000),
          headers: { 'Accept': 'application/json' },
        });
        if (res.ok) {
          const data: DnsResolveResponse = await res.json();
          return { type, answers: data.Answer || [], status: data.Status };
        }
        return { type, answers: [], status: -1 };
      })
    );

    for (const result of lookups) {
      if (result.status === 'fulfilled') {
        const { type, answers } = result.value;
        results.records[type] = answers.map((a) => ({
          name: a.name,
          type: a.type,
          ttl: a.TTL,
          data: a.data,
        }));
      }
    }

    // Extract useful summary
    const aRecords = results.records.A || [];
    const mxRecords = results.records.MX || [];
    const nsRecords = results.records.NS || [];
    
    results.summary = {
      ip_addresses: aRecords.map((r) => r.data),
      mail_servers: mxRecords.map((r) => r.data),
      nameservers: nsRecords.map((r) => r.data),
      total_records: Object.values(results.records).flat().length,
    };

    return NextResponse.json(results, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' } });
  } catch {
    return NextResponse.json({ error: 'DNS lookup failed' }, { 
      status: 500, 
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } 
    });
  }
}

export const GET = withObservability(dnsHandler);
