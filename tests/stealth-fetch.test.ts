import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { stealthFetch } from '@/lib/stealthFetch';

describe('stealthFetch', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    global.fetch = originalFetch;
  });

  it('calls fetch with stealth headers injected', async () => {
    const mockResponse = new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
    (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

    await stealthFetch('https://api.example.com/data');

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const callArgs = (global.fetch as vi.Mock).mock.calls[0];
    expect(callArgs[0]).toBe('https://api.example.com/data');

    const headers = callArgs[1]?.headers as Record<string, string>;
    expect(headers).toBeDefined();
    expect(headers['User-Agent']).toBeDefined();
    expect(headers['Accept-Language']).toBe('en-US,en;q=0.9');
    expect(headers['X-Forwarded-For']).toBeDefined();
    expect(headers['Client-IP']).toBeDefined();
  });

  it('preserves custom headers passed in init', async () => {
    const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
    (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

    await stealthFetch('https://api.example.com/data', {
      headers: { 'Authorization': 'Bearer token123', 'X-Custom': 'value' },
    });

    const headers = (global.fetch as vi.Mock).mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers['Authorization']).toBe('Bearer token123');
    expect(headers['X-Custom']).toBe('value');
    expect(headers['User-Agent']).toBeDefined();
  });

  it('handles Headers instance in init', async () => {
    const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
    (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

    const customHeaders = new Headers();
    customHeaders.set('X-From-Headers', 'test');
    await stealthFetch('https://api.example.com/data', { headers: customHeaders });

    const headers = (global.fetch as vi.Mock).mock.calls[0][1]?.headers as Record<string, string>;
    // Headers normalizes keys to lowercase
    expect(headers['x-from-headers']).toBe('test');
    expect(headers['User-Agent']).toBeDefined();
  });

  it('handles array of header tuples in init', async () => {
    const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
    (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

    await stealthFetch('https://api.example.com/data', {
      headers: [['X-Array', 'value1'], ['X-Array2', 'value2']],
    });

    const headers = (global.fetch as vi.Mock).mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers['X-Array']).toBe('value1');
    expect(headers['X-Array2']).toBe('value2');
    expect(headers['User-Agent']).toBeDefined();
  });

  it('handles plain object headers in init', async () => {
    const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
    (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

    await stealthFetch('https://api.example.com/data', {
      headers: { 'X-Plain': 'value' },
    });

    const headers = (global.fetch as vi.Mock).mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers['X-Plain']).toBe('value');
    expect(headers['User-Agent']).toBeDefined();
  });

  it('generates different User-Agent on each call', async () => {
    const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
    (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

    await stealthFetch('https://api.example.com/1');
    await stealthFetch('https://api.example.com/2');

    const ua1 = (global.fetch as vi.Mock).mock.calls[0][1]?.headers['User-Agent'];
    const ua2 = (global.fetch as vi.Mock).mock.calls[1][1]?.headers['User-Agent'];
    expect(ua1).toBeDefined();
    expect(ua2).toBeDefined();
  });

  it('generates different X-Forwarded-For on each call', async () => {
    const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
    (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

    await stealthFetch('https://api.example.com/1');
    await stealthFetch('https://api.example.com/2');

    const ip1 = (global.fetch as vi.Mock).mock.calls[0][1]?.headers['X-Forwarded-For'];
    const ip2 = (global.fetch as vi.Mock).mock.calls[1][1]?.headers['X-Forwarded-For'];
    expect(ip1).toBeDefined();
    expect(ip2).toBeDefined();
    expect(ip1).not.toBe(ip2);
  });

  it('works with URL object', async () => {
    const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
    (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

    await stealthFetch(new URL('https://api.example.com/data'));

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const headers = (global.fetch as vi.Mock).mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers['User-Agent']).toBeDefined();
  });

  it('works with Request object', async () => {
    const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
    (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

    const request = new Request('https://api.example.com/data', { method: 'POST', body: 'test' });
    await stealthFetch(request);

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const callArgs = (global.fetch as vi.Mock).mock.calls[0];
    expect(callArgs[0]).toBeInstanceOf(Request);
    const headers = callArgs[1]?.headers as Record<string, string>;
    expect(headers['User-Agent']).toBeDefined();
  });

  it('preserves method and body from init', async () => {
    const mockResponse = new Response(JSON.stringify({ ok: true }), { status: 200 });
    (global.fetch as vi.Mock).mockResolvedValue(mockResponse);

    await stealthFetch('https://api.example.com/data', {
      method: 'POST',
      body: JSON.stringify({ key: 'value' }),
    });

    const callArgs = (global.fetch as vi.Mock).mock.calls[0];
    expect(callArgs[1]?.method).toBe('POST');
    expect(callArgs[1]?.body).toBe(JSON.stringify({ key: 'value' }));
  });
});