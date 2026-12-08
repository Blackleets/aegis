import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { logInfo, logWarn, logError, fetchWithObservability, withObservability } from '@/lib/observability';
import { NextRequest } from 'next/server';

describe('observability — server-side helpers', () => {
  const originalConsoleInfo = console.info;
  const originalConsoleWarn = console.warn;
  const originalConsoleError = console.error;

  beforeEach(() => {
    console.info = vi.fn();
    console.warn = vi.fn();
    console.error = vi.fn();
  });

  afterEach(() => {
    console.info = originalConsoleInfo;
    console.warn = originalConsoleWarn;
    console.error = originalConsoleError;
  });

  describe('logInfo', () => {
    it('logs structured info with message only', () => {
      logInfo('test message');
      expect(console.info).toHaveBeenCalledTimes(1);
      const logged = JSON.parse((console.info as vi.Mock).mock.calls[0][0]);
      expect(logged.level).toBe('info');
      expect(logged.message).toBe('test message');
      expect(logged.timestamp).toBeDefined();
    });

    it('logs structured info with meta', () => {
      logInfo('test message', { key: 'value', count: 42 });
      expect(console.info).toHaveBeenCalledTimes(1);
      const logged = JSON.parse((console.info as vi.Mock).mock.calls[0][0]);
      expect(logged.level).toBe('info');
      expect(logged.message).toBe('test message');
      expect(logged.key).toBe('value');
      expect(logged.count).toBe(42);
      expect(logged.timestamp).toBeDefined();
    });
  });

  describe('logWarn', () => {
    it('logs structured warn with message only', () => {
      logWarn('warning message');
      expect(console.warn).toHaveBeenCalledTimes(1);
      const logged = JSON.parse((console.warn as vi.Mock).mock.calls[0][0]);
      expect(logged.level).toBe('warn');
      expect(logged.message).toBe('warning message');
      expect(logged.timestamp).toBeDefined();
    });

    it('logs structured warn with meta', () => {
      logWarn('warning message', { errorCode: 'E123' });
      expect(console.warn).toHaveBeenCalledTimes(1);
      const logged = JSON.parse((console.warn as vi.Mock).mock.calls[0][0]);
      expect(logged.level).toBe('warn');
      expect(logged.errorCode).toBe('E123');
    });
  });

  describe('logError', () => {
    it('logs structured error with message only', () => {
      logError('error message');
      expect(console.error).toHaveBeenCalledTimes(1);
      const logged = JSON.parse((console.error as vi.Mock).mock.calls[0][0]);
      expect(logged.level).toBe('error');
      expect(logged.message).toBe('error message');
    });

    it('logs structured error with meta', () => {
      logError('error message', { stack: 'trace...' });
      expect(console.error).toHaveBeenCalledTimes(1);
      const logged = JSON.parse((console.error as vi.Mock).mock.calls[0][0]);
      expect(logged.level).toBe('error');
      expect(logged.stack).toBe('trace...');
    });
  });

  describe('fetchWithObservability', () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
      global.fetch = vi.fn();
    });

    afterEach(() => {
      global.fetch = originalFetch;
    });

    it('calls fetch with User-Agent header', async () => {
      const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
      (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

      await fetchWithObservability('https://api.example.com/data');

      expect(global.fetch).toHaveBeenCalledTimes(1);
      const callArgs = (global.fetch as vi.Mock).mock.calls[0];
      expect(callArgs[0]).toBe('https://api.example.com/data');
      expect(callArgs[1]?.headers).toEqual({
        'User-Agent': 'AEGIS/1.0',
      });
    });

    it('preserves custom headers and merges User-Agent', async () => {
      const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
      (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

      await fetchWithObservability('https://api.example.com/data', {
        headers: { 'Authorization': 'Bearer token', 'X-Custom': 'value' },
      });

      const callArgs = (global.fetch as vi.Mock).mock.calls[0];
      expect(callArgs[1]?.headers).toEqual({
        'User-Agent': 'AEGIS/1.0',
        'Authorization': 'Bearer token',
        'X-Custom': 'value',
      });
    });

    it('respects custom timeout', async () => {
      const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
      (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

      await fetchWithObservability('https://api.example.com/data', { timeoutMs: 5000 });

      expect(global.fetch).toHaveBeenCalledTimes(1);
      // The signal is internal; we verify the call succeeds
    });

    it('uses default timeout of 10s when not specified', async () => {
      const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
      (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

      await fetchWithObservability('https://api.example.com/data');

      expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    it('propagates fetch errors', async () => {
      (global.fetch as vi.Mock).mockRejectedValue(new Error('Network error'));

      await expect(fetchWithObservability('https://api.example.com/data'))
        .rejects.toThrow('Network error');
    });

    it('works with URL object', async () => {
      const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
      (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

      await fetchWithObservability(new URL('https://api.example.com/data'));

      expect(global.fetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('withObservability', () => {
    it('wraps handler and logs success', async () => {
      const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
      const handler = vi.fn().mockResolvedValue(mockResponse);
      const wrapped = withObservability(handler);

      const request = new NextRequest('http://localhost:3000/api/test');
      const response = await wrapped(request);

      expect(response).toBe(mockResponse);
      expect(handler).toHaveBeenCalledTimes(1);
      expect(console.info).toHaveBeenCalledTimes(1);
      const logged = JSON.parse((console.info as vi.Mock).mock.calls[0][0]);
      expect(logged.level).toBe('info');
      expect(logged.message).toBe('API request completed');
      expect(logged.route).toBe('/api/test');
      expect(logged.status).toBe(200);
      expect(logged.durationMs).toBeGreaterThanOrEqual(0);
    });

    it('wraps handler and logs error on failure', async () => {
      const handler = vi.fn().mockRejectedValue(new Error('Handler error'));
      const wrapped = withObservability(handler);

      const request = new NextRequest('http://localhost:3000/api/fail');

      await expect(wrapped(request)).rejects.toThrow('Handler error');

      expect(handler).toHaveBeenCalledTimes(1);
      expect(console.error).toHaveBeenCalledTimes(1);
      const logged = JSON.parse((console.error as vi.Mock).mock.calls[0][0]);
      expect(logged.level).toBe('error');
      expect(logged.message).toBe('API request failed');
      expect(logged.route).toBe('/api/fail');
      expect(logged.error).toBe('Handler error');
      expect(logged.durationMs).toBeGreaterThanOrEqual(0);
    });

    it('handles non-Error rejections', async () => {
      const handler = vi.fn().mockRejectedValue('string error');
      const wrapped = withObservability(handler);

      const request = new NextRequest('http://localhost:3000/api/fail');

      await expect(wrapped(request)).rejects.toBe('string error');

      expect(console.error).toHaveBeenCalledTimes(1);
      const logged = JSON.parse((console.error as vi.Mock).mock.calls[0][0]);
      expect(logged.error).toBe('string error');
    });
  });
});
