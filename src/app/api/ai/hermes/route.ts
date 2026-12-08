/**
 * WORLDWATCH — AI Hermes Endpoint
 * POST /api/ai/hermes
 * Runs Hermes local analysis with Gemini fallback.
 */

import { NextRequest, NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import {
  createGeminiClient,
  rotateApiKey,
  analyzeIntelligence,
  generateLocalAnalysis,
  type IntelligenceContext,
} from '@/lib/ai-engine';
import { runHermesPrompt } from '@/lib/hermes-ops';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface HermesAnalyzeBody {
  query: string;
  context: IntelligenceContext;
}

function getEnvApiKeys(): string[] {
  const keys: string[] = [];
  for (let i = 1; i <= 8; i += 1) {
    const key = process.env[`GEMINI_API_KEY_${i}`];
    if (key && key.trim().length > 0) keys.push(key.trim());
  }
  return keys;
}

async function hermesHandler(request: NextRequest): Promise<NextResponse> {
  const cacheHeaders = { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' };
  let body: HermesAnalyzeBody;

  try {
    body = (await request.json()) as HermesAnalyzeBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.', code: 'INVALID_BODY' }, { status: 400, headers: cacheHeaders });
  }

  if (!body?.query?.trim()) {
    return NextResponse.json({ error: 'Query is required.', code: 'MISSING_QUERY' }, { status: 400, headers: cacheHeaders });
  }

  if (!body.context) {
    return NextResponse.json({ error: 'Intelligence context is required.', code: 'MISSING_CONTEXT' }, { status: 400, headers: cacheHeaders });
  }

  try {
    const hermes = await runHermesPrompt(body.query.trim(), body.context);

    if (hermes.mode === 'hermes' && hermes.output) {
      return NextResponse.json(
        {
          analysis: hermes.output,
          mode: 'hermes',
          runtime: hermes.metadata.runtime,
          available: hermes.available,
          commandTried: hermes.commandTried,
          timestamp: new Date().toISOString(),
          metadata: hermes.metadata,
        },
        { headers: cacheHeaders }
      );
    }

    const userKey = request.headers.get('x-gemini-key')?.trim();
    const envKeys = getEnvApiKeys();
    const apiKey = userKey && userKey.length > 0 ? userKey : envKeys.length > 0 ? rotateApiKey(envKeys) : '';

    if (apiKey) {
      try {
        const client = createGeminiClient(apiKey);
        const analysis = await analyzeIntelligence(client, body.context, body.query.trim());
        return NextResponse.json(
          {
            analysis,
            mode: 'fallback-premium',
            runtime: 'aegis-fallback',
            available: hermes.available,
            commandTried: hermes.commandTried,
            timestamp: new Date().toISOString(),
            metadata: hermes.metadata,
          },
          { headers: cacheHeaders }
        );
      } catch {
        // fall through to local fallback below
      }
    }

    return NextResponse.json(
      {
        analysis: generateLocalAnalysis(body.context, body.query.trim()),
        mode: 'fallback-local',
        runtime: 'aegis-fallback',
        available: hermes.available,
        commandTried: hermes.commandTried,
        timestamp: new Date().toISOString(),
        metadata: hermes.metadata,
      },
      { headers: cacheHeaders }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Hermes execution failed';
    return NextResponse.json(
      {
        error: message,
        code: 'HERMES_EXECUTION_FAILED',
      },
      { status: 500, headers: cacheHeaders }
    );
  }
}

export const POST = withObservability(hermesHandler);
