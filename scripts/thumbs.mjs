// Capture the real scene at t=0 for each gallery button.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
mkdirSync('studio/thumbs', { recursive: true })
const {
  outputFiles: [script]
} = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {Renderer} from './src/index.js'
import {gallery,buildScene} from './src/score.js'
const canvas=document.createElement('canvas'), renderer=new Renderer(canvas).resize(340,340)
const out=document.createElement('canvas')
out.width=out.height=160
const ctx=out.getContext('2d')
ctx.imageSmoothingQuality='high'
window.capture=i=>{
 const {scene,camera}=buildScene(gallery[i])
 renderer.render(scene,camera)
 ctx.clearRect(0,0,160,160)
 ctx.drawImage(canvas,0,0,160,160)
 return out.toDataURL('image/webp',.88).split(',')[1]
}`
  },
  bundle: true,
  write: false
})
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: script.text })
  for (let i = 0; i < 6; i++)
    writeFileSync(
      'studio/thumbs/' + i + '.webp',
      Buffer.from(await page.evaluate((i) => window.capture(i), i), 'base64')
    )
} finally {
  await browser.close()
}
