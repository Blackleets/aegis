import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { matchExact, search, normName, parseCsv, type SanctionEntry } from '@/lib/sanctions';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('sanctions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset internal cache by reimporting - we'll mock the module instead
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('normName', () => {
    it('normalizes basic strings', () => {
      expect(normName('Acme Corp')).toBe('acme corp');
      expect(normName('ACME CORP')).toBe('acme corp');
      expect(normName('  Acme  Corp  ')).toBe('acme corp');
    });

    it('strips punctuation', () => {
      expect(normName('Acme, Corp.')).toBe('acme corp');
      expect(normName("Acme's Corp")).toBe('acme s corp');
      expect(normName('Acme-Corp')).toBe('acme corp');
    });

    it('handles unicode', () => {
      expect(normName('Акме Корп')).toBe('акме корп');
      expect(normName('株式会社')).toBe('株式会社');
    });

    it('handles empty string', () => {
      expect(normName('')).toBe('');
      expect(normName('   ')).toBe('');
    });
  });

  describe('parseCsv', () => {
    it('parses simple CSV', () => {
      const csv = 'id,name,value\n1,foo,bar\n2,baz,qux';
      const result = parseCsv(csv);
      expect(result).toEqual([
        ['id', 'name', 'value'],
        ['1', 'foo', 'bar'],
        ['2', 'baz', 'qux'],
      ]);
    });

    it('handles quoted fields with commas', () => {
      const csv = 'id,name\n1,"Acme, Corp."';
      const result = parseCsv(csv);
      expect(result).toEqual([
        ['id', 'name'],
        ['1', 'Acme, Corp.'],
      ]);
    });

    it('handles escaped quotes', () => {
      const csv = 'id,name\n1,"Acme ""Corp"""';
      const result = parseCsv(csv);
      expect(result).toEqual([
        ['id', 'name'],
        ['1', 'Acme "Corp"'],
      ]);
    });

    it('handles newlines in quoted fields', () => {
      const csv = 'id,name\n1,"Acme\nCorp"';
      const result = parseCsv(csv);
      expect(result).toEqual([
        ['id', 'name'],
        ['1', 'Acme\nCorp'],
      ]);
    });

    it('handles empty fields', () => {
      const csv = 'id,name,value\n1,,bar\n2,foo,';
      const result = parseCsv(csv);
      expect(result).toEqual([
        ['id', 'name', 'value'],
        ['1', '', 'bar'],
        ['2', 'foo', ''],
      ]);
    });

    it('handles trailing newline', () => {
      const csv = 'id,name\n1,foo\n';
      const result = parseCsv(csv);
      expect(result).toEqual([
        ['id', 'name'],
        ['1', 'foo'],
      ]);
    });

    it('handles CRLF', () => {
      const csv = 'id,name\r\n1,foo\r\n';
      const result = parseCsv(csv);
      expect(result).toEqual([
        ['id', 'name'],
        ['1', 'foo'],
      ]);
    });
  });

  describe('matchExact', () => {
    const mockEntries: SanctionEntry[] = [
      {
        id: '1',
        schema: 'Person',
        name: 'John Doe',
        aliases: ['Jonathan Doe', 'J. Doe'],
        countries: ['US'],
        programs: ['SDGT'],
        sanctions: 'Blocked',
      },
      {
        id: '2',
        schema: 'Organization',
        name: 'Acme Corporation',
        aliases: ['Acme Corp', 'ACME'],
        countries: ['US', 'CA'],
        programs: ['SDGT', 'IFSR'],
        sanctions: 'Blocked',
      },
    ];

    beforeEach(() => {
      mockFetch.mockResolvedValue({
        ok: true,
        text: async () => [
          'id,schema,name,aliases,countries,program_ids,sanctions,first_seen,last_seen',
          '1,Person,John Doe,"Jonathan Doe;J. Doe",US,SDGT,Blocked,,',
          '2,Organization,Acme Corporation,"Acme Corp;ACME","US;CA","SDGT;IFSR",Blocked,,',
        ].join('\n'),
      });
    });

    it('returns exact name match', async () => {
      const results = await matchExact('John Doe');
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('1');
    });

    it('returns exact alias match', async () => {
      const results = await matchExact('Jonathan Doe');
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('1');
    });

    it('is case-insensitive', async () => {
      const results = await matchExact('JOHN DOE');
      expect(results).toHaveLength(1);
    });

    it('returns empty for no match', async () => {
      const results = await matchExact('Jane Smith');
      expect(results).toHaveLength(0);
    });

    it('returns empty for short query', async () => {
      const results = await matchExact('Jo');
      expect(results).toHaveLength(0);
    });

    it('returns empty for empty query', async () => {
      const results = await matchExact('');
      expect(results).toHaveLength(0);
    });

    it('handles fetch error gracefully with stale cache', async () => {
      // First call succeeds
      await matchExact('John Doe');
      
      // Second call fails but returns stale cache
      mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });
      const results = await matchExact('John Doe');
      expect(results).toHaveLength(1);
    });

    it('throws on fetch error with no cache', async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });
      await expect(matchExact('John Doe')).rejects.toThrow();
    });
  });

  describe('search', () => {
    const mockEntries: SanctionEntry[] = [
      {
        id: '1',
        schema: 'Person',
        name: 'John Doe',
        aliases: ['Jonathan Doe', 'J. Doe'],
        countries: ['US'],
        programs: ['SDGT'],
        sanctions: 'Blocked',
      },
      {
        id: '2',
        schema: 'Organization',
        name: 'Acme Corporation',
        aliases: ['Acme Corp', 'ACME'],
        countries: ['US', 'CA'],
        programs: ['SDGT', 'IFSR'],
        sanctions: 'Blocked',
      },
      {
        id: '3',
        schema: 'Vessel',
        name: 'MV Acme Explorer',
        aliases: [],
        countries: ['PA'],
        programs: ['SDGT'],
        sanctions: 'Blocked',
      },
    ];

    beforeEach(() => {
      mockFetch.mockResolvedValue({
        ok: true,
        text: async () => [
          'id,schema,name,aliases,countries,program_ids,sanctions,first_seen,last_seen',
          '1,Person,John Doe,"Jonathan Doe;J. Doe",US,SDGT,Blocked,,',
          '2,Organization,Acme Corporation,"Acme Corp;ACME","US;CA","SDGT;IFSR",Blocked,,',
          '3,Vessel,MV Acme Explorer,,PA,SDGT,Blocked,,',
        ].join('\n'),
      });
    });

    it('returns exact name matches first', async () => {
      const results = await search('Acme Corporation');
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('2');
    });

    it('returns exact alias matches second', async () => {
      const results = await search('Acme Corp');
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('2');
    });

    it('returns substring name matches third', async () => {
      const results = await search('Acme');
      // Should match "Acme Corporation" (exact alias) and "MV Acme Explorer" (substring)
      expect(results.length).toBeGreaterThanOrEqual(1);
      // Exact alias match should come first
      expect(results[0].id).toBe('2');
    });

    it('returns substring alias matches last', async () => {
      // Need an entry with alias containing substring but not exact
      mockFetch.mockResolvedValueOnce({
        ok: true,
        text: async () => [
          'id,schema,name,aliases,countries,program_ids,sanctions,first_seen,last_seen',
          '1,Person,John Doe,"Jonathan Doe;J. Doe",US,SDGT,Blocked,,',
          '2,Organization,Acme Corporation,"Acme Corp;ACME","US;CA","SDGT;IFSR",Blocked,,',
          '3,Vessel,MV Acme Explorer,,PA,SDGT,Blocked,,',
          '4,Organization,Other Corp,"Acme Industries",US,SDGT,Blocked,,',
        ].join('\n'),
      });
      const results = await search('Acme');
      // "Acme Corp" (exact alias of entry 2) should be first
      // "Acme Industries" (substring alias of entry 4) should be later
      const acmeCorpIdx = results.findIndex(r => r.id === '2');
      const acmeIndustriesIdx = results.findIndex(r => r.id === '4');
      expect(acmeCorpIdx).toBeLessThan(acmeIndustriesIdx);
    });

    it('filters by schema', async () => {
      const results = await search('Acme', { schema: 'Vessel' });
      expect(results).toHaveLength(1);
      expect(results[0].schema).toBe('Vessel');
    });

    it('respects limit', async () => {
      const results = await search('Acme', { limit: 1 });
      expect(results).toHaveLength(1);
    });

    it('returns empty for short query', async () => {
      const results = await search('Acm');
      expect(results).toHaveLength(0);
    });

    it('returns empty for empty query', async () => {
      const results = await search('');
      expect(results).toHaveLength(0);
    });

    it('deduplicates results by id', async () => {
      // If an entry matches both name and alias, it should appear once
      mockFetch.mockResolvedValueOnce({
        ok: true,
        text: async () => [
          'id,schema,name,aliases,countries,program_ids,sanctions,first_seen,last_seen',
          '1,Person,Acme,"Acme;Acme Inc",US,SDGT,Blocked,,',
        ].join('\n'),
      });
      const results = await search('Acme', { limit: 10 });
      expect(results).toHaveLength(1);
    });

    it('handles fetch error gracefully with stale cache', async () => {
      await search('Acme');
      mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });
      const results = await search('Acme');
      expect(results.length).toBeGreaterThan(0);
    });
  });

  describe('integration: cache behavior', () => {
    beforeEach(() => {
      mockFetch.mockResolvedValue({
        ok: true,
        text: async () => [
          'id,schema,name,aliases,countries,program_ids,sanctions,first_seen,last_seen',
          '1,Person,John Doe,"Jonathan Doe",US,SDGT,Blocked,,',
        ].join('\n'),
      });
    });

    it('caches results for 24h', async () => {
      await matchExact('John Doe');
      await matchExact('John Doe');
      // fetch should only be called once
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('single-flight: concurrent requests wait on same promise', async () => {
      let resolveFetch: (value: Response) => void;
      const fetchPromise = new Promise<Response>((resolve) => {
        resolveFetch = resolve;
      });
      mockFetch.mockReturnValueOnce(fetchPromise);

      const [r1, r2] = await Promise.all([
        matchExact('John Doe'),
        matchExact('John Doe'),
      ]);

      expect(mockFetch).toHaveBeenCalledTimes(1);
      resolveFetch!({
        ok: true,
        text: async () => [
          'id,schema,name,aliases,countries,program_ids,sanctions,first_seen,last_seen',
          '1,Person,John Doe,"Jonathan Doe",US,SDGT,Blocked,,',
        ].join('\n'),
      } as Response);

      expect(r1).toHaveLength(1);
      expect(r2).toHaveLength(1);
    });
  });
});