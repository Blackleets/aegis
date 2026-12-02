import { TripsLayer, ScatterplotLayer, IconLayer } from '@deck.gl/layers';
import { AISVessel } from '@/lib/ais';

interface MaritimeLayersProps {
  vessels: AISVessel[];
  showTracks: boolean;
  trackHours: number;
}

export function MaritimeLayers({ vessels, showTracks, trackHours }: MaritimeLayersProps) {
  const layers = [];

  // Vessel tracks (TripsLayer)
  if (showTracks && vessels.some(v => v.track && v.track.length > 1)) {
    layers.push(new TripsLayer({
      id: 'ais-tracks',
      data: vessels.filter(v => v.track && v.track.length > 1),
      getPath: v => v.track!.slice(-trackHours * 60), // last N hours
      getTimestamps: v => v.track!.map(p => p.timestamp),
      getColor: v => vesselTypeColor(v.type),
      widthMinPixels: 2,
      trailLength: 600,
      currentTime: Date.now(),
      pickable: true,
    }));
  }

  // Current positions (Scatterplot + Icon)
  layers.push(new ScatterplotLayer({
    id: 'ais-vessels',
    data: vessels,
    getPosition: v => [v.lon, v.lat],
    getRadius: 500,
    getFillColor: v => vesselTypeColor(v.type),
    getLineColor: [255, 255, 255, 255],
    lineWidthMinPixels: 1,
    pickable: true,
  }));

  // Heading arrows (IconLayer)
  layers.push(new IconLayer({
    id: 'ais-headings',
    data: vessels,
    getPosition: v => [v.lon, v.lat],
    getIcon: v => ({
      url: `data:image/svg+xml,${encodeURIComponent(vesselArrowSVG(v.heading, v.type))}`,
      width: 24,
      height: 24,
      anchorX: 12,
      anchorY: 12,
    }),
    getAngle: v => v.heading,
    sizeScale: 1,
    pickable: false,
  }));

  return layers;
}

function vesselTypeColor(type: number): [number, number, number, number] {
  // AIS vessel type colors
  if (type >= 30 && type <= 39) return [0, 100, 255, 220]; // Fishing
  if (type >= 60 && type <= 69) return [255, 150, 0, 220]; // Passenger
  if (type >= 70 && type <= 79) return [255, 50, 50, 220]; // Cargo
  if (type >= 80 && type <= 89) return [150, 0, 255, 220]; // Tanker
  return [100, 200, 100, 220]; // Other
}

function vesselArrowSVG(heading: number, type: number): string {
  const color = vesselTypeColor(type).slice(0,3).join(',');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2 L22 12 L12 22 L12 14 L2 12 L12 2 Z" fill="rgb(${color})" transform="rotate(${heading} 12 12)"/></svg>`;
}