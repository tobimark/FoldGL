import { Renderer } from '../src/index.js'
import { buildScene, encode } from '../src/score.js'
import results from './results.json'
const $ = (q) => document.querySelector(q),
  canvas = $('canvas'),
  dialog = $('dialog')
const seed = results.summary.seed,
  variants = [...new Map(results.variants.map((x) => [x.compact, x])).values()]
const space = variants.find((x) => x.position === 26 && x.byte === 32)
const studioPath = $('#studio').getAttribute('href')
const host = location.hostname.match(/^([\w-]+)\.github\.io$/i),
  root = location.pathname.split('/')[1]
if (host && root && root !== 'launch') {
  $('#repo').hidden = false
  $('#repo').href = 'https://github.com/' + host[1] + '/' + root
}
let r,
  world,
  current = '',
  phase = 0,
  mode = -1,
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches,
  last = 0,
  dirty = true,
  timer
try {
  r = new Renderer(canvas)
} catch {
  canvas.hidden = true
  $('#error').hidden = false
  $('#pause').hidden = true
}
function size() {
  if (!r) return
  const w = canvas.clientWidth
  r.resize(w, w, Math.min(2.4, Math.max(1.6, devicePixelRatio)))
  dirty = true
}
new ResizeObserver(size).observe(canvas)
size()
function load(entry, tour = -1) {
  mode = tour
  current = entry?.raw || seed
  const recipe = JSON.parse(current)
  world = buildScene(recipe)
  dirty = true
  const caret = (entry?.position ?? 26) - 1
  const mark = document.createElement('mark')
  mark.textContent = current[caret] === ' ' ? '␣' : current[caret]
  $('#code').replaceChildren(current.slice(0, caret), mark, current.slice(caret + 1))
  $('#studio').href = studioPath + '#' + encode(recipe)
  const after = current === space.raw
  $('#toggle span').textContent = entry ? 'Restore original' : 'Swap one byte'
  $('#caption').textContent =
    mode !== -1
      ? 'Byte ' +
        entry.position +
        ' of 37. ' +
        recipe.count +
        ' blades, twist ' +
        recipe.twist +
        '. One substitution from the original.'
      : after
        ? 'The space is valid JSON whitespace. FoldGL now draws 15 blades instead of 156.'
        : 'Replace the 6 in 156 with a space. The JSON stays valid. Watch the sculpture change.'
  $('#stat').textContent = (entry?.triangles ?? 104832).toLocaleString('en-US') + ' triangles'
  $('#browse').hidden = mode < 0
  $('#explore').hidden = mode >= 0
  $('#page').textContent = String(mode + 1).padStart(2, '0') + ' / 30'
}
function toggle() {
  load(current === seed ? space : null)
}
function step(d) {
  const i = (mode + d + 30) % 30
  load(variants[i], i)
}
function pauseLabel() {
  $('#pause').textContent = playing ? 'Ⅱ' : '▶'
  $('#pause').setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation')
}
function loop(t) {
  if (playing && !document.hidden && last) {
    phase += Math.min(0.065, (t - last) / 1000)
    dirty = true
  }
  last = t
  if (dirty && r) {
    world.update(phase)
    const { calls, triangles } = r.render(world.scene, world.camera)
    if (calls !== 1 || $('#stat').textContent !== triangles.toLocaleString('en-US') + ' triangles')
      throw Error('Count mismatch')
    dirty = false
  }
  requestAnimationFrame(loop)
}
$('#toggle').onclick = canvas.onclick = toggle
$('#pause').onclick = () => {
  playing = !playing
  pauseLabel()
}
$('#proof').onclick = () => dialog.showModal()
$('#close').onclick = () => dialog.close()
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(current)
    clearTimeout(timer)
    $('#toast').textContent = 'Copied 37 bytes of JSON'
    $('#toast').hidden = false
    timer = setTimeout(() => ($('#toast').hidden = true), 1800)
  } catch {
    prompt('Copy 37 bytes', current)
  }
}
$('#explore').onclick = () => {
  load(space, variants.indexOf(space))
  $('#next').focus({ preventScroll: true })
}
$('#back').onclick = () => load(null)
$('#next').onclick = () => step(1)
$('#prev').onclick = () => step(-1)
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || dialog.open) return
  if (e.code === 'Space') {
    e.preventDefault()
    toggle()
  }
  if (mode >= 0 && e.key === 'ArrowRight') step(1)
  if (mode >= 0 && e.key === 'ArrowLeft') step(-1)
})
load(null)
pauseLabel()
requestAnimationFrame(loop)
