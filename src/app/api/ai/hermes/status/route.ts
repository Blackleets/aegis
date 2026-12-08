/**
 * WORLDWATCH — AI Hermes Status Endpoint
 * GET /api/ai/hermes/status
 * Returns Hermes runtime availability and diagnostics.
 */

import { NextRequest, NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { getHermesRuntimeStatus } from '@/lib/hermes-ops';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function statusHandler(_request: NextRequest): Promise<NextResponse> {
  try {
    const status = await getHermesRuntimeStatus();
    return NextResponse.json(status, {
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to inspect Hermes runtime';
    return NextResponse.json(
      {
        available: false,
        command: null,
        runtime: 'aegis-fallback',
        mode: 'hybrid-fallback',
        reason: message,
        detectedAt: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  }
}

export const GET = withObservability(statusHandler);
