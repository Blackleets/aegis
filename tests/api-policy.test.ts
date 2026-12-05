import { describe, expect, it } from 'vitest';

import {
  createErrorResponse,
  createSuccessResponse,
  buildRateLimitHeaders,
  validateRequiredString,
  validateRequiredObject,
  ErrorCode,
} from '@/lib/api-policy';

describe('api-policy', () => {
  describe('createErrorResponse', () => {
    it('returns correct status for INVALID_BODY (400)', () => {
      const response = createErrorResponse(ErrorCode.INVALID_BODY, 'Invalid JSON');
      expect(response.status).toBe(400);
    });

    it('returns correct status for UNAUTHORIZED (401)', () => {
      const response = createErrorResponse(ErrorCode.UNAUTHORIZED, 'Not authenticated');
      expect(response.status).toBe(401);
    });

    it('returns correct status for FORBIDDEN (403)', () => {
      const response = createErrorResponse(ErrorCode.FORBIDDEN, 'Access denied');
      expect(response.status).toBe(403);
    });

    it('returns correct status for NOT_FOUND (404)', () => {
      const response = createErrorResponse(ErrorCode.NOT_FOUND, 'Resource not found');
      expect(response.status).toBe(404);
    });

    it('returns correct status for RATE_LIMITED (429)', () => {
      const response = createErrorResponse(ErrorCode.RATE_LIMITED, 'Too many requests');
      expect(response.status).toBe(429);
    });

    it('returns correct status for UPSTREAM_TIMEOUT (504)', () => {
      const response = createErrorResponse(ErrorCode.UPSTREAM_TIMEOUT, 'Upstream timed out');
      expect(response.status).toBe(504);
    });

    it('includes Retry-After header when retryAfter is provided', () => {
      const response = createErrorResponse(ErrorCode.RATE_LIMITED, 'Rate limited', { retryAfter: 60 });
      expect(response.headers.get('Retry-After')).toBe('60');
    });

    it('includes custom headers when provided', () => {
      const response = createErrorResponse(ErrorCode.INTERNAL_ERROR, 'Error', { headers: { 'X-Custom': 'value' } });
      expect(response.headers.get('X-Custom')).toBe('value');
    });

    it('sets Cache-Control: no-store', () => {
      const response = createErrorResponse(ErrorCode.INVALID_BODY, 'Error');
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    });

    it('returns JSON with error, code, and message', async () => {
      const response = createErrorResponse(ErrorCode.INVALID_BODY, 'Invalid JSON');
      const body = await response.json();
      expect(body.error).toBe('Invalid JSON');
      expect(body.code).toBe(ErrorCode.INVALID_BODY);
    });
  });

  describe('createSuccessResponse', () => {
    it('returns 200 by default', () => {
      const response = createSuccessResponse({ foo: 'bar' });
      expect(response.status).toBe(200);
    });

    it('returns custom status when provided', () => {
      const response = createSuccessResponse({ foo: 'bar' }, { status: 201 });
      expect(response.status).toBe(201);
    });

    it('includes meta when provided', async () => {
      const response = createSuccessResponse({ foo: 'bar' }, { meta: { source: 'test', cached: true } });
      const body = await response.json();
      expect(body.meta).toEqual({ source: 'test', cached: true });
    });

    it('includes data correctly', async () => {
      const response = createSuccessResponse({ items: [1, 2, 3] });
      const body = await response.json();
      expect(body.data).toEqual({ items: [1, 2, 3] });
    });

    it('sets Cache-Control: no-store', () => {
      const response = createSuccessResponse({ foo: 'bar' });
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    });

    it('includes custom headers when provided', () => {
      const response = createSuccessResponse({ foo: 'bar' }, { headers: { 'X-Custom': 'value' } });
      expect(response.headers.get('X-Custom')).toBe('value');
    });
  });

  describe('buildRateLimitHeaders', () => {
    it('builds correct headers for normal case', () => {
      const headers = buildRateLimitHeaders(100, 50, 60000);
      expect(headers['X-RateLimit-Limit']).toBe('100');
      expect(headers['X-RateLimit-Remaining']).toBe('50');
      expect(headers['X-RateLimit-Reset']).toBe('60');
      expect(headers['Retry-After']).toBeUndefined();
    });

    it('includes Retry-After when remaining is 0', () => {
      const headers = buildRateLimitHeaders(100, 0, 60000);
      expect(headers['Retry-After']).toBe('60');
    });

    it('clamps remaining to minimum 0', () => {
      const headers = buildRateLimitHeaders(100, -5, 60000);
      expect(headers['X-RateLimit-Remaining']).toBe('0');
    });

    it('calculates reset in seconds correctly', () => {
      const headers = buildRateLimitHeaders(100, 50, 90000);
      expect(headers['X-RateLimit-Reset']).toBe('90');
    });
  });

  describe('validateRequiredString', () => {
    it('returns valid for non-empty string', () => {
      const result = validateRequiredString({ name: 'test' }, 'name');
      expect(result.valid).toBe(true);
      if (result.valid) expect(result.value).toBe('test');
    });

    it('returns valid and trims whitespace', () => {
      const result = validateRequiredString({ name: '  test  ' }, 'name');
      expect(result.valid).toBe(true);
      if (result.valid) expect(result.value).toBe('test');
    });

    it('returns error for missing field', () => {
      const result = validateRequiredString({}, 'name');
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.error.status).toBe(400);
    });

    it('returns error for empty string', () => {
      const result = validateRequiredString({ name: '' }, 'name');
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.error.status).toBe(400);
    });

    it('returns error for whitespace-only string', () => {
      const result = validateRequiredString({ name: '   ' }, 'name');
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.error.status).toBe(400);
    });

    it('returns error for non-string value', () => {
      const result = validateRequiredString({ name: 123 }, 'name');
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.error.status).toBe(400);
    });

    it('returns error for null body', () => {
      const result = validateRequiredString(null, 'name');
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.error.status).toBe(400);
    });
  });

  describe('validateRequiredObject', () => {
    it('returns valid for object', () => {
      const result = validateRequiredObject({ config: { a: 1 } }, 'config');
      expect(result.valid).toBe(true);
      if (result.valid) expect(result.value).toEqual({ a: 1 });
    });

    it('returns error for missing field', () => {
      const result = validateRequiredObject({}, 'config');
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.error.status).toBe(400);
    });

    it('returns error for null value', () => {
      const result = validateRequiredObject({ config: null }, 'config');
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.error.status).toBe(400);
    });

    it('returns error for array value', () => {
      const result = validateRequiredObject({ config: [1, 2] }, 'config');
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.error.status).toBe(400);
    });

    it('returns error for string value', () => {
      const result = validateRequiredObject({ config: 'not an object' }, 'config');
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.error.status).toBe(400);
    });

    it('returns error for null body', () => {
      const result = validateRequiredObject(null, 'config');
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.error.status).toBe(400);
    });
  });
});
