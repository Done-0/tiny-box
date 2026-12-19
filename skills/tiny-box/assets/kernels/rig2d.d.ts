export type RenderStyleName = 'cel-comic' | 'painterly-soft' | 'hi-bit-pixel' | 'noir-ink';
export type MotionPresetName = 'balanced-60' | 'combat-60' | 'heavy-60' | 'snappy-ui-60';
export type CadenceName = '60' | '24' | '12';
export type EntityKind = 'character' | 'prop' | 'scene';

export interface DnaFieldSchema {
  key: string;
  label: string;
  type: 'range' | 'color' | 'select';
  min?: number;
  max?: number;
  step?: number;
  options?: Array<{ value: string; label: string }>;
}

export interface StateMeta {
  label: string;
  duration: number;
  loop?: boolean;
  nextState?: string;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface RectBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CompositorPart {
  points?: Point2D[];
  pathFn?: (ctx: CanvasRenderingContext2D) => void;
  fill?: string;
  z?: number;
  detailFn?: (ctx: CanvasRenderingContext2D) => void;
}

export interface EntityDefinition {
  id: string;
  displayName: string;
  category?: string;
  entityKind?: EntityKind;
  renderer?: 'canvas-2d' | 'three-3d';
  logicalWidth: number;
  logicalHeight: number;
  defaultState: string;
  defaultStyle?: RenderStyleName;
  defaultMotionPreset?: MotionPresetName;
  states: Record<string, StateMeta>;
  defaultDna: Record<string, any>;
  dnaSchema: DnaFieldSchema[];
  createRig: (actor: CharacterActor) => any;
  updatePose: (actor: CharacterActor, dt: number, signals?: any, overrides?: any) => any;
  renderCharacter: (
    actor: CharacterActor,
    ctx: CanvasRenderingContext2D,
    opts: { width: number; height: number; scale: number; style: RenderStyleName }
  ) => void;
  onPointer?: (actor: CharacterActor, type: string, lx: number, ly: number) => string | void;
  onStateChange?: (actor: CharacterActor, prev: string, next: string) => void;
  onDnaChange?: (actor: CharacterActor, dna: Record<string, any>) => void;
  onInteract?: (actor: CharacterActor, zone: string, gesture: string, payload?: any) => any;
}

export declare const clamp: (v: number, lo: number, hi: number) => number;
export declare const lerp: (a: number, b: number, t: number) => number;
export declare const smoothstep: (e0: number, e1: number, x: number) => number;
export declare const easeOutCubic: (t: number) => number;
export declare const easeOutBack: (t: number) => number;
export declare const easeInOutSine: (t: number) => number;
export declare const loopHarmonic: (time: number, cycleDuration?: number, k?: number) => number;

export declare function parseHexRgb(hex: string): [number, number, number];
export declare function darkenHex(hex: string, factor?: number): string;
export declare function lightenHex(hex: string, amount?: number): string;
export declare function noirToneHex(hex: string, opts?: { accentHex?: string }): string;
export declare function rgbaHex(hex: string, alpha?: number): string;
export declare function evalKeyframeTrack(keys: Array<{ t: number; v: number }>, t: number): number;

export declare function traceRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void;
export declare function tracePolygon(ctx: CanvasRenderingContext2D, pts: Point2D[]): void;
export declare function traceSmoothPolygon(ctx: CanvasRenderingContext2D, pts: Point2D[]): void;
export declare function traceOpenCurve(ctx: CanvasRenderingContext2D, pts: Point2D[]): void;
export declare function traceTaperedSegment(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, rA: number, rB: number): void;
export declare function traceContinuousLimbChain(ctx: CanvasRenderingContext2D, pts: Point2D[], radii: number[]): void;
export declare function renderEmissiveGlow(ctx: CanvasRenderingContext2D, x: number, y: number, radiusX: number, radiusY: number, hex: string, intensity?: number, rotation?: number): void;

export declare function solveTwoBoneIK(
  rootX: number, rootY: number, targetX: number, targetY: number,
  len1: number, len2: number, bendDir?: number
): { jointX: number; jointY: number; endX: number; endY: number; angle1: number; angle2: number };
export declare function sampleFourPhaseGait(phase: number, opts?: Record<string, number>): Record<string, number>;
export declare function projectSphericalParallax(nx: number, ny: number, radiusX: number, radiusY: number): { x: number; y: number; scale: number };

export declare class FKChain {
  constructor(lengths: number[], baseAngles?: number[]);
  solve(rootX: number, rootY: number, angles: number[]): Point2D[];
}

export declare class PhaseWaveChain {
  constructor(count: number, segLen: number, opts?: Record<string, any>);
  update(rootX: number, rootY: number, dt: number, opts?: Record<string, any>): Point2D[];
  getPolygon(radii: number[]): Point2D[];
}

export declare class ParticlePool {
  constructor(capacity?: number);
  spawn(spec: Record<string, any>): void;
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D): void;
  clear(): void;
}

export declare const RENDER_PIPELINES: Record<RenderStyleName, { label: string }>;
export declare const MOTION_PRESETS: Record<MotionPresetName, { label: string; stiffnessScale: number; dampingScale: number; hitstopSec: number; squashGain: number }>;
export declare const CADENCE_MODES: Record<CadenceName, { label: string; fps: number }>;

export declare class Spring {
  value: number;
  target: number;
  vel: number;
  constructor(initial?: number, stiffness?: number, damping?: number);
  step(dt: number, stiffnessScale?: number, dampingScale?: number): number;
  impulse(dv: number): void;
  snap(v: number): void;
}

export declare class SpringBank {
  constructor(specs: Record<string, { value?: number; stiffness?: number; damping?: number }>);
  step(dt: number, stiffnessScale?: number, dampingScale?: number): void;
  get(name: string): number;
  setTarget(name: string, target: number): void;
  impulse(name: string, dv: number): void;
  snap(name: string, value: number): void;
}

export declare class SignalBus {
  constructor(initial?: Record<string, number>);
  set(key: string, value: number): void;
  patch(map: Record<string, number>): void;
  get(key: string, fallback?: number): number;
  step(dt: number): void;
}

export declare class LayeredPoseMixer {
  constructor();
  setLayer(name: string, pose: Record<string, number>, weight?: number): void;
  resolve(base: Record<string, number>): Record<string, number>;
}

export declare class PixelArtPostProcessor {
  constructor(gridW?: number, gridH?: number);
  resize(gridW: number, gridH: number): void;
  renderLayered(
    targetCtx: CanvasRenderingContext2D,
    logicalW: number,
    logicalH: number,
    drawSilhouetteFn: (ctx: CanvasRenderingContext2D, scale: number) => void,
    drawDetailsFn?: (ctx: CanvasRenderingContext2D, scale: number, gridW: number, gridH: number) => void,
    opts?: { gridW?: number; isDark?: boolean }
  ): void;
}

export declare class UnionOutlineCompositor {
  constructor(logicalW?: number, logicalH?: number);
  render(ctx: CanvasRenderingContext2D, parts: CompositorPart[], opts?: Record<string, any>): void;
}

export declare class CharacterActor {
  def: EntityDefinition;
  rig: any;
  dna: Record<string, any>;
  state: string;
  style: RenderStyleName;
  facing: number;
  isDark: boolean;
  logicalW: number;
  logicalH: number;
  signals: SignalBus;
  constructor(def: EntityDefinition, opts?: Record<string, any>);
  setState(state: string, opts?: { loop?: boolean; force?: boolean }): void;
  setStyle(style: RenderStyleName): void;
  setMotionPreset(preset: MotionPresetName): void;
  setCadence(cadence: CadenceName): void;
  setFacing(dir: number): void;
  setTheme(isDark: boolean): void;
  setDna(patch: Record<string, any>): void;
  setPointer(nx: number, ny: number, active?: boolean): void;
  interact(zone: string, gesture?: string, payload?: any): any;
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D, opts?: { scale?: number }): void;
  exportDna(): Record<string, any>;
}

export declare function buildSpriteAtlasLayout(def: EntityDefinition, opts?: Record<string, any>): {
  sheetWidth: number;
  sheetHeight: number;
  frameCount: number;
  atlas: { frames: Record<string, any>; animations: Record<string, string[]>; meta: Record<string, any> };
};
export declare function bakeSpriteSheet(def: EntityDefinition, opts?: Record<string, any>): {
  canvas: HTMLCanvasElement;
  atlas: Record<string, any>;
  frameCount: number;
};
export declare class Gif89aEncoder {
  constructor(width: number, height: number, delayCs?: number, opts?: { transparent?: boolean });
  addFrame(rgba: Uint8ClampedArray): void;
  encode(): Uint8Array;
}
export declare function buildStoreZip(files: Array<{ name: string; content?: string; bytes?: Uint8Array }>): Blob;
export declare function getSupportedVideoFormats(): Array<{ format: string; ext: string; label: string; mime: string }>;
export declare function recordPromoReel(
  sourceCanvas: HTMLCanvasElement,
  opts?: {
    durationMs?: number;
    fps?: number;
    bgColor?: string;
    onBeforeCapture?: () => void;
    onProgress?: (progress: number) => void;
  }
): Promise<{ blob: Blob; ext: string; mimeType: string; width: number; height: number }>;
export declare function createEntityElementClass(def: EntityDefinition): typeof HTMLElement;

export type EntityDimension = '2d' | '3d';
export type EntityArchetype = 'character' | 'prop' | 'architecture' | 'world';

export interface ParamSpec {
  label: string;
  type: 'range' | 'color' | 'toggle' | 'select';
  default: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: Array<string | { value: string; label: string }>;
}

export interface UnifiedEntityConfig {
  id: string;
  title: string;
  dimension: EntityDimension;
  archetype: EntityArchetype;
  canvas?: [number, number];
  states: Record<string, { label: string; duration?: number; loop?: boolean; next?: string }>;
  params: Record<string, ParamSpec>;
  setup: (ctx: { actor: CharacterActor }) => any;
  update: (ctx: { actor: CharacterActor; rig: any; dt: number; time: number; state: string; stateTime: number; params: Record<string, any> }) => void;
  render: (ctx: { actor: CharacterActor; rig: any; ctx: CanvasRenderingContext2D; params: Record<string, any>; width: number; height: number; scale: number; style: RenderStyleName }) => void;
  interact?: (ctx: { actor: CharacterActor; rig: any; kind: 'down' | 'move' | 'up' | 'look'; x: number; y: number; params: Record<string, any> }) => string | void;
}

export declare function measureActorOpticalBounds(
  def: EntityDefinition | UnifiedEntityConfig,
  opts?: { isDark?: boolean; style?: RenderStyleName; params?: Record<string, any>; facing?: number; state?: string }
): { cx: number; cy: number; w: number; h: number };

export declare function normalizeEntityDefinition(raw: any): EntityDefinition;
