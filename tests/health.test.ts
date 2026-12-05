import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  summarizeSubsystems,
  evaluateOverallStatus,
  buildStaticSubsystems,
  isTimeoutProbeError,
  probeSubsystem,
  collectHealthSnapshot,
  countConfiguredGeminiKeys,
  type SubsystemStatus,
  type HealthStatus,
} from '@/lib/health';

describe('health lib', () => {
  describe('summarizeSubsystems', () => {
    it('counts critical available correctly', () => {
      const subsystems: SubsystemStatus[] = [
        { key: 'a', label: 'A', endpoint: null, critical: true, status: 'healthy', latencyMs: 10, httpStatus: 200, message: 'ok', probe: 'http' },
        { key: 'b', label: 'B', endpoint: null, critical: true, status: 'down', latencyMs: 10, httpStatus: 500, message: 'fail', probe: 'http' },
        { key: 'c', label: 'C', endpoint: null, critical: false, status: 'healthy', latencyMs: 10, httpStatus: 200, message: 'ok', probe: 'http' },
      ];

      const summary = summarizeSubsystems(subsystems);
      expect(summary.criticalTotal).toBe(2);
      expect(summary.criticalAvailable).toBe(1);
      expect(summary.degradedCount).toBe(0);
      expect(summary.downCount).toBe(1);
      expect(summary.totalSubsystems).toBe(3);
    });

    it('handles empty array', () => {
      const summary = summarizeSubsystems([]);
      expect(summary.criticalTotal).toBe(0);
      expect(summary.criticalAvailable).toBe(0);
      expect(summary.degradedCount).toBe(0);
      expect(summary.downCount).toBe(0);
      expect(summary.totalSubsystems).toBe(0);
    });

    it('counts degraded and down correctly', () => {
      const subsystems: SubsystemStatus[] = [
        { key: 'a', label: 'A', endpoint: null, critical: true, status: 'degraded', latencyMs: 10, httpStatus: 200, message: 'slow', probe: 'http' },
        { key: 'b', label: 'B', endpoint: null, critical: false, status: 'down', latencyMs: 10, httpStatus: null, message: 'fail', probe: 'http' },
        { key: 'c', label: 'C', endpoint: null, critical: false, status: 'degraded', latencyMs: 10, httpStatus: 200, message: 'slow', probe: 'http' },
      ];

      const summary = summarizeSubsystems(subsystems);
      expect(summary.degradedCount).toBe(2);
      expect(summary.downCount).toBe(1);
    });
  });

  describe('evaluateOverallStatus', () => {
    it('returns ok when no critical subsystems', () => {
      const subsystems: SubsystemStatus[] = [
        { key: 'a', label: 'A', endpoint: null, critical: false, status: 'down', latencyMs: 10, httpStatus: 500, message: 'fail', probe: 'http' },
      ];
      expect(evaluateOverallStatus(subsystems)).toBe('ok');
    });

    it('returns ok when all critical are healthy', () => {
      const subsystems: SubsystemStatus[] = [
        { key: 'a', label: 'A', endpoint: null, critical: true, status: 'healthy', latencyMs: 10, httpStatus: 200, message: 'ok', probe: 'http' },
        { key: 'b', label: 'B', endpoint: null, critical: true, status: 'healthy', latencyMs: 10, httpStatus: 200, message: 'ok', probe: 'http' },
      ];
      expect(evaluateOverallStatus(subsystems)).toBe('ok');
    });

    it('returns down when all critical are down', () => {
      const subsystems: SubsystemStatus[] = [
        { key: 'a', label: 'A', endpoint: null, critical: true, status: 'down', latencyMs: 10, httpStatus: 500, message: 'fail', probe: 'http' },
        { key: 'b', label: 'B', endpoint: null, critical: true, status: 'down', latencyMs: 10, httpStatus: 500, message: 'fail', probe: 'http' },
      ];
      expect(evaluateOverallStatus(subsystems)).toBe('down');
    });

    it('returns degraded when some critical healthy and some down', () => {
      const subsystems: SubsystemStatus[] = [
        { key: 'a', label: 'A', endpoint: null, critical: true, status: 'healthy', latencyMs: 10, httpStatus: 200, message: 'ok', probe: 'http' },
        { key: 'b', label: 'B', endpoint: null, critical: true, status: 'down', latencyMs: 10, httpStatus: 500, message: 'fail', probe: 'http' },
      ];
      expect(evaluateOverallStatus(subsystems)).toBe('degraded');
    });

    it('returns degraded when critical is degraded', () => {
      const subsystems: SubsystemStatus[] = [
        { key: 'a', label: 'A', endpoint: null, critical: true, status: 'degraded', latencyMs: 10, httpStatus: 200, message: 'slow', probe: 'http' },
      ];
      expect(evaluateOverallStatus(subsystems)).toBe('degraded');
    });
  });

  describe('buildStaticSubsystems', () => {
    it('returns ai subsystem with premium mode message when keys configured', () => {
      const subsystems = buildStaticSubsystems(2, false);
      const ai = subsystems.find((s) => s.key === 'ai');
      expect(ai).toBeDefined();
      expect(ai?.status).toBe('healthy');
      expect(ai?.message).toContain('Premium mode ready with 2 server keys');
    });

    it('returns ai subsystem with hybrid mode message when hermes available', () => {
      const subsystems = buildStaticSubsystems(0, true);
      const ai = subsystems.find((s) => s.key === 'ai');
      expect(ai).toBeDefined();
      expect(ai?.message).toContain('Hybrid analyst mode active with Hermes command runtime');
    });

    it('returns ai subsystem with local fallback when no keys and no hermes', () => {
      const subsystems = buildStaticSubsystems(0, false);
      const ai = subsystems.find((s) => s.key === 'ai');
      expect(ai).toBeDefined();
      expect(ai?.message).toContain('Local fallback mode active');
    });

    it('returns hermes-ops subsystem with correct status', () => {
      const subsystems = buildStaticSubsystems(0, true);
      const hermes = subsystems.find((s) => s.key === 'hermes-ops');
      expect(hermes).toBeDefined();
      expect(hermes?.status).toBe('healthy');
      expect(hermes?.message).toContain('Hermes CLI detected');
    });

    it('returns hermes-ops subsystem with fallback message when not available', () => {
      const subsystems = buildStaticSubsystems(0, false);
      const hermes = subsystems.find((s) => s.key === 'hermes-ops');
      expect(hermes).toBeDefined();
      expect(hermes?.message).toContain('Hybrid fallback active');
    });

    it('returns map subsystem', () => {
      const subsystems = buildStaticSubsystems(0, false);
      const map = subsystems.find((s) => s.key === 'map');
      expect(map).toBeDefined();
      expect(map?.status).toBe('healthy');
      expect(map?.message).toContain('tactical map shell');
    });

    it('always returns 3 subsystems', () => {
      const subsystems = buildStaticSubsystems(0, false);
      expect(subsystems.length).toBe(3);
    });
  });

  describe('countConfiguredGeminiKeys', () => {
    beforeEach(() => {
      vi.stubEnv('GEMINI_API_KEY_1', 'test-key-1');
      vi.stubEnv('GEMINI_API_KEY_2', 'test-key-2');
      vi.stubEnv('GEMINI_API_KEY_3', '');
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it('counts non-empty keys', () => {
      expect(countConfiguredGeminiKeys()).toBe(2);
    });

    it('ignores empty keys', () => {
      vi.unstubAllEnvs();
      vi.stubEnv('GEMINI_API_KEY_1', '');
      vi.stubEnv('GEMINI_API_KEY_2', '   ');
      expect(countConfiguredGeminiKeys()).toBe(0);
    });

    it('counts up to 8 keys', () => {
      vi.unstubAllEnvs();
      for (let i = 1; i <= 8; i++) {
        vi.stubEnv(`GEMINI_API_KEY_${i}`, `key-${i}`);
      }
      expect(countConfiguredGeminiKeys()).toBe(8);
    });
  });

  describe('isTimeoutProbeError', () => {
    it('returns true for timeout error', () => {
      const error = new Error('Request timeout');
      expect(isTimeoutProbeError(error)).toBe(true);
    });

    it('returns true for aborted error', () => {
      const error = new Error('Aborted');
      expect(isTimeoutProbeError(error)).toBe(true);
    });

    it('returns false for non-timeout error', () => {
      const error = new Error('Network error');
      expect(isTimeoutProbeError(error)).toBe(false);
    });

    it('returns false for non-Error', () => {
      expect(isTimeoutProbeError('string error')).toBe(false);
      expect(isTimeoutProbeError(null)).toBe(false);
      expect(isTimeoutProbeError(undefined)).toBe(false);
      expect(isTimeoutProbeError({})).toBe(false);
    });

    it('is case insensitive', () => {
      expect(isTimeoutProbeError(new Error('TIMEOUT'))).toBe(true);
      expect(isTimeoutProbeError(new Error('AbOrTeD'))).toBe(true);
    });
  });

  describe('probeSubsystem', () => {
    const origin = 'http://localhost:3000';
    const definition = { key: 'test', label: 'Test', endpoint: '/api/test', critical: true, timeoutMs: 1000 };

    it('returns healthy on 200 response', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
      });

      const result = await probeSubsystem(origin, definition, mockFetch);

      expect(result.key).toBe('test');
      expect(result.status).toBe('healthy');
      expect(result.httpStatus).toBe(200);
      expect(result.message).toBe('Probe succeeded');
      expect(result.latencyMs).toBeGreaterThanOrEqual(0);
      expect(mockFetch).toHaveBeenCalledWith(`${origin}${definition.endpoint}`, expect.objectContaining({
        method: 'GET',
        signal: expect.any(AbortSignal),
        headers: expect.objectContaining({
          Accept: 'application/json',
          'x-aegis-health-check': '1',
        }),
        cache: 'no-store',
      }));
    });

    it('returns down for critical subsystem on non-200', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      });

      const result = await probeSubsystem(origin, { ...definition, critical: true }, mockFetch);

      expect(result.status).toBe('down');
      expect(result.httpStatus).toBe(500);
      expect(result.message).toBe('Probe returned HTTP 500');
    });

    it('returns degraded for non-critical subsystem on non-200', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      });

      const result = await probeSubsystem(origin, { ...definition, critical: false }, mockFetch);

      expect(result.status).toBe('degraded');
      expect(result.httpStatus).toBe(500);
    });

    it('returns degraded for critical subsystem on timeout', async () => {
      const timeoutError = new Error('timeout');
      const mockFetch = vi.fn().mockRejectedValue(timeoutError);

      const result = await probeSubsystem(origin, { ...definition, critical: true }, mockFetch);

      expect(result.status).toBe('degraded'); // timeout -> degraded for critical
      expect(result.httpStatus).toBeNull();
      expect(result.message).toBe('timeout');
    });

    it('returns degraded for non-critical subsystem on timeout', async () => {
      const timeoutError = new Error('timeout');
      const mockFetch = vi.fn().mockRejectedValue(timeoutError);

      const result = await probeSubsystem(origin, { ...definition, critical: false }, mockFetch);

      expect(result.status).toBe('degraded');
    });

    it('returns down for critical subsystem on network error', async () => {
      const networkError = new Error('Network error');
      const mockFetch = vi.fn().mockRejectedValue(networkError);

      const result = await probeSubsystem(origin, { ...definition, critical: true }, mockFetch);

      expect(result.status).toBe('down');
    });

    it('returns degraded for non-critical subsystem on network error', async () => {
      const networkError = new Error('Network error');
      const mockFetch = vi.fn().mockRejectedValue(networkError);

      const result = await probeSubsystem(origin, { ...definition, critical: false }, mockFetch);

      expect(result.status).toBe('degraded');
    });
  });

  describe('collectHealthSnapshot', () => {
    const origin = 'http://localhost:3000';

    beforeEach(() => {
      vi.stubEnv('GEMINI_API_KEY_1', 'test-key-1');
      vi.stubEnv('GEMINI_API_KEY_2', 'test-key-2');
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it('returns complete health payload with all subsystems', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
      });

      const payload = await collectHealthSnapshot(origin, mockFetch);

      expect(payload.platform).toBe('AEGIS');
      expect(payload.version).toBe('1.1.0');
      expect(payload.status).toBe('ok'); // all critical healthy
      expect(payload.timestamp).toBeDefined();
      expect(payload.uptime).toBeGreaterThanOrEqual(0);
      expect(payload.summary).toBeDefined();
      expect(payload.ai).toBeDefined();
      expect(payload.subsystems).toBeDefined();
      expect(payload.endpoints).toBeDefined();

      // Should have 5 HTTP subsystems + 3 static = 8 total
      expect(payload.subsystems.length).toBe(8);
      expect(payload.endpoints.length).toBe(8); // 5 HTTP + 3 static endpoints
    });

    it('uses premium mode when server keys configured and hermes not available', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
      });

      // Mock hermes-ops to return unavailable
      vi.doMock('@/lib/hermes-ops', () => ({
        getHermesRuntimeStatus: vi.fn().mockResolvedValue({ available: false }),
      }));

      // Re-import to get mocked version
      const { collectHealthSnapshot: collectHealthSnapshotMocked } = await import('@/lib/health');
      const payload = await collectHealthSnapshotMocked(origin, mockFetch);

      expect(payload.ai.mode).toBe('premium');
      expect(payload.ai.configuredServerKeys).toBe(2);
      expect(payload.ai.hermesAvailable).toBe(false);
    });

    it('uses local-fallback when no keys and no hermes', async () => {
      vi.unstubAllEnvs(); // remove the keys

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
      });

      vi.doMock('@/lib/hermes-ops', () => ({
        getHermesRuntimeStatus: vi.fn().mockResolvedValue({ available: false }),
      }));

      const { collectHealthSnapshot: collectHealthSnapshotMocked } = await import('@/lib/health');
      const payload = await collectHealthSnapshotMocked(origin, mockFetch);

      expect(payload.ai.mode).toBe('local-fallback');
      expect(payload.ai.configuredServerKeys).toBe(0);
      expect(payload.ai.hermesAvailable).toBe(false);
    });

    it('evaluates overall status as down when all critical fail', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      });

      const payload = await collectHealthSnapshot(origin, mockFetch);

      expect(payload.status).toBe('down');
    });

    it('evaluates overall status as degraded when some critical fail', async () => {
      let callCount = 0;
      const mockFetch = vi.fn().mockImplementation(() => {
        callCount += 1;
        // First two critical (markets, intel) fail, rest succeed
        if (callCount <= 2) {
          return Promise.resolve({ ok: false, status: 500 });
        }
        return Promise.resolve({ ok: true, status: 200 });
      });

      const payload = await collectHealthSnapshot(origin, mockFetch);

      expect(payload.status).toBe('degraded');
    });
  });
});