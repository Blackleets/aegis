import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRateLimiter, aiRateLimiter, tomtomRateLimiter, scannerRateLimiter } from '@/lib/rate-limiter';

describe('rate-limiter', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows requests within limit', () => {
    const limiter = createRateLimiter({ maxRequests: 3, windowMs: 60_000 });
    
    const result1 = limiter.check('key1');
    const result2 = limiter.check('key1');
    const result3 = limiter.check('key1');
    
    expect(result1.allowed).toBe(true);
    expect(result1.remaining).toBe(2);
    expect(result2.allowed).toBe(true);
    expect(result2.remaining).toBe(1);
    expect(result3.allowed).toBe(true);
    expect(result3.remaining).toBe(0);
  });

  it('blocks requests exceeding limit', () => {
    const limiter = createRateLimiter({ maxRequests: 2, windowMs: 60_000 });
    
    limiter.check('key1');
    limiter.check('key1');
    const result = limiter.check('key1');
    
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.resetIn).toBeGreaterThan(0);
  });

  it('separates limits by key', () => {
    const limiter = createRateLimiter({ maxRequests: 1, windowMs: 60_000 });
    
    const result1 = limiter.check('key1');
    const result2 = limiter.check('key2');
    
    expect(result1.allowed).toBe(true);
    expect(result2.allowed).toBe(true);
  });

  it('resets after window expires', () => {
    const limiter = createRateLimiter({ maxRequests: 1, windowMs: 60_000 });
    
    limiter.check('key1');
    const blocked = limiter.check('key1');
    expect(blocked.allowed).toBe(false);
    
    vi.advanceTimersByTime(60_001);
    
    const allowed = limiter.check('key1');
    expect(allowed.allowed).toBe(true);
    expect(allowed.remaining).toBe(0);
  });

  it('lazy cleanup removes expired entries on check', () => {
    const limiter = createRateLimiter({ maxRequests: 1, windowMs: 60_000 });
    
    limiter.check('key1');
    vi.advanceTimersByTime(60_001);
    
    // After expiry, a new check should work (lazy cleanup)
    const result = limiter.check('key1');
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(0);
  });

  it('returns correct resetIn values', () => {
    const limiter = createRateLimiter({ maxRequests: 1, windowMs: 60_000 });
    
    const result1 = limiter.check('key1');
    expect(result1.resetIn).toBe(60_000);
    
    const result2 = limiter.check('key1');
    expect(result2.allowed).toBe(false);
    expect(result2.resetIn).toBeLessThanOrEqual(60_000);
    expect(result2.resetIn).toBeGreaterThan(59_000);
  });

  it('pre-configured limiters have correct settings', () => {
    // Each check creates a new entry, so remaining = maxRequests - 1
    expect(aiRateLimiter.check('test-ai').remaining).toBe(4); // maxRequests: 5
    expect(tomtomRateLimiter.check('test-tomtom').remaining).toBe(29); // maxRequests: 30
    expect(scannerRateLimiter.check('test-scanner').remaining).toBe(4); // maxRequests: 5
  });
});
