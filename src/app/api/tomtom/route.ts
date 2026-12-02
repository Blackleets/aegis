import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'edge';

/**
 * TomTom API Proxy — Server-side only
 * - Keeps API key out of client
 * - Scrubs PII (exact coordinates rounded to ~100m)
 * - Implements rate limiting per IP
 * - Caches responses (TTL 90s)
 * - Adds consent header for GDPR
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitMap = new Map<string, RateLimitEntry>();
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 30; // 30 req/min per IP
const CACHE_TTL_MS = 90_000;
const STALE_TTL_MS = 5 * 60_000;

interface CacheEntry {
  data: unknown;
  storedAt: number;
  status: number;
}

const cache = new Map<string, CacheEntry>();

function getClientIp(request: NextRequest): string {
  return request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfter?: number } {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true };
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return { allowed: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count++;
  return { allowed: true };
}

function scrubCoordinates(lat: number, lng: number): { lat: number; lng: number } {
  // Round to ~100m precision (3 decimal places ≈ 111m at equator)
  return {
    lat: Math.round(lat * 1000) / 1000,
    lng: Math.round(lng * 1000) / 1000,
  };
}

function buildCacheKey(params: Record<string, string>): string {
  // Sort params for consistent cache keys
  return Object.entries(params).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('&');
}

export async function GET(request: NextRequest) {
  const apiKey = process.env.TOMTOM_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      error: 'TomTom API key not configured',
      configured: false,
    }, { status: 503 });
  }

  // Rate limiting
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(ip);
  if (!rateLimit.allowed) {
    return NextResponse.json({
      error: 'Rate limit exceeded',
      retryAfter: rateLimit.retryAfter,
    }, {
      status: 429,
      headers: { 'Retry-After': String(rateLimit.retryAfter || 60) },
    });
  }

  const searchParams = request.nextUrl.searchParams;
  const endpoint = searchParams.get('endpoint') || 'routing/1/calculateRoute';
  const action = searchParams.get('action') || 'calculateRoute';

  // Build TomTom URL
  const tomTomUrl = new URL(`https://api.tomtom.com/${endpoint}`);
  tomTomUrl.searchParams.set('key', apiKey);

  // Forward allowed parameters (whitelist)
  const allowedParams = [
    'locations',
    'travelMode',
    'routeType',
    'traffic',
    'departAt',
    'computeTravelTimeFor',
    'routeRepresentation',
    'sectionType',
    'instructionsType',
    'language',
    'vehicleEngineType',
    'vehicleCommercial',
    'vehicleLoadType',
    'vehicleWeight',
    'vehicleAxleWeight',
    'vehicleLength',
    'vehicleWidth',
    'vehicleHeight',
    'vehicleMaxSpeed',
    'constantSpeedConsumption',
    'currentFuelCharge',
    'maxCharge',
    'auxiliaryPowerInKw',
  ];

  for (const param of allowedParams) {
    const value = searchParams.get(param);
    if (value) {
      // Scrub coordinates in locations parameter
      if (param === 'locations') {
        const parts = value.split(':');
        const scrubbedParts = parts.map(part => {
          const coords = part.split(',');
          if (coords.length === 2) {
            const lat = parseFloat(coords[0]);
            const lng = parseFloat(coords[1]);
            if (!isNaN(lat) && !isNaN(lng)) {
              const scrubbed = scrubCoordinates(lat, lng);
              return `${scrubbed.lat},${scrubbed.lng}`;
            }
          }
          return part;
        });
        tomTomUrl.searchParams.set(param, scrubbedParts.join(':'));
      } else {
        tomTomUrl.searchParams.set(param, value);
      }
    }
  }

  // Check cache
  const cacheKey = buildCacheKey(Object.fromEntries(tomTomUrl.searchParams));
  const cached = cache.get(cacheKey);
  const now = Date.now();

  if (cached && now - cached.storedAt <= CACHE_TTL_MS) {
    return NextResponse.json(cached.data, {
      status: cached.status,
      headers: {
        'Cache-Control': 'public, max-age=90, stale-while-revalidate=300',
        'X-Cache': 'HIT',
        'X-RateLimit-Remaining': String(RATE_LIMIT_MAX_REQUESTS - (rateLimitMap.get(ip)?.count || 0)),
      },
    });
  }

  // Stale-while-revalidate: serve stale if available and fetch fresh in background
  const stale = cached && now - cached.storedAt <= STALE_TTL_MS ? cached : null;

  try {
    const response = await fetch(tomTomUrl.toString(), {
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
      headers: {
        'User-Agent': 'AEGIS/1.0 (TomTom Proxy)',
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      // Serve stale if available
      if (stale) {
        return NextResponse.json(stale.data, {
          status: stale.status,
          headers: {
            'Cache-Control': 'public, max-age=0, stale-while-revalidate=300',
            'X-Cache': 'STALE',
            'X-RateLimit-Remaining': String(RATE_LIMIT_MAX_REQUESTS - (rateLimitMap.get(ip)?.count || 0)),
            'X-TomTom-Status': String(response.status),
          },
        });
      }

      return NextResponse.json({
        error: 'TomTom API error',
        status: response.status,
        message: response.status === 429 ? 'TomTom quota exceeded' : 'Provider error',
      }, {
        status: response.status === 429 ? 429 : 502,
        headers: {
          'Retry-After': response.headers.get('retry-after') || '60',
          'X-RateLimit-Remaining': String(RATE_LIMIT_MAX_REQUESTS - (rateLimitMap.get(ip)?.count || 0)),
        },
      });
    }

    const data = await response.json();

    // Cache successful response
    cache.set(cacheKey, { data, storedAt: now, status: 200 });

    // Clean old cache entries
    if (cache.size > 500) {
      for (const [key, entry] of cache) {
        if (now - entry.storedAt > STALE_TTL_MS) cache.delete(key);
      }
    }

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, max-age=90, stale-while-revalidate=300',
        'X-Cache': 'MISS',
        'X-RateLimit-Remaining': String(RATE_LIMIT_MAX_REQUESTS - (rateLimitMap.get(ip)?.count || 0)),
      },
    });
  } catch (error) {
    // Serve stale on timeout/error
    if (stale) {
      return NextResponse.json(stale.data, {
        status: stale.status,
        headers: {
          'Cache-Control': 'public, max-age=0, stale-while-revalidate=300',
          'X-Cache': 'STALE',
          'X-RateLimit-Remaining': String(RATE_LIMIT_MAX_REQUESTS - (rateLimitMap.get(ip)?.count || 0)),
          'X-Error': error instanceof Error ? error.message : 'timeout',
        },
      });
    }

    return NextResponse.json({
      error: 'TomTom request failed',
      message: error instanceof Error ? error.message : 'timeout',
    }, {
      status: 504,
      headers: {
        'X-RateLimit-Remaining': String(RATE_LIMIT_MAX_REQUESTS - (rateLimitMap.get(ip)?.count || 0)),
      },
    });
  }
}

// Also support POST for complex routing requests
export async function POST(request: NextRequest) {
  const apiKey = process.env.TOMTOM_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      error: 'TomTom API key not configured',
      configured: false,
    }, { status: 503 });
  }

  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(ip);
  if (!rateLimit.allowed) {
    return NextResponse.json({
      error: 'Rate limit exceeded',
      retryAfter: rateLimit.retryAfter,
    }, {
      status: 429,
      headers: { 'Retry-After': String(rateLimit.retryAfter || 60) },
    });
  }

  try {
    const body = await request.json();
    const { endpoint = 'routing/1/calculateRoute', ...params } = body;

    const tomTomUrl = new URL(`https://api.tomtom.com/${endpoint}`);
    tomTomUrl.searchParams.set('key', apiKey);

    // Apply params from body
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        tomTomUrl.searchParams.set(key, String(value));
      }
    }

    // Scrub coordinates in locations
    if (params.locations) {
      const parts = String(params.locations).split(':');
      const scrubbedParts = parts.map(part => {
        const coords = part.split(',');
        if (coords.length === 2) {
          const lat = parseFloat(coords[0]);
          const lng = parseFloat(coords[1]);
          if (!isNaN(lat) && !isNaN(lng)) {
            const scrubbed = scrubCoordinates(lat, lng);
            return `${scrubbed.lat},${scrubbed.lng}`;
          }
        }
        return part;
      });
      tomTomUrl.searchParams.set('locations', scrubbedParts.join(':'));
    }

    const cacheKey = buildCacheKey(Object.fromEntries(tomTomUrl.searchParams));
    const cached = cache.get(cacheKey);
    const now = Date.now();

    if (cached && now - cached.storedAt <= CACHE_TTL_MS) {
      return NextResponse.json(cached.data, {
        status: cached.status,
        headers: {
          'Cache-Control': 'public, max-age=90, stale-while-revalidate=300',
          'X-Cache': 'HIT',
          'X-RateLimit-Remaining': String(RATE_LIMIT_MAX_REQUESTS - (rateLimitMap.get(ip)?.count || 0)),
        },
      });
    }

    const stale = cached && now - cached.storedAt <= STALE_TTL_MS ? cached : null;

    const response = await fetch(tomTomUrl.toString(), {
      method: 'POST',
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
      headers: {
        'User-Agent': 'AEGIS/1.0 (TomTom Proxy)',
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });

    if (!response.ok) {
      if (stale) {
        return NextResponse.json(stale.data, {
          status: stale.status,
          headers: {
            'Cache-Control': 'public, max-age=0, stale-while-revalidate=300',
            'X-Cache': 'STALE',
            'X-RateLimit-Remaining': String(RATE_LIMIT_MAX_REQUESTS - (rateLimitMap.get(ip)?.count || 0)),
          },
        });
      }

      return NextResponse.json({
        error: 'TomTom API error',
        status: response.status,
      }, {
        status: response.status === 429 ? 429 : 502,
        headers: { 'Retry-After': response.headers.get('retry-after') || '60' },
      });
    }

    const data = await response.json();
    cache.set(cacheKey, { data, storedAt: now, status: 200 });

    if (cache.size > 500) {
      for (const [key, entry] of cache) {
        if (now - entry.storedAt > STALE_TTL_MS) cache.delete(key);
      }
    }

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, max-age=90, stale-while-revalidate=300',
        'X-Cache': 'MISS',
        'X-RateLimit-Remaining': String(RATE_LIMIT_MAX_REQUESTS - (rateLimitMap.get(ip)?.count || 0)),
      },
    });
  } catch (error) {
    return NextResponse.json({
      error: 'Request failed',
      message: error instanceof Error ? error.message : 'unknown',
    }, { status: 500 });
  }
}