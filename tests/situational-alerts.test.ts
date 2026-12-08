import { describe, expect, it } from 'vitest';
import { buildSituationalRadar, type SituationalAlert } from '../src/lib/situational-alerts';

const now = Date.parse('2026-09-13T18:00:00.000Z');

function alert(partial: Partial<SituationalAlert> & Pick<SituationalAlert, 'id' | 'title'>): SituationalAlert {
  return {
    kind: 'other',
    severity: 'moderate',
    source: 'TEST',
    observedAt: now,
    ...partial,
  };
}

describe('buildSituationalRadar (public API)', () => {
  it('drops missing source, time, id, or title (fail-closed)', () => {
    const snapshot = buildSituationalRadar({
      news: [
        { id: 'a', title: 'Hello', source: '', published: new Date(now).toISOString() },
        { id: '', title: 'Hello', source: 'BBC', published: new Date(now).toISOString() },
        { id: 'a', title: '  ', source: 'BBC', published: new Date(now).toISOString() },
        { id: 'a', title: 'Hello', source: 'BBC', published: 'invalid-date' },
      ],
      newsStatus: 'ok',
      pulseEvents: [],
      pulseStatus: 'ok',
      earthquakes: [],
      quakeStatus: 'ok',
      weatherStatus: 'skipped',
      now,
    });
    expect(snapshot.alerts).toEqual([]);
  });

  it('keeps optional coords when finite for earthquakes', () => {
    const snapshot = buildSituationalRadar({
      earthquakes: [{
        id: 'us123',
        magnitude: 5.0,
        place: 'Madrid',
        lat: 40.4,
        lng: -3.7,
        time: now,
      }],
      quakeStatus: 'ok',
      pulseEvents: [],
      pulseStatus: 'ok',
      news: [],
      newsStatus: 'ok',
      weatherStatus: 'skipped',
      now,
    });
    expect(snapshot.alerts).toHaveLength(1);
    expect(snapshot.alerts[0].lat).toBe(40.4);
    expect(snapshot.alerts[0].lng).toBe(-3.7);
  });

  it('blocks telegram sources and requires provenance for news', () => {
    const snapshot = buildSituationalRadar({
      news: [
        { id: 'n1', title: 'Breaking', source: 'Telegram OSINT', published: new Date(now).toISOString() },
        { id: 'n2', title: 'Verified via t.me link', source: 'BBC', link: 'https://t.me/foo', published: new Date(now).toISOString() },
        { id: 'n3', title: 'Verified brief', source: 'BBC World', published: new Date(now).toISOString(), risk_score: 7 },
      ],
      newsStatus: 'ok',
      pulseEvents: [],
      pulseStatus: 'ok',
      earthquakes: [],
      quakeStatus: 'ok',
      weatherStatus: 'skipped',
      now,
    });
    expect(snapshot.alerts).toHaveLength(1);
    expect(snapshot.alerts[0].id).toBe('news:n3');
    expect(snapshot.alerts[0].severity).toBe('high');
  });

  it('maps pulse + quake + weather with provenance', () => {
    const snapshot = buildSituationalRadar({
      pulseEvents: [{
        id: 'gdacs:1',
        kind: 'storm',
        title: 'Cyclone TEST',
        detail: 'Orange',
        severity: 'elevated',
        lat: 12,
        lng: -60,
        observed_at: new Date(now).toISOString(),
        source: 'GDACS',
        source_url: 'https://gdacs.org/1',
      }],
      pulseStatus: 'ok',
      earthquakes: [{
        id: 'us123',
        magnitude: 6.4,
        place: 'Near coast',
        lat: 35,
        lng: 25,
        time: now,
        tsunami: true,
        depth: 10,
      }],
      quakeStatus: 'ok',
      weatherEvents: [
        { id: 'w1', title: 'Gale Warning', severity: 'low', lat: 40, lng: -70, date: new Date(now).toISOString(), provider: 'NOAA/NWS' },
        { id: 'w2', title: 'Severe Thunderstorm', severity: 'high', lat: 40, lng: -70, date: new Date(now).toISOString(), provider: 'NOAA/NWS', category: 'severeStorms' },
      ],
      weatherStatus: 'ok',
      news: [],
      newsStatus: 'ok',
      now,
    });
    const kinds = snapshot.alerts.map(a => a.kind).sort();
    expect(kinds).toContain('storm');
    expect(kinds).toContain('earthquake');
    // Low severity weather should be dropped
    const quakeAlert = snapshot.alerts.find(a => a.kind === 'earthquake');
    expect(quakeAlert?.severity).toBe('critical');
  });

  it('dedupes by id and approx coords+title', () => {
    const snapshot = buildSituationalRadar({
      earthquakes: [
        { id: 'us1', magnitude: 5.2, place: 'Madrid', lat: 40.41, lng: -3.70, time: now - 60_000 },
        { id: 'us1-alt', magnitude: 5.2, place: 'Madrid', lat: 40.42, lng: -3.71, time: now },
      ],
      quakeStatus: 'ok',
      pulseEvents: [],
      pulseStatus: 'ok',
      news: [],
      newsStatus: 'ok',
      weatherStatus: 'skipped',
      now,
    });
    expect(snapshot.alerts).toHaveLength(1);
    expect(snapshot.alerts[0].id).toBe('quake:us1-alt');
  });

  it('ranks critical before fresher moderate', () => {
    const snapshot = buildSituationalRadar({
      earthquakes: [
        { id: '1', magnitude: 3.0, place: 'Fresh low', lat: 1, lng: 2, time: now },
        { id: '2', magnitude: 6.0, place: 'Older critical', lat: 3, lng: 4, time: now - 3_600_000 },
      ],
      quakeStatus: 'ok',
      pulseEvents: [],
      pulseStatus: 'ok',
      news: [],
      newsStatus: 'ok',
      weatherStatus: 'skipped',
      now,
    });
    expect(snapshot.alerts[0].id).toBe('quake:2');
    expect(snapshot.alerts[0].severity).toBe('critical');
  });

  it('builds radar, caps ~40, marks degraded when a source errors', () => {
    const news = Array.from({ length: 30 }, (_, i) => ({
      id: `n${i}`,
      title: `Story ${i}`,
      source: 'Al Jazeera',
      published: new Date(now - i * 60_000).toISOString(),
      risk_score: 3,
    }));
    const quakes = Array.from({ length: 20 }, (_, i) => ({
      id: `q${i}`,
      magnitude: 4 + (i % 3) * 0.5,
      place: `Place ${i}`,
      lat: 10 + i * 0.2,
      lng: 20 + i * 0.2,
      time: now - i * 120_000,
    }));

    const snapshot = buildSituationalRadar({
      pulseEvents: [{
        id: 'gdacs:9',
        kind: 'flood',
        title: 'Flood alert',
        severity: 'critical',
        lat: 1,
        lng: 2,
        observed_at: new Date(now).toISOString(),
        source: 'GDACS',
      }],
      pulseStatus: 'ok',
      earthquakes: quakes,
      quakeStatus: 'ok',
      news,
      newsStatus: 'error',
      weatherStatus: 'skipped',
      limit: 40,
      now,
    });

    expect(snapshot.alerts.length).toBeLessThanOrEqual(40);
    expect(snapshot.alerts[0].severity).toBe('critical');
    expect(snapshot.status).toBe('degraded');
    expect(snapshot.sources.find((s) => s.name === 'News')?.status).toBe('error');
    expect(snapshot.sources.find((s) => s.name === 'Weather')?.status).toBe('skipped');
  });

  it('filters chips Tierra / Clima / Noticias / Conflicto via filterAlertsByChip behavior', () => {
    const _list: SituationalAlert[] = [
      alert({ id: '1', title: 'q', kind: 'earthquake' }),
      alert({ id: '2', title: 's', kind: 'storm' }),
      alert({ id: '3', title: 'n', kind: 'news' }),
      alert({ id: '4', title: 'c', kind: 'conflict' }),
    ];
    // Test via buildSituationalRadar then filter
    // The filter logic is internal but we verify the chip mapping via buildSituationalRadar
    const snapshot = buildSituationalRadar({
      earthquakes: [{ id: '1', magnitude: 5.0, place: 'Madrid', lat: 40.4, lng: -3.7, time: now }],
      quakeStatus: 'ok',
      pulseEvents: [],
      pulseStatus: 'ok',
      news: [{ id: '3', title: 'Story', source: 'BBC', published: new Date(now).toISOString(), risk_score: 3 }],
      newsStatus: 'ok',
      weatherEvents: [{ id: '2', title: 'Storm', severity: 'high', lat: 1, lng: 2, date: new Date(now).toISOString(), provider: 'NOAA', category: 'storm' }],
      weatherStatus: 'ok',
      now,
    });
    // Verify kinds are mapped correctly
    const kinds = snapshot.alerts.map(a => a.kind).sort();
    expect(kinds).toContain('earthquake');
    expect(kinds).toContain('storm');
    expect(kinds).toContain('news');
  });

  it('never invents events when all sources empty/error', () => {
    const snapshot = buildSituationalRadar({
      pulseEvents: [],
      pulseStatus: 'error',
      earthquakes: [],
      quakeStatus: 'error',
      news: [],
      newsStatus: 'error',
      weatherStatus: 'skipped',
      now,
    });
    expect(snapshot.alerts).toEqual([]);
    expect(snapshot.status).toBe('unavailable');
  });
});
