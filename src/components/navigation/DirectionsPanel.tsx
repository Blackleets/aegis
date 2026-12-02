'use client';

import { useEffect, useRef } from 'react';
import MaplibreDirections from 'maplibre-gl-directions';
import 'maplibre-gl-directions/dist/maplibre-gl-directions.css';
import { useMap } from 'react-map-gl/maplibre';
import { useNavigationStore } from '@/stores/navigation';

export function DirectionsPanel() {
  const map = useMap();
  const directionsRef = useRef<any>(null);
  const { route, setRoute, clearRoute, profile } = useNavigationStore();

  useEffect(() => {
    if (!map || directionsRef.current) return;

    const directions = new MaplibreDirections({
      unit: 'metric',
      profile: profile === 'driving' ? 'mapbox/driving' : 
               profile === 'walking' ? 'mapbox/walking' : 'mapbox/cycling',
      apiKey: '', // Valhalla no necesita API key
      apiEndpoint: '/api/traffic/route', // Nuestro proxy Valhalla
      flyTo: true,
      language: 'es',
      congestion: true,
      alternatives: true,
      voiceInstructions: true,
      bannerInstructions: true,
      turnLanes: true, // ¡Lane guidance!
    });

    directions.addTo(map);
    directionsRef.current = directions;

    directions.on('route', (e: any) => {
      setRoute(e.route);
    });

    directions.on('clear', () => {
      clearRoute();
    });

    return () => {
      directions.remove();
      directionsRef.current = null;
    };
  }, [map, profile]);

  useEffect(() => {
    if (directionsRef.current && route) {
      directionsRef.current.setRoute(route);
    }
  }, [route]);

  return null; // UI rendered by maplibre-gl-directions
}