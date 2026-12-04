export type Coordinate = { lat: number; lng: number };
export type FlyToLocation = Coordinate & { ts: number };
export type MapView = { zoom: number; latitude: number };
export type ActiveLayers = Record<string, boolean>;

export interface DashboardEntity extends Partial<Coordinate> {
  [key: string]: unknown;
}

export interface DashboardNews {
  coords?: [number, number];
  title?: string;
  source?: string;
  [key: string]: unknown;
}

export interface MarketQuote {
  price?: number;
  change_percent?: number;
  up?: boolean;
}

export interface DashboardMarkets {
  stocks?: Record<string, MarketQuote>;
  oil?: Record<string, MarketQuote>;
  commodities?: Record<string, MarketQuote>;
  crypto?: Record<string, MarketQuote>;
  indices?: Record<string, MarketQuote>;
  scm_alerts?: string[];
}

export interface DashboardData extends Record<string, unknown> {
  commercial_flights?: DashboardEntity[];
  private_flights?: DashboardEntity[];
  private_jets?: DashboardEntity[];
  military_flights?: DashboardEntity[];
  maritime_ships?: DashboardEntity[];
  maritime_ports?: DashboardEntity[];
  maritime_chokepoints?: DashboardEntity[];
  earthquakes?: (DashboardEntity & { magnitude?: number; place?: string })[];
  gdelt?: (DashboardEntity & {
    name?: string;
    title?: string;
    url?: string;
    html?: string;
    type?: string;
    source?: string;
    date?: string;
    tone?: number;
    severity?: string;
    theme?: string;
    mentions?: number;
  })[];
  news?: DashboardNews[];
  satellites?: DashboardEntity[];
  cameras?: DashboardEntity[];
  weather_events?: DashboardEntity[];
  infrastructure?: DashboardEntity[];
  balloons?: DashboardEntity[];
  radiation?: DashboardEntity[];
  fires?: DashboardEntity[];
  gps_jamming?: DashboardEntity[];
  sdk_entities?: unknown[];
  markets?: DashboardMarkets;
}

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