/**
 * AEGIS — AI Intelligence Analysis Endpoint
 * POST /api/ai/analyze
 * Supports BYOK, server keys, and a zero-cost local fallback.
 */

import { NextRequest, NextResponse } from 'next/server';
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
  getClientIp,
  ErrorCode,
  buildRateLimitHeaders,
} from '@/lib/api-policy';
import { logInfo, logError, logWarn } from '@/lib/observability';

export const dynamic = 'force-dynamic';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitMap = new Map<string, RateLimitEntry>();
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 60_000;

function checkRateLimit(ip: string): { allowed: boolean; remaining: number; resetIn: number } {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, remaining: RATE_LIMIT_MAX - 1, resetIn: RATE_LIMIT_WINDOW_MS };
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    return { allowed: false, remaining: 0, resetIn: entry.resetAt - now };
  }

  entry.count++;
  return { allowed: true, remaining: RATE_LIMIT_MAX - entry.count, resetIn: entry.resetAt - now };
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of Array.from(rateLimitMap.entries())) {
    if (now > entry.resetAt) rateLimitMap.delete(ip);
  }
}, 120_000);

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

export async function POST(request: NextRequest): Promise<NextResponse> {
  const ip = getClientIp(request);
  const rateCheck = checkRateLimit(ip);

  if (!rateCheck.allowed) {
    logWarn('Rate limit exceeded', { route: '/api/ai/analyze', clientIp: ip });
    return createErrorResponse(
      ErrorCode.RATE_LIMITED,
      'Rate limit exceeded. Maximum 5 requests per minute.',
      {
        retryAfter: Math.ceil(rateCheck.resetIn / 1000),
        headers: buildRateLimitHeaders(RATE_LIMIT_MAX, 0, rateCheck.resetIn) as Record<string, string>,
      }
    );
  }

  let body: AnalyzeRequestBody;
  try {
    body = (await request.json()) as AnalyzeRequestBody;
  } catch {
    return createErrorResponse(ErrorCode.INVALID_BODY, 'Invalid JSON in request body.', { status: 400 });
  }

  const queryValidation = validateRequiredString(body, 'query');
  if (!queryValidation.valid) return queryValidation.error;

  const contextValidation = validateRequiredObject<IntelligenceContext>(body, 'context');
  if (!contextValidation.valid) return contextValidation.error;

  const userKey = request.headers.get('x-gemini-key')?.trim();
  const envKeys = getEnvApiKeys();
  const apiKey = userKey && userKey.length > 0 ? userKey : envKeys.length > 0 ? rotateApiKey(envKeys) : '';

  const rateLimitHeaders = buildRateLimitHeaders(RATE_LIMIT_MAX, rateCheck.remaining, rateCheck.resetIn) as Record<string, string>;

  if (!apiKey) {
    logInfo('Using local fallback analysis', { route: '/api/ai/analyze', mode: 'local' });
    return createSuccessResponse(
      {
        analysis: generateLocalAnalysis(contextValidation.value, queryValidation.value),
        model: 'aegis-local-analyst',
        timestamp: new Date().toISOString(),
        mode: 'local',
      },
      { headers: rateLimitHeaders }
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
      { headers: rateLimitHeaders }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown Gemini API error';

    if (userKey && (message.includes('API_KEY_INVALID') || message.includes('API key not valid'))) {
      logError('Invalid user API key', { route: '/api/ai/analyze', errorMessage: message });
      return createErrorResponse(ErrorCode.INVALID_KEY, 'Invalid Gemini API key. Please check your configuration.', { status: 401 });
    }

    if (message.includes('SAFETY')) {
      logWarn('Safety filter triggered', { route: '/api/ai/analyze', errorMessage: message });
      return createErrorResponse(
        ErrorCode.SAFETY_BLOCKED,
        'Response blocked by Gemini safety filters. Try rephrasing your query.',
        { status: 422 }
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
      { headers: rateLimitHeaders }
    );
  }
}