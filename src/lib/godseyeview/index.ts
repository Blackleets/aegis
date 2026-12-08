/**
 * @module lib/godseyeview
 * @description AEGIS integration of gods-eye-view components
 * Extracted from https://github.com/bilawalsidhu/gods-eye-view
 * Provides: data sources, layers, algorithms, geo utilities, MCP, voice, director
 */

// Geo algorithms
export * from './geo/geoDistance';
export * from './geo/vector';

// Satellite/orbital algorithms
export * from './sources/tle';
export * from './sources/orbitalElements';

// ADS-B/ADS-B tracking
export * from './sources/adsbFields';
export * from './sources/adsbRecords';
export * from './sources/aircraft';

// AIS/Vessel tracking
export * from './sources/vessels';

// Live data contracts
export * from './sources/contract';
export * from './sources/standalone';

// Weather layers
export * from './layers/weather';

// Cyclones with forecast cones
export * from './layers/cyclones';

// FIRMS fire data
export * from './layers/firms';

// Recent imagery (Sentinel-2, HLS, VIIRS)
export * from './layers/recentImagery';

// MCP server
export * from './mcp';

// Voice AI
export * from './voice';

// Director/Scene system
export * from './director';

// Contracts
export * from './contracts';

// Algorithms
export * from './algorithms';

// Data utilities
export * from './data';

// Tools (explicit exports to avoid ToolError conflict with mcp)
export * from './tools';

// Geo utilities (specific exports to avoid duplicate)
export { isGeoPoint, greatCircleKm, greatCircleMeters, wrapLon, nearestOnSegment, initialBearingRad, initialBearingDeg, destinationPoint, pointInRing, EARTH_RADIUS_KM, EARTH_RADIUS_M } from './geo/geoDistance';
