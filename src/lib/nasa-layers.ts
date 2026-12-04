/** NASA/ESA Data Layers for AEGIS — 24 layers across 8 categories */

export interface NasaLayer {
  id: string;
  category: string;
  name: { en: string; es: string };
  description: { en: string; es: string };
  source: string;
  url: string;
  timeDimension?: boolean;
  defaultTime?: string; // ISO string or 'latest'
  format: 'wmts' | 'wms' | 'geojson' | 'csv';
  attribution: string;
  colorScale?: string;
  opacity?: number;
  requiresApiKey?: boolean;
  apiKeyEnv?: string;
}

export const NASA_LAYERS: NasaLayer[] = [
  // FIRMS — Active Fires
  {
    id: 'firms_modis_nrt',
    category: 'FIRMS',
    name: { en: 'MODIS NRT (24h)', es: 'MODIS NRT (24h)' },
    description: { en: 'NASA FIRMS MODIS C6.1 near-real-time active fires', es: 'Incendios activos MODIS C6.1 tiempo real' },
    source: 'NASA FIRMS',
    url: 'https://firms.modaps.eosdis.nasa.gov/wms/viirs/?',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wms',
    attribution: 'NASA FIRMS',
    colorScale: 'fire',
    opacity: 0.7,
  },
  {
    id: 'firms_viirs_nrt',
    category: 'FIRMS',
    name: { en: 'VIIRS NRT (24h)', es: 'VIIRS NRT (24h)' },
    description: { en: 'NASA FIRMS VIIRS 375m near-real-time active fires', es: 'Incendios activos VIIRS 375m tiempo real' },
    source: 'NASA FIRMS',
    url: 'https://firms.modaps.eosdis.nasa.gov/wms/viirs/?',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wms',
    attribution: 'NASA FIRMS',
    colorScale: 'fire',
    opacity: 0.7,
  },
  {
    id: 'firms_viirs_24h',
    category: 'FIRMS',
    name: { en: 'VIIRS 24h Archive', es: 'VIIRS 24h histórico' },
    description: { en: 'NASA FIRMS VIIRS 375m 24-hour archive', es: 'Archivo 24h VIIRS 375m' },
    source: 'NASA FIRMS',
    url: 'https://firms.modaps.eosdis.nasa.gov/data/active_fire/suomi-npp-viirs-c2/csv/SUOMI_VIIRS_C2_Global_24h.csv',
    format: 'csv',
    attribution: 'NASA FIRMS',
    colorScale: 'fire',
    opacity: 0.8,
  },

  // GIBS/WMTS — MODIS/VIIRS True Color & Indices
  {
    id: 'gibs_modis_terra_true',
    category: 'GIBS/WMTS',
    name: { en: 'MODIS Terra True Color', es: 'MODIS Terra color real' },
    description: { en: 'MODIS Terra corrected reflectance true color (daily)', es: 'Reflectancia corregida MODIS Terra color real (diario)' },
    source: 'NASA GIBS',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/{time}/{tilematrixset}/{z}/{y}/{x}.jpg',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wmts',
    attribution: 'NASA GIBS',
    opacity: 0.8,
  },
  {
    id: 'gibs_modis_aqua_true',
    category: 'GIBS/WMTS',
    name: { en: 'MODIS Aqua True Color', es: 'MODIS Aqua color real' },
    description: { en: 'MODIS Aqua corrected reflectance true color (daily)', es: 'Reflectancia corregida MODIS Aqua color real (diario)' },
    source: 'NASA GIBS',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Aqua_CorrectedReflectance_TrueColor/default/{time}/{tilematrixset}/{z}/{y}/{x}.jpg',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wmts',
    attribution: 'NASA GIBS',
    opacity: 0.8,
  },
  {
    id: 'gibs_viirs_true',
    category: 'GIBS/WMTS',
    name: { en: 'VIIRS True Color', es: 'VIIRS color real' },
    description: { en: 'VIIRS SNPP corrected reflectance true color (daily)', es: 'Reflectancia corregida VIIRS color real (diario)' },
    source: 'NASA GIBS',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/{time}/{tilematrixset}/{z}/{y}/{x}.jpg',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wmts',
    attribution: 'NASA GIBS',
    opacity: 0.8,
  },
  {
    id: 'gibs_modis_ndvi',
    category: 'GIBS/WMTS',
    name: { en: 'MODIS NDVI (16-day)', es: 'MODIS NDVI (16 días)' },
    description: { en: 'MODIS Terra/Aqua NDVI vegetation index (16-day composite)', es: 'Índice vegetación NDVI MODIS (compuesto 16 días)' },
    source: 'NASA GIBS',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_NDVI_16Day/default/{time}/{tilematrixset}/{z}/{y}/{x}.png',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wmts',
    attribution: 'NASA GIBS',
    colorScale: 'ndvi',
    opacity: 0.7,
  },
  {
    id: 'gibs_modis_lst_day',
    category: 'GIBS/WMTS',
    name: { en: 'Land Surface Temp (Day)', es: 'Temp. superficie (día)' },
    description: { en: 'MODIS Land Surface Temperature daytime (daily)', es: 'Temperatura superficie diurna MODIS (diario)' },
    source: 'NASA GIBS',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_LST_Day_1km/default/{time}/{tilematrixset}/{z}/{y}/{x}.png',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wmts',
    attribution: 'NASA GIBS',
    colorScale: 'temperature',
    opacity: 0.7,
  },
  {
    id: 'gibs_modis_lst_night',
    category: 'GIBS/WMTS',
    name: { en: 'Land Surface Temp (Night)', es: 'Temp. superficie (noche)' },
    description: { en: 'MODIS Land Surface Temperature nighttime (daily)', es: 'Temperatura superficie nocturna MODIS (diario)' },
    source: 'NASA GIBS',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_LST_Night_1km/default/{time}/{tilematrixset}/{z}/{y}/{x}.png',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wmts',
    attribution: 'NASA GIBS',
    colorScale: 'temperature',
    opacity: 0.7,
  },

  // Air Quality — TROPOMI/OMI
  {
    id: 'tropomi_no2',
    category: 'Air Quality',
    name: { en: 'TROPOMI NO₂', es: 'TROPOMI NO₂' },
    description: { en: 'Sentinel-5P TROPOMI nitrogen dioxide tropospheric column', es: 'Columna troposférica NO₂ Sentinel-5P TROPOMI' },
    source: 'ESA/Copernicus',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/TROPOMI_NO2_Tropospheric_Column/default/{time}/{tilematrixset}/{z}/{y}/{x}.png',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wmts',
    attribution: 'ESA/Copernicus/NASA GIBS',
    colorScale: 'pollution',
    opacity: 0.7,
  },
  {
    id: 'tropomi_so2',
    category: 'Air Quality',
    name: { en: 'TROPOMI SO₂', es: 'TROPOMI SO₂' },
    description: { en: 'Sentinel-5P TROPOMI sulfur dioxide total column', es: 'Columna total SO₂ Sentinel-5P TROPOMI' },
    source: 'ESA/Copernicus',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/TROPOMI_SO2_Total_Column/default/{time}/{tilematrixset}/{z}/{y}/{x}.png',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wmts',
    attribution: 'ESA/Copernicus/NASA GIBS',
    colorScale: 'pollution',
    opacity: 0.7,
  },
  {
    id: 'tropomi_hcho',
    category: 'Air Quality',
    name: { en: 'TROPOMI HCHO', es: 'TROPOMI HCHO' },
    description: { en: 'Sentinel-5P TROPOMI formaldehyde tropospheric column', es: 'Columna troposférica formaldehído TROPOMI' },
    source: 'ESA/Copernicus',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/TROPOMI_HCHO_Tropospheric_Column/default/{time}/{tilematrixset}/{z}/{y}/{x}.png',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wmts',
    attribution: 'ESA/Copernicus/NASA GIBS',
    colorScale: 'pollution',
    opacity: 0.7,
  },
  {
    id: 'omi_aod',
    category: 'Air Quality',
    name: { en: 'OMI AOD', es: 'OMI AOD' },
    description: { en: 'Aura OMI Aerosol Optical Depth (UV)', es: 'Profundidad óptica aerosoles OMI (UV)' },
    source: 'NASA GIBS',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/OMI_Aerosol_Optical_Depth_UV/default/{time}/{tilematrixset}/{z}/{y}/{x}.png',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wmts',
    attribution: 'NASA GIBS',
    colorScale: 'aerosol',
    opacity: 0.7,
  },

  // Precipitation — GPM IMERG
  {
    id: 'gpm_imerg_early',
    category: 'Precipitation',
    name: { en: 'GPM IMERG Early (30-min)', es: 'GPM IMERG Early (30-min)' },
    description: { en: 'GPM IMERG Early Run half-hourly precipitation (4km)', es: 'Precipitación media hora GPM IMERG Early (4km)' },
    source: 'NASA/JAXA',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/GPM_IMERG_Early_Precipitation_Rate/default/{time}/{tilematrixset}/{z}/{y}/{x}.png',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wmts',
    attribution: 'NASA/JAXA GIBS',
    colorScale: 'precipitation',
    opacity: 0.7,
  },
  {
    id: 'gpm_imerg_late',
    category: 'Precipitation',
    name: { en: 'GPM IMERG Late (30-min)', es: 'GPM IMERG Late (30-min)' },
    description: { en: 'GPM IMERG Late Run half-hourly precipitation (4km)', es: 'Precipitación media hora GPM IMERG Late (4km)' },
    source: 'NASA/JAXA',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/GPM_IMERG_Late_Precipitation_Rate/default/{time}/{tilematrixset}/{z}/{y}/{x}.png',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wmts',
    attribution: 'NASA/JAXA GIBS',
    colorScale: 'precipitation',
    opacity: 0.7,
  },

  // Ocean — SST, Currents, Winds
  {
    id: 'ghrsst_sst',
    category: 'Ocean',
    name: { en: 'GHRSST SST', es: 'GHRSST SST' },
    description: { en: 'GHRSST L4 Sea Surface Temperature (daily, 5km)', es: 'Temperatura superficie marina GHRSST (diario, 5km)' },
    source: 'PO.DAAC/GHRSST',
    url: 'https://podaac-opendap.jpl.nasa.gov/opendap/hyrax/allData/ghrsst/data/GDS2/L4/GLOB/JPL/OURSEA/grids/{time}/',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wms',
    attribution: 'PO.DAAC/GHRSST',
    colorScale: 'sst',
    opacity: 0.7,
  },
  {
    id: 'oscar_currents',
    category: 'Ocean',
    name: { en: 'OSCAR Surface Currents', es: 'Corrientes OSCAR' },
    description: { en: 'OSCAR 1/3° surface currents (5-day, 20km)', es: 'Corrientes superficiales OSCAR 1/3° (5 días, 20km)' },
    source: 'PO.DAAC/ESA',
    url: 'https://podaac-opendap.jpl.nasa.gov/opendap/hyrax/allData/oscar/preview/L4/oscar_third_deg/{time}/',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wms',
    attribution: 'PO.DAAC/ESA',
    opacity: 0.6,
  },
  {
    id: 'ascat_winds',
    category: 'Ocean',
    name: { en: 'ASCAT Ocean Winds', es: 'Vientos ASCAT' },
    description: { en: 'MetOp ASCAT scatterometer ocean winds (25km)', es: 'Vientos oceánicos scatterómetro ASCAT (25km)' },
    source: 'EUMETSAT/NOAA',
    url: 'https://manati.orbit.nesdis.noaa.gov/datasets/ascatData.php',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'wms',
    attribution: 'EUMETSAT/NOAA',
    opacity: 0.6,
  },

  // Space Weather — DONKI/SWPC
  {
    id: 'donki_cme',
    category: 'Space Weather',
    name: { en: 'DONKI CME', es: 'DONKI CME' },
    description: { en: 'NASA DONKI Coronal Mass Ejections (last 30 days)', es: 'Eyecciones masa coronal DONKI (últimos 30 días)' },
    source: 'NASA DONKI',
    url: 'https://api.nasa.gov/DONKI/CME',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'geojson',
    attribution: 'NASA DONKI',
    opacity: 0.8,
    requiresApiKey: true,
    apiKeyEnv: 'NASA_API_KEY',
  },
  {
    id: 'donki_flr',
    category: 'Space Weather',
    name: { en: 'DONKI Solar Flares', es: 'DONKI llamaradas solares' },
    description: { en: 'NASA DONKI solar flares (last 30 days)', es: 'Llamaradas solares DONKI (últimos 30 días)' },
    source: 'NASA DONKI',
    url: 'https://api.nasa.gov/DONKI/FLR',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'geojson',
    attribution: 'NASA DONKI',
    opacity: 0.8,
    requiresApiKey: true,
    apiKeyEnv: 'NASA_API_KEY',
  },
  {
    id: 'swpc_kp',
    category: 'Space Weather',
    name: { en: 'SWPC Kp Index', es: 'SWPC índice Kp' },
    description: { en: 'NOAA SWPC planetary K-index (3-hourly)', es: 'Índice Kp planetario SWPC (3-horas)' },
    source: 'NOAA SWPC',
    url: 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'geojson',
    attribution: 'NOAA SWPC',
    opacity: 1.0,
  },
  {
    id: 'swpc_aurora',
    category: 'Space Weather',
    name: { en: 'Aurora Forecast (30-min)', es: 'Previsión aurora (30-min)' },
    description: { en: 'NOAA SWPC ovation prime aurora forecast (30-min)', es: 'Previsión aurora ovation prime SWPC (30-min)' },
    source: 'NOAA SWPC',
    url: 'https://services.swpc.noaa.gov/products/animations/ovation_north_latest.json',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'geojson',
    attribution: 'NOAA SWPC',
    opacity: 0.8,
  },

  // EONET — Natural Events
  {
    id: 'eonet_volcanoes',
    category: 'EONET',
    name: { en: 'Volcanoes (Open)', es: 'Volcanes (abiertos)' },
    description: { en: 'NASA EONET open volcano events', es: 'Eventos volcánicos abiertos EONET' },
    source: 'NASA EONET',
    url: 'https://eonet.gsfc.nasa.gov/api/v3/events?category=volcanoes&status=open',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'geojson',
    attribution: 'NASA EONET',
    opacity: 0.9,
  },
  {
    id: 'eonet_wildfires',
    category: 'EONET',
    name: { en: 'Wildfires (Open)', es: 'Incendios (abiertos)' },
    description: { en: 'NASA EONET open wildfire events', es: 'Incendios forestales abiertos EONET' },
    source: 'NASA EONET',
    url: 'https://eonet.gsfc.nasa.gov/api/v3/events?category=wildfires&status=open',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'geojson',
    attribution: 'NASA EONET',
    opacity: 0.9,
  },
  {
    id: 'eonet_storms',
    category: 'EONET',
    name: { en: 'Severe Storms (Open)', es: 'Tormentas severas (abiertas)' },
    description: { en: 'NASA EONET open severe storm events', es: 'Tormentas severas abiertas EONET' },
    source: 'NASA EONET',
    url: 'https://eonet.gsfc.nasa.gov/api/v3/events?category=severeStorms&status=open',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'geojson',
    attribution: 'NASA EONET',
    opacity: 0.9,
  },
  {
    id: 'eonet_landslides',
    category: 'EONET',
    name: { en: 'Landslides (Open)', es: 'Deslizamientos (abiertos)' },
    description: { en: 'NASA EONET open landslide events', es: 'Deslizamientos de tierra abiertos EONET' },
    source: 'NASA EONET',
    url: 'https://eonet.gsfc.nasa.gov/api/v3/events?category=landslides&status=open',
    timeDimension: true,
    defaultTime: 'latest',
    format: 'geojson',
    attribution: 'NASA EONET',
    opacity: 0.9,
  },
];

export const NASA_CATEGORIES = [...new Set(NASA_LAYERS.map(l => l.category))];

export function getNasaLayersByCategory(category: string): NasaLayer[] {
  return NASA_LAYERS.filter(l => l.category === category);
}

export function getNasaLayerById(id: string): NasaLayer | undefined {
  return NASA_LAYERS.find(l => l.id === id);
}

/** Compatibility layer for AegisMap — converts new format to old expected format */
export interface NasaLayerConfig {
  id: string;
  name: string;
  wmtsUrl?: string;
  wmsUrl?: string;
  layerName: string;
  timeDimension: boolean;
  minZoom?: number;
  maxZoom?: number;
  opacity?: number;
  attribution: string;
  style?: string;
  format?: string;
  transparent?: boolean;
}

export const NASA_LAYER_CONFIGS: Record<string, NasaLayerConfig> = NASA_LAYERS.reduce((acc, layer) => {
  const config: NasaLayerConfig = {
    id: layer.id,
    name: layer.name.en,
    layerName: layer.id,
    timeDimension: layer.timeDimension ?? false,
    opacity: layer.opacity ?? 0.8,
    attribution: layer.attribution,
  };

  if (layer.format === 'wmts') {
    config.wmtsUrl = layer.url;
  } else if (layer.format === 'wms') {
    config.wmsUrl = layer.url;
  } else if (layer.format === 'geojson') {
    // For geojson layers, we'd need different handling
    config.wmsUrl = layer.url;
  } else if (layer.format === 'csv') {
    // For CSV layers (FIRMS), different handling needed
    config.wmsUrl = layer.url;
  }

  // Specific layer configurations
  if (layer.id.includes('gibs') || layer.id.includes('modis') || layer.id.includes('viirs')) {
    config.layerName = layer.id.replace('gibs_', '').replace('modis_', '').replace('viirs_', '');
    config.minZoom = 1;
    config.maxZoom = 12;
  }
  if (layer.id.includes('firms')) {
    config.layerName = 'active_fires';
    config.style = 'default';
    config.format = 'image/png';
    config.transparent = true;
    config.minZoom = 1;
    config.maxZoom = 12;
  }
  if (layer.id.includes('tropomi') || layer.id.includes('omi')) {
    config.layerName = layer.id;
    config.minZoom = 1;
    config.maxZoom = 10;
  }
  if (layer.id.includes('gpm')) {
    config.layerName = layer.id;
    config.minZoom = 1;
    config.maxZoom = 10;
  }
  if (layer.id.includes('sst') || layer.id.includes('oscar') || layer.id.includes('ascat')) {
    config.layerName = layer.id;
    config.minZoom = 1;
    config.maxZoom = 10;
  }
  if (layer.id.includes('donki') || layer.id.includes('swpc')) {
    config.layerName = layer.id;
    config.minZoom = 1;
    config.maxZoom = 10;
  }
  if (layer.id.includes('eonet')) {
    config.layerName = layer.id;
    config.minZoom = 1;
    config.maxZoom = 10;
  }

  acc[layer.id] = config;
  return acc;
}, {} as Record<string, NasaLayerConfig>);

export const NASA_LAYER_CATEGORIES = NASA_CATEGORIES.map(name => ({
  id: name.toLowerCase().replace(/\s+/g, '-'),
  name,
  icon: '',
}));