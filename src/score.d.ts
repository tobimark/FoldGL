import type { Camera, HexColor, Scene, Vec3 } from './index.js'

export type KineticForm = 'fold' | 'bloom' | 'knot' | 'tide' | 'orbit' | 'dust'
export type PrimitiveForm = 'box' | 'sphere' | 'cylinder' | 'torus'
export type Form = KineticForm | PrimitiveForm

interface ShapeOptions {
  /** Integer from -12 through 12. */
  twist?: number
  /** Motion or shape depth in [0, 1]. */
  depth?: number
  /** Metalness in [0, 1]. */
  metal?: number
  color?: HexColor
  accent?: HexColor
  /** Each coordinate in [-12, 12]. */
  position?: Readonly<Vec3>
  /** Initial angles in radians, each in [-12, 12]. */
  rotation?: Readonly<Vec3>
  /** Radians per second, each in [-12, 12]. */
  spin?: Readonly<Vec3>
  /** Each axis in [0.01, 8]. */
  scale?: Readonly<Vec3>
}
type Shape = ShapeOptions & (
  | {
      form: KineticForm
      /** Positive integer. Limits are fold 320, bloom 850, knot 360, tide 4096, orbit 48, dust 12000. */
      count?: number
    }
  | { form: PrimitiveForm, count?: 1 }
)
interface Playback {
  /** Angles in [-12, 12] radians and zoom in [0.25, 3]. Defaults to [0, 0, 1]. */
  view?: readonly [yaw: number, pitch: number, zoom: number]
  /** Multiplier in [-4, 4]. Negative values reverse time. Zero freezes the initial pose. */
  speed?: number
}

/** A nested form inherits playback settings from its recipe. */
export type Layer = Shape & { view?: never, speed?: never, layers?: never }
export type SingleRecipe = Playback & Shape & { layers?: never }
export type LayeredRecipe = Playback & {
  form?: never
  layers: readonly [Layer, Layer?, Layer?, Layer?, Layer?, Layer?]
}
export type Recipe = SingleRecipe | LayeredRecipe
export type Preset = Required<Playback & Pick<ShapeOptions, 'twist' | 'depth' | 'metal' | 'color' | 'accent'>> & {
  form: KineticForm
  count: number
}
export const gallery: Preset[]

/** Check keys, shape and numeric ranges. Returns the same object or throws. */
export function validate<T extends Recipe>(data: T): T
export function validate(data: unknown): Recipe
/** Validate and encode as unpadded base64url, without the leading #. */
export function encode(data: Recipe): string
/** Decode and validate up to 8192 characters, excluding the leading #. */
export function decode(fragment: string): Recipe
export interface BuiltScene {
  scene: Scene
  camera: Camera
  /** Seek to absolute elapsed seconds. The initial pose is at zero. */
  update(seconds: number): void
}
export function buildScene(data: Recipe): BuiltScene
