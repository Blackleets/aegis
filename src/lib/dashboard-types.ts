/**
 * Shared dashboard types to break circular dependency between
 * src/app/page.tsx and src/stores/dataStore.ts
 */

import type { Coordinate } from '@/lib/routing-shell';

export interface DashboardEntity extends Partial<Coordinate> {
  id?: string;
  type?: string;
  name?: string;
  lat?: number;
  lng?: number;
  alt?: number;
  speed?: number;
  heading?: number;
  callsign?: string;
  registration?: string;
  operator?: string;
  origin?: string;
  destination?: string;
  aircraft_type?: string;
  flight_number?: string;
  airline?: string;
  mmsi?: number;
  ship_name?: string;
  ship_type?: string;
  flag?: string;
  timestamp?: number;
  magnitude?: number;
  place?: string;
  depth?: number;
  time?: number;
  // Allow arbitrary additional properties for API response flexibility
  [key: string]: unknown;
}

export interface DashboardNews {
  coords?: [number, number];
  title?: string;
  source?: string;
  id?: string;
  published?: string;
  risk_score?: number;
  coords_default?: boolean;
  // Allow arbitrary additional properties for API response flexibility
  [key: string]: unknown;
}

export interface SpaceWeather {
  storm_color?: string;
  kp_index?: number | string;
  geomagnetic?: {
    kp: number;
    forecast: string;
    observed: string;
  };
  solar?: {
    flux: number;
    xray: string;
    proton: number;
    electron: number;
  };
  aurora?: {
    probability: number;
    latitude: number;
    visibility: string;
  };
  timestamp?: string;
  // Allow arbitrary additional properties for API response flexibility
  [key: string]: unknown;
}

export interface NasaEventItem {
  id: string;
  title: string;
  category: string;
  category_id: string | null;
  source: string;
  source_url: string | null;
  date: string | null;
  geometry_type: string | null;
  lat: number | null;
  lng: number | null;
  link: string | null;
}

export interface NasaEventMesh {
  source?: string;
  status?: 'ok' | 'error';
  total_open?: number;
  fetched_at?: string;
  events?: NasaEventItem[];
  // Allow arbitrary additional properties for API response flexibility
  [key: string]: unknown;
}
