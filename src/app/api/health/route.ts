import type { NextRequest } from 'next/server';
import { collectHealthSnapshot } from '@/lib/health';
import { createSuccessResponse } from '@/lib/api-policy';
import { logInfo, withObservability } from '@/lib/observability';

export const dynamic = 'force-dynamic';

async function healthHandler(request: NextRequest) {
  const origin = request.nextUrl.origin || 'http://127.0.0.1:3000';
  const payload = await collectHealthSnapshot(origin);

  const statusCode = payload.status === 'ok' ? 200 : payload.status === 'degraded' ? 200 : 503;

  logInfo('Health check completed', {
    route: '/api/health',
    status: payload.status,
    criticalAvailable: payload.summary.criticalAvailable,
    criticalTotal: payload.summary.criticalTotal,
  });

  return createSuccessResponse(payload, {
    status: statusCode,
    headers: {
      'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
    },
    meta: {
      timestamp: payload.timestamp,
      version: payload.version,
    },
  });
}

export const GET = withObservability(healthHandler);
