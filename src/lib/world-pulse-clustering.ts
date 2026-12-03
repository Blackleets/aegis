import Supercluster from 'supercluster';
import type { WorldPulseEvent } from '@/lib/world-pulse';

interface ClusteredEvent extends WorldPulseEvent {
  cluster?: boolean;
  cluster_id?: number;
  point_count?: number;
  expansion_zoom?: number;
}

const CLUSTER_RADIUS = 60; // pixels
const MAX_ZOOM = 16;
const MIN_ZOOM = 0;

export function clusterWorldPulseEvents(
  events: WorldPulseEvent[],
  zoom: number,
  bounds: { west: number; south: number; east: number; north: number }
): ClusteredEvent[] {
  if (events.length === 0) return [];

  // Convert events to GeoJSON points for supercluster
  const points = events.map((event, index) => ({
    type: 'Feature' as const,
    geometry: {
      type: 'Point' as const,
      coordinates: [event.longitude, event.latitude] as [number, number],
    },
    properties: {
      index,
      kind: event.kind,
      severity: event.severity,
      observedAt: event.observedAt,
    },
  }));

  const clusterer = new Supercluster({
    radius: CLUSTER_RADIUS,
    maxZoom: MAX_ZOOM,
    minZoom: MIN_ZOOM,
    extent: 512,
    nodeSize: 64,
    log: false,
  });

  clusterer.load(points);

  const tile = clusterer.getTile(
    Math.floor((bounds.west + 180) / 360 * Math.pow(2, zoom)),
    Math.floor((1 - Math.log(Math.tan((bounds.north * Math.PI) / 180) + 1 / Math.cos((bounds.north * Math.PI) / 180)) / Math.PI) / 2 * Math.pow(2, zoom)),
    zoom
  );

  if (!tile) return events;

  const clustered: ClusteredEvent[] = [];

  for (const feature of tile.features) {
    const props = feature.properties as {
      index?: number;
      cluster?: boolean;
      cluster_id?: number;
      point_count?: number;
      expansion_zoom?: number;
      kind?: string;
      severity?: string;
      observedAt?: number;
    };

    if (props.cluster) {
      // This is a cluster - create a synthetic event representing the cluster
      const clusterEvents = clusterer.getLeaves(props.cluster_id!, 50);
      const kinds = new Set(clusterEvents.map((c) => c.properties.kind));
      const maxSeverity = clusterEvents.reduce((max, c) => {
        const sev = c.properties.severity;
        const order = { critical: 4, high: 3, warning: 2, info: 1 };
        return Math.max(max, order[sev as keyof typeof order] || 0);
      }, 0);
      const severityOrder = { 4: 'critical', 3: 'high', 2: 'warning', 1: 'info' };

      clustered.push({
        id: `cluster-${props.cluster_id}`,
        kind: 'cluster',
        title: `${props.point_count} eventos`,
        detail: `Tipos: ${Array.from(kinds).join(', ')}`,
        severity: severityOrder[maxSeverity as keyof typeof severityOrder] || 'info',
        latitude: feature.geometry.coordinates[1],
        longitude: feature.geometry.coordinates[0],
        observedAt: Date.now(),
        source: 'World Pulse Cluster',
        cluster: true,
        cluster_id: props.cluster_id,
        point_count: props.point_count,
        expansion_zoom: props.expansion_zoom,
      });
    } else if (typeof props.index === 'number') {
      // Individual event
      const event = events[props.index];
      clustered.push({ ...event });
    }
  }

  return clustered;
}

// Kind-based deduplication within a radius (0.5 degree ~ 55km at equator)
const DEDUPE_RADIUS_DEG = 0.5;

export function deduplicateByKind(events: WorldPulseEvent[]): WorldPulseEvent[] {
  const seen = new Map<string, WorldPulseEvent>();

  for (const event of events) {
    const gridLat = Math.floor(event.latitude / DEDUPE_RADIUS_DEG) * DEDUPE_RADIUS_DEG;
    const gridLng = Math.floor(event.longitude / DEDUPE_RADIUS_DEG) * DEDUPE_RADIUS_DEG;
    const key = `${event.kind}:${gridLat}:${gridLng}`;

    const existing = seen.get(key);
    if (!existing) {
      seen.set(key, event);
    } else {
      // Keep the more severe/recent one
      const severityOrder = { critical: 4, high: 3, warning: 2, info: 1 };
      const existingSeverity = severityOrder[existing.severity] || 0;
      const newSeverity = severityOrder[event.severity] || 0;

      if (newSeverity > existingSeverity || (newSeverity === existingSeverity && event.observedAt > existing.observedAt)) {
        seen.set(key, event);
      }
    }
  }

  return Array.from(seen.values());
}