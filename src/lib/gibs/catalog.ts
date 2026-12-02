export interface GIBSLayer {
  id: string;
  name: string;
  title: string;
  abstract: string;
  keywords: string[];
  bbox: [number, number, number, number];
  crs: string[];
  formats: string[];
  styles: Array<{ id: string; title: string; abstract: string }>;
  dimensions: Array<{ name: string; units: string; default: string; values: string[] }>;
  timeDimension?: { default: string; values: string[] };
  wmsUrl: string;
  wmtsUrl: string;
  category: string;
  subcategory: string;
}

const GIBS_CAPABILITIES_URL = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml';

let catalogCache: GIBSLayer[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24h

export async function fetchGIBSCapabilities(): Promise<GIBSLayer[]> {
  if (catalogCache && Date.now() - cacheTimestamp < CACHE_TTL) {
    return catalogCache;
  }

  const response = await fetch(GIBS_CAPABILITIES_URL);
  const xml = await response.text();
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');

  const layers: GIBSLayer[] = [];
  const layerElements = doc.querySelectorAll('Layer');

  for (const layerEl of layerElements) {
    const identifier = layerEl.querySelector('ows:Identifier')?.textContent;
    const title = layerEl.querySelector('ows:Title')?.textContent;
    const abstract = layerEl.querySelector('ows:Abstract')?.textContent;
    const keywords = Array.from(layerEl.querySelectorAll('ows:Keywords ows:Keyword')).map(k => k.textContent);
    
    const wgs84Box = layerEl.querySelector('ows:WGS84BoundingBox');
    const bbox = wgs84Box ? [
      parseFloat(wgs84Box.querySelector('ows:LowerCorner')?.textContent?.split(' ')[0] || '-180'),
      parseFloat(wgs84Box.querySelector('ows:LowerCorner')?.textContent?.split(' ')[1] || '-85'),
      parseFloat(wgs84Box.querySelector('ows:UpperCorner')?.textContent?.split(' ')[0] || '180'),
      parseFloat(wgs84Box.querySelector('ows:UpperCorner')?.textContent?.split(' ')[1] || '85'),
    ] : [-180, -85, 180, 85];

    const tileMatrixSetLink = layerEl.querySelector('TileMatrixSetLink[TileMatrixSet="EPSG:3857"]');
    const styles = Array.from(layerEl.querySelectorAll('Style')).map(s => ({
      id: s.querySelector('ows:Identifier')?.textContent || '',
      title: s.querySelector('ows:Title')?.textContent || '',
      abstract: s.querySelector('ows:Abstract')?.textContent || '',
    }));

    const formats = Array.from(layerEl.querySelectorAll('Format')).map(f => f.textContent || '');
    const crs = Array.from(layerEl.querySelectorAll('TileMatrixSetLink')).map(l => l.querySelector('TileMatrixSet')?.textContent || '').filter(Boolean);

    // Dimensions (time, elevation, etc.)
    const dimensions = Array.from(layerEl.querySelectorAll('Dimension')).map(d => ({
      name: d.getAttribute('name') || '',
      units: d.getAttribute('units') || '',
      default: d.getAttribute('default') || '',
      values: d.textContent?.split(',').map(v => v.trim()) || [],
    }));

    const timeDim = dimensions.find(d => d.name === 'time');
    const category = inferCategory(identifier || '', title || '', keywords);

    if (identifier && title) {
      layers.push({
        id: identifier,
        name: identifier,
        title,
        abstract: abstract || '',
        keywords,
        bbox,
        crs,
        formats,
        styles,
        dimensions,
        timeDimension: timeDim,
        wmsUrl: `https://gibs.earthdata.nasa.gov/wms/epsg3857/best/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${identifier}&FORMAT=image/png&TRANSPARENT=TRUE`,
        wmtsUrl: `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/{style}/{TileMatrixSet}/{TileMatrix}/{TileRow}/{TileCol}.png?layer=${identifier}`,
        category,
        subcategory: inferSubcategory(identifier || ''),
      });
    }
  }

  catalogCache = layers;
  cacheTimestamp = Date.now();
  return layers;
}

function inferCategory(id: string, title: string, keywords: string[]): string {
  const text = `${id} ${title} ${keywords.join(' ')}`.toLowerCase();
  if (text.includes('fire') || text.includes('thermal') || text.includes('firms')) return 'fire';
  if (text.includes('flood') || text.includes('water') || text.includes('precip')) return 'water';
  if (text.includes('storm') || text.includes('cyclone') || text.includes('hurricane')) return 'weather';
  if (text.includes('aerosol') || text.includes('air') || text.includes('pollution')) return 'air-quality';
  if (text.includes('land') || text.includes('vegetation') || text.includes('ndvi')) return 'land';
  if (text.includes('snow') || text.includes('ice') || text.includes('cryosphere')) return 'cryosphere';
  if (text.includes('dust') || text.includes('smoke')) return 'atmosphere';
  return 'other';
}

function inferSubcategory(id: string): string {
  if (id.includes('MODIS')) return 'MODIS';
  if (id.includes('VIIRS')) return 'VIIRS';
  if (id.includes('Landsat')) return 'Landsat';
  if (id.includes('Sentinel')) return 'Sentinel';
  if (id.includes('GOES')) return 'GOES';
  if (id.includes('Himawari')) return 'Himawari';
  return 'Other';
}

export function buildWMTSUrl(layerId: string, style = 'default', z: number, x: number, y: number): string {
  return `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${style}/EPSG:3857/${z}/${y}/${x}.png?layer=${layerId}`;
}

export function searchGIBSLayers(query: string, filters?: { category?: string; hasTime?: boolean }): GIBSLayer[] {
  let layers = catalogCache || [];
  if (query) layers = layers.filter(l => l.title.toLowerCase().includes(query.toLowerCase()) || l.keywords.some(k => k.toLowerCase().includes(query.toLowerCase())));
  if (filters?.category) layers = layers.filter(l => l.category === filters.category);
  if (filters?.hasTime) layers = layers.filter(l => l.timeDimension);
  return layers;
}

// Export cached catalog for synchronous access
let catalogCache: GIBSLayer[] = [];
let cacheTimestamp = 0;
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24h

export async function getGIBSLayers(): Promise<GIBSLayer[]> {
  if (!catalogCache || Date.now() - cacheTimestamp > CACHE_TTL) {
    await fetchGIBSCapabilities();
  }
  return catalogCache;
}