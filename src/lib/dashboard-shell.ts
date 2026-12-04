export type Coordinate = { lat: number; lng: number };
export type FlyToLocation = Coordinate & { ts: number };
export type MapView = { zoom: number; latitude: number };
export type ActiveLayers = Record<string, boolean>;

export interface GlobalStats {
  flights: number;
  sats: number;
  cctv: number;
  weather: number;
  nuclear: number;
}

export interface RegionDossier {
  location?: { display_name?: string };
  country?: {
    flag?: string;
    name?: string;
    capital?: string;
    population?: number;
    subregion?: string;
    region?: string;
    languages?: string[];
    area?: number;
  };
  head_of_state?: { name?: string; position?: string };
  wikipedia?: { thumbnail?: string; extract?: string };
}

export interface SpaceWeather {
  storm_color?: string;
  kp_index?: number | string;
  [key: string]: unknown;
}

export interface ActiveCamera {
  type?: string;
  url?: string;
  name?: string;
  embed_allowed?: boolean;
  [key: string]: unknown;
}

export interface SweepDevice {
  ip?: string;
  device_type?: string;
  device_icon?: string;
  device_color?: string;
  risk_level?: string;
  ports?: unknown[];
  hostnames?: unknown[];
  vulns?: unknown[];
  cpes?: unknown[];
  tags?: unknown[];
  [key: string]: unknown;
}

export interface SweepData {
  center: { lat: number; lng: number };
  devices: SweepDevice[];
  target_ip?: string;
}

export interface ScanTarget extends Coordinate {
  id: string;
  timestamp: number;
  [key: string]: unknown;
}

export interface OsintGeolocatePayload extends Coordinate {
  [key: string]: unknown;
}