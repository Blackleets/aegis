'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

export type LocalWeather = {
  source: 'Open-Meteo';
  place: string;
  timezone: string;
  observedAt: string;
  temperatureC: number;
  apparentTemperatureC?: number;
  windKmh?: number;
  weatherCode: number;
  isDay: boolean;
  condition: string;
  icon: 'sun' | 'moon' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm';
  nextRainMinutes: number | null;
  sunrise: string | null;
  sunset: string | null;
};

const LOCAL_WEATHER_POLL_MS = 5 * 60 * 1000;

async function fetchLocalWeather(lat: number, lng: number): Promise<LocalWeather> {
  const response = await fetch(`/api/local-weather?lat=${lat}&lng=${lng}`, {
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error('weather unavailable');
  }
  return response.json() as Promise<LocalWeather>;
}

export type LocalWeatherStatus = 'idle' | 'loading' | 'live' | 'unavailable';

export function useLocalWeather(location: { lat: number; lng: number } | null): {
  weather: LocalWeather | null;
  status: LocalWeatherStatus;
} {
  const gridKey = useMemo(() => {
    if (!location) return null;
    return `${Math.round(location.lat * 100) / 100},${Math.round(location.lng * 100) / 100}`;
  }, [location]);

  const gridLocation = useMemo(() => {
    if (!gridKey) return null;
    const [lat, lng] = gridKey.split(',').map(Number);
    return { lat, lng };
  }, [gridKey]);

  const loc = gridLocation; // non-null when enabled
  const { data: weather, status: queryStatus } = useQuery({
    queryKey: ['local-weather', gridKey],
    queryFn: () => {
      const currentLoc = loc as { lat: number; lng: number };
      return fetchLocalWeather(currentLoc.lat, currentLoc.lng);
    },
    enabled: !!gridLocation,
    staleTime: LOCAL_WEATHER_POLL_MS,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchInterval: LOCAL_WEATHER_POLL_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const status: LocalWeatherStatus = gridLocation
    ? queryStatus === 'pending'
      ? 'loading'
      : queryStatus === 'success'
      ? 'live'
      : 'unavailable'
    : 'idle';

  return {
    weather: gridLocation ? weather ?? null : null,
    status,
  };
}
