import { describe, it, expect } from 'vitest';
import {
  getHermesRuntimeStatus,
  runHermesPrompt,
  type HermesRuntimeStatus,
  type HermesRunResult,
  type IntelligenceContext,
} from '@/lib/hermes-ops';

const createMockIntelligenceContext = (overrides: Partial<IntelligenceContext> = {}): IntelligenceContext => ({
  timestamp: '2026-12-05T12:00:00.000Z',
  earthquakes: [
    { magnitude: 5.2, location: 'Tokyo, Japan', timestamp: '2026-12-05T10:00:00.000Z' },
    { magnitude: 4.8, location: 'Los Angeles, USA', timestamp: '2026-12-05T09:30:00.000Z' },
  ],
  news: [
    { source: 'Reuters', title: 'Breaking news', risk_score: 7 },
    { source: 'BBC', title: 'Weather update', risk_score: 3 },
  ],
  threats: [
    { severity: 'high', type: 'cyber', title: 'Ransomware campaign', region: 'Europe' },
  ],
  cyberAlerts: [
    { id: 'cve-2024-1234', severity: 'critical', description: 'Critical vulnerability' },
  ],
  ...overrides,
});

describe('hermes-ops', () => {
  describe('getHermesRuntimeStatus', () => {
    it('returns fallback status when Hermes CLI not found', async () => {
      const status = await getHermesRuntimeStatus();

      expect(status.available).toBe(false);
      expect(status.command).toBeNull();
      expect(status.runtime).toBe('aegis-fallback');
      expect(status.mode).toBe('hybrid-fallback');
      expect(status.reason).toContain('Hermes CLI not detected');
      expect(status.detectedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('returns proper HermesRuntimeStatus type structure', async () => {
      const status = await getHermesRuntimeStatus();
      
      expect(typeof status.available).toBe('boolean');
      expect(status.command === null || typeof status.command === 'string').toBe(true);
      expect(['hermes-cli', 'aegis-fallback']).toContain(status.runtime);
      expect(['hermes-live', 'hybrid-fallback']).toContain(status.mode);
      expect(typeof status.detectedAt).toBe('string');
      expect(status.reason === undefined || typeof status.reason === 'string').toBe(true);
    });
  });

  describe('runHermesPrompt', () => {
    it('returns fallback result when Hermes CLI not available', async () => {
      const context = createMockIntelligenceContext();
      const result = await runHermesPrompt('test query', context);

      expect(result.mode).toBe('fallback');
      expect(result.available).toBe(false);
      expect(result.metadata.runtime).toBe('aegis-fallback');
      expect(result.metadata.reason).toBeDefined();
      expect(typeof result.commandTried).toBe('string');
      expect(result.output).toBe('');
    });

    it('includes command tried in fallback', async () => {
      const context = createMockIntelligenceContext();
      const result = await runHermesPrompt('test query', context);

      expect(result.commandTried).toBeDefined();
      expect(typeof result.commandTried).toBe('string');
      expect(result.commandTried.length).toBeGreaterThan(0);
    });

    it('returns proper HermesRunResult type structure', async () => {
      const context = createMockIntelligenceContext();
      const result = await runHermesPrompt('test query', context);

      expect(['hermes', 'fallback']).toContain(result.mode);
      expect(typeof result.available).toBe('boolean');
      expect(typeof result.commandTried).toBe('string');
      expect(typeof result.output).toBe('string');
      expect(result.metadata.runtime).toBeDefined();
      expect(['hermes-cli', 'aegis-fallback']).toContain(result.metadata.runtime);
      expect(result.metadata.durationMs === undefined || typeof result.metadata.durationMs === 'number').toBe(true);
      expect(result.metadata.reason === undefined || typeof result.metadata.reason === 'string').toBe(true);
    });

    it('handles different query inputs', async () => {
      const context = createMockIntelligenceContext();
      
      const result1 = await runHermesPrompt('', context);
      expect(result1.mode).toBe('fallback');

      const result2 = await runHermesPrompt('Analyze threats', context);
      expect(result2.mode).toBe('fallback');

      const result3 = await runHermesPrompt('   whitespace query   ', context);
      expect(result3.mode).toBe('fallback');
    });

    it('handles different context shapes', async () => {
      const emptyContext: IntelligenceContext = {
        timestamp: '2026-12-05T12:00:00.000Z',
        earthquakes: [],
        news: [],
        threats: [],
        cyberAlerts: [],
      };
      
      const result = await runHermesPrompt('test', emptyContext);
      expect(result.mode).toBe('fallback');
    });
  });

  describe('type exports', () => {
    it('HermesExecutionMode type accepts valid values', () => {
      const modes: ('hermes' | 'fallback')[] = ['hermes', 'fallback'];
      expect(modes.length).toBe(2);
    });

    it('HermesRuntimeStatus type structure', () => {
      const status: HermesRuntimeStatus = {
        available: true,
        command: '/usr/bin/hermes',
        runtime: 'hermes-cli',
        mode: 'hermes-live',
        detectedAt: new Date().toISOString(),
      };
      expect(status.available).toBe(true);
    });

    it('HermesRunResult type structure', () => {
      const result: HermesRunResult = {
        mode: 'hermes',
        available: true,
        commandTried: 'hermes',
        output: 'analysis result',
        metadata: {
          runtime: 'hermes-cli',
          durationMs: 1500,
        },
      };
      expect(result.mode).toBe('hermes');
    });
  });
});
