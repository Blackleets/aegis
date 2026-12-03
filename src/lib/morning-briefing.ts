import type { WorldPulseEvent } from '@/lib/world-pulse';

export interface MorningBriefing {
  date: string;
  generatedAt: number;
  summary: {
    totalEvents: number;
    criticalCount: number;
    highCount: number;
    warningCount: number;
    infoCount: number;
    topKinds: Array<{ kind: string; count: number }>;
  };
  criticalEvents: WorldPulseEvent[];
  regionalBreakdown: Array<{ region: string; count: number; topKind: string }>;
}

const BRIEFING_KEY = 'aegis.morning-briefing.v1';
const BRIEFING_HOUR = 6; // 06:00 local time

export function shouldGenerateBriefing(): boolean {
  if (typeof window === 'undefined') return false;

  const now = new Date();
  const lastGenerated = getLastGeneratedTime();

  // Already generated today?
  if (lastGenerated) {
    const lastDate = new Date(lastGenerated);
    if (lastDate.toDateString() === now.toDateString()) return false;
  }

  // Is it past 06:00?
  return now.getHours() >= BRIEFING_HOUR;
}

function getLastGeneratedTime(): number | null {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem(BRIEFING_KEY);
  if (!stored) return null;
  try {
    const parsed = JSON.parse(stored) as { generatedAt: number };
    return parsed.generatedAt;
  } catch {
    return null;
  }
}

export function getStoredBriefing(): MorningBriefing | null {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem(BRIEFING_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored) as MorningBriefing;
  } catch {
    return null;
  }
}

export function generateMorningBriefing(events: WorldPulseEvent[]): MorningBriefing {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];

  // Filter last 24h
  const dayAgo = now.getTime() - 24 * 60 * 60 * 1000;
  const recentEvents = events.filter((e) => e.observedAt >= dayAgo);

  // Count by severity
  const severityCounts = recentEvents.reduce(
    (acc, e) => {
      acc[e.severity] = (acc[e.severity] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  // Count by kind
  const kindCounts = recentEvents.reduce(
    (acc, e) => {
      acc[e.kind] = (acc[e.kind] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const topKinds = Object.entries(kindCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([kind, count]) => ({ kind, count }));

  // Critical events
  const criticalEvents = recentEvents
    .filter((e) => e.severity === 'critical' || e.severity === 'high')
    .sort((a, b) => b.observedAt - a.observedAt)
    .slice(0, 10);

  // Regional breakdown (simple grid-based)
  const regionMap = new Map<string, { count: number; kinds: Map<string, number> }>();
  for (const event of recentEvents) {
    const gridLat = Math.floor(event.latitude / 10) * 10;
    const gridLng = Math.floor(event.longitude / 10) * 10;
    const key = `${gridLat},${gridLng}`;
    const entry = regionMap.get(key) || { count: 0, kinds: new Map() };
    entry.count++;
    entry.kinds.set(event.kind, (entry.kinds.get(event.kind) || 0) + 1);
    regionMap.set(key, entry);
  }

  const regionalBreakdown = Array.from(regionMap.entries())
    .sort(([, a], [, b]) => b.count - a.count)
    .slice(0, 10)
    .map(([coords, data]) => {
      const topKind = Array.from(data.kinds.entries()).sort(([, a], [, b]) => b - a)[0]?.[0] || '—';
      const [lat, lng] = coords.split(',').map(Number);
      const regionName = getRegionName(lat, lng);
      return { region: regionName, count: data.count, topKind };
    });

  const briefing: MorningBriefing = {
    date: dateStr,
    generatedAt: now.getTime(),
    summary: {
      totalEvents: recentEvents.length,
      criticalCount: severityCounts.critical || 0,
      highCount: severityCounts.high || 0,
      warningCount: severityCounts.warning || 0,
      infoCount: severityCounts.info || 0,
      topKinds,
    },
    criticalEvents,
    regionalBreakdown,
  };

  if (typeof window !== 'undefined') {
    localStorage.setItem(BRIEFING_KEY, JSON.stringify(briefing));
  }

  return briefing;
}

function getRegionName(lat: number, lng: number): string {
  // Simple region naming
  if (lat >= 60) return 'Arctic';
  if (lat >= 35 && lat < 60 && lng >= -10 && lng < 40) return 'Europe';
  if (lat >= 25 && lat < 50 && lng >= -130 && lng < -60) return 'North America';
  if (lat >= -55 && lat < -20 && lng >= -75 && lng < -35) return 'South America';
  if (lat >= -35 && lat < 35 && lng >= 30 && lng < 120) return 'Asia';
  if (lat >= -35 && lat < 15 && lng >= -20 && lng < 55) return 'Africa';
  if (lat >= -50 && lat < -10 && lng >= 110 && lng < 160) return 'Oceania';
  if (lat < -60) return 'Antarctic';
  return `${lat >= 0 ? 'N' : 'S'}${Math.abs(lat)}° ${lng >= 0 ? 'E' : 'W'}${Math.abs(lng)}°`;
}

// Client-side scheduler - call on app init
let briefingTimer: ReturnType<typeof setTimeout> | null = null;

export function scheduleMorningBriefing(getEvents: () => WorldPulseEvent[]): () => void {
  if (typeof window === 'undefined') return () => {};

  const now = new Date();
  const target = new Date(now);
  target.setHours(BRIEFING_HOUR, 0, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 1);

  const msUntilBriefing = target.getTime() - now.getTime();

  briefingTimer = setTimeout(() => {
    generateMorningBriefing(getEvents());
    // Schedule next day
    briefingTimer = setInterval(() => {
      generateMorningBriefing(getEvents());
    }, 24 * 60 * 60 * 1000);
  }, msUntilBriefing);

  return () => {
    if (briefingTimer) clearTimeout(briefingTimer);
    briefingTimer = null;
  };
}