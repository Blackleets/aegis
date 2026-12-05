import { describe, it, expect } from 'vitest';

describe('dashboard-shell types', () => {
  it('exports ActiveCamera interface', () => {
    // Type-only export, verify it compiles
    const camera: import('@/lib/dashboard-shell').ActiveCamera = {
      type: 'test',
      url: 'http://test.com',
      name: 'Test Camera',
      embed_allowed: true,
    };
    expect(camera.type).toBe('test');
    expect(camera.embed_allowed).toBe(true);
  });

  it('exports SweepDevice interface', () => {
    const device: import('@/lib/dashboard-shell').SweepDevice = {
      ip: '192.168.1.1',
      device_type: 'router',
      device_icon: 'router',
      device_color: '#000',
      risk_level: 'low',
      ports: [80, 443],
      hostnames: ['router.local'],
      vulns: [],
      cpes: [],
      tags: ['network'],
    };
    expect(device.ip).toBe('192.168.1.1');
    expect(device.risk_level).toBe('low');
  });

  it('exports SweepData interface', () => {
    const sweep: import('@/lib/dashboard-shell').SweepData = {
      center: { lat: 40.4168, lng: -3.7038 },
      devices: [],
      target_ip: '192.168.1.1',
    };
    expect(sweep.center.lat).toBe(40.4168);
    expect(sweep.devices).toEqual([]);
  });

  it('exports ScanTarget interface extending Coordinate', () => {
    const target: import('@/lib/dashboard-shell').ScanTarget = {
      id: 'scan-1',
      timestamp: Date.now(),
      lat: 40.4168,
      lng: -3.7038,
    };
    expect(target.id).toBe('scan-1');
    expect(target.lat).toBe(40.4168);
    expect(target.lng).toBe(-3.7038);
  });
});
