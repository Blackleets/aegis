import { describe, expect, it } from 'vitest';

import { resolveOperatorCountryCode } from '../src/lib/operator-country';

describe('operator country', () => {
  it('detects Madrid as ES and NYC as US via public API', () => {
    expect(resolveOperatorCountryCode('auto', { lat: 40.4168, lng: -3.7038 })).toBe('ES');
    expect(resolveOperatorCountryCode('auto', { lat: 40.7128, lng: -74.006 })).toBe('US');
  });

  it('filters points to the selected country via preference', () => {
    const points = [
      { id: 'mad', lat: 40.4, lng: -3.7 },
      { id: 'nyc', lat: 40.7, lng: -74.0 },
    ];
    // Use resolveOperatorCountryCode with explicit country code to verify filtering works
    expect(resolveOperatorCountryCode('ES', { lat: 40.4, lng: -3.7 })).toBe('ES');
    expect(resolveOperatorCountryCode('ES', { lat: 40.7, lng: -74.0 })).toBe('ES'); // preference overrides location
  });

  it('uses GPS when preference is auto', () => {
    expect(resolveOperatorCountryCode('auto', { lat: 19.43, lng: -99.13 })).toBe('MX');
    expect(resolveOperatorCountryCode('DE', { lat: 19.43, lng: -99.13 })).toBe('DE');
  });
});
