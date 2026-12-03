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
      localMonitoring: parsed.localMonitoring ?? DEFAULT_ROUTE_ALERT_PREFERENCES.localMonitoring,
      earthquakes: parsed.earthquakes ?? DEFAULT_ROUTE_ALERT_PREFERENCES.earthquakes,
      wildfires: parsed.wildfires ?? DEFAULT_ROUTE_ALERT_PREFERENCES.wildfires,
      volcanoes: parsed.volcanoes ?? DEFAULT_ROUTE_ALERT_PREFERENCES.volcanoes,
      severeWeather: parsed.severeWeather ?? DEFAULT_ROUTE_ALERT_PREFERENCES.severeWeather,
      trafficCameras: parsed.trafficCameras ?? DEFAULT_ROUTE_ALERT_PREFERENCES.trafficCameras,
      notifications: parsed.notifications ?? DEFAULT_ROUTE_ALERT_PREFERENCES.notifications,
      haptics: parsed.haptics ?? DEFAULT_ROUTE_ALERT_PREFERENCES.haptics,
      voice: parsed.voice ?? DEFAULT_ROUTE_ALERT_PREFERENCES.voice,
      haptic: parsed.haptic ?? DEFAULT_ROUTE_ALERT_PREFERENCES.haptic,
      visual: parsed.visual ?? DEFAULT_ROUTE_ALERT_PREFERENCES.visual,
      incidentRadiusKm: parsed.incidentRadiusKm ?? DEFAULT_ROUTE_ALERT_PREFERENCES.incidentRadiusKm,
      weatherSeverity: parsed.weatherSeverity ?? DEFAULT_ROUTE_ALERT_PREFERENCES.weatherSeverity,
      trafficThreshold: parsed.trafficThreshold ?? DEFAULT_ROUTE_ALERT_PREFERENCES.trafficThreshold,
      earthquakeMinMag: parsed.earthquakeMinMag ?? DEFAULT_ROUTE_ALERT_PREFERENCES.earthquakeMinMag,
      fireMinConfidence: parsed.fireMinConfidence ?? DEFAULT_ROUTE_ALERT_PREFERENCES.fireMinConfidence,
      criticalOnly: parsed.criticalOnly ?? DEFAULT_ROUTE_ALERT_PREFERENCES.criticalOnly,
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
