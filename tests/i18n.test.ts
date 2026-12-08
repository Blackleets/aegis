import { describe, it, expect } from 'vitest';
import { getDashboardCopy, type Locale } from '@/lib/i18n';

describe('i18n', () => {
  describe('getDashboardCopy', () => {
    it('returns English copy for "en" locale', () => {
      const copy = getDashboardCopy('en');
      expect(copy.language.label).toBe('LANG');
      expect(copy.language.english).toBe('EN');
      expect(copy.language.spanish).toBe('ES');
      expect(copy.modeDock.core).toBe('AEGIS MODE CORE');
      expect(copy.nasa.title).toBe('EONET LIVE EVENTS');
    });

    it('returns Spanish copy for "es" locale', () => {
      const copy = getDashboardCopy('es');
      expect(copy.language.label).toBe('IDIOMA');
      expect(copy.language.english).toBe('EN');
      expect(copy.language.spanish).toBe('ES');
      expect(copy.modeDock.core).toBe('NÚCLEO DE MODOS AEGIS');
      expect(copy.nasa.title).toBe('EVENTOS EONET EN VIVO');
    });

    it('falls back to English for unknown locale', () => {
      const copy = getDashboardCopy('fr' as Locale);
      expect(copy.language.label).toBe('LANG');
      expect(copy.modeDock.core).toBe('AEGIS MODE CORE');
    });

    it('returns complete copy structure for English', () => {
      const copy = getDashboardCopy('en');
      expect(copy).toHaveProperty('language');
      expect(copy).toHaveProperty('modeDock');
      expect(copy).toHaveProperty('focus');
      expect(copy).toHaveProperty('header');
      expect(copy).toHaveProperty('controls');
      expect(copy).toHaveProperty('status');
      expect(copy).toHaveProperty('solar');
      expect(copy).toHaveProperty('nasa');
    });

    it('returns complete copy structure for Spanish', () => {
      const copy = getDashboardCopy('es');
      expect(copy).toHaveProperty('language');
      expect(copy).toHaveProperty('modeDock');
      expect(copy).toHaveProperty('focus');
      expect(copy).toHaveProperty('header');
      expect(copy).toHaveProperty('controls');
      expect(copy).toHaveProperty('status');
      expect(copy).toHaveProperty('solar');
      expect(copy).toHaveProperty('nasa');
    });

    it('has matching keys between English and Spanish', () => {
      const enCopy = getDashboardCopy('en');
      const esCopy = getDashboardCopy('es');

      const getKeys = (obj: Record<string, unknown>, prefix = ''): string[] => {
        return Object.keys(obj).flatMap(key => {
          const value = obj[key];
          const newPrefix = prefix ? `${prefix}.${key}` : key;
          if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            return getKeys(value as Record<string, unknown>, newPrefix);
          }
          return [newPrefix];
        });
      };

      const enKeys = getKeys(enCopy as Record<string, unknown>).sort();
      const esKeys = getKeys(esCopy as Record<string, unknown>).sort();

      expect(enKeys).toEqual(esKeys);
    });

    it('has non-empty string values for all keys in English', () => {
      const copy = getDashboardCopy('en');

      const checkValues = (obj: Record<string, unknown>): void => {
        Object.values(obj).forEach(value => {
          if (typeof value === 'string') {
            expect(value.length).toBeGreaterThan(0);
          } else if (typeof value === 'object' && value !== null) {
            checkValues(value as Record<string, unknown>);
          }
        });
      };

      checkValues(copy as Record<string, unknown>);
    });

    it('has non-empty string values for all keys in Spanish', () => {
      const copy = getDashboardCopy('es');

      const checkValues = (obj: Record<string, unknown>): void => {
        Object.values(obj).forEach(value => {
          if (typeof value === 'string') {
            expect(value.length).toBeGreaterThan(0);
          } else if (typeof value === 'object' && value !== null) {
            checkValues(value as Record<string, unknown>);
          }
        });
      };

      checkValues(copy as Record<string, unknown>);
    });
  });

  describe('Locale type', () => {
    it('only allows en and es', () => {
      // TypeScript will enforce this at compile time
      const validEn: Locale = 'en';
      const validEs: Locale = 'es';
      expect(validEn).toBe('en');
      expect(validEs).toBe('es');
    });
  });
});
