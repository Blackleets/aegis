/**
 * Minimal observability helpers for server-side logging and metrics.
 * Used by API routes for structured logging.
 */

export function logInfo(message: string, meta?: Record<string, unknown>): void {
  console.info(JSON.stringify({ level: 'info', message, ...meta, timestamp: new Date().toISOString() }));
}

export function logWarn(message: string, meta?: Record<string, unknown>): void {
  console.warn(JSON.stringify({ level: 'warn', message, ...meta, timestamp: new Date().toISOString() }));
}

export function logError(message: string, meta?: Record<string, unknown>): void {
  console.error(JSON.stringify({ level: 'error', message, ...meta, timestamp: new Date().toISOString() }));
}

export function withObservability<T extends (...args: unknown[]) => Promise<unknown>>(
  handler: T,
  _context: string
): T {
  return handler;
}