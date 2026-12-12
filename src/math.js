// Column-major matrices. Angles in radians except the camera's vertical FOV.
const { sin, cos, tan, PI, hypot } = Math
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = ([x, y, z], [i, j, k]) => [y * k - z * j, z * i - x * k, x * j - y * i]
export const unit = (a) => {
  const d = hypot(...a) || 1
  return a.map((x) => x / d)
}
export const basis = (x, y, z, p) => [...x, 0, ...y, 0, ...z, 0, ...p, 1]
export function compose(position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) {
  const [a, b, c] = rotation.map(cos),
    [d, e, f] = rotation.map(sin)
  const [x, y, z] = scale
  return basis(
    [b * c * x, b * f * x, -e * x],
    [(c * e * d - f * a) * y, (f * e * d + c * a) * y, b * d * y],
    [(c * e * a + f * d) * z, (f * e * a - c * d) * z, b * a * z],
    position
  )
}

export function multiply(a, b) {
  const m = []
  for (let j = 0; j < 16; j += 4)
    for (let i = 0; i < 4; i++)
      m.push(a[i] * b[j] + a[i + 4] * b[j + 1] + a[i + 8] * b[j + 2] + a[i + 12] * b[j + 3])
  return m
}

export function lookAt(p, target, up = [0, 1, 0]) {
  let z = unit(p.map((v, i) => v - target[i]))
  if (!dot(z, z)) z = [0, 0, 1]
  let x = cross(up, z)
  if (dot(x, x) < 1e-10) x = cross(Math.abs(z[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], z)
  x = unit(x)
  const y = cross(z, x)
  return [
    x[0],
    y[0],
    z[0],
    0,
    x[1],
    y[1],
    z[1],
    0,
    x[2],
    y[2],
    z[2],
    0,
    -dot(x, p),
    -dot(y, p),
    -dot(z, p),
    1
  ]
}

export class Camera {
  constructor({
    position = [0, 0, 5],
    target = [0, 0, 0],
    up = [0, 1, 0],
    fov = 45,
    near = 0.05,
    far = 100,
    height = 0
  } = {}) {
    Object.assign(this, { position, target, up, fov, near, far, height })
  }
  projection(aspect) {
    const { near: n, far: f, height: h } = this,
      d = n - f
    const s = h ? 2 / h : 1 / tan((this.fov * PI) / 360)
    return [
      s / aspect,
      0,
      0,
      0,
      0,
      s,
      0,
      0,
      0,
      0,
      h ? 2 / d : (n + f) / d,
      h ? 0 : -1,
      0,
      0,
      h ? (n + f) / d : (2 * f * n) / d,
      h ? 1 : 0
    ]
  }
  view() {
    return lookAt(this.position, this.target, this.up)
  }
}
