import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

type RouteMode = 'driving' | 'walking' | 'cycling';
type Coordinate = [lng: number, lat: number];
type BoundingBox = [west: number, south: number, east: number, north: number];

type RoutingProvider = 'osrm' | 'valhalla' | 'graphhopper' | 'ors';

const PROVIDER_CONFIGS: Record<RoutingProvider, {
  baseUrl: string;
  requiresKey: boolean;
  keyEnvVar?: string;
  keyHeader?: string;
  profileMap: Record<RouteMode, string>;
  supportsAlternatives: boolean;
  supportsWaypoints: boolean;
}> = {
  osrm: {
    baseUrl: 'https://router.project-osrm.org',
    requiresKey: false,
    profileMap: { driving: 'driving', walking: 'foot', cycling: 'bike' },
    supportsAlternatives: true,
    supportsWaypoints: true,
  },
  valhalla: {
    baseUrl: 'https://valhalla1.openstreetmap.de',
    requiresKey: false,
    profileMap: { driving: 'auto', walking: 'pedestrian', cycling: 'bicycle' },
    supportsAlternatives: true,
    supportsWaypoints: true,
  },
  graphhopper: {
    baseUrl: 'https://graphhopper.com/api/1',
    requiresKey: true,
    keyEnvVar: 'GRAPHHOPPER_API_KEY',
    keyHeader: 'Authorization',
    profileMap: { driving: 'car', walking: 'foot', cycling: 'bike' },
    supportsAlternatives: true,
    supportsWaypoints: true,
  },
  ors: {
    baseUrl: 'https://api.openrouteservice.org',
    requiresKey: true,
    keyEnvVar: 'ORS_API_KEY',
    keyHeader: 'Authorization',
    profileMap: { driving: 'driving-car', walking: 'foot-walking', cycling: 'cycling-regular' },
    supportsAlternatives: true,
    supportsWaypoints: true,
  },
};

function parseCoordinate(value: string | null, min: number, max: number): number | null {
  if (!value) return null;
  const parsed = Number(value);
  if (Number.isNaN(parsed) || parsed < min || parsed > max) return null;
  return parsed;
}

function parseViaCoordinate(value: string): Coordinate | null {
  const match = value.trim().match(/^([+-]?\d+\.?\d*)\s*,\s*([+-]?\d+\.?\d*)$/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lng, lat];
}

function computeBoundingBox(coords: Coordinate[]): BoundingBox | null {
  if (!coords.length) return null;
  const lngs = coords.map(([lng]) => lng);
  const lats = coords.map(([, lat]) => lat);
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
}

function normalizeMode(value: string | null): RouteMode {
  if (value === 'walking' || value === 'cycling') return value;
  return 'driving';
}

export async function GET(request: NextRequest) {
  const provider = (request.nextUrl.searchParams.get('provider') as RoutingProvider) || 'osrm';
  const fromLat = parseCoordinate(request.nextUrl.searchParams.get('fromLat'), -90, 90);
  const fromLng = parseCoordinate(request.nextUrl.searchParams.get('fromLng'), -180, 180);
  const toLat = parseCoordinate(request.nextUrl.searchParams.get('toLat'), -90, 90);
  const toLng = parseCoordinate(request.nextUrl.searchParams.get('toLng'), -180, 180);
  const mode = normalizeMode(request.nextUrl.searchParams.get('mode'));
  const alternatives = request.nextUrl.searchParams.get('alternatives') === 'true';
  const viaParams = request.nextUrl.searchParams.getAll('via');

  if (fromLat === null || fromLng === null || toLat === null || toLng === null) {
    return NextResponse.json({ error: 'Invalid route coordinates' }, { status: 400 });
  }

  const config = PROVIDER_CONFIGS[provider];
  if (!config) {
    return NextResponse.json({ error: `Unknown provider: ${provider}` }, { status: 400 });
  }

  if (config.requiresKey && config.keyEnvVar) {
    const apiKey = process.env[config.keyEnvVar];
    if (!apiKey) {
      return NextResponse.json({ error: `Provider ${provider} requires API key (${config.keyEnvVar})` }, { status: 500 });
    }
  }

  const viaCoordinates = viaParams.map(parseViaCoordinate);
  if (viaCoordinates.some((coord) => coord === null)) {
    return NextResponse.json({ error: 'Invalid waypoint coordinates' }, { status: 400 });
  }

  const waypointCoordinates = viaCoordinates.filter((coord): coord is Coordinate => coord !== null);
  const profile = config.profileMap[mode];
  const coordinatePairs = [
    `${fromLng},${fromLat}`,
    ...waypointCoordinates.map(([lng, lat]) => `${lng},${lat}`),
    `${toLng},${toLat}`,
  ];

  let url: string;
  let headers: Record<string, string> = {
    'User-Agent': 'AEGIS Routing/1.0 (Blackleets)',
  };

  if (provider === 'osrm') {
    url = `${config.baseUrl}/route/v1/${profile}/${coordinatePairs.join(';')}`;
    const searchParams = new URLSearchParams();
    searchParams.set('overview', 'full');
    searchParams.set('geometries', 'geojson');
    searchParams.set('steps', 'true');
    if (alternatives) searchParams.set('alternatives', '3');
    url += `?${searchParams.toString()}`;
  } else if (provider === 'valhalla') {
    // Valhalla uses POST with JSON body
    url = `${config.baseUrl}/route`;
    headers['Content-Type'] = 'application/json';
  } else if (provider === 'graphhopper') {
    url = `${config.baseUrl}/route`;
    const searchParams = new URLSearchParams();
    searchParams.set('profile', profile);
    searchParams.set('point', coordinatePairs.join('&point='));
    searchParams.set('points_encoded', 'false');
    searchParams.set('instructions', 'true');
    searchParams.set('calc_points', 'true');
    searchParams.set('details', 'road_class');
    if (alternatives) {
      searchParams.set('alternative_route.max_paths', '3');
      searchParams.set('alternative_route.max_weight_factor', '1.5');
      searchParams.set('alternative_route.max_share_factor', '0.8');
    }
    if (config.requiresKey) {
      const apiKey = process.env.GRAPHHOPPER_API_KEY;
      if (apiKey) searchParams.set('key', apiKey);
    }
    url += `?${searchParams.toString()}`;
  } else if (provider === 'ors') {
    url = `${config.baseUrl}/v2/directions/${profile}/geojson`;
    headers['Content-Type'] = 'application/json';
    if (config.requiresKey) {
      const apiKey = process.env.ORS_API_KEY;
      if (apiKey) headers['Authorization'] = apiKey;
    }
  } else {
    return NextResponse.json({ error: `Unsupported provider: ${provider}` }, { status: 400 });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    let response: Response;
    let payload: unknown;

    if (provider === 'valhalla') {
      // Valhalla requires POST with JSON body
      const requestBody = {
        locations: coordinatePairs.map((pair) => {
          const [lng, lat] = pair.split(',').map(Number);
          return { lat, lon: lng };
        }),
        costing: profile,
        directions_options: { units: 'kilometers' },
        directions_type: 'maneuvers',
      };
      if (alternatives) {
        requestBody['alternates'] = 3;
      }
      response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });
    } else if (provider === 'ors') {
      const requestBody = {
        coordinates: coordinatePairs.map((pair) => pair.split(',').map(Number).reverse() as [number, number]),
        format: 'geojson',
        instructions: true,
        preference: 'fastest',
        units: 'km',
      };
      if (alternatives) {
        requestBody['alternatives'] = { max_paths: 3 };
      }
      response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });
    } else {
      response = await fetch(url, {
        headers,
        signal: controller.signal,
      });
    }

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Routing provider ${provider} error:`, response.status, errorText);
      return NextResponse.json({ error: `Routing upstream unavailable: ${response.status}` }, { status: 502 });
    }

    payload = await response.json();

    // Normalize response based on provider
    let normalizedRoutes: Array<{
      id: string;
      label: string;
      distanceMeters: number;
      durationSeconds: number;
      coordinates: Coordinate[];
      bbox: BoundingBox | null;
      steps: Array<{
        index: number;
        instruction: string;
        distanceMeters: number;
        durationSeconds: number;
        name: string;
        mode: string;
        maneuver: {
          type: string;
          modifier: string | null;
          location: Coordinate | null;
          bearingAfter: number | null;
          bearingBefore: number | null;
          exit: number | null;
        };
        geometry: Coordinate[];
      }>;
    }> = [];

    if (provider === 'osrm') {
      const osrmPayload = payload as {
        code?: string;
        routes?: Array<{
          distance?: number;
          duration?: number;
          geometry?: { coordinates?: Coordinate[] };
          legs?: Array<{ steps?: Array<{
            distance?: number;
            duration?: number;
            name?: string;
            ref?: string;
            destinations?: string;
            mode?: string;
            geometry?: { coordinates?: Coordinate[] };
            maneuver?: {
              type?: string;
              modifier?: string;
              location?: Coordinate;
              instruction?: string;
              bearing_after?: number;
              bearing_before?: number;
              exit?: number;
            };
          }> }>;
        }>;
      };

      if (osrmPayload.code !== 'Ok' || !osrmPayload.routes?.length) {
        return NextResponse.json({ error: 'No route found' }, { status: 404 });
      }

      normalizedRoutes = osrmPayload.routes.map((route, index) => {
        const coordinates = route.geometry?.coordinates ?? [];
        const flatSteps = (route.legs || []).flatMap((leg) => leg.steps || []);
        const steps = flatSteps.map((step, stepIndex) => ({
          index: stepIndex,
          instruction: step.maneuver?.instruction || 
            (step.maneuver?.modifier ? `${step.maneuver.modifier.replace(/_/g, ' ')} on ${step.name || step.ref || step.destinations || 'the route'}` : `Continue on ${step.name || step.ref || step.destinations || 'the route'}`),
          distanceMeters: Math.round(step.distance ?? 0),
          durationSeconds: Math.round(step.duration ?? 0),
          name: step.name || step.ref || step.destinations || '',
          mode: step.mode || mode,
          maneuver: {
            type: step.maneuver?.type || 'continue',
            modifier: step.maneuver?.modifier || null,
            location: step.maneuver?.location || null,
            bearingAfter: typeof step.maneuver?.bearing_after === 'number' ? step.maneuver.bearing_after : null,
            bearingBefore: typeof step.maneuver?.bearing_before === 'number' ? step.maneuver.bearing_before : null,
            exit: typeof step.maneuver?.exit === 'number' ? step.maneuver.exit : null,
          },
          geometry: step.geometry?.coordinates || [],
        }));

        return {
          id: index === 0 ? 'route-primary' : `route-alt-${index}`,
          label: index === 0 ? 'FASTEST' : `ALT ${index}`,
          distanceMeters: Math.round(route.distance ?? 0),
          durationSeconds: Math.round(route.duration ?? 0),
          coordinates,
          bbox: computeBoundingBox(coordinates),
          steps,
        };
      });
    } else if (provider === 'valhalla') {
      const valhallaPayload = payload as {
        trip?: {
          legs?: Array<{
            summary?: { length?: number; time?: number };
            shape?: string;
            maneuvers?: Array<{
              type?: number;
              instruction?: string;
              length?: number;
              time?: number;
              street_names?: string[];
              begin_shape_index?: number;
              end_shape_index?: number;
            }>;
          }>;
        };
      };

      if (!valhallaPayload.trip?.legs?.length) {
        return NextResponse.json({ error: 'No route found' }, { status: 404 });
      }

      // Decode polyline (simplified - in production use @mapbox/polyline)
      const decodePolyline = (encoded: string): Coordinate[] => {
        const coords: Coordinate[] = [];
        let index = 0;
        let lat = 0;
        let lng = 0;
        while (index < encoded.length) {
          let shift = 0;
          let result = 0;
          let byte;
          do {
            byte = encoded.charCodeAt(index++) - 63;
            result |= (byte & 0x1f) << shift;
            shift += 5;
          } while (byte >= 0x20);
          const deltaLat = (result & 1) ? ~(result >> 1) : (result >> 1);
          lat += deltaLat;
          shift = 0;
          result = 0;
          do {
            byte = encoded.charCodeAt(index++) - 63;
            result |= (byte & 0x1f) << shift;
            shift += 5;
          } while (byte >= 0x20);
          const deltaLng = (result & 1) ? ~(result >> 1) : (result >> 1);
          lng += deltaLng;
          coords.push([lng / 1e6, lat / 1e6]);
        }
        return coords;
      };

      const leg = valhallaPayload.trip.legs[0];
      const coordinates = decodePolyline(leg.shape || '');
      const steps = (leg.maneuvers || []).map((maneuver, index) => ({
        index,
        instruction: maneuver.instruction || 'Continue',
        distanceMeters: Math.round((maneuver.length || 0) * 1000),
        durationSeconds: Math.round(maneuver.time || 0),
        name: maneuver.street_names?.[0] || '',
        mode,
        maneuver: {
          type: 'continue',
          modifier: null,
          location: maneuver.begin_shape_index !== undefined && maneuver.end_shape_index !== undefined
            ? coordinates[maneuver.begin_shape_index] || null
            : null,
          bearingAfter: null,
          bearingBefore: null,
          exit: null,
        },
        geometry: coordinates.slice(maneuver.begin_shape_index || 0, (maneuver.end_shape_index || coordinates.length - 1) + 1),
      }));

      normalizedRoutes = [{
        id: 'route-primary',
        label: 'FASTEST',
        distanceMeters: Math.round((leg.summary?.length || 0) * 1000),
        durationSeconds: Math.round(leg.summary?.time || 0),
        coordinates,
        bbox: computeBoundingBox(coordinates),
        steps,
      }];
    } else if (provider === 'graphhopper') {
      const ghPayload = payload as {
        paths?: Array<{
          distance?: number;
          time?: number;
          points?: { coordinates?: Coordinate[] };
          instructions?: Array<{
            distance?: number;
            time?: number;
            text?: string;
            street_name?: string;
            turn_angle?: number;
          }>;
        }>;
      };

      if (!ghPayload.paths?.length) {
        return NextResponse.json({ error: 'No route found' }, { status: 404 });
      }

      normalizedRoutes = ghPayload.paths.map((path, index) => {
        const coordinates = path.points?.coordinates || [];
        const steps = (path.instructions || []).map((instr, stepIndex) => ({
          index: stepIndex,
          instruction: instr.text || 'Continue',
          distanceMeters: Math.round(instr.distance || 0),
          durationSeconds: Math.round((instr.time || 0) / 1000),
          name: instr.street_name || '',
          mode,
          maneuver: {
            type: 'continue',
            modifier: null,
            location: null,
            bearingAfter: null,
            bearingBefore: null,
            exit: null,
          },
          geometry: coordinates,
        }));

        return {
          id: index === 0 ? 'route-primary' : `route-alt-${index}`,
          label: index === 0 ? 'FASTEST' : `ALT ${index}`,
          distanceMeters: Math.round(path.distance || 0),
          durationSeconds: Math.round((path.time || 0) / 1000),
          coordinates,
          bbox: computeBoundingBox(coordinates),
          steps,
        };
      });
    } else if (provider === 'ors') {
      const orsPayload = payload as {
        routes?: Array<{
          distance?: number;
          duration?: number;
          geometry?: { coordinates?: Coordinate[] };
          segments?: Array<{
            distance?: number;
            duration?: number;
            steps?: Array<{
              distance?: number;
              duration?: number;
              instruction?: string;
              name?: string;
            }>;
          }>;
        }>;
      };

      if (!orsPayload.routes?.length) {
        return NextResponse.json({ error: 'No route found' }, { status: 404 });
      }

      normalizedRoutes = orsPayload.routes.map((route, index) => {
        const coordinates = route.geometry?.coordinates || [];
        const flatSteps = (route.segments || []).flatMap((seg) => seg.steps || []);
        const steps = flatSteps.map((step, stepIndex) => ({
          index: stepIndex,
          instruction: step.instruction || 'Continue',
          distanceMeters: Math.round(step.distance || 0),
          durationSeconds: Math.round(step.duration || 0),
          name: step.name || '',
          mode,
          maneuver: {
            type: 'continue',
            modifier: null,
            location: null,
            bearingAfter: null,
            bearingBefore: null,
            exit: null,
          },
          geometry: coordinates,
        }));

        return {
          id: index === 0 ? 'route-primary' : `route-alt-${index}`,
          label: index === 0 ? 'FASTEST' : `ALT ${index}`,
          distanceMeters: Math.round(route.distance || 0),
          durationSeconds: Math.round(route.duration || 0),
          coordinates,
          bbox: computeBoundingBox(coordinates),
          steps,
        };
      });
    }

    const primaryRoute = normalizedRoutes[0];
    if (!primaryRoute || primaryRoute.coordinates.length < 2) {
      return NextResponse.json({ error: 'No route found' }, { status: 404 });
    }

    return NextResponse.json(
      {
        provider,
        mode,
        routeId: primaryRoute.id,
        label: primaryRoute.label,
        distanceMeters: primaryRoute.distanceMeters,
        durationSeconds: primaryRoute.durationSeconds,
        coordinates: primaryRoute.coordinates,
        bbox: primaryRoute.bbox,
        steps: primaryRoute.steps,
        alternatives: normalizedRoutes,
        origin: { lat: fromLat, lng: fromLng },
        destination: { lat: toLat, lng: toLng },
        waypoints: waypointCoordinates.map(([lng, lat]) => ({ lat, lng })),
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      return NextResponse.json({ error: 'Routing upstream timeout' }, { status: 504 });
    }
    console.error(`Routing error (${provider}):`, error);
    return NextResponse.json({ error: 'Failed to compute route' }, { status: 500 });
  }
}