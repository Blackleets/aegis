import { describe, expect, it } from 'vitest';
import {
  parseAppearancePreferences,
  resolveAppearanceTheme,
  updateAppearanceCountry,
  updateAppearanceMode,
  DEFAULT_APPEARANCE_PREFERENCES,
} from '../src/lib/appearance-preferences';

describe('appearance preferences', () => {
  it('defaults to dark sovereign theme', () => {
    expect(parseAppearancePreferences(null)).toEqual(DEFAULT_APPEARANCE_PREFERENCES);
  });

  it('parses mode and country safely', () => {
    expect(parseAppearancePreferences(JSON.stringify({ mode: 'light', countryCode: 'es' }))).toEqual({
      ...DEFAULT_APPEARANCE_PREFERENCES,
      mode: 'light',
      countryCode: 'ES',
    });
    expect(parseAppearancePreferences('{bad')).toEqual(DEFAULT_APPEARANCE_PREFERENCES);
  });

  it('resolves system from prefers-color-scheme', () => {
    expect(resolveAppearanceTheme('system', true)).toBe('light');
    expect(resolveAppearanceTheme('system', false)).toBe('dark');
    expect(resolveAppearanceTheme('dark', true)).toBe('dark');
  });

  it('updates immutably', () => {
    const base = parseAppearancePreferences(null);
    expect(updateAppearanceMode(base, 'system').mode).toBe('system');
    expect(updateAppearanceCountry(base, 'mx').countryCode).toBe('MX');
  });
});
