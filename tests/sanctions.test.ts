import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const originalFetch = global.fetch;

describe('sanctions', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    global.fetch = originalFetch;
  });

  const mockFetch = () => global.fetch as vi.Mock;

  async function setupMockData(entries: Array<{
    id: string;
    schema: string;
    name: string;
    aliases?: string;
    countries?: string;
    programs?: string;
    sanctions?: string;
  }>) {
    const rows = [
      'id,schema,name,aliases,countries,program_ids,sanctions,first_seen,last_seen',
      ...entries.map(e => [
        e.id,
        e.schema,
        e.name,
        e.aliases || '',
        e.countries || '',
        e.programs || '',
        e.sanctions || 'Blocked',
        '',
        '',
      ].join(',')),
    ].join('\n');

    mockFetch().mockResolvedValue({
      ok: true,
      text: async () => rows,
    });
  }

  describe('matchExact', () => {
    beforeEach(async () => {
      await setupMockData([
        { id: '1', schema: 'Person', name: 'John Doe', aliases: 'Jonathan Doe;J. Doe', countries: 'US', programs: 'SDGT' },
        { id: '2', schema: 'Organization', name: 'Acme Corporation', aliases: 'Acme Corp;ACME', countries: 'US;CA', programs: 'SDGT;IFSR' },
      ]);
      // Import after mock is set up
      await import('@/lib/sanctions');
    });

    it('returns exact name match', async () => {
      const { matchExact } = await import('@/lib/sanctions');
      const results = await matchExact('John Doe');
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('1');
    });

    it('returns exact alias match', async () => {
      const { matchExact } = await import('@/lib/sanctions');
      const results = await matchExact('Jonathan Doe');
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('1');
    });

    it('is case-insensitive', async () => {
      const { matchExact } = await import('@/lib/sanctions');
      const results = await matchExact('JOHN DOE');
      expect(results).toHaveLength(1);
    });

    it('handles punctuation normalization', async () => {
      const { matchExact } = await import('@/lib/sanctions');
      const results = await matchExact('Acme, Corp.');
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('2');
    });

    it('returns empty for no match', async () => {
      const { matchExact } = await import('@/lib/sanctions');
      const results = await matchExact('Jane Smith');
      expect(results).toHaveLength(0);
    });

    it('returns empty for short query (< 3 chars)', async () => {
      const { matchExact } = await import('@/lib/sanctions');
      const results = await matchExact('Jo');
      expect(results).toHaveLength(0);
    });

    it('returns empty for empty query', async () => {
      const { matchExact } = await import('@/lib/sanctions');
      const results = await matchExact('');
      expect(results).toHaveLength(0);
    });

    it('handles fetch error gracefully with stale cache', async () => {
      const { matchExact } = await import('@/lib/sanctions');
      // First call succeeds
      await matchExact('John Doe');
      
      // Second call fails but returns stale cache
      mockFetch().mockResolvedValueOnce({ ok: false, status: 500 });
      const results = await matchExact('John Doe');
      expect(results).toHaveLength(1);
    });

    it('throws on fetch error with no cache', async () => {
      vi.resetModules();
      mockFetch().mockResolvedValueOnce({ ok: false, status: 500 });
      const { matchExact } = await import('@/lib/sanctions');
      await expect(matchExact('John Doe')).rejects.toThrow();
    });
  });

  describe('search', () => {
    beforeEach(async () => {
      await setupMockData([
        { id: '1', schema: 'Person', name: 'John Doe', aliases: 'Jonathan Doe;J. Doe', countries: 'US', programs: 'SDGT' },
        { id: '2', schema: 'Organization', name: 'Acme Corporation', aliases: 'Acme Corp;ACME', countries: 'US;CA', programs: 'SDGT;IFSR' },
        { id: '3', schema: 'Vessel', name: 'MV Acme Explorer', aliases: '', countries: 'PA', programs: 'SDGT' },
      ]);
      await import('@/lib/sanctions');
    });

    it('returns exact name matches first', async () => {
      const { search } = await import('@/lib/sanctions');
      const results = await search('Acme Corporation');
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('2');
    });

    it('returns exact alias matches second', async () => {
      const { search } = await import('@/lib/sanctions');
      const results = await search('Acme Corp');
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('2');
    });

    it('returns substring name matches third', async () => {
      const { search } = await import('@/lib/sanctions');
      const results = await search('Acme');
      expect(results.length).toBeGreaterThanOrEqual(1);
      expect(results[0].id).toBe('2');
    });

    it('returns substring alias matches last', async () => {
      await setupMockData([
        { id: '1', schema: 'Person', name: 'John Doe', aliases: 'Jonathan Doe;J. Doe', countries: 'US', programs: 'SDGT' },
        { id: '2', schema: 'Organization', name: 'Acme Corporation', aliases: 'Acme Corp;ACME', countries: 'US;CA', programs: 'SDGT;IFSR' },
        { id: '3', schema: 'Vessel', name: 'MV Acme Explorer', aliases: '', countries: 'PA', programs: 'SDGT' },
        { id: '4', schema: 'Organization', name: 'Other Corp', aliases: 'Acme Industries', countries: 'US', programs: 'SDGT' },
      ]);
      vi.resetModules();
      await import('@/lib/sanctions');
      
      const { search } = await import('@/lib/sanctions');
      const results = await search('Acme');
      const acmeCorpIdx = results.findIndex(r => r.id === '2');
      const acmeIndustriesIdx = results.findIndex(r => r.id === '4');
      expect(acmeCorpIdx).toBeLessThan(acmeIndustriesIdx);
    });

    it('filters by schema', async () => {
      const { search } = await import('@/lib/sanctions');
      const results = await search('Acme', { schema: 'Vessel' });
      expect(results).toHaveLength(1);
      expect(results[0].schema).toBe('Vessel');
    });

    it('respects limit', async () => {
      const { search } = await import('@/lib/sanctions');
      const results = await search('Acme', { limit: 1 });
      expect(results).toHaveLength(1);
    });

    it('returns empty for short query (< 4 chars)', async () => {
      const { search } = await import('@/lib/sanctions');
      const results = await search('Acm');
      expect(results).toHaveLength(0);
    });

    it('returns empty for empty query', async () => {
      const { search } = await import('@/lib/sanctions');
      const results = await search('');
      expect(results).toHaveLength(0);
    });

    it('deduplicates results by id', async () => {
      await setupMockData([
        { id: '1', schema: 'Person', name: 'Acme', aliases: 'Acme;Acme Inc', countries: 'US', programs: 'SDGT' },
      ]);
      vi.resetModules();
      await import('@/lib/sanctions');
      
      const { search } = await import('@/lib/sanctions');
      const results = await search('Acme', { limit: 10 });
      expect(results).toHaveLength(1);
    });

    it('handles fetch error gracefully with stale cache', async () => {
      const { search } = await import('@/lib/sanctions');
      await search('Acme');
      mockFetch().mockResolvedValueOnce({ ok: false, status: 500 });
      const results = await search('Acme');
      expect(results.length).toBeGreaterThan(0);
    });

    it('normalizes query (case, punctuation, whitespace)', async () => {
      const { search } = await import('@/lib/sanctions');
      const results = await search('  ACME  CORP.  ');
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('2');
    });
  });

  describe('integration: cache behavior', () => {
    it('caches results for 24h', async () => {
      vi.resetModules();
      await setupMockData([
        { id: '1', schema: 'Person', name: 'John Doe', aliases: 'Jonathan Doe', countries: 'US', programs: 'SDGT' },
      ]);
      const { matchExact } = await import('@/lib/sanctions');
      await matchExact('John Doe');
      await matchExact('John Doe');
      expect(mockFetch()).toHaveBeenCalledTimes(1);
    });

    it('single-flight: concurrent requests wait on same promise', async () => {
      vi.resetModules();
      await setupMockData([
        { id: '1', schema: 'Person', name: 'John Doe', aliases: 'Jonathan Doe', countries: 'US', programs: 'SDGT' },
      ]);
      
      let resolveFetch: (_value: Response) => void;
      const fetchPromise = new Promise<Response>((_resolve) => {
        resolveFetch = _resolve;
      });
      mockFetch().mockReturnValueOnce(fetchPromise);

      const { matchExact } = await import('@/lib/sanctions');
      
      // Start both requests before resolving fetch
      const p1 = matchExact('John Doe');
      const p2 = matchExact('John Doe');
      
      expect(mockFetch()).toHaveBeenCalledTimes(1);
      
      // Now resolve the fetch
      resolveFetch!({
        ok: true,
        text: async () => [
          'id,schema,name,aliases,countries,program_ids,sanctions,first_seen,last_seen',
          '1,Person,John Doe,"Jonathan Doe",US,SDGT,Blocked,,',
        ].join('\n'),
      } as Response);
      
      const [r1, r2] = await Promise.all([p1, p2]);
      expect(r1).toHaveLength(1);
      expect(r2).toHaveLength(1);
    });

    it('search and matchExact share cache', async () => {
      vi.resetModules();
      await setupMockData([
        { id: '1', schema: 'Person', name: 'John Doe', aliases: 'Jonathan Doe', countries: 'US', programs: 'SDGT' },
      ]);
      const { matchExact, search } = await import('@/lib/sanctions');
      await matchExact('John Doe');
      await search('John');
      expect(mockFetch()).toHaveBeenCalledTimes(1);
    });
  });
});
