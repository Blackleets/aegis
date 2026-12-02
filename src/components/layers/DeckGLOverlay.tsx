'use client';

import { useEffect, useRef } from 'react';
import { DeckGL } from '@deck.gl/react';
import { Map } from 'maplibre-gl';
import { useMap } from 'react-map-gl/maplibre';

interface DeckGLOverlayProps {
  layers: any[];
  onHover?: (info: any) => void;
  onClick?: (info: any) => void;
}

export function DeckGLOverlay({ layers, onHover, onClick }: DeckGLOverlayProps) {
  const map = useMap();
  const deckRef = useRef<any>(null);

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
      onViewStateChange: ({ viewState }) => {
        // Sync MapLibre viewport if needed
      },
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

    deckRef.current = deck;

    return () => {
      deck.finalize();
      deck.canvas.remove();
    };
  }, [map, layers]);

  return null;
}