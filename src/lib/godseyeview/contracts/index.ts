/**
 * @module lib/godseyeview/contracts
 * @description Renderer contracts and capability definitions
 */

export * from './rendererContract';

export interface RendererCapabilities {
  photoreal: boolean;
  vectorBase: boolean;
  finestHeights: boolean;
  terrain: boolean;
  modelAtmosphere: boolean;
  modelNodes: boolean;
  weather: boolean;
  imageryOnTiles: boolean;
  splitSwipe: boolean;
  imageryFrames: boolean;
  imageryDecoded: boolean;
  surfaceShading: boolean;
  surfaceIdentity: boolean;
  imageHooks: boolean;
  screenModulation: boolean;
  gpuTiming: boolean;
  pickPosition: boolean;
  sampleHeight: boolean;
  rayCast: boolean;
  columns: boolean;
  motionSegments: boolean;
  models: boolean;
  modelParts: boolean;
  quads: boolean;
  meshes: boolean;
  fields: boolean;
  courseGlide: boolean;
  viewSheets: boolean;
  iconTrueSize: boolean;
  lineAgeFade: boolean;
  lineTimeWindow: boolean;
  lineBreaks: boolean;
  setDrawn: boolean;
  cluster: boolean;
  styles: boolean;
  bloom: boolean;
  sharpen: boolean;
  followAutodetect: boolean;
  globeVisibility: boolean;
  followFrame: boolean;
  cameraChangeThreshold: boolean;
  occlusionTest: boolean;
  pointVisibility: boolean;
  keepEarthFramed: boolean;
  holdChanges: boolean;
}

export interface RendererQuality {
  pixelRatio: number;
  msaa: number;
  tiles3dDetail: number;
  terrainDetail: number;
  imageryDetail: number;
  tilesCacheBytes: number;
  shadows: boolean;
  atmosphere: boolean;
  milkyWay: boolean;
  particles: boolean;
  models: boolean;
  postFx: boolean;
  targetFps: number;
}

export const CONTRACT_VERSION = '0';

export const CAPABILITIES = Object.freeze([
  'photoreal', 'vectorBase', 'finestHeights', 'terrain', 'modelAtmosphere',
  'modelNodes', 'weather', 'imageryOnTiles', 'splitSwipe', 'imageryFrames',
  'imageryDecoded', 'surfaceShading', 'surfaceIdentity', 'imageHooks',
  'screenModulation', 'gpuTiming', 'pickPosition', 'sampleHeight', 'rayCast',
  'columns', 'motionSegments', 'models', 'modelParts', 'quads', 'meshes',
  'fields', 'courseGlide', 'viewSheets', 'iconTrueSize', 'lineAgeFade',
  'lineTimeWindow', 'lineBreaks', 'setDrawn', 'cluster', 'styles', 'bloom',
  'sharpen', 'followAutodetect', 'globeVisibility', 'followFrame',
  'cameraChangeThreshold', 'occlusionTest', 'pointVisibility', 'keepEarthFramed', 'holdChanges',
]);

export const QUALITY_KEYS = Object.freeze([
  'pixelRatio', 'msaa', 'tiles3dDetail', 'terrainDetail', 'imageryDetail',
  'tilesCacheBytes', 'shadows', 'atmosphere', 'milkyWay', 'particles',
  'models', 'postFx', 'targetFps',
]);

export const CONTRACT_VERSION = '0';

export interface RendererContract {
  renderer: {
    id: string;
    contractVersion: string;
    capabilities: RendererCapabilities;
    canvas: HTMLCanvasElement;
    frame: any;
    globe: any;
    draw: any;
    camera: any;
    query: any;
    input: any;
    effects: any;
    credits: any;
    quality: any;
    capture: any;
    readPixels: any;
    whenSettled: Promise<void>;
    resize: () => void;
    releaseUnused: () => void;
    on: (event: string, listener: () => void) => void;
    destroy: () => void;
  };
  frame: {
    on: (event: string, listener: () => void) => void;
    requestRender: () => void;
    holdContinuous: () => void;
    onHeldChange: () => void;
    mode: string;
    diagnostics: any;
    suspend: () => void;
    renderNow: () => void;
    renderOnce: () => void;
    setTargetFps: (fps: number) => void;
    setTime: (time: number) => void;
    time: number;
    onHoldsChange: () => void;
  };
  globe: {
    setBase: (base: string) => void;
    setPhotoreal: (enabled: boolean) => void;
    setTerrain: (enabled: boolean) => void;
    setGlobeVisible: (visible: boolean) => void;
    imagery: any;
    imageryAdd: (layer: any) => void;
    imageryList: () => any[];
    sky: any;
    skyGet: () => any;
    skySet: (config: any) => void;
    isSettled: () => boolean;
    on: (event: string, listener: () => void) => void;
    isGlobeVisible: boolean;
    surfaceVersion: string;
    setSurfaceShading: (shading: any) => void;
    imageryGetSplit: () => any;
    imagerySetSplit: (split: any) => void;
    weather: any;
    weatherGet: () => any;
    weatherSet: (config: any) => void;
  };
  draw: {
    icons: any;
    points: any;
    lines: any;
    shapes: any;
    atlas: any;
    clampState: any;
    on: (event: string, listener: () => void) => void;
    setPrefixAlpha: (alpha: number) => void;
    models: any;
    quads: any;
    meshes: any;
    field: any;
    views: any;
  };
  camera: {
    pose: any;
    setView: (view: any) => void;
    setFov: (fov: number) => void;
    viewRectangle: (rect: any) => void;
    flyTo: (target: any) => void;
    flyToBounds: (bounds: any) => void;
    cancelFlight: () => void;
    flying: boolean;
    lookAt: (target: any) => void;
    release: () => void;
    follow: (target: any) => void;
    followed: any;
    followFramed: () => void;
    followOffset: any;
    followOffsetGet: () => any;
    followOffsetSet: (offset: any) => void;
    controls: any;
    controlsEnabled: boolean;
    controlsSuspend: () => void;
    controlsEnableTilt: (enabled: boolean) => void;
    controlsEnableRotate: (enabled: boolean) => void;
    controlsEnableZoom: (enabled: boolean) => void;
    controlsMinDistance: number;
    controlsMaxDistance: number;
    controlsCoast: any;
    controlsCoastDrag: any;
    controlsCoastZoom: any;
  };
}

export default {
  CAPABILITIES,
  QUALITY_KEYS,
  CONTRACT_VERSION,
};
