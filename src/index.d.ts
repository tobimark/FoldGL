export type Vec3 = [x: number, y: number, z: number]
/** Column-major matrix. Translation occupies indices 12, 13 and 14. */
export type Mat4 = [
  number, number, number, number,
  number, number, number, number,
  number, number, number, number,
  number, number, number, number
]
/** Use six hexadecimal digits after the # prefix. */
export type HexColor = `#${string}`
/** Hex string or red, green and blue components in [0, 1]. */
export type Color = HexColor | Vec3

type VectorInput = Readonly<Vec3>
type MatrixInput = Readonly<Mat4> | Float32Array
export function rgb(color: Color): Vec3
export function dot(a: VectorInput, b: VectorInput): number
export function cross(a: VectorInput, b: VectorInput): Vec3
export function unit(a: VectorInput): Vec3
export function basis(x: VectorInput, y: VectorInput, z: VectorInput, position: VectorInput): Mat4
/** Scale, rotate around X, Y, Z in radians, then translate. */
export function compose(position?: VectorInput, rotation?: VectorInput, scale?: VectorInput): Mat4
export function multiply(a: MatrixInput, b: MatrixInput): Mat4
export function lookAt(position: VectorInput, target: VectorInput, up?: VectorInput): Mat4

export type CameraOptions = Partial<Pick<Camera, 'position' | 'target' | 'up' | 'fov' | 'near' | 'far' | 'height'>>
export class Camera {
  constructor(options?: CameraOptions)
  position: Vec3
  target: Vec3
  up: Vec3
  /** Vertical field of view in degrees. Defaults to 45. */
  fov: number
  near: number
  far: number
  /** A positive height selects orthographic projection. Zero selects perspective. */
  height: number
  projection(aspect: number): Mat4
  view(): Mat4
}

/** XYZ positions, unit normals and counterclockwise triangle indices. */
export class Geometry {
  constructor(positions: ArrayLike<number>, normals: ArrayLike<number>, indices: ArrayLike<number>)
  positions: Float32Array
  normals: Float32Array
  indices: Uint32Array
  /** Optional RGB triples per vertex, multiplied by the material color. */
  colors?: Float32Array
}
/** XY plane facing +Z. */
export class Plane extends Geometry {
  constructor(width?: number, height?: number)
}
export class Box extends Geometry {
  constructor(width?: number, height?: number, depth?: number)
}
/** Radius is clamped to half the shortest side. Segments per half bevel default to 3. */
export class RoundedBox extends Geometry {
  constructor(width?: number, height?: number, depth?: number, radius?: number, segments?: number)
}
export class Sphere extends Geometry {
  constructor(radius?: number, segments?: number, rings?: number)
}
/** Major circle in the XY plane. */
export class Torus extends Geometry {
  constructor(radius?: number, tube?: number, segments?: number, sides?: number)
}
/** Y-axis cylinder. Set one end radius to zero for a cone. */
export class Cylinder extends Geometry {
  constructor(top?: number, bottom?: number, height?: number, segments?: number)
}

export class Group {
  position: Vec3
  /** Euler angles in radians. */
  rotation: Vec3
  scale: Vec3
  /** When set, this local matrix overrides position, rotation and scale. */
  matrix?: Mat4 | null
  visible: boolean
  children: Group[]
  parent: Group | null
  /** Reparents each child and throws on cycles. */
  add(...nodes: Group[]): this
  remove(node: Group): this
  /** Visit this node and its descendants in world space, skipping hidden subtrees. */
  walk(visit: (node: Group, world: Mat4) => void, parent?: MatrixInput): void
}
export class Scene extends Group {
  /** A null background clears to transparent black. */
  background: Color | null
  /** Camera-relative direction toward the key light. */
  light: Vec3
  intensity: number
}
export type MaterialOptions = Partial<Material>
export class Material {
  constructor(options?: MaterialOptions)
  color: Color
  roughness: number
  metalness: number
  glow: number
  mode: 'studio' | 'normal' | 'flat'
}
export class Mesh extends Group {
  constructor(geometry: Geometry, material?: Material)
  geometry: Geometry
  material: Material
}
export class InstancedMesh extends Mesh {
  constructor(geometry: Geometry, material: Material | undefined, count: number)
  readonly count: number
  readonly instances: Float32Array
  readonly revision: number
  /** Set a zero-based instance's affine transform and tint. The default tint is white. */
  setAt(index: number, matrix: MatrixInput, color?: Color): this
}

export interface RenderInfo {
  calls: number
  /** Submitted triangles across all instances, before culling. */
  triangles: number
}
export class Renderer<C extends HTMLCanvasElement | OffscreenCanvas = HTMLCanvasElement | OffscreenCanvas> {
  constructor(canvas: C, options?: WebGLContextAttributes)
  readonly canvas: C
  readonly gl: WebGL2RenderingContext
  readonly program: WebGLProgram
  /** Last frame's counters. Undefined before the first render. */
  readonly info?: RenderInfo
  resize(width: number, height: number, dpr?: number): this
  prepare(node: Mesh): void
  render(scene: Scene, camera: Camera): RenderInfo
  release(node: Mesh): void
  dispose(): void
}
