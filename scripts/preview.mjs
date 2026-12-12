// Optional visual feedback for an agent with local Playwright + Chromium.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { text } from 'node:stream/consumers'
import { validate } from '../src/score.js'

const [input = '-', output = 'preview.png'] = process.argv.slice(2)
let browser
try {
  const recipe = validate(
    JSON.parse(
      (input === '-' ? await text(process.stdin) : await readFile(input, 'utf8')).replace(/^\uFEFF/, '')
    )
  )
  const {
    outputFiles: [script]
  } = await build({
    entryPoints: [fileURLToPath(new URL('../src/score.js', import.meta.url))],
    bundle: true,
    format: 'iife',
    globalName: 'Recipes',
    write: false
  })
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  const page = await browser.newPage()
  await page.addScriptTag({ content: script.text })
  const result = await page.evaluate(
    async ({ data, engine }) => {
      const url = URL.createObjectURL(new Blob([engine], { type: 'text/javascript' }))
      const { Renderer } = await import(url)
      URL.revokeObjectURL(url)
      const { scene, camera, update } = Recipes.buildScene(data)
      const canvas = document.createElement('canvas'),
        s = 480
      const r = new Renderer(canvas).resize(s, s)
      const strip = document.createElement('canvas')
      strip.width = s * 3
      strip.height = s + 44
      const ctx = strip.getContext('2d', { willReadFrequently: true })
      const frames = [0, 1.5, 3].map((time, i) => {
        update(time)
        const stats = r.render(scene, camera)
        if (r.gl.getError()) throw Error('WebGL error')
        ctx.drawImage(canvas, i * s, 0)
        const pixels = ctx.getImageData(i * s, 0, s, s).data
        let visible = 0,
          edge = false
        for (let j = 0; j < s * s; j++) {
          if (pixels[j * 4 + 3] < 64) continue
          visible++
          if (j < s || j >= s * (s - 1) || j % s === 0 || j % s === s - 1) edge = true
        }
        ctx.fillStyle = '#dededf'
        ctx.font = '16px monospace'
        ctx.fillText('t = ' + time.toFixed(1) + ' s', i * s + 20, s + 19)
        return { time, ...stats, coverage: Math.round((visible * 10000) / s / s) / 100, edge }
      })
      ctx.globalCompositeOperation = 'destination-over'
      ctx.fillStyle = '#101115'
      ctx.fillRect(0, 0, strip.width, strip.height)
      return { frames, png: strip.toDataURL().split(',')[1] }
    },
    { data: recipe, engine: await readFile(new URL('../dist/foldgl.js', import.meta.url), 'utf8') }
  )
  await writeFile(output, Buffer.from(result.png, 'base64'), { flag: 'wx' })
  console.log(JSON.stringify({ ok: true, output, frames: result.frames }))
} catch (e) {
  console.error(JSON.stringify({ ok: false, error: e.message }))
  process.exitCode = 1
} finally {
  await browser?.close()
}
