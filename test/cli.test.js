import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { decode } from '../src/score.js'

const cli = fileURLToPath(new URL('../scripts/fold.mjs', import.meta.url))
const recipe = { form: 'fold', count: 64 }
const input = JSON.stringify(recipe, null, 2)

function run(args, data = input) {
  const result = spawnSync(process.execPath, [cli, ...args], {
    input: data,
    encoding: 'utf8',
    windowsHide: true
  })
  assert.ifError(result.error)
  return result
}

test('check reads stdin and counts the compact recipe and rendered geometry', () => {
  const { status, stdout, stderr } = run(['check'], '\uFEFF' + input)
  assert.equal(status, 0, stderr)
  assert.equal(stderr, '')
  const result = JSON.parse(stdout)
  assert.equal(result.ok, true)
  assert.equal(result.recipeBytes, Buffer.byteLength(JSON.stringify(recipe)))
  assert.equal(result.instances, recipe.count)
  assert.equal(result.calls, 1)
  assert.ok(result.triangles > 0)
  assert.equal(result.triangles % recipe.count, 0)
})

test('check includes non-instanced meshes across layers', () => {
  const scene = { layers: [{ form: 'box' }, { form: 'cylinder' }] }
  const { status, stdout, stderr } = run(['check'], JSON.stringify(scene))
  assert.equal(status, 0, stderr)
  const { instances, triangles, calls } = JSON.parse(stdout)
  assert.equal(instances, 2)
  assert.equal(triangles, 12 + 128)
  assert.equal(calls, 2)
})

test('pack emits just the fragment accepted by the player', () => {
  const { status, stdout, stderr } = run(['pack', '-'])
  assert.equal(status, 0, stderr)
  assert.equal(stderr, '')
  assert.match(stdout.trim(), /^#[\w-]+$/)
  assert.deepEqual(decode(stdout.trim().slice(1)), recipe)
})

test('invalid input, command and path return one JSON error on stderr', () => {
  for (const [args, data] of [
    [['pack'], '{'],
    [['check'], '{"form":"bogus"}'],
    [['html'], '{"form":"bogus"}'],
    [['unknown']],
    [['check', cli + '.missing']]
  ]) {
    const { status, stdout, stderr } = run(args, data)
    assert.equal(status, 1)
    assert.equal(stdout, '')
    const result = JSON.parse(stderr)
    assert.equal(result.ok, false)
    assert.ok(result.error)
    assert.equal('stack' in result, false)
  }
})

test(
  'html embeds the player and a separate JSON data block',
  {
    skip: !existsSync(new URL('../dist/player.js', import.meta.url))
  },
  () => {
    const { status, stdout, stderr } = run(['html'])
    assert.equal(status, 0, stderr)
    assert.equal(stderr, '')
    assert.match(stdout, /^<!doctype html>/)
    assert.match(stdout, /<canvas/)
    assert.match(stdout, /FoldGL\.play\(/)
    assert.doesNotMatch(stdout, /<script[^>]*\bsrc\s*=/i)
    assert.deepEqual(JSON.parse(stdout.match(/id="recipe">(.+?)<\/script>/)[1]), recipe)
  }
)
