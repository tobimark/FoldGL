import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Geometry, Box, RoundedBox, Plane, Torus, Sphere, Cylinder } from '../src/geometry.js'

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} ≠ ${expected}`)
}

const vec = (array, index) => array.slice(3 * index, 3 * index + 3)
const sub = (a, b) => a.map((v, i) => v - b[i])
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0)
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

for (const [name, geometry, triangles] of [
  ['Box', new Box(3, 1, 2), 12],
  ['Plane', new Plane(), 2],
  ['Sphere', new Sphere(), 1216],
  ['Torus', new Torus(), 2048],
  ['Cylinder', new Cylinder(0.2, 0.5, 2), 128],
  ['Cone', new Cylinder(0), 64],
  ['Inverted cone', new Cylinder(0.5, 0), 64],
  ['RoundedBox', new RoundedBox(2, 1, 3), 588],
  ['RoundedBox without bevels', new RoundedBox(1, 1, 1, 0), 12],
  ['RoundedBox at maximum radius', new RoundedBox(1, 1, 1, 2, 2), 192]
]) {
  test(`${name} has unit normals and outward winding`, () => {
    const { positions, normals, indices } = geometry
    assert.ok(geometry instanceof Geometry)
    assert.ok(positions instanceof Float32Array)
    assert.ok(normals instanceof Float32Array)
    assert.ok(indices instanceof Uint32Array)
    assert.equal(indices.length, triangles * 3)
    assert.equal(normals.length, positions.length)
    for (let i = 0; i < positions.length / 3; i++) {
      near(Math.hypot(...vec(normals, i)), 1)
    }

    // Match by position across hard edges and duplicated seam vertices.
    const edges = new Map()
    for (let i = 0; i < triangles; i++) {
      const ids = vec(indices, i)
      const points = Array.from(ids, (k) => vec(positions, k))
      const [a, b, c] = points
      const normal = cross(sub(b, a), sub(c, a))
      for (let j = 0; j < 3; j++) {
        assert.ok(dot(normal, vec(normals, ids[j])) > 0)
        const key = [points[j].join(), points[(j + 1) % 3].join()].sort().join('/')
        edges.set(key, (edges.get(key) || 0) + 1)
      }
    }
    if (!(geometry instanceof Plane)) {
      for (const [key, count] of edges) assert.equal(count, 2, key)
    }
  })
}

test('RoundedBox preserves its extents and flat face interiors', () => {
  const { positions, normals } = new RoundedBox(4, 2, 1, 0.2, 3)
  let faceCorners = 0
  for (let i = 0; i < positions.length / 3; i++) {
    const p = vec(positions, i)
    const n = vec(normals, i)
    for (let axis = 0; axis < 3; axis++) {
      near(Math.abs(p[axis] - 0.2 * n[axis]), [1.8, 0.8, 0.3][axis])
    }
    if (n[2] === 1) {
      near(p[2], 0.5)
      faceCorners++
    }
  }
  assert.equal(faceCorners, 4)
})

test('Plane faces +Z, sphere radius and torus centerline are correct', () => {
  const plane = new Plane(2, 4)
  assert.deepEqual([...vec(plane.positions, 0)], [-1, -2, 0])
  assert.deepEqual([...vec(plane.normals, 0)], [0, 0, 1])
  const sphere = new Sphere(2)
  const torus = new Torus(2, 0.3)
  for (let i = 0; i < sphere.positions.length / 3; i++) {
    near(Math.hypot(...vec(sphere.positions, i)), 2)
  }
  for (let i = 0; i < torus.positions.length / 3; i++) {
    const [x, y, z] = vec(torus.positions, i)
    near(Math.hypot(Math.hypot(x, y) - 2, z), 0.3)
  }
})
