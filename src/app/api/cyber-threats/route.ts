import { NextResponse } from 'next/server';
import { withObservability, logWarn } from '@/lib/observability';

// Cyber threat intelligence from public feeds
// Inspired by WorldMonitor's infrastructure tracking

interface CisaKevEntry {
  cveID: string;
  vulnerabilityName: string;
  vendorProject: string;
  product: string;
  dateAdded: string;
  dueDate: string;
}

interface CisaKevResponse {
  vulnerabilities?: CisaKevEntry[];
}

interface CyberThreatItem {
  id: string;
  name: string;
  vendor: string;
  product: string;
  severity: string;
  date: string;
  due: string;
  source: string;
}

interface CyberThreatResults {
  threats: CyberThreatItem[];
  stats: Record<string, number | string> & {
    active_cves?: number;
    threat_level?: string;
    cisa_total?: number;
    shadowserver?: string;
  };
  timestamp: string;
}

async function cyberThreatsHandler() {
  try {
    const results: CyberThreatResults = { threats: [], stats: {}, timestamp: new Date().toISOString() };

    // 1. CISA Known Exploited Vulnerabilities (authoritative US govt source)
    try {
      const res = await fetch('https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json', {
        
      });
      if (res.ok) {
        const data: CisaKevResponse = await res.json();
        const recent = (data.vulnerabilities || [])
          .filter((v) => {
            const added = new Date(v.dateAdded);
            const daysAgo = (Date.now() - added.getTime()) / (1000 * 60 * 60 * 24);
            return daysAgo <= 30;
          })
          .slice(0, 10)
          .map((v) => ({
            id: v.cveID,
            name: v.vulnerabilityName,
            vendor: v.vendorProject,
            product: v.product,
            severity: 'CRITICAL',
            date: v.dateAdded,
            due: v.dueDate,
            source: 'CISA KEV',
          }));
        results.threats.push(...recent);
        results.stats.cisa_total = data.vulnerabilities?.length || 0;
      }
    } catch (e) { logWarn('Suppressed error (CISA KEV)', { error: e instanceof Error ? e.message : String(e) }); }

    // 2. Shadowserver honeypot stats (global attack surface)
    try {
      const res = await fetch('https://dashboard.shadowserver.org/statistics/combined/map/', {
        
        headers: { 'Accept': 'application/json' },
      });
      if (res.ok) {
        results.stats.shadowserver = 'active';
      }
    } catch {
      results.stats.shadowserver = 'unavailable';
    }

    // 3. Aggregate stats
    results.stats.active_cves = results.threats.length;
    results.stats.threat_level = results.threats.length >= 8 ? 'CRITICAL' : results.threats.length >= 4 ? 'HIGH' : 'ELEVATED';

    return NextResponse.json(results, {
      headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
    });
  } catch {
    return NextResponse.json(
      { threats: [], stats: {}, error: 'Failed' },
      { status: 500, headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } }
    );
  }
}

export const GET = withObservability(cyberThreatsHandler);
