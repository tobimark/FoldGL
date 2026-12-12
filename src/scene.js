import { compose, multiply } from './math.js'

export function rgb(color) {
  if (typeof color !== 'string') return color
  const n = parseInt(color.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255)
}

export class Group {
  position = [0, 0, 0]
  rotation = [0, 0, 0]
  scale = [1, 1, 1]
  visible = true
  children = []
  parent = null
  add(...nodes) {
    for (const node of nodes) {
      for (let p = this; p; p = p.parent) if (p === node) throw Error('Cycle in scene graph')
      node.parent?.remove(node)
      this.children.push(node)
      node.parent = this
    }
    return this
  }
  remove(node) {
    const i = this.children.indexOf(node)
    if (i >= 0) {
      this.children.splice(i, 1)
      node.parent = null
    }
    return this
  }
  walk(fn, parent) {
    if (!this.visible) return
    const local = this.matrix || compose(this.position, this.rotation, this.scale)
    const world = parent ? multiply(parent, local) : local
    fn(this, world)
    for (const child of this.children) child.walk(fn, world)
  }
}

export class Scene extends Group {
  background = null
  light = [-0.52, 0.8, 0.44]
  intensity = 1
}

export class Material {
  constructor({
    color = '#ffffff',
    roughness = 0.35,
    metalness = 0.25,
    glow = 0,
    mode = 'studio'
  } = {}) {
    Object.assign(this, { color, roughness, metalness, glow, mode })
  }
}

export class Mesh extends Group {
  constructor(geometry, material = new Material()) {
    super()
    this.geometry = geometry
    this.material = material
  }
}

// Affine matrices have a constant last row. Pack RGB there for a 64-byte stride.
export class InstancedMesh extends Mesh {
  revision = 0
  constructor(geometry, material, count) {
    super(geometry, material)
    this.count = count
    this.instances = new Float32Array(count * 16)
    const m = compose()
    for (let i = 0; i < count; i++) this.setAt(i, m)
  }
  setAt(i, m, color = [1, 1, 1]) {
    if (i < 0 || i >= this.count || !Number.isInteger(i)) throw RangeError('Bad instance index')
    const data = this.instances,
      j = i * 16,
      c = rgb(color)
    data.set(m, j)
    data[j + 3] = c[0]
    data[j + 7] = c[1]
    data[j + 11] = c[2]
    this.revision++
    return this
  }
}
