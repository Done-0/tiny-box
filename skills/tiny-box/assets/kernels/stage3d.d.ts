export interface UnifiedDioramaConfig<TRig = Record<string, any>> {
  id: string;
  title: string;
  dimension: '3d';
  archetype: 'prop' | 'architecture' | 'world';
  camera?: {
    fov?: number;
    target?: [number, number, number];
    yaw?: number;
    pitch?: number;
    distance?: number;
    minDistance?: number;
    maxDistance?: number;
    exposure?: number;
    fog?: number;
    background?: string;
  };
  states: Record<string, { label: string; note?: string }>;
  params: Record<string, {
    label: string;
    type: 'range' | 'color' | 'toggle';
    default: number | string | boolean;
    min?: number;
    max?: number;
    step?: number;
  }>;
  setup(ctx: { THREE: any; scene: any; api: DioramaApi; params: Record<string, any>; setSky: (top: string, mid: string, bot: string) => void }): TRig;
  update(ctx: { rig: TRig; dt: number; time: number; state: string; params: Record<string, any>; scene: any; THREE: any; setSky: (top: string, mid: string, bot: string) => void }): void;
}

export interface DioramaStateSpec {
  label: string;
  note?: string;
}

export interface DioramaDnaField {
  key: string;
  label: string;
  type: 'range' | 'color' | 'toggle';
  min?: number;
  max?: number;
  step?: number;
}

export interface DioramaApi {
  noise2D: typeof noise2D;
  fbm2D: typeof fbm2D;
  makeCanvasTexture: typeof makeCanvasTexture;
  createSkyBackdropTexture: typeof createSkyBackdropTexture;
  createCraftMaterial: typeof createCraftMaterial;
  addSubtleEdges: typeof addSubtleEdges;
  addBox: typeof addBox;
  addCylinder: typeof addCylinder;
  addLatheArtifact: typeof addLatheArtifact;
  addHangingWire: typeof addHangingWire;
  createLightGlowSprite: typeof createLightGlowSprite;
  createStageLightingRig: typeof createStageLightingRig;
  createDioramaPlinth: typeof createDioramaPlinth;
  sculptTerrainBlock: typeof sculptTerrainBlock;
  addSweptRoof: typeof addSweptRoof;
  addArchPortal: typeof addArchPortal;
  addShojiWindow: typeof addShojiWindow;
  addPaperLantern: typeof addPaperLantern;
  addInstancedMasonryPath: typeof addInstancedMasonryPath;
  addFoliageTree: typeof addFoliageTree;
  createAnimatedWaterRibbon: typeof createAnimatedWaterRibbon;
  createAtmosphericParticles: typeof createAtmosphericParticles;
  createRippleOverlaySystem: typeof createRippleOverlaySystem;
  createFullscreenRainSystem: typeof createFullscreenRainSystem;
  createEaveDripSystem: typeof createEaveDripSystem;
  createPlanarReflector: typeof createPlanarReflector;
  createCutawayRoomShell: typeof createCutawayRoomShell;
  addDisplayRack: typeof addDisplayRack;
}

export interface DioramaDefinition<TRig = Record<string, any>> {
  id: string;
  displayName: string;
  category: string;
  entityKind: 'scene';
  renderer: 'three-3d';
  bgHex: string;
  skyColor?: number;
  fogDensity?: number;
  exposure?: number;
  fov?: number;
  cameraTarget?: [number, number, number];
  defaultTheta?: number;
  defaultPhi?: number;
  defaultRadius?: number;
  minRadius?: number;
  maxRadius?: number;
  defaultState: string;
  states: Record<string, DioramaStateSpec>;
  defaultDna: Record<string, any>;
  dnaSchema: DioramaDnaField[];
  buildScene(THREE: any, scene: any, api: DioramaApi, dna: Record<string, any>): TRig;
  updateScene(
    rig: TRig,
    dt: number,
    time: number,
    state: string,
    dna: Record<string, any>,
    scene: any,
    createSkyBackdropTexture: typeof createSkyBackdropTexture,
    THREE: any
  ): void;
}

export declare const RENDER_3D_PIPELINES: Array<{ id: string; label: string }>;
export declare const LENS_3D_PRESETS: Array<{ id: string; label: string; fov: number; radiusMul: number }>;

export declare function noise2D(x: number, z: number, seed?: number): number;
export declare function fbm2D(x: number, z: number, octaves?: number, seed?: number): number;
export declare function makeCanvasTexture(THREE: any, width: number, height: number, drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, opts?: Record<string, any>): any;
export declare function createSkyBackdropTexture(THREE: any, topHex?: string, midHex?: string, botHex?: string): any;
export declare function createBoxEnvironmentMap(THREE: any, renderer: any, skyHex?: string, warmHex?: string, groundHex?: string): any;
export declare function createCraftMaterial(THREE: any, opts?: Record<string, any>): any;
export declare function addSubtleEdges(THREE: any, mesh: any, color?: number, opacity?: number, threshold?: number): any;
export declare function addBox(THREE: any, parent: any, w: number, h: number, d: number, material: any, pos?: [number, number, number], opts?: Record<string, any>): any;
export declare function addCylinder(THREE: any, parent: any, rTop: number, rBot: number, h: number, segs: number, material: any, pos?: [number, number, number], opts?: Record<string, any>): any;
export declare function addLatheArtifact(THREE: any, parent: any, profilePts: Array<[number, number]>, segs: number, material: any, pos?: [number, number, number], opts?: Record<string, any>): any;
export declare function addHangingWire(THREE: any, parent: any, p0: [number, number, number], p1: [number, number, number], sag?: number, matOrHex?: any, radius?: number): any;
export declare function createLightGlowSprite(THREE: any, colorHex: string, size?: number, opacity?: number): any;
export declare function createStageLightingRig(THREE: any, scene: any, opts?: Record<string, any>): { hemi: any; key: any; rim: any; spots: any[]; addAccentSpot(spec: Record<string, any>): any };
export declare function createDioramaPlinth(THREE: any, parent: any, opts?: Record<string, any>): any;
export declare function sculptTerrainBlock(THREE: any, parent: any, opts?: Record<string, any>): any;
export declare function addSweptRoof(THREE: any, parent: any, opts?: Record<string, any>): any;
export declare function addArchPortal(THREE: any, parent: any, opts?: Record<string, any>): any;
export declare function addShojiWindow(THREE: any, parent: any, opts?: Record<string, any>): any;
export declare function addPaperLantern(THREE: any, parent: any, opts?: Record<string, any>): any;
export declare function addInstancedMasonryPath(THREE: any, parent: any, pathPoints: Array<[number, number, number]>, opts?: Record<string, any>): any;
export declare function addFoliageTree(THREE: any, parent: any, opts?: Record<string, any>): any;
export declare function createAnimatedWaterRibbon(THREE: any, parent: any, controlPoints: Array<[number, number, number]>, opts?: Record<string, any>): { mesh: any; material: any; update(time: number, waveAmp?: number, speed?: number): void };
export declare function createAtmosphericParticles(THREE: any, parent: any, opts?: Record<string, any>): { mesh: any; material: any; update(time: number, intensity?: number): void };
export declare function createRippleOverlaySystem(THREE: any, spots: Array<[number, number]>, yLevel?: number): { group: any; update(dt: number, intensity?: number): void };
export declare function createFullscreenRainSystem(THREE: any, count?: number, span?: number, topY?: number): { lines: any; update(dt: number, intensity?: number): void };
export declare function createEaveDripSystem(THREE: any, emitPoints: Array<[number, number, number]>, opts?: Record<string, any>): { mesh: any; update(dt: number, intensity?: number): void };
export declare function createPlanarReflector(THREE: any, parent: any, opts?: Record<string, any>): { mesh: any; material: any; rt: any; setReflectivity(v: number): void; setRippleAmp(v: number): void; setBaseMap(tex: any): void; renderPass(renderer: any, scene: any, mainCam: any, time: number): void; dispose(): void };
export declare function createCutawayRoomShell(THREE: any, parent: any, opts?: Record<string, any>): any;
export declare function addDisplayRack(THREE: any, parent: any, opts?: Record<string, any>): any;

export declare class ToonOrbitController {
  theta: number;
  phi: number;
  radius: number;
  thetaGoal: number;
  phiGoal: number;
  radiusGoal: number;
  autoRotate: boolean;
  autoRotateSpeed: number;
  target: any;
  targetGoal: any;
  constructor(THREE: any, camera: any, domElement: HTMLElement, opts?: Record<string, any>);
  setImmediate(theta: number, phi: number, radius: number, targetArr?: [number, number, number]): void;
  fitToViewport(aspect: number, fovDeg: number, baseRadius: number): void;
  applyScrollProgress(progress: number, opts?: Record<string, number>): void;
  syncImmediate(): void;
  update(dt?: number): void;
  dispose(): void;
}

export declare class Diorama3DHost {
  THREE: any;
  container: HTMLElement;
  def: DioramaDefinition;
  renderer: any;
  readonly canvas: HTMLCanvasElement;
  scene: any;
  camera: any;
  orbit: ToonOrbitController;
  api: DioramaApi;
  rig: any;
  state: string;
  dna: Record<string, any>;
  paused: boolean;
  reducedMotion: boolean;
  constructor(THREE: any, container: HTMLElement, def: DioramaDefinition);
  setState(next: string): void;
  setDna(patch: Record<string, any>): void;
  setRenderMode(modeId: string): void;
  setLensPreset(lensId: string): void;
  setGridVisible(v: boolean): void;
  setEdgesVisible(v: boolean): void;
  setReducedMotion(v: boolean): void;
  bindScrollProgress(scrollEl?: HTMLElement | Window, opts?: Record<string, any>): () => void;
  resetCamera(): void;
  resize(): void;
  step(dt: number): void;
  dispose(): void;
}
