import { describe, expect, it, vi } from 'vitest';
import { stealthFetch, stealthHeaders, generateResidentialIP, randomUA, IP_POOLS, USER_AGENTS } from '../src/lib/stealthFetch';

describe('Stealth Fetch utility', () => {
  describe('generateResidentialIP', () => {
    it('generates IP from known pools', () => {
      const ip = generateResidentialIP();
      const parts = ip.split('.').map(Number);
      expect(parts).toHaveLength(4);
      expect(parts[0]).toBeGreaterThanOrEqual(49);
      expect(parts[0]).toBeLessThanOrEqual(177);
      expect(parts[1]).toBeGreaterThanOrEqual(0);
      expect(parts[1]).toBeLessThanOrEqual(255);
      expect(parts[2]).toBeGreaterThanOrEqual(0);
      expect(parts[2]).toBeLessThanOrEqual(255);
      expect(parts[3]).toBeGreaterThanOrEqual(1);
      expect(parts[3]).toBeLessThanOrEqual(255);
    });

    it('produces valid IP format', () => {
      for (let i = 0; i < 100; i++) {
        const ip = generateResidentialIP();
        expect(ip).toMatch(/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/);
        const [a, b, c, d] = ip.split('.').map(Number);
        expect(a).toBeLessThanOrEqual(255);
        expect(b).toBeLessThanOrEqual(255);
        expect(c).toBeLessThanOrEqual(255);
        expect(d).toBeLessThanOrEqual(255);
      }
    });
  });

  describe('randomUA', () => {
    it('returns a known user agent string', () => {
      const ua = randomUA();
      expect(USER_AGENTS).toContain(ua);
      expect(ua).toContain('Mozilla/5.0');
    });
  });

  describe('stealthHeaders', () => {
    it('includes required spoofed headers', () => {
      const headers = stealthHeaders();
      expect(headers['User-Agent']).toBeDefined();
      expect(headers['Accept-Language']).toBe('en-US,en;q=0.9');
      expect(headers['X-Forwarded-For']).toBeDefined();
      expect(headers['Client-IP']).toBeDefined();
      expect(headers['X-Forwarded-For']).toBe(headers['Client-IP']);
    });

    it('merges extra headers', () => {
      const headers = stealthHeaders({ 'X-Custom': 'test', Authorization: 'Bearer token' });
      expect(headers['X-Custom']).toBe('test');
      expect(headers.Authorization).toBe('Bearer token');
      expect(headers['User-Agent']).toBeDefined();
    });

    it('allows extra headers to override spoofed ones', () => {
      const headers = stealthHeaders({ 'User-Agent': 'Custom/1.0' });
      expect(headers['User-Agent']).toBe('Custom/1.0');
    });

    it('handles Headers instance', () => {
      const h = new Headers({ 'X-From-Headers': 'yes' });
      const headers = stealthHeaders(h as any);
      expect(headers['X-From-Headers']).toBe('yes');
    });

    it('handles array headers', () => {
      const headers = stealthHeaders([['X-Array', 'value']] as any);
      expect(headers['X-Array']).toBe('value');
    });

    it('handles plain object headers', () => {
      const headers = stealthHeaders({ 'X-Plain': 'value' } as any);
      expect(headers['X-Plain']).toBe('value');
    });
  });

  describe('stealthFetch', () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
      global.fetch = vi.fn();
    });

    afterEach(() => {
      global.fetch = originalFetch;
    });

    it('calls fetch with stealth headers injected', async () => {
      const mockResponse = new Response('ok', { status: 200 });
      (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

      await stealthFetch('https://example.com/api');

      expect(global.fetch).toHaveBeenCalledTimes(1);
      const [url, init] = (global.fetch as vi.Mock).mock.calls[0];
      expect(url).toBe('https://example.com/api');
      expect(init?.headers).toBeDefined();
      const headers = init!.headers as Record<string, string>;
      expect(headers['User-Agent']).toBeDefined();
      expect(headers['X-Forwarded-For']).toBeDefined();
      expect(headers['Client-IP']).toBeDefined();
    });

    it('preserves method and body', async () => {
      const mockResponse = new Response('ok', { status: 200 });
      (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

      await stealthFetch('https://example.com/api', {
        method: 'POST',
        body: JSON.stringify({ foo: 'bar' }),
      });

      const [, init] = (global.fetch as vi.Mock).mock.calls[0];
      expect(init?.method).toBe('POST');
      expect(init?.body).toBe('{"foo":"bar"}');
    });

    it('preserves custom headers', async () => {
      const mockResponse = new Response('ok', { status: 200 });
      (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

      await stealthFetch('https://example.com/api', {
        headers: { 'X-Custom': 'value' },
      });

      const [, init] = (global.fetch as vi.Mock).mock.calls[0];
      const headers = init!.headers as Record<string, string>;
      expect(headers['X-Custom']).toBe('value');
    });

    it('works with Request object', async () => {
      const mockResponse = new Response('ok', { status: 200 });
      (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

      const req = new Request('https://example.com/api', { method: 'GET' });
      await stealthFetch(req);

      expect(global.fetch).toHaveBeenCalledTimes(1);
      const [arg] = (global.fetch as vi.Mock).mock.calls[0];
      expect(arg).toBeInstanceOf(Request);
    });

    it('works with URL object', async () => {
      const mockResponse = new Response('ok', { status: 200 });
      (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

      await stealthFetch(new URL('https://example.com/api'));

      expect(global.fetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('IP_POOLS', () => {
    it('contains known ISP ranges', () => {
      expect(IP_POOLS.length).toBeGreaterThan(0);
      for (const pool of IP_POOLS) {
        expect(pool.base).toHaveLength(2);
        expect(pool.range).toHaveLength(2);
        expect(pool.base[0]).toBeGreaterThan(0);
        expect(pool.base[1]).toBeGreaterThanOrEqual(0);
      }
    });
  });

  describe('USER_AGENTS', () => {
    it('contains modern browser user agents', () => {
      expect(USER_AGENTS.length).toBeGreaterThan(0);
      for (const ua of USER_AGENTS) {
        expect(ua).toContain('Mozilla/5.0');
        expect(ua.length).toBeGreaterThan(50);
      }
    });

    it('covers desktop, mobile, and tablet', () => {
      const hasDesktop = USER_AGENTS.some(ua => ua.includes('Windows NT') || ua.includes('Macintosh') || ua.includes('X11'));
      const hasMobile = USER_AGENTS.some(ua => ua.includes('iPhone') || ua.includes('Android') && ua.includes('Mobile'));
      const hasTablet = USER_AGENTS.some(ua => ua.includes('iPad'));
      expect(hasDesktop).toBe(true);
      expect(hasMobile).toBe(true);
      expect(hasTablet).toBe(true);
    });
  });
});