import { Renderer } from './index.js'
import { buildScene } from './score.js'

// Small embeddable player. The caller owns canvas CSS and decides when to stop.
export function play(canvas, recipe) {
  const renderer = new Renderer(canvas)
  const { scene, camera, update } = buildScene(recipe)
  let frame,
    time = 0,
    last,
    width,
    height
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  function loop(now) {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1
    const resize = w !== width || h !== height
    if (resize) {
      width = w
      height = h
      renderer.resize(w, h, Math.min(devicePixelRatio, 2, 2200 / Math.max(w, h)))
      camera.fov = (Math.atan(Math.tan((31 * Math.PI) / 360) * Math.max(1, h / w)) * 360) / Math.PI
    }
    if (!reduce || resize) {
      time += reduce || !last ? 0 : Math.min(now - last, 100) / 1000
      update(time)
      renderer.render(scene, camera)
    }
    last = now
    frame = requestAnimationFrame(loop)
  }
  loop(performance.now())
  return () => {
    cancelAnimationFrame(frame)
    renderer.dispose()
  }
}
