'use client';

import { useEffect, useRef } from 'react';
import MaplibreDirections, { DirectionsEvent } from 'maplibre-gl-directions';
import 'maplibre-gl-directions/dist/maplibre-gl-directions.css';
import { useMap } from 'react-map-gl/maplibre';
import { useNavigationStore } from '@/stores/navigation';

export function DirectionsPanel() {
  const map = useMap();
  const directionsRef = useRef<ReturnType<typeof MaplibreDirections> | null>(null);
  const { route, setRoute, clearRoute, profile } = useNavigationStore();

  useEffect(() => {
    if (!map || directionsRef.current) return;

    const directions = new MaplibreDirections({
      unit: 'metric',
      profile: profile === 'driving' ? 'mapbox/driving' : 
               profile === 'walking' ? 'mapbox/walking' : 'mapbox/cycling',
      apiKey: '',
      apiEndpoint: '/api/traffic/route',
      flyTo: true,
      language: 'es',
      congestion: true,
      alternatives: true,
      voiceInstructions: true,
      bannerInstructions: true,
      turnLanes: true,
    });

    directions.addTo(map);
    directionsRef.current = directions;

    directions.on('route', (e: DirectionsEvent) => {
      setRoute(e.route);
    });

    directions.on('clear', () => {
      clearRoute();
    });

    return () => {
      directions.remove();
      directionsRef.current = null;
    };
  }, [map, profile, setRoute, clearRoute]);

  useEffect(() => {
    if (directionsRef.current && route) {
      directionsRef.current.setRoute(route);
    }
  }, [route, setRoute]);

  return null;
}