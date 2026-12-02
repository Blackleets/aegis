import { ScatterplotLayer, IconLayer, TripsLayer } from '@deck.gl/layers';

interface AviationLayersProps {
  aircraft: Array<{
    icao24: string;
    callsign: string;
    lon: number;
    lat: number;
    altitude: number;
    velocity: number;
    heading: number;
    vertical_rate: number;
    origin_country: string;
    track?: Array<{ coordinates: [number, number]; timestamp: number }>;
  }>;
  showTracks: boolean;
}

export function AviationLayers({ aircraft, showTracks }: AviationLayersProps) {
  const layers = [];

  // Flight tracks (TripsLayer)
  if (showTracks && aircraft.some(a => a.track && a.track.length > 1)) {
    layers.push(new TripsLayer({
      id: 'flight-tracks',
      data: aircraft.filter(a => a.track && a.track.length > 1),
      getPath: a => a.track!.map(p => p.coordinates),
      getTimestamps: a => a.track!.map(p => p.timestamp),
      getColor: [0, 100, 255, 200],
      widthMinPixels: 2,
      trailLength: 300,
      currentTime: Date.now(),
      pickable: true,
    }));
  }

  // Current positions with altitude-based color
  layers.push(new ScatterplotLayer({
    id: 'aircraft-positions',
    data: aircraft,
    getPosition: a => [a.lon, a.lat],
    getRadius: a => Math.max(1000, a.altitude * 0.1),
    getFillColor: a => altitudeColor(a.altitude),
    getLineColor: [255, 255, 255, 255],
    lineWidthMinPixels: 1,
    pickable: true,
  }));

  // Aircraft icons with heading
  layers.push(new IconLayer({
    id: 'aircraft-icons',
    data: aircraft,
    getPosition: a => [a.lon, a.lat],
    getIcon: a => ({
      url: `data:image/svg+xml,${encodeURIComponent(aircraftIconSVG(a.heading))}`,
      width: 20,
      height: 20,
      anchorX: 10,
      anchorY: 10,
    }),
    getAngle: a => a.heading,
    getSize: 1,
    pickable: true,
  }));

  return layers;
}

function altitudeColor(altitude: number): [number, number, number, number] {
  if (altitude > 12000) return [255, 0, 0, 220];      // > FL400 - Red
  if (altitude > 9000) return [255, 150, 0, 220];     // FL300-FL400 - Orange
  if (altitude > 6000) return [255, 255, 0, 220];     // FL200-FL300 - Yellow
  if (altitude > 3000) return [0, 200, 255, 220];     // FL100-FL200 - Cyan
  return [0, 255, 100, 220];                            // < FL100 - Green
}

function aircraftIconSVG(heading: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2 L22 12 L12 22 L12 14 L2 12 L12 2 Z" fill="white" transform="rotate(${heading} 12 12)"/></svg>`;
}