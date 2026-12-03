/**
 * Minimal observability helpers for server-side logging and metrics.
 * Used by API routes for structured logging.
 */

import type { NextRequest } from 'next/server';

export function logInfo(message: string, meta?: Record<string, unknown>): void {
  console.info(JSON.stringify({ level: 'info', message, ...meta, timestamp: new Date().toISOString() }));
}

export function logWarn(message: string, meta?: Record<string, unknown>): void {
  console.warn(JSON.stringify({ level: 'warn', message, ...meta, timestamp: new Date().toISOString() }));
}

export function logError(message: string, meta?: Record<string, unknown>): void {
  console.error(JSON.stringify({ level: 'error', message, ...meta, timestamp: new Date().toISOString() }));
}

export async function fetchWithObservability(
  url: string,
  options?: RequestInit & { upstream?: string; timeoutMs?: number }
): Promise<Response> {
  const controller = new AbortController();
  const timeoutMs = options?.timeoutMs ?? 10000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'AEGIS/1.0',
        ...options?.headers,
      },
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function withObservability<T extends (request: NextRequest, ...args: unknown[]) => Promise<Response>>(
  handler: T,
  _context: string
): T {
  return handler;
}