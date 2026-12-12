// Right-handed, Y up. Each triangle winds counterclockwise from outside.
export class Geometry {
  constructor(positions, normals, indices) {
    this.positions = positions instanceof Float32Array ? positions : new Float32Array(positions)
    this.normals = normals instanceof Float32Array ? normals : new Float32Array(normals)
    this.indices = indices instanceof Uint32Array ? indices : new Uint32Array(indices)
  }
}

const buffers = () => [[], [], []]

// Append a patch. A collapsed first or last row needs one triangle per cell.
function grid([p, n, index], cols, rows, sample, startPole, endPole) {
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const [position, normal] = sample(i, j)
      const a = p.length / 3,
        b = a + cols + 1
      p.push(...position)
      n.push(...normal)
      if (i < cols && j < rows) {
        if (j || !startPole) index.push(a, a + 1, b)
        if (j + 1 < rows || !endPole) index.push(a + 1, b + 1, b)
      }
    }
  }
}

function flat(i, j, x, y, z) {
  return [
    [i ? x : -x, j ? y : -y, z],
    [0, 0, 1]
  ]
}

export class Plane extends Geometry {
  constructor(width = 1, height = 1) {
    const data = buffers()
    grid(data, 1, 1, (i, j) => flat(i, j, width / 2, height / 2, 0))
    super(...data)
  }
}

function faces(extents, count, point) {
  const data = buffers()
  for (let axis = 0; axis < 3; axis++) {
    const [x, y, z] = extents
    for (const sign of [-1, 1]) {
      grid(data, count(x), count(y), (i, j) => {
        const pair = point(i, j, x, y, z)
        // Rotate the front face onto each side without reversing its winding.
        for (const v of pair) {
          v[0] *= sign
          v[2] *= sign
          for (let k = 0; k < axis; k++) v.unshift(v.pop())
        }
        return pair
      })
    }
    extents.push(extents.shift())
  }
  return data
}

export class Box extends Geometry {
  constructor(width = 1, height = 1, depth = 1) {
    super(...faces([width / 2, height / 2, depth / 2], () => 1, flat))
  }
}

export class RoundedBox extends Geometry {
  constructor(width = 1, height = 1, depth = 1, radius = 0.1, segments = 3) {
    const half = [width / 2, height / 2, depth / 2]
    const r = Math.max(0, Math.min(radius, ...half))
    const s = r ? Math.max(1, segments | 0) : 0
    // Sample both bevels and span the entire flat section with one quad.
    const count = (h) => 2 * s + (h > r)
    const edge = (i, h) => (i < s ? i / s - 1 : i > count(h) - s ? 1 - (count(h) - i) / s : 0)
    super(
      ...faces(half, count, (i, j, x, y, z) => {
        const center = [(x - r) * (i <= s ? -1 : 1), (y - r) * (j <= s ? -1 : 1), z - r]
        const v = [edge(i, x), edge(j, y), 1]
        const length = Math.hypot(...v)
        const normal = v.map((c) => c / length)
        return [normal.map((c, k) => center[k] + r * c), normal]
      })
    )
  }
}

function circle(i, steps) {
  const a = ((i % steps) * 2 * Math.PI) / steps
  return [Math.sin(a), Math.cos(a)]
}

export class Sphere extends Geometry {
  constructor(radius = 1, segments = 32, rings = 20) {
    const data = buffers()
    segments = Math.max(3, segments | 0)
    rings = Math.max(2, rings | 0)
    grid(
      data,
      segments,
      rings,
      (i, j) => {
        const [x, z] = circle(i, segments)
        const [r, y] = circle(j, rings * 2)
        const normal = j === rings ? [0, 1, 0] : [x * r, -y, z * r]
        return [normal.map((c) => c * radius), normal]
      },
      true,
      true
    )
    super(...data)
  }
}

export class Torus extends Geometry {
  constructor(radius = 1, tube = 0.28, segments = 64, sides = 16) {
    const data = buffers()
    segments = Math.max(3, segments | 0)
    sides = Math.max(3, sides | 0)
    grid(data, segments, sides, (i, j) => {
      const [y, x] = circle(i, segments)
      const [z, r] = circle(j, sides)
      const a = radius + tube * r
      return [
        [x * a, y * a, z * tube],
        [x * r, y * r, z]
      ]
    })
    super(...data)
  }
}

export class Cylinder extends Geometry {
  constructor(top = 0.5, bottom = 0.5, height = 1, segments = 32) {
    const data = buffers(),
      h = height / 2
    segments = Math.max(3, segments | 0)
    function strip(a, b, low, high, cap) {
      const slope = (a - b) / height,
        length = Math.hypot(1, slope)
      grid(
        data,
        segments,
        1,
        (i, j) => {
          const [x, z] = circle(i, segments),
            r = j ? b : a
          const n = cap ? [0, cap, 0] : [x / length, slope / length, z / length]
          return [[x * r, j ? high : low, z * r], n]
        },
        !a,
        !b
      )
    }
    strip(bottom, top, -h, h)
    if (bottom) strip(0, bottom, -h, -h, -1)
    if (top) strip(top, 0, h, h, 1)
    super(...data)
  }
}
