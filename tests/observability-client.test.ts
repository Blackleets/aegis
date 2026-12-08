import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { logWarn, logError } from '@/lib/observability-client';

describe('observability-client', () => {
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleWarnSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  it('logWarn outputs structured JSON with level, message, meta, and timestamp', () => {
    logWarn('Test warning', { foo: 'bar' });

    expect(consoleWarnSpy).toHaveBeenCalledOnce();
    const logged = JSON.parse(consoleWarnSpy.mock.calls[0][0] as string);
    expect(logged.level).toBe('warn');
    expect(logged.message).toBe('Test warning');
    expect(logged.foo).toBe('bar');
    expect(logged.timestamp).toBeDefined();
    expect(new Date(logged.timestamp).toString()).not.toBe('Invalid Date');
  });

  it('logWarn works without meta', () => {
    logWarn('Simple warning');

    expect(consoleWarnSpy).toHaveBeenCalledOnce();
    const logged = JSON.parse(consoleWarnSpy.mock.calls[0][0] as string);
    expect(logged.level).toBe('warn');
    expect(logged.message).toBe('Simple warning');
    expect(logged.timestamp).toBeDefined();
  });

  it('logError outputs structured JSON with level, message, meta, and timestamp', () => {
    logError('Test error', { code: 500 });

    expect(consoleErrorSpy).toHaveBeenCalledOnce();
    const logged = JSON.parse(consoleErrorSpy.mock.calls[0][0] as string);
    expect(logged.level).toBe('error');
    expect(logged.message).toBe('Test error');
    expect(logged.code).toBe(500);
    expect(logged.timestamp).toBeDefined();
    expect(new Date(logged.timestamp).toString()).not.toBe('Invalid Date');
  });

  it('logError works without meta', () => {
    logError('Simple error');

    expect(consoleErrorSpy).toHaveBeenCalledOnce();
    const logged = JSON.parse(consoleErrorSpy.mock.calls[0][0] as string);
    expect(logged.level).toBe('error');
    expect(logged.message).toBe('Simple error');
    expect(logged.timestamp).toBeDefined();
  });
});
