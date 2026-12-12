#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { text } from 'node:stream/consumers'
import { validate, encode, buildScene } from '../src/score.js'

function inspect(recipe) {
  const { scene } = buildScene(recipe)
  let instances = 0,
    triangles = 0,
    calls = 0
  scene.walk((node) => {
    if (!node.geometry) return
    const count = node.count ?? 1
    instances += count
    triangles += (count * node.geometry.indices.length) / 3
    calls++
  })
  return {
    ok: true,
    recipeBytes: Buffer.byteLength(JSON.stringify(recipe)),
    instances,
    triangles,
    calls
  }
}

function standalone(recipe) {
  const license = readFileSync(new URL('../LICENSE', import.meta.url), 'utf8')
  const player = readFileSync(new URL('../dist/player.js', import.meta.url), 'utf8')
  // Keep the recipe inert, including strings containing an HTML end tag.
  const json = JSON.stringify(recipe).replaceAll('<', '\\u003c')
  return `<!doctype html>
<html lang="en">
<!-- FoldGL
${license}-->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>FoldGL</title>
<style>body{margin:0;background:#0d0d0f;color:white;font:16px system-ui}canvas{display:block;width:100vw;height:100dvh}</style>
<canvas aria-label="FoldGL scene"></canvas>
<script type="application/json" id="recipe">${json}</script>
<script>
${player.replace(/<\/(script)/gi, '<\\/$1')}
</script>
<script>
try {
  FoldGL.play(document.querySelector('canvas'), JSON.parse(document.getElementById('recipe').textContent))
} catch (error) {
  document.body.textContent = error.message
}
</script>
</html>`
}

try {
  const [command, file = '-'] = process.argv.slice(2)
  if (!['check', 'pack', 'html'].includes(command) || process.argv.length > 4)
    throw Error('Usage: foldgl check|pack|html [scene.json|-]')
  const input = file === '-' ? await text(process.stdin) : readFileSync(file, 'utf8')
  const recipe = validate(JSON.parse(input.replace(/^\uFEFF/, '')))
  const output =
    command === 'check'
      ? JSON.stringify(inspect(recipe))
      : command === 'pack'
        ? '#' + encode(recipe)
        : standalone(recipe)
  process.stdout.write(output + '\n', 'utf8')
} catch (error) {
  process.stderr.write(JSON.stringify({ ok: false, error: error.message }) + '\n')
  process.exitCode = 1
}
