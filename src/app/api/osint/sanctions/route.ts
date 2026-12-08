import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { withObservability } from '@/lib/observability';
import { getClientIp } from '@/lib/ssrf-guard';
import { osintSanctionsRateLimiter } from '@/lib/rate-limiter';
import { search, type Schema } from '@/lib/sanctions';

// Standalone OFAC SDN search (free, no key) backed by the OpenSanctions
// `us_ofac_sdn` mirror. Substring + alias-aware match, schema-filterable.

const ALLOWED_SCHEMAS: Schema[] = [
  'Person',
  'Organization',
  'Company',
  'Vessel',
  'Airplane',
  'LegalEntity',
];

async function sanctionsHandler(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get('query') || '').trim();
  const schemaParam = searchParams.get('schema');
  const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '25', 10), 1), 100);

  if (!query) {
    return NextResponse.json({ error: 'Missing query parameter' }, { 
      status: 400,
      headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' }
    });
  }
  if (query.length < 4) {
    return NextResponse.json(
      { error: 'Query must be at least 4 characters' },
      { 
        status: 400,
        headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' }
      }
    );
  }

  const clientIp = getClientIp(request);
  const rateLimit = osintSanctionsRateLimiter.check(clientIp);
  if (!rateLimit.allowed) {
    const retryAfter = Math.ceil(rateLimit.resetIn / 1000);
    return NextResponse.json({ error: 'Rate limit exceeded' }, {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
    });
  }

  let schema: Schema | undefined;
  if (schemaParam) {
    if (!ALLOWED_SCHEMAS.includes(schemaParam as Schema)) {
      return NextResponse.json(
        { error: `Invalid schema. Allowed: ${ALLOWED_SCHEMAS.join(', ')}` },
        { 
          status: 400,
          headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' }
        }
      );
    }
    schema = schemaParam as Schema;
  }

  try {
    const matches = await search(query, { schema, limit });
    return NextResponse.json({
      query,
      schema: schema ?? null,
      total: matches.length,
      matches,
      source: 'OpenSanctions / US OFAC SDN',
      timestamp: new Date().toISOString(),
    }, { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=172800' } });
  } catch (e) {
    return NextResponse.json(
      { error: 'Sanctions lookup failed', detail: e instanceof Error ? e.message : String(e) },
      { 
        status: 502,
        headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' }
      }
    );
  }
}

export const GET = withObservability(sanctionsHandler);
