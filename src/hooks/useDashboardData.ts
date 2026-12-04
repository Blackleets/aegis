'use client';

import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ActiveLayers, DashboardData, SpaceWeather } from '../lib/dashboard-shell';

export type BackendStatus = 'connecting' | 'connected' | 'error';
export type FeedFreshnessMap = Partial<Record<string, number>>;

type DashboardTransform = (payload: unknown) => Partial<DashboardData>;

interface FeedConfig {
  url: string;
  interval: number;
  transform?: DashboardTransform;
}

interface DashboardDataState {
  data: DashboardData;
  backendStatus: BackendStatus;
  spaceWeather: SpaceWeather | null;
  feedFreshness: FeedFreshnessMap;
}

function asObject(payload: unknown): Record<string, unknown> {
  return payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
}

function pickArray<T = unknown>(payload: unknown, key: string): T[] | undefined {
  const value = asObject(payload)[key];
  return Array.isArray(value) ? (value as T[]) : undefined;
}

function pickValue<T>(payload: unknown, key: string): T | undefined {
  return asObject(payload)[key] as T | undefined;
}

const FEED_CONFIGS: Record<string, FeedConfig> = {
  earthquakes: { url: '/api/earthquakes', interval: 60_000 },
  news: { url: '/api/news', interval: 45_000 },
  markets: { url: '/api/markets', interval: 20_000, transform: (payload: unknown) => ({ markets: payload as DashboardData['markets'] }) },
  flights: { url: '/api/flights', interval: 120_000 },
  satellites: { url: '/api/satellites', interval: 300_000 },
  fires: { url: '/api/fires', interval: 300_000 },
  cctv: { url: '/api/cctv?region=all&v=2', interval: 45_000 },
  maritime: { url: '/api/maritime', interval: 10_000, transform: (payload: unknown) => ({
    maritime_ports: pickArray(payload, 'ports'),
    maritime_chokepoints: pickArray(payload, 'chokepoints'),
    maritime_ships: pickArray(payload, 'ships'),
  }) },
  balloons: { url: '/api/balloons', interval: 180_000, transform: (payload: unknown) => ({ balloons: pickArray(payload, 'balloons') }) },
  radiation: { url: '/api/radiation', interval: 180_000, transform: (payload: unknown) => ({ radiation: pickArray(payload, 'stations') }) },
  live_news: { url: '/api/live-news', interval: 300_000, transform: (payload: unknown) => ({ live_feeds: pickArray(payload, 'feeds') }) },
  weather: { url: '/api/weather', interval: 90_000, transform: (payload: unknown) => ({ weather_events: pickArray(payload, 'events') }) },
  infrastructure: { url: '/api/infrastructure', interval: 300_000, transform: (payload: unknown) => ({ infrastructure: pickValue(payload, 'infrastructure') }) },
  gdelt: { url: '/api/gdelt', interval: 120_000, transform: (payload: unknown) => ({ gdelt: pickArray(payload, 'events') }) },
};

const SPACE_WEATHER_INTERVAL = 180_000;

async function fetchFeed<T = unknown>(url: string): Promise<T> {
  if (typeof document !== 'undefined' && document.hidden) {
    throw new Error('Document hidden');
  }
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json() as Promise<T>;
}

async function fetchSpaceWeather(): Promise<SpaceWeather> {
  if (typeof document !== 'undefined' && document.hidden) {
    throw new Error('Document hidden');
  }
  const response = await fetch('/api/space-weather', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json() as Promise<SpaceWeather>;
}

function useFeedQuery(feedKey: keyof typeof FEED_CONFIGS, enabled: boolean) {
  const config = FEED_CONFIGS[feedKey];
  return useQuery({
    queryKey: ['dashboard-feed', feedKey],
    queryFn: () => fetchFeed(config.url),
    enabled,
    staleTime: config.interval,
    gcTime: 5 * 60 * 1000,
    retry: 1,
    refetchInterval: config.interval,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    select: config.transform ? (data) => config.transform!(data) : (data) => data as Partial<DashboardData>,
  });
}

export function useDashboardData(activeLayers: ActiveLayers): DashboardDataState {
  const queryClient = useQueryClient();

  // Base feeds (always enabled)
  const earthquakes = useFeedQuery('earthquakes', true);
  const news = useFeedQuery('news', true);
  const markets = useFeedQuery('markets', true);

  // Layer-dependent feeds
  const flightsEnabled = activeLayers.flights || activeLayers.military || activeLayers.jets || activeLayers.private;
  const flights = useFeedQuery('flights', flightsEnabled);

  const satellites = useFeedQuery('satellites', activeLayers.satellites);
  const fires = useFeedQuery('fires', activeLayers.fires);
  const cctv = useFeedQuery('cctv', activeLayers.cctv);
  const maritime = useFeedQuery('maritime', activeLayers.maritime);
  const balloons = useFeedQuery('balloons', activeLayers.balloons);
  const radiation = useFeedQuery('radiation', activeLayers.radiation);
  const liveNews = useFeedQuery('live_news', activeLayers.live_news);
  const weather = useFeedQuery('weather', activeLayers.weather);
  const infrastructure = useFeedQuery('infrastructure', activeLayers.infrastructure);
  const gdelt = useFeedQuery('gdelt', activeLayers.global_incidents);

  // Space weather (separate query)
  const spaceWeather = useQuery({
    queryKey: ['dashboard-feed', 'space-weather'],
    queryFn: fetchSpaceWeather,
    staleTime: SPACE_WEATHER_INTERVAL,
    gcTime: 5 * 60 * 1000,
    retry: 1,
    refetchInterval: SPACE_WEATHER_INTERVAL,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  // Merge all data
  const data = useMemo((): DashboardData => ({
    ...earthquakes.data,
    ...news.data,
    ...markets.data,
    ...flights.data,
    ...satellites.data,
    ...fires.data,
    ...cctv.data,
    ...maritime.data,
    ...balloons.data,
    ...radiation.data,
    ...liveNews.data,
    ...weather.data,
    ...infrastructure.data,
    ...gdelt.data,
  }), [
    earthquakes.data,
    news.data,
    markets.data,
    flights.data,
    satellites.data,
    fires.data,
    cctv.data,
    maritime.data,
    balloons.data,
    radiation.data,
    liveNews.data,
    weather.data,
    infrastructure.data,
    gdelt.data,
  ]);

  // Compute backend status
  const backendStatus = useMemo((): BackendStatus => {
    const allQueries = [
      earthquakes, news, markets, flights, satellites, fires, cctv,
      maritime, balloons, radiation, liveNews, weather, infrastructure, gdelt, spaceWeather,
    ];
    const anyLoading = allQueries.some(q => q.isLoading);
    const anyError = allQueries.some(q => q.isError);
    if (anyLoading) return 'connecting';
    if (anyError) return 'error';
    return 'connected';
  }, [earthquakes, news, markets, flights, satellites, fires, cctv, maritime, balloons, radiation, liveNews, weather, infrastructure, gdelt, spaceWeather]);

  // Build freshness map from query updatedAt timestamps
  const feedFreshness = useMemo((): FeedFreshnessMap => {
    const freshness: FeedFreshnessMap = {};
    const allQueries = [
      { key: 'earthquakes', query: earthquakes },
      { key: 'news', query: news },
      { key: 'markets', query: markets },
      { key: 'flights', query: flights },
      { key: 'satellites', query: satellites },
      { key: 'fires', query: fires },
      { key: 'cctv', query: cctv },
      { key: 'maritime', query: maritime },
      { key: 'balloons', query: balloons },
      { key: 'radiation', query: radiation },
      { key: 'live_news', query: liveNews },
      { key: 'weather', query: weather },
      { key: 'infrastructure', query: infrastructure },
      { key: 'gdelt', query: gdelt },
      { key: 'space-weather', query: spaceWeather },
    ];
    for (const { key, query } of allQueries) {
      if (query.dataUpdatedAt > 0) {
        freshness[key] = query.dataUpdatedAt;
      }
    }
    return freshness;
  }, [earthquakes, news, markets, flights, satellites, fires, cctv, maritime, balloons, radiation, liveNews, weather, infrastructure, gdelt, spaceWeather]);

  return {
    data,
    backendStatus,
    spaceWeather: spaceWeather.data ?? null,
    feedFreshness,
  };
}