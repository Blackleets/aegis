import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  parseIPv4,
  ipv4InBlocked,
  ipv6InBlocked,
  validateHost,
  safeFetch,
  getClientIp,
} from '@/lib/ssrf-guard';

// Mock node:dns/promises and node:net
vi.mock('node:dns/promises', () => ({
  lookup: vi.fn(),
}));

vi.mock('node:net', () => ({
  isIP: vi.fn(),
}));

import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

describe('ssrf-guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('parseIPv4', () => {
    it('parses canonical dotted-quad IPv4', () => {
      expect(parseIPv4('192.168.1.1')).toBe('192.168.1.1');
      expect(parseIPv4('8.8.8.8')).toBe('8.8.8.8');
      expect(parseIPv4('0.0.0.0')).toBe('0.0.0.0');
      expect(parseIPv4('255.255.255.255')).toBe('255.255.255.255');
    });

    it('rejects out-of-range octets', () => {
      expect(parseIPv4('256.1.1.1')).toBeNull();
      expect(parseIPv4('192.168.1.256')).toBeNull();
      expect(parseIPv4('-1.1.1.1')).toBeNull();
    });

    it('rejects decimal notation', () => {
      expect(parseIPv4('3232235777')).toBeNull(); // 192.168.1.1 as decimal
    });

    it('rejects hex notation', () => {
      expect(parseIPv4('0xc0a80101')).toBeNull();
    });

    it('rejects octal notation', () => {
      expect(parseIPv4('0177.0.0.1')).toBeNull();
    });

    it('rejects mixed/short forms', () => {
      expect(parseIPv4('192.168.1')).toBeNull();
      expect(parseIPv4('192.168')).toBeNull();
      expect(parseIPv4('192')).toBeNull();
      expect(parseIPv4('192.168.1.1.1')).toBeNull();
    });

    it('rejects empty string', () => {
      expect(parseIPv4('')).toBeNull();
    });
  });

  describe('ipv4InBlocked', () => {
    it('detects loopback', () => {
      expect(ipv4InBlocked('127.0.0.1')).toBe(true);
      expect(ipv4InBlocked('127.255.255.255')).toBe(true);
    });

    it('detects RFC1918 private ranges', () => {
      expect(ipv4InBlocked('10.0.0.1')).toBe(true);
      expect(ipv4InBlocked('10.255.255.255')).toBe(true);
      expect(ipv4InBlocked('172.16.0.1')).toBe(true);
      expect(ipv4InBlocked('172.31.255.255')).toBe(true);
      expect(ipv4InBlocked('192.168.0.1')).toBe(true);
      expect(ipv4InBlocked('192.168.255.255')).toBe(true);
    });

    it('detects CGNAT / Tailscale range', () => {
      expect(ipv4InBlocked('100.64.0.1')).toBe(true);
      expect(ipv4InBlocked('100.127.255.255')).toBe(true);
      expect(ipv4InBlocked('100.128.0.1')).toBe(false);
    });

    it('detects link-local (including cloud metadata)', () => {
      expect(ipv4InBlocked('169.254.0.1')).toBe(true);
      expect(ipv4InBlocked('169.254.169.254')).toBe(true); // AWS/GCP metadata
      expect(ipv4InBlocked('169.255.0.1')).toBe(false);
    });

    it('detects multicast', () => {
      expect(ipv4InBlocked('224.0.0.1')).toBe(true);
      expect(ipv4InBlocked('239.255.255.255')).toBe(true);
    });

    it('detects reserved (240.0.0.0/4)', () => {
      expect(ipv4InBlocked('240.0.0.1')).toBe(true);
      expect(ipv4InBlocked('255.255.255.255')).toBe(true);
    });

    it('detects TEST-NET ranges', () => {
      expect(ipv4InBlocked('192.0.2.1')).toBe(true);
      expect(ipv4InBlocked('198.51.100.1')).toBe(true);
      expect(ipv4InBlocked('203.0.113.1')).toBe(true);
    });

    it('detects benchmarking range', () => {
      expect(ipv4InBlocked('198.18.0.1')).toBe(true);
      expect(ipv4InBlocked('198.19.255.255')).toBe(true);
    });

    it('allows public IPs', () => {
      expect(ipv4InBlocked('8.8.8.8')).toBe(false);
      expect(ipv4InBlocked('1.1.1.1')).toBe(false);
      expect(ipv4InBlocked('9.9.9.9')).toBe(false);
      expect(ipv4InBlocked('208.67.222.222')).toBe(false);
    });

    it('allows edge cases at block boundaries', () => {
      expect(ipv4InBlocked('9.255.255.255')).toBe(false); // just before 10.0.0.0/8
      expect(ipv4InBlocked('11.0.0.0')).toBe(false); // just after 10.255.255.255
      expect(ipv4InBlocked('172.15.255.255')).toBe(false);
      expect(ipv4InBlocked('172.32.0.0')).toBe(false);
      expect(ipv4InBlocked('192.167.255.255')).toBe(false);
      expect(ipv4InBlocked('192.169.0.0')).toBe(false);
    });
  });

  describe('ipv6InBlocked', () => {
    it('detects unspecified', () => {
      expect(ipv6InBlocked('::')).toBe(true);
    });

    it('detects loopback', () => {
      expect(ipv6InBlocked('::1')).toBe(true);
      expect(ipv6InBlocked('[::1]')).toBe(true); // bracketed form
    });

    it('detects IPv4-mapped', () => {
      expect(ipv6InBlocked('::ffff:127.0.0.1')).toBe(true);
      expect(ipv6InBlocked('::ffff:10.0.0.1')).toBe(true);
      expect(ipv6InBlocked('::ffff:192.168.1.1')).toBe(true);
    });

    it('detects NAT64 prefixes', () => {
      expect(ipv6InBlocked('64:ff9b::1')).toBe(true);
      expect(ipv6InBlocked('64:ff9b:1::1')).toBe(true);
    });

    it('detects discard prefix', () => {
      expect(ipv6InBlocked('100::1')).toBe(true);
    });

    it('detects documentation prefix', () => {
      expect(ipv6InBlocked('2001:db8::1')).toBe(true);
    });

    it('detects unique-local (fc00::/7)', () => {
      expect(ipv6InBlocked('fc00::1')).toBe(true);
      expect(ipv6InBlocked('fd00::1')).toBe(true);
      expect(ipv6InBlocked('fd12:3456:789a::1')).toBe(true);
    });

    it('detects link-local (fe80::/10)', () => {
      expect(ipv6InBlocked('fe80::1')).toBe(true);
      expect(ipv6InBlocked('fe90::1')).toBe(true);
      expect(ipv6InBlocked('fea0::1')).toBe(true);
      expect(ipv6InBlocked('feb0::1')).toBe(true);
    });

    it('detects site-local (fec0::/10)', () => {
      expect(ipv6InBlocked('fec0::1')).toBe(true);
      expect(ipv6InBlocked('fed0::1')).toBe(true);
      expect(ipv6InBlocked('fee0::1')).toBe(true);
      expect(ipv6InBlocked('fef0::1')).toBe(true);
    });

    it('detects multicast (ff00::/8)', () => {
      expect(ipv6InBlocked('ff01::1')).toBe(true);
      expect(ipv6InBlocked('ff02::1')).toBe(true);
      expect(ipv6InBlocked('ffff::1')).toBe(true);
    });

    it('allows public IPv6', () => {
      expect(ipv6InBlocked('2001:4860:4860::8888')).toBe(false); // Google DNS
      expect(ipv6InBlocked('2606:4700:4700::1111')).toBe(false); // Cloudflare DNS
      expect(ipv6InBlocked('2001:db8::1')).toBe(true); // documentation - blocked
    });

    it('handles case insensitivity', () => {
      expect(ipv6InBlocked('::1')).toBe(true);
      expect(ipv6InBlocked('::FFFF:127.0.0.1')).toBe(true);
      expect(ipv6InBlocked('FC00::1')).toBe(true);
    });
  });

  describe('validateHost', () => {
    beforeEach(() => {
      (isIP as unknown as ReturnType<typeof vi.fn>).mockImplementation((ip: string) => {
        if (/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) return 4;
        if (ip.includes(':')) return 6;
        return 0;
      });
    });

    it('rejects empty host', async () => {
      const result = await validateHost('');
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('empty host');
    });

    it('rejects whitespace-only host', async () => {
      const result = await validateHost('   ');
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('empty host');
    });

    it('accepts valid public IPv4', async () => {
      const result = await validateHost('8.8.8.8');
      expect(result.ok).toBe(true);
      expect(result.resolved).toEqual(['8.8.8.8']);
    });

    it('rejects private IPv4 (RFC1918)', async () => {
      const result = await validateHost('10.0.0.1');
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('IPv4 in reserved range');
    });

    it('rejects loopback IPv4', async () => {
      const result = await validateHost('127.0.0.1');
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('IPv4 in reserved range');
    });

    it('rejects link-local IPv4 (cloud metadata)', async () => {
      const result = await validateHost('169.254.169.254');
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('IPv4 in reserved range');
    });

    it('rejects non-canonical IPv4 forms (treated as hostname, DNS fails)', async () => {
      (lookup as unknown as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('ENOTFOUND'));
      (isIP as unknown as ReturnType<typeof vi.fn>).mockReturnValue(0);

      const result = await validateHost('3232235777'); // decimal - not a valid IPv4 format
      expect(result.ok).toBe(false);
      expect(result.reason).toContain('DNS lookup failed');
    });

    it('rejects out-of-range IPv4 octets', async () => {
      (isIP as unknown as ReturnType<typeof vi.fn>).mockReturnValue(4);

      const result = await validateHost('256.1.1.1');
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('non-canonical IPv4 form rejected');
    });

    it('accepts valid public IPv6', async () => {
      const result = await validateHost('2001:4860:4860::8888');
      expect(result.ok).toBe(true);
      expect(result.resolved).toEqual(['2001:4860:4860::8888']);
    });

    it('rejects loopback IPv6', async () => {
      const result = await validateHost('::1');
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('IPv6 in reserved range');
    });

    it('rejects IPv4-mapped IPv6 to private', async () => {
      const result = await validateHost('::ffff:10.0.0.1');
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('IPv6 in reserved range');
    });

    it('rejects reserved hostnames', async () => {
      const blocked = [
        'localhost',
        'host.docker.internal',
        'metadata.google.internal',
        'something.local',
        'something.internal',
        'my.host.localhost',
      ];
      for (const host of blocked) {
        const result = await validateHost(host);
        expect(result.ok).toBe(false);
        expect(result.reason).toBe('hostname matches reserved name pattern');
      }
    });

    it('rejects invalid hostname syntax', async () => {
      const result = await validateHost('invalid..hostname');
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('invalid hostname syntax');
    });

    it('resolves hostname and checks resolved IPs', async () => {
      (lookup as unknown as ReturnType<typeof vi.fn>).mockResolvedValue([
        { address: '8.8.8.8', family: 4 },
        { address: '2001:4860:4860::8888', family: 6 },
      ]);

      const result = await validateHost('dns.google');
      expect(result.ok).toBe(true);
      expect(result.resolved).toContain('8.8.8.8');
      expect(result.resolved).toContain('2001:4860:4860::8888');
      expect(lookup).toHaveBeenCalledWith('dns.google', { all: true });
    });

    it('rejects hostname resolving to private IPv4', async () => {
      (lookup as unknown as ReturnType<typeof vi.fn>).mockResolvedValue([
        { address: '10.0.0.1', family: 4 },
      ]);

      const result = await validateHost('internal.example.com');
      expect(result.ok).toBe(false);
      expect(result.reason).toContain('resolves to reserved IPv4');
    });

    it('rejects hostname resolving to private IPv6', async () => {
      (lookup as unknown as ReturnType<typeof vi.fn>).mockResolvedValue([
        { address: 'fc00::1', family: 6 },
      ]);

      const result = await validateHost('internal.example.com');
      expect(result.ok).toBe(false);
      expect(result.reason).toContain('resolves to reserved IPv6');
    });

    it('rejects hostname with no A/AAAA records', async () => {
      (lookup as unknown as ReturnType<typeof vi.fn>).mockResolvedValue([]);

      const result = await validateHost('norecords.example.com');
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('hostname has no A/AAAA records');
    });

    it('handles DNS lookup failure', async () => {
      (lookup as unknown as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('ENOTFOUND'));

      const result = await validateHost('nonexistent.example.com');
      expect(result.ok).toBe(false);
      expect(result.reason).toContain('DNS lookup failed');
    });

    it('strips brackets from IPv6 literals', async () => {
      const result = await validateHost('[2001:4860:4860::8888]');
      expect(result.ok).toBe(true);
      expect(result.resolved).toEqual(['2001:4860:4860::8888']);
    });
  });

  describe('safeFetch', () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
      global.fetch = vi.fn();
    });

    afterEach(() => {
      global.fetch = originalFetch;
    });

    it('validates host before fetch', async () => {
      (global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
        new Response('ok', { status: 200 })
      );
      (isIP as unknown as ReturnType<typeof vi.fn>).mockReturnValue(4);

      await safeFetch('https://8.8.8.8/api');

      expect(global.fetch).toHaveBeenCalled();
    });

    it('blocks private IPv4 target', async () => {
      (isIP as unknown as ReturnType<typeof vi.fn>).mockReturnValue(4);

      await expect(safeFetch('https://10.0.0.1/api')).rejects.toThrow('blocked target');
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('blocks private hostname after DNS resolution', async () => {
      (isIP as unknown as ReturnType<typeof vi.fn>).mockReturnValue(0);
      (lookup as unknown as ReturnType<typeof vi.fn>).mockResolvedValue([
        { address: '192.168.1.1', family: 4 },
      ]);

      await expect(safeFetch('https://internal.example.com/api')).rejects.toThrow('blocked target');
    });

    it('follows redirects with re-validation', async () => {
      let callCount = 0;
      (global.fetch as unknown as ReturnType<typeof vi.fn>).mockImplementation((_url: string) => {
        callCount++;
        if (callCount === 1) {
          return Promise.resolve(
            new Response(null, {
              status: 302,
              headers: { location: 'https://1.1.1.1/final' },
            })
          );
        }
        return Promise.resolve(new Response('ok', { status: 200 }));
      });
      (isIP as unknown as ReturnType<typeof vi.fn>).mockReturnValue(4);

      const res = await safeFetch('https://8.8.8.8/start', { maxRedirects: 3 });
      expect(res.status).toBe(200);
      expect(callCount).toBe(2);
    });

    it('blocks redirect to private host', async () => {
      (global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
        new Response(null, {
          status: 302,
          headers: { location: 'https://10.0.0.1/private' },
        })
      );
      (isIP as unknown as ReturnType<typeof vi.fn>).mockReturnValue(4);

      await expect(safeFetch('https://8.8.8.8/start')).rejects.toThrow('blocked target');
    });

    it('respects maxRedirects limit', async () => {
      (global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
        new Response(null, {
          status: 302,
          headers: { location: 'https://1.1.1.1/next' },
        })
      );
      (isIP as unknown as ReturnType<typeof vi.fn>).mockReturnValue(4);

      await expect(safeFetch('https://8.8.8.8/start', { maxRedirects: 2 })).rejects.toThrow(
        'too many redirects'
      );
    });

    it('blocks non-http(s) protocols', async () => {
      await expect(safeFetch('ftp://example.com/file')).rejects.toThrow('blocked protocol');
      await expect(safeFetch('file:///etc/passwd')).rejects.toThrow('blocked protocol');
    });

    it('passes through init options', async () => {
      (global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
        new Response('ok', { status: 200 })
      );
      (isIP as unknown as ReturnType<typeof vi.fn>).mockReturnValue(4);

      await safeFetch('https://8.8.8.8/api', {
        method: 'POST',
        body: JSON.stringify({ test: true }),
        headers: { 'Content-Type': 'application/json' },
      });

      expect(global.fetch).toHaveBeenCalledWith(
        'https://8.8.8.8/api',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ test: true }),
          headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
          redirect: 'manual',
        })
      );
    });
  });

  describe('getClientIp', () => {
    it('extracts first IP from x-forwarded-for', () => {
      const req = new Request('https://example.com', {
        headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8, 9.10.11.12' },
      });
      expect(getClientIp(req)).toBe('1.2.3.4');
    });

    it('falls back to x-real-ip', () => {
      const req = new Request('https://example.com', {
        headers: { 'x-real-ip': '192.168.1.1' },
      });
      expect(getClientIp(req)).toBe('192.168.1.1');
    });

    it('returns unknown when no headers', () => {
      const req = new Request('https://example.com');
      expect(getClientIp(req)).toBe('unknown');
    });

    it('trims whitespace from x-forwarded-for', () => {
      const req = new Request('https://example.com', {
        headers: { 'x-forwarded-for': '  1.2.3.4  , 5.6.7.8' },
      });
      expect(getClientIp(req)).toBe('1.2.3.4');
    });

    it('prefers x-forwarded-for over x-real-ip', () => {
      const req = new Request('https://example.com', {
        headers: {
          'x-forwarded-for': '1.2.3.4',
          'x-real-ip': '5.6.7.8',
        },
      });
      expect(getClientIp(req)).toBe('1.2.3.4');
    });
  });
});
