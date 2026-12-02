// Adapter para convertir respuesta Valhalla a formato Directions API
export interface ValhallaRoute {
  trip: {
    legs: Array<{
      maneuvers: Array<{
        type: number;
        instruction: string;
        verbal_succinct_transition_instruction: string;
        verbal_pre_transition_instruction: string;
        verbal_post_transition_instruction: string;
        length: number;
        time: number;
        begin_shape_index: number;
        end_shape_index: number;
        lanes?: Array<{
          directions: number;
          active: number;
          valid: number;
        }>;
      }>;
      shape: string; // polyline6
      summary: { length: number; time: number; min_lat: number; min_lon: number; max_lat: number; max_lon: number };
    }>;
    units: 'kilometers' | 'miles';
  };
}

export interface DirectionsRoute {
  geometry: { type: 'LineString'; coordinates: number[][] };
  steps: Array<{
    instruction: string;
    verbal: string;
    distance: number;
    duration: number;
    maneuver: { type: string };
    lanes?: Array<{
      valid: number;
      active: number;
      directions: number;
    }>;
    geometry: number[][];
  }>;
  distance: number;
  duration: number;
}

export function valhallaToDirectionsRoute(valhalla: ValhallaRoute): DirectionsRoute {
  const coordinates = decodePolyline6(valhalla.trip.legs[0].shape);
  
  const steps = valhalla.trip.legs[0].maneuvers.map((m, i) => ({
    instruction: m.instruction,
    verbal: m.verbal_succinct_transition_instruction,
    distance: m.length,
    duration: m.time,
    maneuver: { type: maneuverTypeToString(m.type) },
    lanes: m.lanes?.map(l => ({
      valid: l.valid,
      active: l.active,
      directions: l.directions,
    })),
    geometry: coordinates.slice(m.begin_shape_index, m.end_shape_index + 1),
  }));

  return {
    geometry: { type: 'LineString', coordinates },
    steps,
    distance: valhalla.trip.legs[0].summary.length,
    duration: valhalla.trip.legs[0].summary.time,
  };
}

function decodePolyline6(encoded: string): [number, number][] {
  const coords: [number, number][] = [];
  let lat = 0, lon = 0, i = 0;
  while (i < encoded.length) {
    let shift = 0, result = 0, byte;
    do { byte = encoded.charCodeAt(i++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
    lat += (result & 1) ? ~(result >> 1) : (result >> 1);
    shift = 0; result = 0;
    do { byte = encoded.charCodeAt(i++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
    lon += (result & 1) ? ~(result >> 1) : (result >> 1);
    coords.push([lon / 1e6, lat / 1e6]);
  }
  return coords;
}

function maneuverTypeToString(type: number): string {
  const types = [
    'none', 'start', 'start_right', 'start_left', 'destination', 'destination_right', 'destination_left',
    'becomes', 'continue', 'slight_right', 'right', 'sharp_right', 'uturn_right', 'uturn_left',
    'sharp_left', 'left', 'slight_left', 'ramp_straight', 'ramp_right', 'ramp_left',
    'exit_right', 'exit_left', 'stay_straight', 'stay_right', 'stay_left', 'merge',
    'roundabout_enter', 'roundabout_exit', 'ferry_enter', 'ferry_exit',
    'transit', 'transit_transfer', 'transit_remain_on', 'transit_connection_start',
    'transit_connection_transfer', 'transit_connection_destination',
    'post_transit_connection_destination', 'merge_right', 'merge_left',
    'elevator_enter', 'steps_enter', 'escalator_enter', 'building_enter', 'building_exit'
  ];
  return types[type] ?? 'none';
}