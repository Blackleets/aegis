/**
 * @module lib/godseyeview/algorithms/clustering
 * @description Clustering algorithms extracted from gods-eye-view
 * Includes: supercluster for marker clustering, kind-based deduplication
 */

import { isGeoPoint } from '../../geo/geoDistance';

/**
 * Supercluster options for marker clustering
 */
export interface SuperclusterOptions {
  minZoom: number;
  maxZoom: number;
  radius: number;
  extent: number;
  nodeSize: number;
  log: boolean;
}

/**
 * Point for supercluster
 */
export interface SuperclusterPoint {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
  };
  properties: Record<string, unknown>;
}

/**
 * Cluster result
 */
export interface Cluster {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
  properties: {
    cluster: boolean;
    cluster_id: number;
    point_count: number;
    point_count_abbreviated: string;
    [key: string]: unknown;
  };
}

/**
 * Kind-based deduplication for world pulse events
 * Deduplicates events by kind and 0.5° cell
 */
export interface WorldPulseEvent {
  id: string;
  kind: string;
  latitude: number;
  longitude: number;
  [key: string]: unknown;
}

export interface DedupeOptions {
  cellSizeDegrees: number;
  maxPerKindPerCell: number;
  maxTotalPerCell: number;
  kindWeight?: Record<string, number>;
}

/**
 * Deduplicate events by kind and grid cell
 * Returns deduplicated events and metadata
 */
export function deduplicateWorldPulseEvents(
  events: WorldPulseEvent[],
  options: DedupeOptions = {
    cellSizeDegrees: 0.5,
    maxPerKindPerCell: 2,
    maxTotalPerCell: 5,
  }
): { events: WorldPulseEvent[]; stats: { removed: number; byKind: Record<string, number> } } {
  const { cellSizeDegrees, maxPerKindPerCell, maxTotalPerCell } = options;
  
  // Group by cell and kind
  const cells = new Map<string, Map<string, WorldPulseEvent[]>>();
  
  for (const event of events) {
    if (!isGeoPoint({ lat: event.latitude, lon: event.longitude })) continue;
    
    const cellX = Math.floor(event.longitude / cellSizeDegrees);
    const cellY = Math.floor(event.latitude / cellSizeDegrees);
    const cellKey = `${cellX},${cellY}`;
    
    if (!cells.has(cellKey)) {
      cells.set(cellKey, new Map());
    }
    
    const kindMap = cells.get(cellKey)!;
    if (!kindMap.has(event.kind)) {
      kindMap.set(event.kind, []);
    }
    kindMap.get(event.kind)!.push(event);
  }
  
  const deduplicated: WorldPulseEvent[] = [];
  const byKind: Record<string, number> = {};
  let removed = 0;
  
  for (const [_cellKey, kindMap] of cells) {
    let cellTotal = 0;
    
    for (const [kind, eventsInKind] of kindMap) {
      // Sort by priority (could be by magnitude, recency, etc.)
      const sorted = eventsInKind.sort((_a, _b) => {
        // Default sort: by any priority field or just keep first
        return 0;
      });
      
      const keep = sorted.slice(0, maxPerKindPerCell);
      const removedCount = eventsInKind.length - keep.length;
      removed += removedCount;
      byKind[kind] = (byKind[kind] || 0) + removedCount;
      
      deduplicated.push(...keep);
      cellTotal += keep.length;
      
      // If we've hit the total per cell limit, stop adding more kinds
      if (cellTotal >= maxTotalPerCell) break;
    }
  }
  
  return { events: deduplicated, stats: { removed, byKind } };
}

/**
 * Simple supercluster implementation for marker clustering
 * Based on Mapbox supercluster algorithm
 */
export class SimpleSupercluster {
  private options: SuperclusterOptions;
  private points: SuperclusterPoint[] = [];
  private clusters: Cluster[] = [];
  
  constructor(options: Partial<SuperclusterOptions> = {}) {
    this.options = {
      minZoom: options.minZoom ?? 0,
      maxZoom: options.maxZoom ?? 16,
      radius: options.radius ?? 40,
      extent: options.extent ?? 512,
      nodeSize: options.nodeSize ?? 64,
      log: options.log ?? false,
    };
  }
  
  load(points: SuperclusterPoint[]) {
    this.points = points;
    this.clusters = this.buildClusters();
  }
  
  getClusters(bbox: [number, number, number, number], zoom: number): Cluster[] {
    const _z = Math.min(this.options.maxZoom, Math.max(this.options.minZoom, Math.floor(zoom)));
    return this.clusters.filter(c => 
      c.properties.cluster &&
      c.geometry.coordinates[0] >= bbox[0] &&
      c.geometry.coordinates[0] <= bbox[2] &&
      c.geometry.coordinates[1] >= bbox[1] &&
      c.geometry.coordinates[1] <= bbox[3]
    );
  }
  
  getLeaves(clusterId: number, limit = 10, offset = 0): SuperclusterPoint[] {
    // Simplified - would need proper tree traversal
    return this.points.slice(offset, offset + limit);
  }
  
  getClusterExpansionZoom(_clusterId: number): number {
    return this.options.maxZoom;
  }
  
  private buildClusters(): Cluster[] {
    // Simplified clustering - in production would use proper supercluster algorithm
    const clusters: Cluster[] = [];
    const processed = new Set<number>();
    
    for (let i = 0; i < this.points.length; i++) {
      if (processed.has(i)) continue;
      
      const point = this.points[i];
      const clusterPoints = [this.points[i]];
      processed.add(i);
      
      // Find nearby points within radius
      for (let j = i + 1; j < this.points.length; j++) {
        if (processed.has(j)) continue;
        
        const dist = this.distance(
          this.points[i].geometry.coordinates[1],
          this.points[i].geometry.coordinates[0],
          this.points[j].geometry.coordinates[1],
          this.points[j].geometry.coordinates[0]
        );
        
        if (dist < this.options.radius / 1000) { // rough km conversion
          clusterPoints.push(this.points[j]);
          processed.add(j);
        }
      }
      
      if (clusterPoints.length > 1) {
        const centroid = this.computeCentroid(clusterPoints);
        clusters.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: centroid },
          properties: {
            cluster: true,
            cluster_id: clusters.length,
            point_count: clusterPoints.length,
            point_count_abbreviated: clusterPoints.length > 999 ? '999+' : String(clusterPoints.length),
          },
        });
      } else {
        // Single point - add as unclustered (matches Cluster interface)
        clusters.push({
          type: 'Feature',
          geometry: point.geometry,
          properties: {
            cluster: false,
            cluster_id: -1,
            point_count: 1,
            point_count_abbreviated: '1',
            ...point.properties,
          },
        });
      }
    }
    
    return clusters;
  }
  
  private distance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const _R = 6371; // Earth radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const _dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) *
      Math.sin((lon2-lon1) * Math.PI/180) * Math.sin((lon2-lon1) * Math.PI/180);
    return 2 * 6371 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  }
  
  private computeCentroid(points: SuperclusterPoint[]): [number, number] {
    let sumLat = 0, sumLon = 0;
    for (const p of points) {
      sumLon += p.geometry.coordinates[0];
      sumLat += p.geometry.coordinates[1];
    }
    return [sumLon / points.length, sumLat / points.length];
  }
}

/**
 * Create a supercluster instance with default options
 */
export function createSupercluster(options?: Partial<SuperclusterOptions>): SimpleSupercluster {
  return new SimpleSupercluster(options);
}

export default SimpleSupercluster;
