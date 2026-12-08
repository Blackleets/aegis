import { getDistanceMeters, computeBearing as computeBearingGeo } from '@/lib/geo';

export type Coordinate = { lat: number; lng: number };
export type BoundingBox = [west: number, south: number, east: number, north: number];
export type FlyToLocation = Coordinate & { ts: number; zoom?: number; bbox?: BoundingBox | null; label?: string };
export type MapView = { zoom: number; latitude: number };

export interface RouteStep {
  index: number;
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
  name: string;
  mode: string;
  maneuver: {
    type: string;
    modifier: string | null;
    location: [number, number] | null;
    bearingAfter: number | null;
    bearingBefore: number | null;
    exit: number | null;
  };
  geometry: [number, number][];
}

export interface RouteOption {
  id: string;
  label: string;
  coordinates: [number, number][];
  bbox?: BoundingBox | null;
  distanceMeters: number;
  durationSeconds: number;
  steps: RouteStep[];
}

export interface RouteRiskSummary {
  score: number;
  level: 'low' | 'elevated' | 'high';
  nearbySignals: number;
  counts: {
    incidents: number;
    earthquakes: number;
    weather: number;
    fires: number;
    jamming: number;
  };
}

export interface RouteSnapshot {
  origin: Coordinate;
  destination: FlyToLocation;
  waypoints: FlyToLocation[];
  mode: 'driving' | 'walking' | 'cycling';
  activeRouteId: string;
  coordinates: [number, number][];
  bbox?: BoundingBox | null;
  distanceMeters: number;
  durationSeconds: number;
  steps: RouteStep[];
  alternatives: RouteOption[];
}

export function getYouTubeWatchUrl(url: string): string {
  if (url.includes('channel=')) return `https://www.youtube.com/channel/${url.split('channel=')[1]!.split('&')[0]}/live`;
  if (url.includes('/embed/')) return `https://www.youtube.com/watch?v=${url.split('/embed/')[1]!.split('?')[0]}`;
  return url;
}

export function formatRouteDistance(distanceMeters: number) {
  return distanceMeters >= 1000 ? `${(distanceMeters / 1000).toFixed(1)} km` : `${distanceMeters} m`;
}

export function formatRouteDuration(durationSeconds: number) {
  const totalMinutes = Math.max(1, Math.round(durationSeconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes} min`;
}

export function formatCoordinateLabel(coordinate: Coordinate) {
  return `${coordinate.lat.toFixed(3)}, ${coordinate.lng.toFixed(3)}`;
}

export function formatStepDistance(distanceMeters: number) {
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) return '—';
  if (distanceMeters >= 1000) {
    const km = distanceMeters / 1000;
    return `${km >= 10 ? Math.round(km) : km.toFixed(1)} km`;
  }
  // Glanceable like Organic Maps / Google: avoid noisy "1 m"
  if (distanceMeters < 12) return 'Ahora';
  if (distanceMeters < 50) return `${Math.round(distanceMeters / 5) * 5} m`;
  if (distanceMeters < 200) return `${Math.round(distanceMeters / 10) * 10} m`;
  return `${Math.round(distanceMeters / 25) * 25} m`;
}

export function localizeRouteInstruction(instruction: string) {
  if (!instruction) return 'Sigue la ruta';
  return instruction
    .replace(/^Head straight on /i, 'Sigue recto por ')
    .replace(/^Head right on /i, 'Sigue por la derecha en ')
    .replace(/^Head left on /i, 'Sigue por la izquierda en ')
    .replace(/^Continue straight on /i, 'Continúa recto por ')
    .replace(/^Continue /i, 'Continúa ')
    .replace(/^Keep /i, 'Mantente ')
    .replace(/^Turn left on /i, 'Gira a la izquierda por ')
    .replace(/^Turn right on /i, 'Gira a la derecha por ')
    .replace(/^Turn left /i, 'Gira a la izquierda ')
    .replace(/^Turn right /i, 'Gira a la derecha ')
    .replace(/^Slight left /i, 'Desvíate a la izquierda ')
    .replace(/^Slight right /i, 'Desvíate a la derecha ')
    .replace(/^Sharp left /i, 'Giro pronunciado a la izquierda ')
    .replace(/^Sharp right /i, 'Giro pronunciado a la derecha ')
    .replace(/^Take the ramp /i, 'Toma la rampa ')
    .replace(/^Merge /i, 'Incorpórate ')
    .replace(/^You have arrived at your destination/i, 'Has llegado a tu destino')
    .replace(/^Arrive at your destination/i, 'Has llegado a tu destino')
    .replace(/^Destination is on the left/i, 'Tu destino está a la izquierda')
    .replace(/^Destination is on the right/i, 'Tu destino está a la derecha')
    .replace(/ on the left/i, ' a la izquierda')
    .replace(/ on the right/i, ' a la derecha')
    .replace(/ onto /i, ' hacia ');
}

export function formatRouteModeLabel(mode: 'driving' | 'walking' | 'cycling') {
  if (mode === 'walking') return 'WALK';
  if (mode === 'cycling') return 'CYCLE';
  return 'DRIVE';
}

export function formatEtaLabel(durationSeconds: number) {
  const eta = new Date(Date.now() + durationSeconds * 1000);
  return eta.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatProgressLabel(completedDistance: number, totalDistance: number) {
  if (totalDistance <= 0) return '0%';
  const ratio = Math.max(0, Math.min(1, completedDistance / totalDistance));
  return `${Math.round(ratio * 100)}%`;
}

/**
 * @deprecated Use getDistanceMeters from @/lib/geo directly for new code.
 * Maintained for backward compatibility with existing tests and consumers.
 */
export function distanceMetersBetween(a: Coordinate, b: Coordinate): number {
  return getDistanceMeters(a.lat, a.lng, b.lat, b.lng);
}

/**
 * @deprecated Use computeBearing from @/lib/geo directly for new code.
 * Maintained for backward compatibility with existing tests and consumers.
 */
export function computeBearing(from: Coordinate, to: Coordinate): number {
  return computeBearingGeo(from.lat, from.lng, to.lat, to.lng);
}

function distanceToRouteStep(position: Coordinate, step: RouteStep) {
  const points = step.geometry.length > 0
    ? step.geometry.map(([lng, lat]) => ({ lat, lng }))
    : step.maneuver.location
      ? [{ lat: step.maneuver.location[1], lng: step.maneuver.location[0] }]
      : [];
  if (!points.length) return Number.POSITIVE_INFINITY;
  return Math.min(...points.map((point) => getDistanceMeters(position.lat, position.lng, point.lat, point.lng)));
}

export function getClosestStepIndex(position: Coordinate, steps: RouteStep[]) {
  let bestIndex = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  steps.forEach((step, index) => {
    const distance = distanceToRouteStep(position, step);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  });
  return bestIndex;
}

export function distanceToRoutePath(position: Coordinate, coordinates: [number, number][]) {
  if (!coordinates.length) return Number.POSITIVE_INFINITY;
  let bestDistance = Number.POSITIVE_INFINITY;
  const stride = coordinates.length > 180 ? 3 : 1;
  for (let index = 0; index < coordinates.length; index += stride) {
    const coord = coordinates[index]!;
    const [lng, lat] = coord;
    const distance = getDistanceMeters(position.lat, position.lng, lat, lng);
    if (distance < bestDistance) bestDistance = distance;
  }
  return bestDistance;
}

function getItemCoordinate(item: unknown): Coordinate | null {
  if (!item || typeof item !== 'object') return null;
  const candidate = item as { lat?: unknown; lng?: unknown; coords?: unknown };
  if (typeof candidate.lat === 'number' && typeof candidate.lng === 'number') {
    return { lat: candidate.lat, lng: candidate.lng };
  }
  if (Array.isArray(candidate.coords) && candidate.coords.length >= 2 && typeof candidate.coords[0] === 'number' && typeof candidate.coords[1] === 'number') {
    return { lng: candidate.coords[0], lat: candidate.coords[1] };
  }
  return null;
}

export function countSignalsNearRoute(items: unknown[] | undefined, routeCoordinates: [number, number][], thresholdMeters: number) {
  if (!Array.isArray(items) || !items.length || routeCoordinates.length < 2) return 0;
  return items.reduce((count: number, item) => {
    const coordinate = getItemCoordinate(item);
    if (!coordinate) return count;
    return distanceToRoutePath(coordinate, routeCoordinates) <= thresholdMeters ? count + 1 : count;
  }, 0);
}
