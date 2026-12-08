import { describe, it, expect, vi } from 'vitest';
import {
  parseIPv4,
  isPrivateOrReserved,
  ipToNumber,
  numberToIp,
  calculateSubnetStart,
  classifyDevice,
  assessRisk,
  batchFetch,
} from '@/lib/osint-utils';

describe('osint-utils', () => {
  describe('parseIPv4', () => {
    it('parses valid IPv4 addresses', () => {
      expect(parseIPv4('192.168.1.1')).toEqual([192, 168, 1, 1]);
      expect(parseIPv4('8.8.8.8')).toEqual([8, 8, 8, 8]);
      expect(parseIPv4('10.0.0.1')).toEqual([10, 0, 0, 1]);
      expect(parseIPv4('172.16.0.1')).toEqual([172, 16, 0, 1]);
      expect(parseIPv4('255.255.255.255')).toEqual([255, 255, 255, 255]);
      expect(parseIPv4('0.0.0.0')).toEqual([0, 0, 0, 0]);
    });

    it('returns null for invalid IPv4 addresses', () => {
      expect(parseIPv4('256.1.1.1')).toBeNull();
      expect(parseIPv4('1.2.3')).toBeNull();
      expect(parseIPv4('1.2.3.4.5')).toBeNull();
      expect(parseIPv4('not.an.ip')).toBeNull();
      expect(parseIPv4('')).toBeNull();
      expect(parseIPv4('192.168.1')).toBeNull();
    });
  });

  describe('isPrivateOrReserved', () => {
    it('returns true for private ranges', () => {
      expect(isPrivateOrReserved([10, 0, 0, 1])).toBe(true);
      expect(isPrivateOrReserved([172, 16, 0, 1])).toBe(true);
      expect(isPrivateOrReserved([172, 31, 255, 255])).toBe(true);
      expect(isPrivateOrReserved([192, 168, 1, 1])).toBe(true);
    });

    it('returns true for reserved ranges', () => {
      expect(isPrivateOrReserved([127, 0, 0, 1])).toBe(true);
      expect(isPrivateOrReserved([100, 64, 0, 1])).toBe(true);
      expect(isPrivateOrReserved([100, 127, 255, 255])).toBe(true);
      expect(isPrivateOrReserved([169, 254, 0, 1])).toBe(true);
      expect(isPrivateOrReserved([224, 0, 0, 1])).toBe(true);
      expect(isPrivateOrReserved([0, 0, 0, 0])).toBe(true);
    });

    it('returns false for public IPs', () => {
      expect(isPrivateOrReserved([8, 8, 8, 8])).toBe(false);
      expect(isPrivateOrReserved([1, 1, 1, 1])).toBe(false);
      expect(isPrivateOrReserved([203, 0, 113, 1])).toBe(false);
    });
  });

  describe('ipToNumber / numberToIp', () => {
    it('converts IP to number and back', () => {
      expect(ipToNumber([192, 168, 1, 1])).toBe(3232235777);
      expect(numberToIp(3232235777)).toBe('192.168.1.1');
      expect(ipToNumber([8, 8, 8, 8])).toBe(134744072);
      expect(numberToIp(134744072)).toBe('8.8.8.8');
      expect(ipToNumber([10, 0, 0, 1])).toBe(167772161);
      expect(numberToIp(167772161)).toBe('10.0.0.1');
    });

    it('handles edge cases', () => {
      expect(ipToNumber([255, 255, 255, 255])).toBe(0xffffffff);
      expect(numberToIp(0xffffffff)).toBe('255.255.255.255');
      expect(ipToNumber([0, 0, 0, 0])).toBe(0);
      expect(numberToIp(0)).toBe('0.0.0.0');
    });
  });

  describe('calculateSubnetStart', () => {
    it('calculates subnet start for various CIDRs', () => {
      // 192.168.1.1 = 3232235777, /24 -> 192.168.1.0 = 3232235776
      expect(calculateSubnetStart(3232235777, 24)).toBe(3232235776);
      expect(numberToIp(calculateSubnetStart(3232235777, 24))).toBe('192.168.1.0');
      // /16 -> 192.168.0.0 = 3232235520
      expect(numberToIp(calculateSubnetStart(3232235777, 16))).toBe('192.168.0.0');
      // /8 -> 192.0.0.0 = 3221225472
      expect(numberToIp(calculateSubnetStart(3232235777, 8))).toBe('192.0.0.0');
      // /32 -> same IP
      expect(numberToIp(calculateSubnetStart(3232235777, 32))).toBe('192.168.1.1');
    });
  });

  describe('classifyDevice', () => {
    it('classifies Camera/DVR', () => {
      expect(classifyDevice([554], [], [])).toEqual({
        device_type: 'Camera/DVR',
        device_icon: 'Camera',
        device_color: '#FF3D3D',
      });
      expect(classifyDevice([8554], [], [])).toEqual({
        device_type: 'Camera/DVR',
        device_icon: 'Camera',
        device_color: '#FF3D3D',
      });
      expect(classifyDevice([], ['hikvision'], [])).toEqual({
        device_type: 'Camera/DVR',
        device_icon: 'Camera',
        device_color: '#FF3D3D',
      });
    });

    it('classifies Printer', () => {
      expect(classifyDevice([9100], [], [])).toEqual({
        device_type: 'Printer',
        device_icon: 'Printer',
        device_color: '#F48FB1',
      });
      expect(classifyDevice([], ['hp laserjet'], [])).toEqual({
        device_type: 'Printer',
        device_icon: 'Printer',
        device_color: '#F48FB1',
      });
    });

    it('classifies IoT Device', () => {
      expect(classifyDevice([1883], [], [])).toEqual({
        device_type: 'IoT Device',
        device_icon: 'Cpu',
        device_color: '#39FF14',
      });
      expect(classifyDevice([], [], ['iot'])).toEqual({
        device_type: 'IoT Device',
        device_icon: 'Cpu',
        device_color: '#39FF14',
      });
    });

    it('classifies VoIP/SIP', () => {
      expect(classifyDevice([5060], [], [])).toEqual({
        device_type: 'VoIP/SIP',
        device_icon: 'Phone',
        device_color: '#87CEEB',
      });
    });

    it('classifies Router/Switch', () => {
      expect(classifyDevice([161], [], [])).toEqual({
        device_type: 'Router/Switch',
        device_icon: 'Router',
        device_color: '#00E5FF',
      });
      expect(classifyDevice([8291], [], [])).toEqual({
        device_type: 'Router/Switch',
        device_icon: 'Router',
        device_color: '#00E5FF',
      });
      expect(classifyDevice([], ['mikrotik'], [])).toEqual({
        device_type: 'Router/Switch',
        device_icon: 'Router',
        device_color: '#00E5FF',
      });
    });

    it('classifies Database', () => {
      expect(classifyDevice([3306], [], [])).toEqual({
        device_type: 'Database',
        device_icon: 'Database',
        device_color: '#FF6B00',
      });
      expect(classifyDevice([5432], [], [])).toEqual({
        device_type: 'Database',
        device_icon: 'Database',
        device_color: '#FF6B00',
      });
      expect(classifyDevice([27017], [], [])).toEqual({
        device_type: 'Database',
        device_icon: 'Database',
        device_color: '#FF6B00',
      });
    });

    it('classifies Mail Server', () => {
      expect(classifyDevice([25], [], [])).toEqual({
        device_type: 'Mail Server',
        device_icon: 'Mail',
        device_color: '#FF9500',
      });
      expect(classifyDevice([993], [], [])).toEqual({
        device_type: 'Mail Server',
        device_icon: 'Mail',
        device_color: '#FF9500',
      });
    });

    it('classifies DNS Server', () => {
      expect(classifyDevice([53], [], [])).toEqual({
        device_type: 'DNS Server',
        device_icon: 'Server',
        device_color: '#00BCD4',
      });
    });

    it('classifies FTP Server', () => {
      expect(classifyDevice([21], [], [])).toEqual({
        device_type: 'FTP Server',
        device_icon: 'HardDrive',
        device_color: '#FFD700',
      });
    });

    it('classifies VPN Gateway', () => {
      expect(classifyDevice([1194], [], [])).toEqual({
        device_type: 'VPN Gateway',
        device_icon: 'ShieldCheck',
        device_color: '#D4AF37',
      });
      expect(classifyDevice([], ['openvpn'], [])).toEqual({
        device_type: 'VPN Gateway',
        device_icon: 'ShieldCheck',
        device_color: '#D4AF37',
      });
    });

    it('classifies Windows Workstation', () => {
      expect(classifyDevice([3389], [], [])).toEqual({
        device_type: 'Windows Workstation',
        device_icon: 'Monitor',
        device_color: '#E040FB',
      });
    });

    it('classifies Linux Server', () => {
      expect(classifyDevice([22], [], [])).toEqual({
        device_type: 'Linux Server',
        device_icon: 'Terminal',
        device_color: '#76FF03',
      });
    });

    it('classifies Web Server', () => {
      expect(classifyDevice([80], [], [])).toEqual({
        device_type: 'Web Server',
        device_icon: 'Globe',
        device_color: '#448AFF',
      });
      expect(classifyDevice([443], [], [])).toEqual({
        device_type: 'Web Server',
        device_icon: 'Globe',
        device_color: '#448AFF',
      });
    });

    it('returns Unknown Host for unrecognized', () => {
      expect(classifyDevice([1234], [], [])).toEqual({
        device_type: 'Unknown Host',
        device_icon: 'CircleDot',
        device_color: '#666666',
      });
      expect(classifyDevice([], [], [])).toEqual({
        device_type: 'Unknown Host',
        device_icon: 'CircleDot',
        device_color: '#666666',
      });
    });
  });

  describe('assessRisk', () => {
    it('returns CRITICAL for >5 vulns', () => {
      expect(assessRisk({ vulns: ['v1', 'v2', 'v3', 'v4', 'v5', 'v6'] })).toBe('CRITICAL');
    });

    it('returns HIGH for any vulns', () => {
      expect(assessRisk({ vulns: ['CVE-2024-1234'] })).toBe('HIGH');
      expect(assessRisk({ vulns: ['v1', 'v2'] })).toBe('HIGH');
    });

    it('returns MEDIUM for risky ports', () => {
      expect(assessRisk({ ports: [23] })).toBe('MEDIUM'); // telnet
      expect(assessRisk({ ports: [21] })).toBe('MEDIUM'); // ftp
      expect(assessRisk({ ports: [161] })).toBe('MEDIUM'); // snmp
    });

    it('returns LOW for >5 ports', () => {
      expect(assessRisk({ ports: [80, 443, 22, 53, 25, 110] })).toBe('LOW');
    });

    it('returns INFO for minimal exposure', () => {
      expect(assessRisk({ ports: [80] })).toBe('INFO');
      expect(assessRisk({ ports: [] })).toBe('INFO');
      expect(assessRisk({})).toBe('INFO');
    });
  });

  describe('batchFetch', () => {
    it('fetches all URLs with concurrency limit', async () => {
      const urls = ['a', 'b', 'c', 'd', 'e'];
      const fn = vi.fn().mockImplementation((u) => Promise.resolve(`result-${u}`));
      const results = await batchFetch(urls, 2, fn);
      expect(results).toEqual([
        'result-a',
        'result-b',
        'result-c',
        'result-d',
        'result-e',
      ]);
      expect(fn).toHaveBeenCalledTimes(5);
    });

    it('calls onProgress callback', async () => {
      const urls = ['a', 'b', 'c'];
      const fn = vi.fn().mockImplementation((u) => Promise.resolve(`result-${u}`));
      const onProgress = vi.fn();
      await batchFetch(urls, 2, fn, onProgress);
      expect(onProgress).toHaveBeenCalledTimes(3);
      expect(onProgress).toHaveBeenNthCalledWith(1, 1);
      expect(onProgress).toHaveBeenNthCalledWith(2, 2);
      expect(onProgress).toHaveBeenNthCalledWith(3, 3);
    });

    it('handles null results from fn', async () => {
      const urls = ['a', 'b'];
      const fn = vi.fn().mockResolvedValue(null);
      const results = await batchFetch(urls, 2, fn);
      expect(results).toEqual([null, null]);
    });

    it('respects concurrency limit', async () => {
      const urls = ['a', 'b', 'c', 'd'];
      let concurrent = 0;
      let maxConcurrent = 0;
      const fn = vi.fn().mockImplementation(async (u) => {
        concurrent++;
        maxConcurrent = Math.max(maxConcurrent, concurrent);
        await new Promise((r) => setTimeout(r, 10));
        concurrent--;
        return `result-${u}`;
      });
      await batchFetch(urls, 2, fn);
      expect(maxConcurrent).toBeLessThanOrEqual(2);
    });
  });
});
