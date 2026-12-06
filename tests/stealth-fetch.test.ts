import { describe, expect, it, vi } from 'vitest';
import { stealthFetch } from '../src/lib/stealthFetch';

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
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

    await stealthFetch('https://example.com/api');

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, init] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toBe('https://example.com/api');
    expect(init?.headers).toBeDefined();
    const headers = init!.headers as Record<string, string>;
    expect(headers['User-Agent']).toBeDefined();
    expect(headers['X-Forwarded-For']).toBeDefined();
    expect(headers['Client-IP']).toBeDefined();
  });

  it('preserves method and body', async () => {
    const mockResponse = new Response('ok', { status: 200 });
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

    await stealthFetch('https://example.com/api', {
      method: 'POST',
      body: JSON.stringify({ foo: 'bar' }),
    });

    const [, init] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe('{"foo":"bar"}');
  });

  it('preserves custom headers from plain object', async () => {
    const mockResponse = new Response('ok', { status: 200 });
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

    await stealthFetch('https://example.com/api', {
      headers: { 'X-Custom': 'value' },
    });

    const [, init] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const headers = init!.headers as Record<string, string>;
    expect(headers['X-Custom']).toBe('value');
  });

  it('preserves custom headers from Headers instance', async () => {
    const mockResponse = new Response('ok', { status: 200 });
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

    const h = new Headers({ 'X-From-Headers': 'yes' });
    await stealthFetch('https://example.com/api', { headers: h });

    const [, init] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const headers = init!.headers as Record<string, string>;
    expect(headers['X-From-Headers']).toBe('yes');
  });

  it('preserves custom headers from array', async () => {
    const mockResponse = new Response('ok', { status: 200 });
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

    await stealthFetch('https://example.com/api', { headers: [['X-Array', 'value']] });

    const [, init] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const headers = init!.headers as Record<string, string>;
    expect(headers['X-Array']).toBe('value');
  });

  it('works with Request object', async () => {
    const mockResponse = new Response('ok', { status: 200 });
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

    const req = new Request('https://example.com/api', { method: 'GET' });
    await stealthFetch(req);

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [arg] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(arg).toBeInstanceOf(Request);
  });

  it('works with URL object', async () => {
    const mockResponse = new Response('ok', { status: 200 });
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

    await stealthFetch(new URL('https://example.com/api'));

    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('returns the fetch response', async () => {
    const mockResponse = new Response('ok', { status: 200 });
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

    const response = await stealthFetch('https://example.com/api');
    expect(response).toBe(mockResponse);
  });

  it('generates different IPs on each call', async () => {
    const mockResponse = new Response('ok', { status: 200 });
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

    await stealthFetch('https://example.com/api');
    await stealthFetch('https://example.com/api');

    const call1Headers = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0][1]?.headers as Record<string, string>;
    const call2Headers = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[1][1]?.headers as Record<string, string>;
    expect(call1Headers['X-Forwarded-For']).not.toBe(call2Headers['X-Forwarded-For']);
  });
});