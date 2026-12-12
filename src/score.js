import {
  Geometry,
  Box,
  Torus,
  Cylinder,
  Sphere,
  RoundedBox,
  Camera,
  Scene,
  Group,
  Material,
  Mesh,
  InstancedMesh,
  basis,
  compose,
  unit,
  cross,
  rgb
} from './index.js'

const { sin, cos, sqrt, PI, abs, pow, sign, round, floor, max, min } = Math,
  TAU = 2 * PI
const mul = (a, k) => a.map((x) => x * k)
const plus = (a, b) => a.map((x, i) => x + b[i])
const mix = (a, b, t) => plus(mul(a, 1 - t), mul(b, t))
const forms = {
  fold: 320,
  bloom: 850,
  knot: 360,
  tide: 4096,
  orbit: 48,
  dust: 12000,
  box: 1,
  sphere: 1,
  cylinder: 1,
  torus: 1
}

export const gallery = [
  {
    form: 'fold',
    count: 156,
    twist: 3,
    depth: 0.76,
    color: '#ff3905',
    accent: '#fff6e8',
    metal: 0.38,
    speed: 1,
    view: [-0.38, 0.42, 1]
  },
  {
    form: 'bloom',
    count: 460,
    twist: 2,
    depth: 0.72,
    color: '#224ac5',
    accent: '#aeffff',
    metal: 0.65,
    speed: 1,
    view: [0, 0.12, 1]
  },
  {
    form: 'knot',
    count: 210,
    twist: 3,
    depth: 0.6,
    color: '#612afb',
    accent: '#ff9cf9',
    metal: 0.38,
    speed: 1,
    view: [0.25, 0.25, 1.14]
  },
  {
    form: 'tide',
    count: 2304,
    twist: 4,
    depth: 0.6,
    color: '#00645c',
    accent: '#aaffca',
    metal: 0.38,
    speed: 1,
    view: [0.65, 0.55, 0.95]
  },
  {
    form: 'orbit',
    count: 14,
    twist: 2,
    depth: 0.62,
    color: '#fe680d',
    accent: '#ffed9a',
    metal: 0.82,
    speed: 1,
    view: [-0.5, 0.52, 1]
  },
  {
    form: 'dust',
    count: 8200,
    twist: 3,
    depth: 0.72,
    color: '#c41642',
    accent: '#ffddd2',
    metal: 0.15,
    speed: 1,
    view: [0, 0.15, 1]
  }
]

const fail = (key) => {
  throw Error('Invalid recipe field: ' + key)
}
const range = (n, l, h) => Number.isFinite(n) && n >= l && n <= h
const vector = (a, l, h) => Array.isArray(a) && a.length === 3 && [...a].every((n) => range(n, l, h))
const record = (o) => o && typeof o === 'object' && !Array.isArray(o)

export function validate(data) {
  if (!record(data)) fail('root')
  const layers = data.layers ?? [data]
  if (!Array.isArray(layers) || !layers.length || layers.length > 6) fail('layers')
  if ('layers' in data) {
    for (const k of Object.keys(data)) if (!['layers', 'view', 'speed'].includes(k)) fail(k)
    if (data.layers == null) fail('layers')
  }
  if ('view' in data && (!vector(data.view, -12, 12) || !range(data.view[2], 0.25, 3))) fail('view')
  if ('speed' in data && !range(data.speed, -4, 4)) fail('speed')
  for (const layer of layers) {
    if (
      !record(layer) ||
      !Object.hasOwn(layer, 'form') ||
      typeof layer.form !== 'string' ||
      !Object.hasOwn(forms, layer.form)
    )
      fail('form')
    for (const [k, v] of Object.entries(layer)) {
      if (k === 'form' || (layer === data && (k === 'view' || k === 'speed'))) continue
      if (k === 'count' && Number.isInteger(v) && range(v, 1, forms[layer.form])) continue
      if (['depth', 'metal'].includes(k) && range(v, 0, 1)) continue
      if (k === 'twist' && Number.isInteger(v) && range(v, -12, 12)) continue
      if (['color', 'accent'].includes(k) && typeof v === 'string' && /^#[a-f0-9]{6}$/i.test(v)) continue
      if (k === 'scale' && vector(v, 0.01, 8)) continue
      if (['position', 'rotation', 'spin'].includes(k) && vector(v, -12, 12)) continue
      fail(k)
    }
  }
  return data
}

export function encode(data) {
  return btoa(JSON.stringify(validate(data)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}
export function decode(s) {
  if (s.length > 8192) fail('length')
  return validate(JSON.parse(atob(s.replaceAll('-', '+').replaceAll('_', '/'))))
}

// A beveled superellipse extruded along local Z. Color variation across the
// chamfer makes a stack of closely spaced blades catch light at the edges.
function blade(aspect, power, thickness, rounding, steps = 64) {
  const pos = [],
    norm = [],
    idx = [],
    colors = []
  const exp = (x, e) => sign(x) * pow(abs(x), e)
  const rings = [
    [-1, 0, 0, 0.03],
    [-1, 0.68, 0, 0.058],
    [-1, 1 - rounding, 0, 0.52],
    [-0.76, 1 - rounding * 0.24, 0.62, 0.86],
    [0, 1, 1, 1],
    [0.76, 1 - rounding * 0.24, 0.62, 0.86],
    [1, 1 - rounding, 0, 0.52],
    [1, 0.68, 0, 0.058],
    [1, 0, 0, 0.03]
  ]
  rings.forEach(([z, r, w, c], j) => {
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * TAU,
        x = exp(cos(a), power),
        y = exp(sin(a), power)
      const normal = unit([exp(cos(a), 2 - power), exp(sin(a), 2 - power) / aspect, 0])
      pos.push(r * x, r * y * aspect, z * thickness)
      norm.push(...unit([normal[0] * w, normal[1] * w, z]))
      colors.push(c, c ** 1.25, c ** 1.5)
      if (j) {
        const l = (j - 1) * steps + i,
          h = (j - 1) * steps + ((i + 1) % steps)
        if (j > 1) idx.push(l, h, h + steps)
        if (j < rings.length - 1) idx.push(l, h + steps, l + steps)
      }
    }
  })
  const g = new Geometry(pos, norm, idx)
  g.colors = new Float32Array(colors)
  return g
}

function orient(tangent, hint, angle) {
  const z = unit(tangent),
    y = unit(cross(z, hint)),
    x = unit(cross(y, z))
  return [plus(mul(x, cos(angle)), mul(y, sin(angle))), plus(mul(y, cos(angle)), mul(x, -sin(angle))), z]
}
const knots = (a, d, k) => [
  (1 + 0.34 * cos(k * a)) * cos(2 * a),
  (1 + 0.34 * cos(k * a)) * sin(2 * a),
  (0.28 + 0.34 * d) * sin(k * a)
]

function populate(group, spec) {
  const { form } = spec
  const {
    count: n = 1,
    twist: k = 2,
    depth: d = 0.5,
    color = '#ff571b',
    accent = color,
    metal = 0.35
  } = { ...gallery.find((p) => p.form === form), ...spec }
  const a = rgb(color),
    b = rgb(accent)
  const mat = new Material({ metalness: metal, roughness: 0.27 })
  const make = (g) => {
    const mesh = new InstancedMesh(g, mat, n)
    group.add(mesh)
    return mesh
  }
  if (form === 'fold' || form === 'knot') {
    const knot = form === 'knot'
    mat.glow = knot ? 0.22 : 0.24
    const g = blade(
      knot ? 0.92 : 0.45,
      knot ? 1 : 0.42,
      (1 / n) * (knot ? 4.8 : 3.1),
      0.052,
      knot ? 32 : 48
    )
    const mesh = make(g)
    const path = knot
      ? (t) => knots(t, d, k)
      : (t) => [1.16 * cos(t), 1.16 * sin(t), d * 0.58 * sin(2 * t + 0.45)]
    return (time) => {
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU,
          center = path(t),
          tangent = plus(path(t + 0.001), mul(path(t - 0.001), -1))
        const [x, y, z] = orient(tangent, [center[0], center[1], 0], (t * k) / 2 + time * 0.265 + 0.32)
        const r = knot ? 0.3 : 0.86
        const hue = 0.5 + 0.5 * cos((knot ? 3 : 2) * t - time * 0.42 + 0.3)
        mesh.setAt(i, basis(mul(x, r), mul(y, r), z, center), mix(a, b, hue ** 2.5))
      }
      group.rotation[2] = 0.34 + 0.36 * sin(time * 0.27)
    }
  }
  if (form === 'bloom') {
    const mesh = make(new Sphere(1, 12, 8))
    return (time) => {
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n,
          z = 1 - 2 * f,
          r = sqrt(1 - z * z),
          t = i * 2.39996323
        const p = [r * cos(t), r * sin(t), z],
          [x, y] = orient(p, [0, 0, 1], k * f + time * 0.3)
        const pulse = sin(f * k * TAU - time * 1.25)
        const h = 0.19 + 0.18 * d * (1 + pulse),
          w = 2.2 / sqrt(n)
        mesh.setAt(
          i,
          basis(mul(x, w), mul(y, w * 0.44), plus(mul(p, h), mul(x, 0.34)), mul(p, 1.14 + h * 0.74)),
          mix(a, b, (pulse + 1) * 0.5)
        )
      }
      group.rotation[1] = time * 0.16
    }
  }
  if (form === 'tide') {
    const mesh = make(new RoundedBox(1, 1, 1, 0.05, 1)),
      cols = round(sqrt(n)),
      width = 3.1 / cols
    return (time) => {
      for (let i = 0; i < n; i++) {
        const x = ((i % cols) - (cols - 1) / 2) * width,
          z = (floor(i / cols) - (Math.ceil(n / cols) - 1) / 2) * width
        const wave =
          0.5 + 0.25 * (cos(k * x + sin(k * z * 0.7 + time)) + sin(k * z - time * 1.4 + cos(x * 3)))
        const h = 0.15 + wave * (0.25 + 1.3 * d)
        mesh.setAt(
          i,
          compose([x, h * 0.5 - 0.55, z], [0, 0, 0], [width * 0.77, h, width * 0.77]),
          mix(a, b, wave * wave)
        )
      }
    }
  }
  if (form === 'orbit') {
    const mesh = make(new Torus(1, 0.36 / n, 100, 12))
    group.add(new Mesh(new Sphere(0.38, 64, 32), new Material({ color: accent, metalness: metal })))
    return (time) => {
      for (let i = 0; i < n; i++) {
        const f = i / n,
          r = 0.56 + 1.26 * f
        mesh.setAt(
          i,
          compose(
            [0, 0, 0],
            [k * f + 0.4 * time, sin(f * TAU + time * 0.52) * d * 2, f * PI],
            [r, r, r * 1.25]
          ),
          mix(a, b, f)
        )
      }
    }
  }
  if (form === 'dust') {
    const mesh = make(new Sphere(1, 6, 4))
    mat.glow = 0.35
    for (let i = 1; i <= n; i++) {
      const t = i * 2.399963,
        f = i / n,
        r = 1.1 + 0.47 * sin(k * t + 11 * f) * d + 0.3 * sin(i * 7.7)
      const p = [r * cos(t), r * sin(t), 0.67 * cos(t * 2 + 5 * f) + 0.33 * sin(i * 2.13)]
      const w = 0.007 + 0.037 * (0.5 + 0.5 * cos(i * 24)) ** 7
      mesh.setAt(i - 1, compose(p, undefined, [w, w, w]), mix(a, b, f))
    }
    return (time) => {
      group.rotation = [time * 0.14, 0.55 * cos(time * 0.31), time * 0.18]
    }
  }
  mat.color = color
  group.add(new Mesh(new { box: Box, sphere: Sphere, cylinder: Cylinder, torus: Torus }[form](), mat))
  return () => {}
}

export function buildScene(data) {
  validate(data)
  const scene = new Scene(),
    camera = new Camera({ fov: 31, position: [0, 0, 8] })

  const steps = (data.layers ?? [data]).map((spec) => {
    const node = new Group(),
      group = new Group()
    for (const key of ['position', 'rotation', 'scale']) if (spec[key]) node[key] = [...spec[key]]
    scene.add(node.add(group))
    const step = populate(group, spec)
    return (t) => {
      if (spec.spin) node.rotation = plus(spec.rotation ?? [0, 0, 0], mul(spec.spin, t))
      step(t)
    }
  })
  function update(seconds) {
    const [yaw, pitch, zoom] = data.view ?? [0, 0, 1]
    const t = seconds * (data.speed ?? 1)
    scene.rotation = [pitch, yaw, 0]
    scene.scale = [zoom, zoom, zoom]
    for (const step of steps) step(t)
  }
  update(0)
  return { scene, camera, update }
}
