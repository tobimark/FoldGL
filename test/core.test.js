import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  Box,
  Camera,
  Group,
  InstancedMesh,
  Material,
  Mesh,
  Scene,
  compose,
  cross,
  dot,
  lookAt,
  multiply,
  unit
} from '../src/index.js'
import { buildScene, decode, encode, gallery, validate } from '../src/score.js'

// Transform a point independently of the library's matrix product.
function point(m, [x, y, z]) {
  const [a, b, c, w] = [0, 1, 2, 3].map((i) => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12])
  return [a / w, b / w, c / w]
}

function near(actual, expected) {
  assert.equal(actual.length, expected.length)
  actual.forEach((v, i) => assert.ok(Math.abs(v - expected[i]) < 1e-6, `${v} ≠ ${expected[i]}`))
}

test('right-handed transforms apply scale, XYZ rotation and translation in that order', () => {
  near(unit([0, 3, 4]), [0, 0.6, 0.8])
  near(unit([0, 0, 0]), [0, 0, 0])
  near(cross([1, 0, 0], [0, 1, 0]), [0, 0, 1])
  const matrix = compose([4, -2, 3], Array(3).fill(Math.PI / 2), [2, 3, 4])
  near(point(matrix, [1, 2, 3]), [16, 4, 1])
  near(point(multiply(matrix, compose([1, 2, 3])), [0, 0, 0]), [16, 4, 1])
})

test('lookAt maps the eye to the origin and stays orthonormal at poles and coincident points', () => {
  for (const eye of [
    [1, 2, 3],
    [0, 1, 0],
    [0, 0, 0]
  ]) {
    const m = lookAt(eye, [0, 0, 0])
    near(point(m, eye), [0, 0, 0])
    near(point(m, [0, 0, 0]), [0, 0, -Math.hypot(...eye)])
    const [x, y, z] = [0, 1, 2].map((i) => [m[i], m[i + 4], m[i + 8]])
    near([dot(x, x), dot(y, y), dot(z, z)], [1, 1, 1])
    near(cross(x, y), z)
  }
})

test('both projections map the frustum corners to WebGL clip boundaries', () => {
  const camera = new Camera({ position: [0, 0, 4], near: 1, far: 10, fov: 90 })
  const perspective = multiply(camera.projection(2), camera.view())
  near(point(perspective, [-2, -1, 3]), [-1, -1, -1])
  near(point(perspective, [20, 10, -6]), [1, 1, 1])
  camera.height = 6
  const ortho = multiply(camera.projection(2), camera.view())
  near(point(ortho, [-6, -3, 3]), [-1, -1, -1])
  near(point(ortho, [6, 3, -6]), [1, 1, 1])
})

test('scene traversal composes parent transforms, skips hidden subtrees and prevents cycles', () => {
  const scene = new Scene(),
    arm = new Group(),
    tip = new Mesh(new Box())
  arm.rotation[2] = Math.PI / 2
  tip.position[0] = 2
  scene.add(arm.add(tip))
  const nodes = new Map()
  scene.walk((node, world) => nodes.set(node, world))
  near(point(nodes.get(tip), [0, 0, 0]), [0, 2, 0])
  assert.throws(() => tip.add(scene), /cycle/i)
  assert.throws(() => arm.add(arm), /cycle/i)
  arm.visible = false
  nodes.clear()
  scene.walk((node, world) => nodes.set(node, world))
  assert.deepEqual([...nodes.keys()], [scene])
  scene.add(tip)
  assert.equal(tip.parent, scene)
  assert.equal(arm.children.length, 0)
  scene.remove(tip)
  assert.equal(tip.parent, null)
})

test('instance writes preserve other slots and pack normalized RGB without moving the translation', () => {
  const mesh = new InstancedMesh(new Box(), new Material(), 2)
  const first = mesh.instances.slice(0, 16)
  const before = mesh.revision
  mesh.setAt(1, compose([5, -2, 4]), '#ff8000')
  assert.equal(mesh.revision, before + 1)
  assert.deepEqual(mesh.instances.slice(0, 16), first)
  near(mesh.instances.slice(16), [1, 0, 0, 1, 0, 1, 0, 128 / 255, 0, 0, 1, 0, 5, -2, 4, 1])
  for (const i of [-1, 0.5, 2, NaN]) assert.throws(() => mesh.setAt(i, compose()), RangeError)
  assert.equal(mesh.revision, before + 1)
})

test('recipe validation checks per-form budgets, nested fields and finite numbers', () => {
  const limits = {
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
  for (const [form, count] of Object.entries(limits)) {
    const recipe = { form, count }
    assert.equal(validate(recipe), recipe)
    assert.throws(() => validate({ form, count: count + 1 }), /count/)
  }
  const box = { form: 'box' }
  for (const invalid of [
    null,
    [],
    {},
    Object.create(box),
    { form: 'constructor' },
    { form: '__proto__' },
    { layers: null },
    { layers: [] },
    { layers: Array(7).fill(box) },
    { layers: [box], ...box },
    { layers: [{ layers: [box] }] },
    { layers: [{ ...box, speed: 1 }] },
    { layers: [{ ...box, view: [0, 0, 1] }] }
  ])
    assert.throws(() => validate(invalid))
  for (const patch of [
    { unknown: 1 },
    { count: 0 },
    { count: 1.5 },
    { twist: 13 },
    { twist: 0.5 },
    { speed: -4.01 },
    { speed: '1' },
    { metal: NaN },
    { depth: 1.001 },
    { view: [0, 0, 0.24] },
    { scale: [1, 0, 1] },
    { position: [0, 1] },
    { position: [1, , 3] },
    { spin: [1, 1, Infinity] },
    { rotation: [13, 0, 0] },
    { color: '#fff' },
    { accent: '#ffffff00' }
  ])
    assert.throws(() => validate({ form: 'fold', ...patch }), new RegExp(Object.keys(patch)[0]))
})

test('URL fragments preserve layered recipes and revalidate untrusted input', () => {
  const layers = gallery.map(({ form }) => ({ form, color: '#89aBCd', twist: -12, scale: [0.01, 1, 8] }))
  const recipe = { layers, view: [-12, 12, 3], speed: -4 }
  const packed = encode(recipe)
  assert.match(packed, /^[A-Za-z0-9_-]+$/)
  assert.deepEqual(decode(packed), recipe)
  const invalid = { form: 'dust', count: 12001 }
  assert.throws(() => encode(invalid), /count/)
  assert.throws(() => buildScene(invalid), /count/)
  assert.throws(() => decode(btoa(JSON.stringify(invalid))), /count/)
  assert.throws(() => decode('A'.repeat(8193)), /length/)
  assert.throws(() => decode('!'))
  assert.throws(() => decode(btoa('{')))
})

test('layer spin uses absolute time, including reverse and frozen playback', () => {
  const layer = { form: 'box', rotation: [0.5, 0, 0], spin: [0, 1, -2] }
  const recipe = { layers: [layer], speed: -2, view: [0.7, 0.4, 1.5] }
  const { scene, update } = buildScene(recipe)
  near(scene.rotation, [0.4, 0.7, 0])
  near(scene.scale, [1.5, 1.5, 1.5])
  update(9)
  update(0.5)
  near(scene.children[0].rotation, [0.5, -1, 2])
  const frozen = buildScene({ ...recipe, speed: 0 })
  frozen.update(60)
  near(frozen.scene.children[0].rotation, layer.rotation)
  near(layer.rotation, [0.5, 0, 0])
})

function snapshot(player, time, count) {
  player.update(time)
  const frames = []
  player.scene.walk((node, world) => {
    if (!(node instanceof InstancedMesh)) return
    assert.equal(node.instances.length, count * 16)
    assert.ok(world.every(Number.isFinite))
    assert.ok(node.instances.every(Number.isFinite))
    frames.push({ world, data: node.instances.slice() })
  })
  assert.equal(frames.length, 1)
  return frames[0]
}

for (const recipe of gallery) {
  test(`${recipe.form} produces finite, repeatable instance data across seeks and URL reloads`, () => {
    const player = buildScene(recipe)
    const pose = (t) => snapshot(player, t, recipe.count)
    const start = pose(0)
    const later = pose(2.5)
    assert.notDeepEqual(later, start)
    assert.deepEqual(pose(0), start)
    const reloaded = buildScene(decode(encode(recipe)))
    assert.deepEqual(snapshot(reloaded, 2.5, recipe.count), later)
  })
}
