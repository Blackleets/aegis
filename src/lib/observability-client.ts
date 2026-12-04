/**
 * Client-side observability helpers for structured logging.
 * Used by client components for consistent structured logging.
 */

export function logInfo(message: string, meta?: Record<string, unknown>): void {
  if (process.env.NODE_ENV === 'development') {
    console.info(JSON.stringify({ level: 'info', message, ...meta, timestamp: new Date().toISOString() }));
  }
}

export function logWarn(message: string, meta?: Record<string, unknown>): void {
  console.warn(JSON.stringify({ level: 'warn', message, ...meta, timestamp: new Date().toISOString() }));
}

export function logError(message: string, meta?: Record<string, unknown>): void {
  console.error(JSON.stringify({ level: 'error', message, ...meta, timestamp: new Date().toISOString() }));
}