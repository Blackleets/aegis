import { logWarn } from './observability-client';

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  cleanupIntervalMs?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetIn: number;
}

export function createRateLimiter(config: RateLimitConfig) {
  const { maxRequests, windowMs, cleanupIntervalMs = 120_000 } = config;

  interface RateLimitEntry {
    count: number;
    resetAt: number;
  }

  const rateLimitMap = new Map<string, RateLimitEntry>();

  const check = (key: string): RateLimitResult => {
    const now = Date.now();
    const entry = rateLimitMap.get(key);

    if (!entry || now > entry.resetAt) {
      rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, remaining: maxRequests - 1, resetIn: windowMs };
    }

    if (entry.count >= maxRequests) {
      return { allowed: false, remaining: 0, resetIn: entry.resetAt - now };
    }

    entry.count++;
    return { allowed: true, remaining: maxRequests - entry.count, resetIn: entry.resetAt - now };
  };

  // Periodic cleanup of expired entries
  if (typeof window !== 'undefined') {
    setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of Array.from(rateLimitMap.entries())) {
        if (now > entry.resetAt) rateLimitMap.delete(key);
      }
    }, cleanupIntervalMs);
  }

  return { check };
}

// Pre-configured limiters for common use cases
export const aiRateLimiter = createRateLimiter({
  maxRequests: 5,
  windowMs: 60_000,
});

export const tomtomRateLimiter = createRateLimiter({
  maxRequests: 30,
  windowMs: 60_000,
});