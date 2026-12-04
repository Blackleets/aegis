/**
 * AEGIS — Shared API Response Policy
 * Single source of truth for HTTP error codes, response shapes, and headers.
 * All routes must import from here instead of ad-hoc implementations.
 */

import { NextResponse } from 'next/server';

/**
 * Standardized error codes used across all API routes.
 * Keep in sync with OpenAPI spec (docs/openapi.yaml).
 */
export const ErrorCode = {
  // 4xx - Client errors
  INVALID_BODY: 'INVALID_BODY',
  MISSING_QUERY: 'MISSING_QUERY',
  MISSING_CONTEXT: 'MISSING_CONTEXT',
  MISSING_PARAMETER: 'MISSING_PARAMETER',
  INVALID_PARAMETER: 'INVALID_PARAMETER',
  UNAUTHORIZED: 'UNAUTHORIZED',
  INVALID_KEY: 'INVALID_KEY',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  RATE_LIMITED: 'RATE_LIMITED',
  SAFETY_BLOCKED: 'SAFETY_BLOCKED',
  CONFLICT: 'CONFLICT',
  UNPROCESSABLE: 'UNPROCESSABLE',

  // 5xx - Server errors
  UPSTREAM_ERROR: 'UPSTREAM_ERROR',
  UPSTREAM_TIMEOUT: 'UPSTREAM_TIMEOUT',
  UPSTREAM_UNAVAILABLE: 'UPSTREAM_UNAVAILABLE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  CONFIGURATION_ERROR: 'CONFIGURATION_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

/**
 * Maps error codes to HTTP status codes.
 * Single source of truth for status code mapping.
 * Internal — not exported; used only by createErrorResponse.
 */
const ERROR_STATUS: Record<ErrorCode, number> = {
  [ErrorCode.INVALID_BODY]: 400,
  [ErrorCode.MISSING_QUERY]: 400,
  [ErrorCode.MISSING_CONTEXT]: 400,
  [ErrorCode.MISSING_PARAMETER]: 400,
  [ErrorCode.INVALID_PARAMETER]: 400,
  [ErrorCode.UNAUTHORIZED]: 401,
  [ErrorCode.INVALID_KEY]: 401,
  [ErrorCode.FORBIDDEN]: 403,
  [ErrorCode.NOT_FOUND]: 404,
  [ErrorCode.RATE_LIMITED]: 429,
  [ErrorCode.SAFETY_BLOCKED]: 422,
  [ErrorCode.CONFLICT]: 409,
  [ErrorCode.UNPROCESSABLE]: 422,
  [ErrorCode.UPSTREAM_ERROR]: 502,
  [ErrorCode.UPSTREAM_TIMEOUT]: 504,
  [ErrorCode.UPSTREAM_UNAVAILABLE]: 503,
  [ErrorCode.INTERNAL_ERROR]: 500,
  [ErrorCode.CONFIGURATION_ERROR]: 500,
};

/**
 * Standard error response shape.
 * All error responses must use this interface.
 * Internal — not exported; used only by createErrorResponse.
 */
interface ErrorResponse {
  error: string;
  code: ErrorCode;
  retryAfter?: number;
  details?: Record<string, unknown>;
}

/**
 * Standard success response wrapper.
 * All successful responses should use this shape for consistency.
 * Internal — not exported; used only by createSuccessResponse.
 */
interface SuccessResponse<T> {
  data: T;
  meta?: ResponseMeta;
}

/**
 * Optional metadata attached to successful responses.
 * Internal — not exported; used only by createSuccessResponse.
 */
interface ResponseMeta {
  source?: string;
  timestamp?: string;
  cached?: boolean;
  latencyMs?: number;
  version?: string;
}

/**
 * Rate limit headers returned on all responses.
 * Internal — not exported; used only by buildRateLimitHeaders.
 */
interface RateLimitHeaders {
  'X-RateLimit-Limit': string;
  'X-RateLimit-Remaining': string;
  'X-RateLimit-Reset': string;
  'Retry-After'?: string;
  [key: string]: string | undefined;
}

/**
 * Creates a standardized error response with correct status code and headers.
 */
export function createErrorResponse(
  code: ErrorCode,
  message: string,
  options?: {
    retryAfter?: number;
    details?: Record<string, unknown>;
    headers?: Record<string, string>;
  }
): NextResponse<ErrorResponse> {
  const status = ERROR_STATUS[code];
  const retryAfter = options?.retryAfter;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    ...options?.headers,
  };

  if (retryAfter !== undefined) {
    headers['Retry-After'] = String(Math.ceil(retryAfter));
  }

  return NextResponse.json(
    {
      error: message,
      code,
      retryAfter,
      details: options?.details,
    } as ErrorResponse,
    { status, headers }
  );
}

/**
 * Creates a standardized success response with optional metadata.
 */
export function createSuccessResponse<T>(
  data: T,
  options?: {
    meta?: ResponseMeta;
    headers?: Record<string, string>;
    status?: number;
  }
): NextResponse<SuccessResponse<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    ...options?.headers,
  };

  return NextResponse.json(
    {
      data,
      meta: options?.meta,
    } as SuccessResponse<T>,
    { status: options?.status ?? 200, headers }
  );
}

/**
 * Common rate limit headers builder.
 */
export function buildRateLimitHeaders(
  limit: number,
  remaining: number,
  resetInMs: number
): RateLimitHeaders {
  const resetInSec = Math.ceil(resetInMs / 1000);
  const headers: RateLimitHeaders = {
    'X-RateLimit-Limit': String(limit),
    'X-RateLimit-Remaining': String(Math.max(0, remaining)),
    'X-RateLimit-Reset': String(resetInSec),
  };
  if (remaining === 0) {
    headers['Retry-After'] = String(resetInSec);
  }
  return headers;
}

/**
 * Adds standard cache-control headers for dynamic API responses.
 * Internal — not exported; used only within this module.
 */
const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json',
} as const;

/**
 * Extracts client IP from request headers for rate limiting.
 */
export function getClientIp(request: Request): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

/**
 * Validates required string field in request body.
 */
export function validateRequiredString(
  body: unknown,
  field: string
): { valid: true; value: string } | { valid: false; error: NextResponse<ErrorResponse> } {
  const value = body && typeof body === 'object' && field in body ? (body as Record<string, unknown>)[field] : undefined;

  if (typeof value !== 'string' || value.trim().length === 0) {
    return {
      valid: false,
      error: createErrorResponse(
        ErrorCode.MISSING_PARAMETER,
        `Field "${field}" is required and must be a non-empty string.`
      ),
    };
  }

  return { valid: true, value: value.trim() };
}

/**
 * Validates required object field in request body.
 */
export function validateRequiredObject<T extends object>(
  body: unknown,
  field: string
): { valid: true; value: T } | { valid: false; error: NextResponse<ErrorResponse> } {
  const value = body && typeof body === 'object' && field in body ? (body as Record<string, unknown>)[field] : undefined;

  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {
      valid: false,
      error: createErrorResponse(
        ErrorCode.MISSING_PARAMETER,
        `Field "${field}" is required and must be an object.`
      ),
    };
  }

  return { valid: true, value: value as T };
}