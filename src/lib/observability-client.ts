/**
 * Client-side observability helpers for structured logging.
 * Used by client components for consistent structured logging.
 */

export function logWarn(message: string, meta?: Record<string, unknown>): void {
  console.warn(JSON.stringify({ level: 'warn', message, ...meta, timestamp: new Date().toISOString() }));
}