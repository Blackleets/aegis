import { HeatmapLayer, ScatterplotLayer, BitmapLayer } from '@deck.gl/layers';
import { WorldPulseEvent } from '@/lib/world-pulse';

interface NASALayersProps {
  firmsData: WorldPulseEvent[];
  eonetEvents: WorldPulseEvent[];
  gibsLayerUrl?: string;
}

export function NASALayers({ firmsData, eonetEvents, gibsLayerUrl }: NASALayersProps) {
  const layers = [];

  // FIRMS Heatmap (fire intensity)
  if (firmsData.length > 0) {
    layers.push(new HeatmapLayer({
      id: 'firms-heatmap',
      data: firmsData.filter(d => d.kind === 'wildfire'),
      getPosition: d => [d.longitude, d.latitude],
      getWeight: d => Math.min(d.properties?.frp / 1000 ?? 1, 10),
      radiusPixels: 30,
      intensity: 1.5,
      threshold: 0.05,
      colorRange: [
        [0, 0, 0, 0],
        [255, 100, 0, 180],
        [255, 200, 0, 220],
        [255, 255, 100, 255],
      ],
      pickable: true,
    }));
  }

  // EONET Events Scatterplot (earthquakes, storms, volcanoes, floods)
  if (eonetEvents.length > 0) {
    layers.push(new ScatterplotLayer({
      id: 'eonet-events',
      data: eonetEvents,
      getPosition: d => [d.longitude, d.latitude],
      getRadius: d => {
        const severity = d.properties?.severity || 1;
        return Math.max(10000, severity * 50000); // min 10km
      },
      getFillColor: d => {
        switch (d.kind) {
          case 'earthquake': return [255, 50, 50, 200];
          case 'storm': return [50, 150, 255, 200];
          case 'volcano': return [255, 150, 0, 200];
          case 'flood': return [0, 200, 255, 200];
          default: return [200, 200, 200, 200];
        }
      },
      getLineColor: [255, 255, 255, 255],
      lineWidthMinPixels: 2,
      pickable: true,
      autoHighlight: true,
    }));
  }

  // GIBS Raster Layer (si URL proporcionada)
  if (gibsLayerUrl) {
    layers.push(new BitmapLayer({
      id: 'gibs-raster',
      image: gibsLayerUrl,
      bounds: [-180, -85, 180, 85],
      desaturate: 0.2,
      transparentColor: [0, 0, 0, 0],
    }));
  }

  return layers;
}