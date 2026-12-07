import { NextResponse } from 'next/server';
import { validateHost, getClientIp } from '@/lib/ssrf-guard';
import { scannerRateLimiter } from '@/lib/rate-limiter';
import { logError, withObservability } from '@/lib/observability';

/**
 * AEGIS — Scanner Proxy (Hardened)
 * Rate-limited, target-validated, scope-restricted
 */

const SCANNER_URL = process.env.SCANNER_URL || '';
const SCANNER_KEY = process.env.SCANNER_KEY || '';

// ── ALLOWED SCAN TYPES (safe subset only) ──
const ALLOWED_SCANS: Record<string, { endpoint: string; timeout: number }> = {
  quick:      { endpoint: '/scan/quick',      timeout: 15000 },
  ssl:        { endpoint: '/scan/ssl',        timeout: 10000 },
  headers:    { endpoint: '/scan/headers',    timeout: 10000 },
  rdns:       { endpoint: '/scan/rdns',       timeout: 8000  },
  subdomains: { endpoint: '/scan/subdomains', timeout: 15000 },
  tech:       { endpoint: '/scan/tech',       timeout: 15000 },
  whois:      { endpoint: '/scan/whois',      timeout: 10000 },
  geoloc:     { endpoint: '/scan/geoloc',     timeout: 8000  },
  vuln:       { endpoint: '/scan/vuln',       timeout: 90000 },
};

async function scannerHandler(request: Request) {
  const { searchParams } = new URL(request.url);

  // Lightweight capability check for the UI. Never exposes credentials.
  if (searchParams.get('status') === '1') {
    return NextResponse.json({
      configured: Boolean(SCANNER_URL && SCANNER_KEY),
      available_scans: Object.keys(ALLOWED_SCANS),
    }, {
      headers: {
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
      },
    });
  }

  // 1. Check scanner is configured
  if (!SCANNER_KEY) {
    return NextResponse.json(
      { error: 'Scanner not configured', hint: 'Set SCANNER_URL and SCANNER_KEY in .env' },
      { status: 503, headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } }
    );
  }

  // 2. Rate limit by client IP
  const clientIp = getClientIp(request);
  const rateLimit = scannerRateLimiter.check(clientIp);
  if (!rateLimit.allowed) {
    const retryAfter = Math.ceil(rateLimit.resetIn / 1000);
    return NextResponse.json({
      error: 'Rate limit exceeded',
      detail: `Maximum 5 scans per minute. Please wait before scanning again.`,
    }, {
      status: 429,
      headers: { 'Retry-After': String(retryAfter), 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' },
    });
  }

  // 3. Validate params
  const target = searchParams.get('target')?.trim();
  const scanType = searchParams.get('type') || 'quick';

  if (!target) {
    return NextResponse.json(
      { error: 'Missing target parameter' },
      { status: 400, headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } }
    );
  }

  // 4. Block private/internal targets
  const guard = await validateHost(target);
  if (!guard.ok) {
    return NextResponse.json(
      {
        error: 'Target blocked',
        detail: `Target validation failed: ${guard.reason}`,
      },
      { status: 403, headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } }
    );
  }

  // 5. Validate scan type (only safe scans allowed)
  const scanConfig = ALLOWED_SCANS[scanType];
  if (!scanConfig) {
    return NextResponse.json(
      {
        error: 'Scan type not available',
        detail: `"${scanType}" is restricted. Available: ${Object.keys(ALLOWED_SCANS).join(', ')}`,
        available_scans: Object.keys(ALLOWED_SCANS),
      },
      { status: 403, headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } }
    );
  }

  // 6. Execute scan with tight timeout
  try {
    const params = new URLSearchParams({ key: SCANNER_KEY, target });
    const res = await fetch(`${SCANNER_URL}${scanConfig.endpoint}?${params.toString()}`, {
      signal: AbortSignal.timeout(scanConfig.timeout),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : 'Unknown scanner error';
    const resolvedTarget = guard.resolved?.[0] || target;
    logError('Scanner error', { scanType, target: resolvedTarget, error: detail });
    return NextResponse.json(
      {
        error: 'Scanner unreachable',
        detail,
      },
      { status: 502, headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } }
    );
  }
}

export const GET = withObservability(scannerHandler);
