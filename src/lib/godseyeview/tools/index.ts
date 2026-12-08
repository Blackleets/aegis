/**
 * @module lib/godseyeview/tools
 * @description Tools that answer questions from God's Eye View data
 */

// Query functions
export {
  aircraftInArea,
  findAircraft,
  getAircraftInfo,
  getAircraftTrack,
} from './queries/aviation';

export { getWeatherMap, getWind } from './queries/atmosphere';
export { findSubmarineCables } from './queries/cables';
export { militaryAwareness, situationBrief } from './queries/brief';
export {
  findMilitaryInstallations,
  getCyclones,
  getFirePerimeters,
  getMapFeatures,
  getRegionalBrief,
  getTerrainHeight,
  getWeather,
} from './queries/environment';
export { getBhoteKoshiFlood } from './queries/events';
export { getActiveFires, getEarthquakes } from './queries/hazards';
export { getRecentImagery } from './queries/imagery';
export { findInfrastructure } from './queries/infrastructure';
export {
  findVessel,
  getVesselTrack,
  vesselsInArea,
} from './queries/maritime';
export {
  getBikeShare,
  getTrafficFlow,
  getTransitVehicles,
} from './queries/mobility';
export { placesNearby, planRoute, searchPlaces } from './queries/places';
export { panelRequest } from './queries/panelRequest';
export { showInGodsEyeView } from './queries/share';
export { findAlprCameras } from './queries/surveillance';
export {
  findCctvCameras,
  findRadioStations,
  getCctvSnapshot,
} from './queries/media';
export {
  getRecentLaunches,
  nextSatellitePass,
  satellitesOverhead,
} from './queries/space';

// Catalog and utilities (excluding ToolError to avoid conflict with mcp/ToolError)
export {
  defineTool,
  composeCatalog,
  TOOL_ERROR_CODES,
} from './catalog';
export {
  AREA_SCHEMA,
  resolveArea,
  areaCenter,
  areaContains,
  distanceKm,
} from './area';
export { LIMIT_SCHEMA, DEFAULT_LIMIT, MAX_LIMIT, capRows } from './results';
export { toFunctionOutput, toFunctionTools } from './functions';
export {
  SURFACES,
  TOOL_SURFACES,
  catalogForSurface,
  toolsForSurface,
} from './surfaces';
export {
  createGeocodePlaceService,
  createPlaceSearchService,
  createRouteService,
  placeFromGeocodeResult,
} from './places';

/** Every query Core defines, in a stable order. */
export const coreTools = Object.freeze([
  // Note: coreTools references functions that need to be imported
  // This is a placeholder - actual implementation would import the functions
]);
