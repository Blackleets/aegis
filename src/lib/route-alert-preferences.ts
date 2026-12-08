/**
 * Shared type guards for runtime validation.
 * Kept inline since they're only used by this module.
 */

/** Narrow `unknown` to `boolean`. */
function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

/** Narrow `unknown` to finite `number`. */
function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** Validate weather severity value. */
function isValidWeatherSeverity(value: unknown): value is 'all' | 'moderate+' | 'severe' {
  return value === 'all' || value === 'moderate+' || value === 'severe';
}

/** Validate traffic threshold value. */
function isValidTrafficThreshold(value: unknown): value is 'any' | 'moderate+' | 'heavy' {
  return value === 'any' || value === 'moderate+' || value === 'heavy';
}

export type RouteAlertPreferences = {
  // Core toggles
  localMonitoring: boolean;
  earthquakes: boolean;
  wildfires: boolean;
  volcanoes: boolean;
  severeWeather: boolean;
  trafficCameras: boolean;
  notifications: boolean;
  haptics: boolean;
  // Navigation store / UI store extended prefs
  voice: boolean;
  haptic: boolean;
  visual: boolean;
  incidentRadiusKm: number;
  weatherSeverity: 'all' | 'moderate+' | 'severe';
  trafficThreshold: 'any' | 'moderate+' | 'heavy';
  earthquakeMinMag: number;
  fireMinConfidence: number;
  criticalOnly: boolean;
};

export const DEFAULT_ROUTE_ALERT_PREFERENCES: RouteAlertPreferences = {
  localMonitoring: false,
  earthquakes: true,
  wildfires: true,
  volcanoes: true,
  severeWeather: true,
  trafficCameras: true,
  notifications: true,
  haptics: true,
  voice: true,
  haptic: true,
  visual: true,
  incidentRadiusKm: 50,
  weatherSeverity: 'moderate+',
  trafficThreshold: 'moderate+',
  earthquakeMinMag: 4.5,
  fireMinConfidence: 50,
  criticalOnly: false,
};

export function parseRouteAlertPreferences(value: string | null): RouteAlertPreferences {
  if (!value) return DEFAULT_ROUTE_ALERT_PREFERENCES;

  try {
    const parsed = JSON.parse(value) as Partial<RouteAlertPreferences>;
    const result: RouteAlertPreferences = {
      localMonitoring: isBoolean(parsed.localMonitoring) ? parsed.localMonitoring : DEFAULT_ROUTE_ALERT_PREFERENCES.localMonitoring,
      earthquakes: isBoolean(parsed.earthquakes) ? parsed.earthquakes : DEFAULT_ROUTE_ALERT_PREFERENCES.earthquakes,
      wildfires: isBoolean(parsed.wildfires) ? parsed.wildfires : DEFAULT_ROUTE_ALERT_PREFERENCES.wildfires,
      volcanoes: isBoolean(parsed.volcanoes) ? parsed.volcanoes : DEFAULT_ROUTE_ALERT_PREFERENCES.volcanoes,
      severeWeather: isBoolean(parsed.severeWeather) ? parsed.severeWeather : DEFAULT_ROUTE_ALERT_PREFERENCES.severeWeather,
      trafficCameras: isBoolean(parsed.trafficCameras) ? parsed.trafficCameras : DEFAULT_ROUTE_ALERT_PREFERENCES.trafficCameras,
      notifications: isBoolean(parsed.notifications) ? parsed.notifications : DEFAULT_ROUTE_ALERT_PREFERENCES.notifications,
      haptics: isBoolean(parsed.haptics) ? parsed.haptics : DEFAULT_ROUTE_ALERT_PREFERENCES.haptics,
      voice: isBoolean(parsed.voice) ? parsed.voice : DEFAULT_ROUTE_ALERT_PREFERENCES.voice,
      haptic: isBoolean(parsed.haptic) ? parsed.haptic : DEFAULT_ROUTE_ALERT_PREFERENCES.haptic,
      visual: isBoolean(parsed.visual) ? parsed.visual : DEFAULT_ROUTE_ALERT_PREFERENCES.visual,
      incidentRadiusKm: isNumber(parsed.incidentRadiusKm) ? parsed.incidentRadiusKm : DEFAULT_ROUTE_ALERT_PREFERENCES.incidentRadiusKm,
      weatherSeverity: isValidWeatherSeverity(parsed.weatherSeverity) ? parsed.weatherSeverity : DEFAULT_ROUTE_ALERT_PREFERENCES.weatherSeverity,
      trafficThreshold: isValidTrafficThreshold(parsed.trafficThreshold) ? parsed.trafficThreshold : DEFAULT_ROUTE_ALERT_PREFERENCES.trafficThreshold,
      earthquakeMinMag: isNumber(parsed.earthquakeMinMag) ? parsed.earthquakeMinMag : DEFAULT_ROUTE_ALERT_PREFERENCES.earthquakeMinMag,
      fireMinConfidence: isNumber(parsed.fireMinConfidence) ? parsed.fireMinConfidence : DEFAULT_ROUTE_ALERT_PREFERENCES.fireMinConfidence,
      criticalOnly: isBoolean(parsed.criticalOnly) ? parsed.criticalOnly : DEFAULT_ROUTE_ALERT_PREFERENCES.criticalOnly,
    };
    return result;
  } catch {
    return DEFAULT_ROUTE_ALERT_PREFERENCES;
  }
}

export function updateRouteAlertPreference<K extends keyof RouteAlertPreferences>(
  preferences: RouteAlertPreferences,
  key: K,
  value: RouteAlertPreferences[K],
): RouteAlertPreferences {
  return { ...preferences, [key]: value };
}
