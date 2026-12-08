/**
 * @module lib/godseyeview/contracts
 * @description Renderer contracts and capability definitions
 */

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

export const CAPABILITIES = Object.freeze<readonly string[]>([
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

export const QUALITY_KEYS = Object.freeze<readonly string[]>([
  'pixelRatio', 'msaa', 'tiles3dDetail', 'terrainDetail', 'imageryDetail',
  'tilesCacheBytes', 'shadows', 'atmosphere', 'milkyWay', 'particles',
  'models', 'postFx', 'targetFps',
]);

export interface RendererContract {
  renderer: {
    id: string;
    contractVersion: string;
    capabilities: RendererCapabilities;
    canvas: HTMLCanvasElement;
    frame: unknown;
    globe: unknown;
    draw: unknown;
    camera: unknown;
    query: unknown;
    input: unknown;
    effects: unknown;
    credits: unknown;
    quality: unknown;
    capture: unknown;
    readPixels: unknown;
    whenSettled: Promise<void>;
    resize: () => void;
    releaseUnused: () => void;
    on: (_event: string, _listener: () => void) => void;
    destroy: () => void;
  };
  frame: {
    on: (_event: string, _listener: () => void) => void;
    requestRender: () => void;
    holdContinuous: () => void;
    onHeldChange: () => void;
    mode: string;
    diagnostics: unknown;
    suspend: () => void;
    renderNow: () => void;
    renderOnce: () => void;
    setTargetFps: (_fps: number) => void;
    setTime: (_time: number) => void;
    time: number;
    onHoldsChange: () => void;
  };
  globe: {
    setBase: (_base: string) => void;
    setPhotoreal: (enabled: boolean) => void;
    setTerrain: (enabled: boolean) => void;
    setGlobeVisible: (visible: boolean) => void;
    imagery: unknown;
    imageryAdd: (layer: unknown) => void;
    imageryList: () => unknown[];
    sky: unknown;
    skyGet: () => unknown;
    skySet: (config: unknown) => void;
    isSettled: () => boolean;
    on: (_event: string, _listener: () => void) => void;
    isGlobeVisible: boolean;
    surfaceVersion: string;
    setSurfaceShading: (shading: unknown) => void;
    imageryGetSplit: () => unknown;
    imagerySetSplit: (split: unknown) => void;
    weather: unknown;
    weatherGet: () => unknown;
    weatherSet: (config: unknown) => void;
  };
  draw: {
    icons: unknown;
    points: unknown;
    lines: unknown;
    shapes: unknown;
    atlas: unknown;
    clampState: unknown;
    on: (_event: string, _listener: () => void) => void;
    setPrefixAlpha: (alpha: number) => void;
    models: unknown;
    quads: unknown;
    meshes: unknown;
    field: unknown;
    views: unknown;
  };
  camera: {
    pose: unknown;
    setView: (view: unknown) => void;
    setFov: (fov: number) => void;
    viewRectangle: (rect: unknown) => void;
    flyTo: (target: unknown) => void;
    flyToBounds: (bounds: unknown) => void;
    cancelFlight: () => void;
    flying: boolean;
    lookAt: (target: unknown) => void;
    release: () => void;
    follow: (target: unknown) => void;
    followed: unknown;
    followFramed: () => void;
    followOffset: unknown;
    followOffsetGet: () => unknown;
    followOffsetSet: (offset: unknown) => void;
    controls: unknown;
    controlsEnabled: boolean;
    controlsSuspend: () => void;
    controlsEnableTilt: (enabled: boolean) => void;
    controlsEnableRotate: (enabled: boolean) => void;
    controlsEnableZoom: (enabled: boolean) => void;
    controlsMinDistance: number;
    controlsMaxDistance: number;
    controlsCoast: unknown;
    controlsCoastDrag: unknown;
    controlsCoastZoom: unknown;
  };
}

export const contractsModule = {
  CAPABILITIES,
  QUALITY_KEYS,
  CONTRACT_VERSION,
};
