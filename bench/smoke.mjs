import { chromium } from 'playwright'
import assert from 'node:assert/strict'

// Keep the clock and pixel probes outside the measured programs.
export async function smoke(bundles) {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  try {
    for (const { name, source } of bundles) {
      const page = await browser.newPage()
      await page.setContent('<canvas></canvas>')
      const pixels = await page.evaluate(async (code) => {
        let nextFrame
        window.requestAnimationFrame = (fn) => {
          nextFrame = fn
        }
        const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
        await import(url)
        URL.revokeObjectURL(url)
        const gl = document.querySelector('canvas').getContext('webgl2')
        function pixel(x, y) {
          const rgba = new Uint8Array(4)
          gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
          return Array.from(rgba)
        }
        return [0, 550].map((t) => {
          const draw = nextFrame
          nextFrame = undefined
          draw(t)
          const center = pixel(320, 240)
          const corner = pixel(10, 10)
          if (gl.getError() || gl.drawingBufferWidth !== 640 || gl.drawingBufferHeight !== 480) {
            throw new Error('Invalid WebGL2 frame')
          }
          return { center, corner }
        })
      }, source)
      for (const { center, corner } of pixels) {
        assert.notDeepEqual(center, corner, name + ' rendered an empty frame')
      }
      assert.notDeepEqual(pixels[0].center, pixels[1].center, name + ' failed to animate')
      console.log(name, 'passed WebGL2 pixel probes')
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
