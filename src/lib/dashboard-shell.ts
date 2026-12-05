export type Coordinate = { lat: number; lng: number };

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