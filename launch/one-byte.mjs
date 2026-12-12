// Node 22+, no install. From the FoldGL repository root run
// node launch/one-byte.mjs > launch/results.json
import assert from 'node:assert/strict'
import { validate, buildScene } from '../src/score.js'

// Count the calls and indexed triangles the renderer would submit at t = 0.
function measure(recipe) {
  const { scene } = buildScene(recipe)
  let calls = 0
  let triangles = 0
  scene.walk((node) => {
    if (!node.geometry) return
    calls++
    triangles += (node.geometry.indices.length / 3) * (node.count ?? 1)
  })
  return { calls, triangles }
}

const seed = '{"form":"fold","count":156,"twist":3}'
const original = new TextEncoder().encode(seed)
const baseline = measure(validate(JSON.parse(seed)))
// ignoreBOM disables the decoder's special handling of a leading BOM, preserving it as text.
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
const unique = new Map()
const variants = []
let substitutions = 0

for (let index = 0; index < original.length; index++) {
  const bytes = original.slice()
  for (let byte = 0; byte <= 255; byte++) {
    if (byte === original[index]) continue
    substitutions++
    bytes[index] = byte
    let raw, recipe
    try {
      raw = decoder.decode(bytes)
      recipe = validate(JSON.parse(raw))
    } catch {
      continue
    }

    // Keep every accepted byte edit, but build each compact recipe only once.
    const compact = JSON.stringify(recipe)
    if (!unique.has(compact)) unique.set(compact, measure(recipe))
    variants.push({ position: index + 1, byte, raw, compact, ...unique.get(compact) })
  }
}

const counts = variants.map((v) => v.triangles)
const summary = {
  seed,
  seedBytes: original.length,
  seedCalls: baseline.calls,
  seedTriangles: baseline.triangles,
  substitutions,
  validVariants: variants.length,
  uniqueRecipes: unique.size,
  editablePositions: [...new Set(variants.map((v) => v.position))],
  minTriangles: Math.min(...counts),
  maxTriangles: Math.max(...counts)
}

assert.equal(summary.seedBytes, 37)
assert.equal(summary.seedCalls, 1)
assert.equal(summary.seedTriangles, 104832)
assert.equal(summary.substitutions, 37 * 255)
assert.equal(summary.validVariants, 36)
assert.equal(summary.uniqueRecipes, 30)
assert.deepEqual(summary.editablePositions, [24, 25, 26, 36])
assert.ok(!unique.has(seed))
assert.ok(variants.every((v) => v.calls === 1))
const space = variants.find((v) => v.position === 26 && v.byte === 32)
assert.equal(space.raw, '{"form":"fold","count":15 ,"twist":3}')
assert.equal(space.compact, '{"form":"fold","count":15,"twist":3}')
assert.equal(space.triangles, 10080)
assert.equal(summary.minTriangles, space.triangles)
assert.equal(summary.maxTriangles, 172032)

process.stdout.write(JSON.stringify({ summary, variants }, null, 2) + '\n')
