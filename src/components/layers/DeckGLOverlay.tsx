'use client';

import { useEffect, useRef } from 'react';
import { DeckGL } from '@deck.gl/react';
import { useMap } from 'react-map-gl/maplibre';
import type { Map } from 'maplibre-gl';

interface DeckGLLayer {
  id: string;
  type: string;
  [key: string]: unknown;
}

interface DeckGLOverlayProps {
  layers: DeckGLLayer[];
  onHover?: (info: { x: number; y: number; object?: unknown }) => void;
  onClick?: (info: { x: number; y: number; object?: unknown }) => void;
}

export function DeckGLOverlay({ layers, onHover, onClick }: DeckGLOverlayProps) {
  const map = useMap();
  const deckRef = useRef<ReturnType<typeof DeckGL> | null>(null);

  useEffect(() => {
    if (!map) return;

    const deck = new DeckGL({
      canvas: 'deck-canvas',
      width: '100%',
      height: '100%',
      initialViewState: {
        longitude: map.getCenter().lng,
        latitude: map.getCenter().lat,
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      },
      controller: false,
      layers,
      onHover,
      onClick,
    });

    // Inject canvas into MapLibre container
    const mapContainer = map.getCanvasContainer();
    const existing = mapContainer.querySelector('#deck-canvas');
    if (existing) existing.remove();
    mapContainer.appendChild(deck.canvas);
    deck.canvas.id = 'deck-canvas';
    deck.canvas.style.position = 'absolute';
    deck.canvas.style.top = '0';
    deck.canvas.style.left = '0';
    deck.canvas.style.pointerEvents = 'auto';

    return () => {
      deck.finalize();
      deck.canvas.remove();
    };
  }, [map, layers]);

  return null;
}