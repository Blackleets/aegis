/**
 * AEGIS — AI Intelligence Analysis Endpoint
 * POST /api/ai/analyze
 * Supports BYOK, server keys, and a zero-cost local fallback.
 */

import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import {
  withObservability,
  logInfo,
  logError,
  logWarn,
} from '@/lib/observability';
import {
  createGeminiClient,
  rotateApiKey,
  analyzeIntelligence,
  generateLocalAnalysis,
  type IntelligenceContext,
} from '@/lib/ai-engine';
import {
  createSuccessResponse,
  createErrorResponse,
  validateRequiredString,
  validateRequiredObject,
  ErrorCode,
  buildRateLimitHeaders,
} from '@/lib/api-policy';
import { getClientIp } from '@/lib/ssrf-guard';
import { aiRateLimiter } from '@/lib/rate-limiter';

export const dynamic = 'force-dynamic';

function getEnvApiKeys(): string[] {
  const keys: string[] = [];
  for (let i = 1; i <= 8; i++) {
    const key = process.env[`GEMINI_API_KEY_${i}`];
    if (key && key.trim().length > 0) keys.push(key.trim());
  }
  return keys;
}

interface AnalyzeRequestBody {
  query: string;
  context: IntelligenceContext;
}

async function analyzeHandler(request: NextRequest): Promise<NextResponse> {
  const ip = getClientIp(request);
  const rateCheck = aiRateLimiter.check(ip);

  if (!rateCheck.allowed) {
    logWarn('Rate limit exceeded', { route: '/api/ai/analyze', clientIp: ip });
    return createErrorResponse(
      ErrorCode.RATE_LIMITED,
      'Rate limit exceeded. Maximum 5 requests per minute.',
      {
        retryAfter: Math.ceil(rateCheck.resetIn / 1000),
        headers: {
          ...buildRateLimitHeaders(5, 0, rateCheck.resetIn),
          'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
        } as Record<string, string>,
      }
    );
  }

  let body: AnalyzeRequestBody;
  try {
    body = (await request.json()) as AnalyzeRequestBody;
  } catch {
    return createErrorResponse(ErrorCode.INVALID_BODY, 'Invalid JSON in request body.', {
      headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' },
    });
  }

  const queryValidation = validateRequiredString(body, 'query');
  if (!queryValidation.valid) return queryValidation.error;

  const contextValidation = validateRequiredObject<IntelligenceContext>(body, 'context');
  if (!contextValidation.valid) return contextValidation.error;

  const userKey = request.headers.get('x-gemini-key')?.trim();
  const envKeys = getEnvApiKeys();
  const apiKey = userKey && userKey.length > 0 ? userKey : envKeys.length > 0 ? rotateApiKey(envKeys) : '';

  const rateLimitHeaders = buildRateLimitHeaders(5, rateCheck.remaining, rateCheck.resetIn) as Record<string, string>;
  const cacheHeaders = { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' };

  if (!apiKey) {
    logInfo('Using local fallback analysis', { route: '/api/ai/analyze', mode: 'local' });
    return createSuccessResponse(
      {
        analysis: generateLocalAnalysis(contextValidation.value, queryValidation.value),
        model: 'aegis-local-analyst',
        timestamp: new Date().toISOString(),
        mode: 'local',
      },
      { headers: { ...rateLimitHeaders, ...cacheHeaders } }
    );
  }

  try {
    const client = createGeminiClient(apiKey);
    const analysis = await analyzeIntelligence(client, contextValidation.value, queryValidation.value);

    logInfo('AI analysis completed', { route: '/api/ai/analyze', mode: 'premium' });

    return createSuccessResponse(
      {
        analysis,
        model: 'gemini-2.0-flash',
        timestamp: new Date().toISOString(),
        mode: 'premium',
      },
      { headers: { ...rateLimitHeaders, ...cacheHeaders } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown Gemini API error';

    if (userKey && (message.includes('API_KEY_INVALID') || message.includes('API key not valid'))) {
      logError('Invalid user API key', { route: '/api/ai/analyze', errorMessage: message });
      return createErrorResponse(ErrorCode.INVALID_KEY, 'Invalid Gemini API key. Please check your configuration.', { headers: { ...rateLimitHeaders, ...cacheHeaders } });
    }

    if (message.includes('SAFETY')) {
      logWarn('Safety filter triggered', { route: '/api/ai/analyze', errorMessage: message });
      return createErrorResponse(
        ErrorCode.SAFETY_BLOCKED,
        'Response blocked by Gemini safety filters. Try rephrasing your query.',
        { headers: { ...rateLimitHeaders, ...cacheHeaders } }
      );
    }

    logError('Gemini API error, falling back to local', {
      route: '/api/ai/analyze',
      errorMessage: message,
      mode: 'local-fallback',
    });

    return createSuccessResponse(
      {
        analysis: generateLocalAnalysis(contextValidation.value, queryValidation.value),
        model: 'aegis-local-analyst',
        timestamp: new Date().toISOString(),
        mode: 'local',
      },
      { headers: { ...rateLimitHeaders, ...cacheHeaders } }
    );
  }
}

export const POST = withObservability(analyzeHandler);
