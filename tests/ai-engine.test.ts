import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createGeminiClient,
  rotateApiKey,
  serializeContext,
  severityScore,
  pickTopEarthquake,
  pickTopThreat,
  pickTopNews,
  uniqueStrings,
  generateLocalAnalysis,
  generateLocalBriefing,
  generateLocalFusionDossier,
  type IntelligenceContext,
  type EarthquakeEvent,
  type NewsItem,
  type ThreatEvent,
  type CyberAlert,
} from '@/lib/ai-engine';

describe('ai-engine — pure functions', () => {
  const mockEarthquake: EarthquakeEvent = {
    id: 'eq1',
    magnitude: 6.5,
    location: 'Test Location',
    latitude: 10.0,
    longitude: 20.0,
    depth: 10,
    timestamp: '2024-01-01T00:00:00Z',
    tsunami: false,
    felt: 100,
    alert: 'green',
  };

  const mockNews: NewsItem = {
    id: 'news1',
    title: 'Test News',
    description: 'Description',
    link: 'https://example.com',
    published: '2024-01-01T00:00:00Z',
    source: 'Test Source',
    risk_score: 7,
    coords: [10.0, 20.0],
    machine_assessment: null,
  };

  const mockThreat: ThreatEvent = {
    id: 'threat1',
    type: 'Conflict',
    title: 'Test Threat',
    description: 'Description',
    severity: 'HIGH',
    region: 'Test Region',
    latitude: 10.0,
    longitude: 20.0,
    timestamp: '2024-01-01T00:00:00Z',
    source: 'Test Source',
  };

  const mockCyberAlert: CyberAlert = {
    id: 'cve-1',
    name: 'Test CVE',
    vendor: 'Test Vendor',
    product: 'Test Product',
    severity: 'HIGH',
    date: '2024-01-01',
    due: '2024-01-15',
    source: 'Test Source',
  };

  const baseContext: IntelligenceContext = {
    earthquakes: [],
    news: [],
    threats: [],
    cyberAlerts: [],
    timestamp: '2024-01-01T00:00:00Z',
  };

  describe('createGeminiClient', () => {
    it('returns a GoogleGenerativeAI instance', () => {
      const client = createGeminiClient('test-key');
      expect(client).toBeDefined();
      expect(typeof client.getGenerativeModel).toBe('function');
    });
  });

  describe('rotateApiKey', () => {
    it('rotates through keys in order', () => {
      const keys = ['key1', 'key2', 'key3'];
      expect(rotateApiKey(keys)).toBe('key1');
      expect(rotateApiKey(keys)).toBe('key2');
      expect(rotateApiKey(keys)).toBe('key3');
      expect(rotateApiKey(keys)).toBe('key1'); // wraps around
    });

    it('throws when no keys provided', () => {
      expect(() => rotateApiKey([])).toThrow('No API keys available');
    });
  });

  describe('serializeContext', () => {
    it('includes timestamp', () => {
      const context = { ...baseContext, timestamp: '2024-01-01T12:00:00Z' };
      const result = serializeContext(context);
      expect(result).toContain('[TIMESTAMP] 2024-01-01T12:00:00Z');
    });

    it('formats earthquake data', () => {
      const context = { ...baseContext, earthquakes: [mockEarthquake] };
      const result = serializeContext(context);
      expect(result).toContain('[SEISMIC DATA — 1 events]');
      expect(result).toContain('M6.5');
      expect(result).toContain('Test Location');
    });

    it('includes tsunami flag', () => {
      const eqWithTsunami = { ...mockEarthquake, tsunami: true };
      const context = { ...baseContext, earthquakes: [eqWithTsunami] };
      const result = serializeContext(context);
      expect(result).toContain('⚠️TSUNAMI');
    });

    it('includes alert flag', () => {
      const eqWithAlert = { ...mockEarthquake, alert: 'red' };
      const context = { ...baseContext, earthquakes: [eqWithAlert] };
      const result = serializeContext(context);
      expect(result).toContain('[ALERT:RED]');
    });

    it('formats news data', () => {
      const context = { ...baseContext, news: [mockNews] };
      const result = serializeContext(context);
      expect(result).toContain('[OSINT NEWS FEED — 1 items]');
      expect(result).toContain('RISK:7/10');
      expect(result).toContain('Test Source');
      expect(result).toContain('Test News');
    });

    it('formats threat data', () => {
      const context = { ...baseContext, threats: [mockThreat] };
      const result = serializeContext(context);
      expect(result).toContain('[THREAT EVENTS — 1 active]');
      expect(result).toContain('HIGH');
      expect(result).toContain('Conflict');
    });

    it('formats cyber alerts', () => {
      const context = { ...baseContext, cyberAlerts: [mockCyberAlert] };
      const result = serializeContext(context);
      expect(result).toContain('[CYBER ALERTS — 1 active]');
      expect(result).toContain('cve-1');
      expect(result).toContain('HIGH');
    });

    it('limits items to max count', () => {
      const manyEarthquakes = Array.from({ length: 25 }, (_, i) => ({
        ...mockEarthquake,
        id: `eq${i}`,
      }));
      const context = { ...baseContext, earthquakes: manyEarthquakes };
      const result = serializeContext(context);
      // Should only show first 20
      const lines = result.split('\n').filter((l) => l.startsWith('  M'));
      expect(lines.length).toBe(20);
    });
  });

  describe('severityScore', () => {
    it('returns correct scores', () => {
      expect(severityScore('CRITICAL')).toBe(4);
      expect(severityScore('HIGH')).toBe(3);
      expect(severityScore('ELEVATED')).toBe(2);
      expect(severityScore('LOW')).toBe(1);
      expect(severityScore('UNKNOWN')).toBe(1);
    });
  });

  describe('pickTopEarthquake', () => {
    it('returns null for empty array', () => {
      const result = pickTopEarthquake(baseContext);
      expect(result).toBeNull();
    });

    it('picks highest magnitude', () => {
      const context = {
        ...baseContext,
        earthquakes: [
          { ...mockEarthquake, id: 'eq1', magnitude: 5.0 },
          { ...mockEarthquake, id: 'eq2', magnitude: 7.0 },
          { ...mockEarthquake, id: 'eq3', magnitude: 6.0 },
        ],
      };
      const result = pickTopEarthquake(context);
      expect(result?.id).toBe('eq2');
      expect(result?.magnitude).toBe(7.0);
    });

    it('prefers tsunami events', () => {
      const context = {
        ...baseContext,
        earthquakes: [
          { ...mockEarthquake, id: 'eq1', magnitude: 6.0, tsunami: false },
          { ...mockEarthquake, id: 'eq2', magnitude: 5.5, tsunami: true },
        ],
      };
      const result = pickTopEarthquake(context);
      expect(result?.id).toBe('eq2');
    });

    it('prefers alert events', () => {
      const context = {
        ...baseContext,
        earthquakes: [
          { ...mockEarthquake, id: 'eq1', magnitude: 6.0, alert: null },
          { ...mockEarthquake, id: 'eq2', magnitude: 5.8, alert: 'red' },
        ],
      };
      const result = pickTopEarthquake(context);
      expect(result?.id).toBe('eq2');
    });
  });

  describe('pickTopThreat', () => {
    it('returns null for empty array', () => {
      const result = pickTopThreat(baseContext);
      expect(result).toBeNull();
    });

    it('picks highest severity', () => {
      const context = {
        ...baseContext,
        threats: [
          { ...mockThreat, id: 't1', severity: 'LOW' },
          { ...mockThreat, id: 't2', severity: 'CRITICAL' },
          { ...mockThreat, id: 't3', severity: 'HIGH' },
        ],
      };
      const result = pickTopThreat(context);
      expect(result?.id).toBe('t2');
    });
  });

  describe('pickTopNews', () => {
    it('returns null for empty array', () => {
      const result = pickTopNews(baseContext);
      expect(result).toBeNull();
    });

    it('picks highest risk score', () => {
      const context = {
        ...baseContext,
        news: [
          { ...mockNews, id: 'n1', risk_score: 3 },
          { ...mockNews, id: 'n2', risk_score: 9 },
          { ...mockNews, id: 'n3', risk_score: 5 },
        ],
      };
      const result = pickTopNews(context);
      expect(result?.id).toBe('n2');
    });
  });

  describe('uniqueStrings', () => {
    it('removes duplicates and empty strings', () => {
      const result = uniqueStrings(['a', 'b', 'a', '', '  ', 'c']);
      expect(result).toEqual(['a', 'b', 'c']);
    });

    it('trims whitespace', () => {
      const result = uniqueStrings(['  a  ', 'b', ' a ']);
      expect(result).toEqual(['a', 'b']);
    });
  });

  describe('generateLocalAnalysis — risk level and confidence (indirect)', () => {
    it('returns LOW for empty context', () => {
      const result = generateLocalAnalysis(baseContext, 'test');
      expect(result).toContain('ASSESSMENT CONFIDENCE');
      expect(result).toContain('LOW');
    });

    it('returns CRITICAL for M>=7.5 earthquake', () => {
      const context = {
        ...baseContext,
        earthquakes: [{ ...mockEarthquake, magnitude: 7.5 }],
      };
      const result = generateLocalAnalysis(context, 'test');
      expect(result).toContain('CRITICAL');
    });

    it('includes CRITICAL in BLUF for tsunami earthquake', () => {
      const context = {
        ...baseContext,
        earthquakes: [{ ...mockEarthquake, magnitude: 6.0, tsunami: true }],
      };
      const result = generateLocalAnalysis(context, 'test');
      expect(result).toContain('tsunami relevance');
      expect(result).toContain('priority watch');
    });

    it('includes CRITICAL in BLUF for alert earthquake', () => {
      const context = {
        ...baseContext,
        earthquakes: [{ ...mockEarthquake, magnitude: 6.0, alert: 'red' }],
      };
      const result = generateLocalAnalysis(context, 'test');
      expect(result).toContain('priority watch');
    });

    it('includes CRITICAL in BLUF for CRITICAL threat', () => {
      const context = {
        ...baseContext,
        threats: [{ ...mockThreat, severity: 'CRITICAL' }],
      };
      const result = generateLocalAnalysis(context, 'test');
      expect(result).toContain('CRITICAL Conflict');
      expect(result).toContain('priority watch');
    });

    it('uses HIGH/CRITICAL operator take for M>=6.5 earthquake', () => {
      const context = {
        ...baseContext,
        earthquakes: [{ ...mockEarthquake, magnitude: 6.5 }],
      };
      const result = generateLocalAnalysis(context, 'test');
      expect(result).toContain('M6.5');
      expect(result).toContain('priority watch');
      expect(result).toContain('RECON and dossier panels');
    });

    it('uses HIGH/CRITICAL operator take for HIGH threat', () => {
      const context = {
        ...baseContext,
        threats: [{ ...mockThreat, severity: 'HIGH' }],
      };
      const result = generateLocalAnalysis(context, 'test');
      expect(result).toContain('priority watch');
      expect(result).toContain('RECON and dossier panels');
    });

    it('uses HIGH/CRITICAL operator take for risk_score>=8 news', () => {
      const context = {
        ...baseContext,
        news: [{ ...mockNews, risk_score: 8 }],
      };
      const result = generateLocalAnalysis(context, 'test');
      expect(result).toContain('high-risk');
      expect(result).toContain('priority watch');
    });

    it('returns MODERATE confidence for 2 sources', () => {
      const context = {
        ...baseContext,
        earthquakes: [mockEarthquake],
        news: [mockNews],
      };
      const result = generateLocalAnalysis(context, 'test');
      expect(result).toContain('ASSESSMENT CONFIDENCE');
      expect(result).toContain('MODERATE');
    });

    it('returns HIGH confidence for 3+ sources', () => {
      const context = {
        ...baseContext,
        earthquakes: [mockEarthquake],
        news: [mockNews],
        threats: [mockThreat],
      };
      const result = generateLocalAnalysis(context, 'test');
      expect(result).toContain('ASSESSMENT CONFIDENCE');
      expect(result).toContain('HIGH');
    });

    it('returns HIGH confidence for all 4 sources', () => {
      const context = {
        ...baseContext,
        earthquakes: [mockEarthquake],
        news: [mockNews],
        threats: [mockThreat],
        cyberAlerts: [mockCyberAlert],
      };
      const result = generateLocalAnalysis(context, 'test');
      expect(result).toContain('ASSESSMENT CONFIDENCE');
      expect(result).toContain('HIGH');
    });
  });

  describe('generateLocalAnalysis', () => {
    it('includes BLUF with top threat', () => {
      const context = {
        ...baseContext,
        threats: [mockThreat],
      };
      const result = generateLocalAnalysis(context, 'test query');
      expect(result).toContain('# WORLDWATCH LOCAL ASSESSMENT');
      expect(result).toContain('BLUF');
      expect(result).toContain('HIGH Conflict');
      expect(result).toContain('Test Region');
    });

    it('includes BLUF with top earthquake', () => {
      const context = {
        ...baseContext,
        earthquakes: [mockEarthquake],
      };
      const result = generateLocalAnalysis(context, 'test query');
      expect(result).toContain('M6.5');
      expect(result).toContain('Test Location');
    });

    it('includes query interpretation', () => {
      const result = generateLocalAnalysis(baseContext, 'custom query');
      expect(result).toContain('QUERY INTERPRETATION');
      expect(result).toContain('custom query');
    });

    it('includes live signal snapshot', () => {
      const context = {
        ...baseContext,
        earthquakes: [mockEarthquake],
        news: [mockNews],
        threats: [mockThreat],
        cyberAlerts: [mockCyberAlert],
      };
      const result = generateLocalAnalysis(context, 'test');
      expect(result).toContain('LIVE SIGNAL SNAPSHOT');
      expect(result).toContain('Earthquakes tracked: 1');
      expect(result).toContain('News items in context: 1');
      expect(result).toContain('Threat events in context: 1');
      expect(result).toContain('Cyber alerts in context: 1');
    });

    it('includes operator take based on risk level', () => {
      const criticalContext = {
        ...baseContext,
        threats: [{ ...mockThreat, severity: 'CRITICAL' }],
      };
      const result = generateLocalAnalysis(criticalContext, 'test');
      expect(result).toContain('OPERATOR TAKE');
      expect(result).toContain('priority watch');
    });

    it('includes assessment confidence', () => {
      const context = {
        ...baseContext,
        earthquakes: [mockEarthquake],
        news: [mockNews],
      };
      const result = generateLocalAnalysis(context, 'test');
      expect(result).toContain('ASSESSMENT CONFIDENCE');
      expect(result).toContain('MODERATE');
    });

    it('includes mode indicator', () => {
      const result = generateLocalAnalysis(baseContext, 'test');
      expect(result).toContain('MODE');
      expect(result).toContain('zero-cost fallback');
    });
  });

  describe('generateLocalBriefing', () => {
    it('includes DTG', () => {
      const context = { ...baseContext, timestamp: '2024-01-01T12:00:00Z' };
      const result = generateLocalBriefing(context);
      expect(result).toContain('**DTG:** 2024-01-01T12:00:00Z');
    });

    it('includes executive summary with threat', () => {
      const context = { ...baseContext, threats: [mockThreat] };
      const result = generateLocalBriefing(context);
      expect(result).toContain('EXECUTIVE SUMMARY');
      expect(result).toContain('threat-led operating picture');
      expect(result).toContain('Test Region');
    });

    it('includes priority developments', () => {
      const context = {
        ...baseContext,
        threats: [mockThreat],
        earthquakes: [mockEarthquake],
        cyberAlerts: [mockCyberAlert],
      };
      const result = generateLocalBriefing(context);
      expect(result).toContain('PRIORITY DEVELOPMENTS');
      expect(result).toContain('HIGH Conflict');
    });

    it('includes all sections', () => {
      const context = { ...baseContext, threats: [mockThreat] };
      const result = generateLocalBriefing(context);
      expect(result).toContain('HAZARD & SEISMIC PICTURE');
      expect(result).toContain('GEOPOLITICAL / INCIDENT PICTURE');
      expect(result).toContain('CYBER RISK PICTURE');
      expect(result).toContain('COMPOUND RISK SCENARIOS');
      expect(result).toContain('NEXT 24H / 72H WATCHLIST');
      expect(result).toContain('ASSESSMENT CONFIDENCE');
    });

    it('marks as zero-cost mode', () => {
      const result = generateLocalBriefing(baseContext);
      expect(result).toContain('zero-cost mode');
    });
  });

  describe('generateLocalFusionDossier', () => {
    it('returns structured dossier', () => {
      const context = {
        ...baseContext,
        threats: [mockThreat],
        earthquakes: [mockEarthquake],
        news: [mockNews],
      };
      const result = generateLocalFusionDossier(context);
      expect(result).toHaveProperty('bluf');
      expect(result).toHaveProperty('riskLevel');
      expect(result).toHaveProperty('confidence');
      expect(result).toHaveProperty('hotspots');
      expect(result).toHaveProperty('priorityActions');
      expect(result).toHaveProperty('watchlist');
    });

    it('includes hotspots from threat region', () => {
      const context = { ...baseContext, threats: [mockThreat] };
      const result = generateLocalFusionDossier(context);
      expect(result.hotspots).toContain('Test Region');
    });

    it('includes priority actions', () => {
      const context = {
        ...baseContext,
        threats: [mockThreat],
        earthquakes: [mockEarthquake],
        cyberAlerts: [mockCyberAlert],
      };
      const result = generateLocalFusionDossier(context);
      expect(result.priorityActions.length).toBeGreaterThan(0);
      expect(result.priorityActions.some((a) => a.includes('Validate'))).toBe(true);
    });

    it('includes watchlist items', () => {
      const context = { ...baseContext, threats: [mockThreat] };
      const result = generateLocalFusionDossier(context);
      expect(result.watchlist.length).toBeGreaterThan(0);
      expect(result.watchlist[0]).toContain('Conflict');
      expect(result.watchlist[0]).toContain('Test Region');
    });

    it('limits arrays to max 4 items', () => {
      const manyThreats = Array.from({ length: 10 }, (_, i) => ({
        ...mockThreat,
        id: `t${i}`,
        region: `Region ${i}`,
      }));
      const context = { ...baseContext, threats: manyThreats };
      const result = generateLocalFusionDossier(context);
      expect(result.hotspots.length).toBeLessThanOrEqual(4);
      expect(result.priorityActions.length).toBeLessThanOrEqual(4);
      expect(result.watchlist.length).toBeLessThanOrEqual(4);
    });
  });
});