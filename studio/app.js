import { Renderer } from '../src/index.js'
import { buildScene, gallery, encode, decode, validate } from '../src/score.js'
import { icon, init } from './icons.js'

const $ = (q) => document.querySelector(q)
const canvas = $('#art'),
  panel = $('#panel'),
  content = $('#content')
const names = ['Ember Fold', 'Ice Bloom', 'Velvet Knot', 'Jade Tide', 'Solar Orbit', 'Rose Dust']
const kB = (value) => (value.gzip / 1000).toFixed(2) + ' kB'
const compact = () => JSON.stringify(recipe)
// Omitted fields use the generator defaults. Keep the starter URLs copyable.
const starters = gallery.map(({ form, view }) => ({ form, view }))
function expand(data) {
  const defaults = gallery.find((g) => g.form === data.form)
  if (data.layers) return { ...data, layers: data.layers.map(expand) }
  if (!defaults) return data
  const { speed, view, ...fields } = defaults
  return { ...fields, ...data }
}
const num = (x) => Math.round(x * 1000) / 1000
const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
const label = () => (index < 0 ? 'Custom scene' : names[index])
const file = () => label().toLowerCase().replaceAll(' ', '-')
const clone = (data) => JSON.parse(JSON.stringify(data))
const forms = { fold: 320, bloom: 850, knot: 360, tide: 4096, orbit: 48, dust: 12000 }
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
let index = 0,
  recipe,
  world,
  original,
  renderer,
  dirty = true,
  previous,
  timer,
  time = 0,
  opened,
  opener
let drag, press, zoom

function notify(msg) {
  clearTimeout(timer)
  $('#toast').textContent = msg
  $('#toast').hidden = false
  timer = setTimeout(() => ($('#toast').hidden = true), 2400)
}
function download(name, blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
async function copy(text, msg) {
  try {
    await navigator.clipboard.writeText(text)
    notify(msg)
  } catch {
    const field = document.createElement('textarea')
    field.value = text
    document.body.appendChild(field)
    field.select()
    if (document.execCommand('copy')) notify(msg)
    else window.prompt('Copy the selected text', text)
    field.remove()
  }
}

function info() {
  const stats = renderer.info
  $('#stats').innerHTML =
    compact().length +
    ' B JSON<span>·</span>' +
    stats.calls +
    ' draw call' +
    (stats.calls === 1 ? '' : 's')
  $('#home').hidden = JSON.stringify(recipe.view) === JSON.stringify(original.view)
  $('#hint').style.opacity = $('#home').hidden ? 1 : 0
  document.documentElement.style.setProperty(
    '--glow',
    recipe.color || recipe.layers?.[0]?.color || '#cccccc'
  )
}
function render() {
  world.update(time)
  renderer.render(world.scene, world.camera)
  dirty = false
}

function resize() {
  const { clientWidth: w, clientHeight: h } = canvas
  const factor = Math.min(2.2, Math.max(1.45, devicePixelRatio), 2700 / Math.max(w, h))
  renderer.resize(w, h, factor)
  const fit = w < 650 ? 1.15 : 1
  world.camera.fov =
    (Math.atan(Math.tan((Math.PI * 31) / 360) * Math.max(1, (h / w) * fit)) * 360) / Math.PI
  dirty = true
}
function frame(now) {
  if (playing && !document.hidden && !drag && previous && recipe.speed !== 0) {
    time += Math.min(0.06, (now - previous) / 1000)
    dirty = true
  }
  previous = now
  if (dirty) render()
  requestAnimationFrame(frame)
}
function play() {
  $('#toggle').innerHTML = icon(playing ? 'pause' : 'play')
  $('#toggle').title = (playing ? 'Pause' : 'Play') + ' (Space)'
  $('#toggle').setAttribute('aria-label', playing ? 'Pause' : 'Play')
}
function rebuild() {
  world = buildScene(recipe)
  resize()
  render()
  info()
}
function mount(data, reset = true) {
  validate(data)
  recipe = clone(data)
  index = gallery.findIndex((p) => p.form === data.form)
  if (reset) {
    original = clone(data)
    time = 0
  }
  $('h1').textContent = label()
  canvas.setAttribute('aria-label', label() + '. Drag to rotate and scroll to zoom.')
  $('#number').innerHTML = index < 0 ? '<b>REMIX</b>' : '<b>0' + (index + 1) + '</b> / 06'
  Array.from($('#thumbs').children).forEach((el, i) =>
    el.setAttribute('aria-pressed', String(i === index))
  )
  rebuild()
}
function remember() {
  try {
    history.replaceState(null, '', '#' + encode(recipe))
  } catch {}
}
function choose(i) {
  close()
  mount(starters[(i + gallery.length) % gallery.length])
  remember()
}
function load() {
  const hash = location.hash.slice(1)
  try {
    mount(hash ? decode(hash) : starters[0])
  } catch (e) {
    if (!hash) throw e
    mount(starters[0])
    notify('Invalid link. Showing the first scene.')
  }
}

function snapshot() {
  // Composite a clean, square cover at a fixed size, then restore the viewport.
  const out = document.createElement('canvas'),
    s = 1920
  out.width = out.height = s
  const ctx = out.getContext('2d')
  const g = ctx.createRadialGradient(s / 2, s * 0.45, 0, s / 2, s * 0.45, s * 0.68)
  g.addColorStop(0, '#26262a')
  g.addColorStop(1, '#0b0c0e')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, s, s)
  renderer.resize(s, s)
  world.camera.fov = 33
  render()
  ctx.drawImage(canvas, 0, 0)
  resize()
  render()
  const name = file() + '.png'
  out.toBlob((blob) => {
    if (blob) {
      download(name, blob)
      notify('PNG saved · 1920 × 1920')
    }
  })
}
function exportScene() {
  const html =
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FoldGL · ' +
    label() +
    '</title><style>body{margin:0;background:radial-gradient(ellipse at 50% 43%,#222328,#0b0c0e 81%)}canvas{display:block;width:100vw;height:100dvh}</style><canvas></canvas><script>' +
    PLAYER +
    '\nFoldGL.play(document.querySelector("canvas"),' +
    compact() +
    ')<\/script>'
  download(file() + '.html', new Blob([html], { type: 'text/html' }))
  notify('Standalone scene saved')
}
function editor() {
  content.innerHTML =
    '<textarea id="editor" aria-label="JSON recipe" spellcheck="false" autocapitalize="off"></textarea><div id="feedback" role="status"></div><div class="row"><button id="copy">' +
    icon('copy') +
    'Copy JSON</button><button id="apply" class="white">Apply changes</button></div><button class="wide" id="expand">' +
    icon('tune') +
    'Show default parameters</button><hr><strong>Remix with AI</strong><p>Give your assistant the recipe and field guide. Paste its JSON here, then apply.</p><button class="wide" id="ai">' +
    icon('star') +
    'Copy AI instructions</button><button class="wide" id="guide">' +
    icon('book') +
    'Read the guide</button>'
  const field = $('#editor'),
    fb = $('#feedback')
  const pretty = (data) =>
    JSON.stringify(data, null, 2).replace(/\[([^\[\]{}]+)\]/g, (m) =>
      m.replace(/\s/g, '').replaceAll(',', ', ')
    )
  field.value = pretty(recipe)
  function check() {
    try {
      const data = validate(JSON.parse(field.value))
      fb.textContent = JSON.stringify(data).length + ' bytes · Valid JSON recipe'
      fb.className = ''
      return data
    } catch (e) {
      fb.textContent = e.message
      fb.className = 'error'
    }
  }
  check()
  field.oninput = check
  $('#expand').onclick = () => {
    const data = check()
    if (data) {
      field.value = pretty(expand(data))
      check()
      field.focus()
    }
  }
  $('#copy').onclick = () => copy(field.value, 'JSON copied')
  $('#apply').onclick = () => {
    const data = check()
    if (data) {
      mount(data)
      remember()
      close()
      notify('Scene updated')
    }
  }
  field.onkeydown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#apply').click()
  }
  $('#ai').onclick = () =>
    copy(
      INSTRUCTIONS +
        '\n\nHere is my current recipe. Ask what to change if I have not supplied a request.\n' +
        JSON.stringify(expand(recipe)),
      'Instructions and JSON copied'
    )
  $('#guide').onclick = () => open('guide')
}
function share() {
  const local = location.protocol === 'file:',
    fragment = '#' + encode(recipe)
  content.innerHTML =
    '<strong>' +
    label() +
    '</strong><p>' +
    compact().length +
    ' bytes of JSON · ' +
    renderer.info.triangles.toLocaleString('en-US') +
    ' triangles</p><button class="white wide" id="link">' +
    icon('link') +
    (local ? 'Copy scene fragment' : 'Copy scene link') +
    '</button><small>' +
    (local
      ? 'Append this fragment to a hosted FoldGL URL. For a file you can send directly, save the HTML below.'
      : 'The link contains the recipe. A localhost link only works on this computer.') +
    '</small><hr><button class="wide" id="savehtml">' +
    icon('code') +
    'Save animated HTML' +
    icon('down') +
    '</button><button class="wide" id="savepng">' +
    icon('camera') +
    'Save PNG' +
    icon('down') +
    '</button><button class="wide" id="savejson">' +
    icon('down') +
    'Save JSON recipe</button><p>HTML includes the player and starts at time zero. PNG captures this pose on a square background.</p>'
  $('#link').onclick = () =>
    copy(
      local ? fragment : location.href.split('#')[0] + fragment,
      local ? 'Scene fragment copied' : 'Scene link copied'
    )
  $('#savehtml').onclick = exportScene
  $('#savepng').onclick = snapshot
  $('#savejson').onclick = () =>
    download(file() + '.json', new Blob([JSON.stringify(recipe, null, 2)], { type: 'application/json' }))
}
function tune() {
  const spec = recipe.layers?.[0] ?? recipe,
    preset = gallery.find((g) => g.form === spec.form)
  content.innerHTML =
    '<div class="row"><strong>' +
    label() +
    (recipe.layers ? ' · Layer 1' : '') +
    '</strong><span class="data" id="bytes"></span></div>'
  const inputs = preset
    ? [
        ['count', 'Count', 1, forms[spec.form], 1],
        ['twist', 'Twist', -12, 12, 1],
        ['depth', 'Depth', 0, 1, 0.01]
      ]
    : []
  inputs.push(
    ['metal', 'Metalness', 0, 1, 0.01],
    ['speed', 'Speed', -4, 4, 0.05],
    ['color', 'Base color']
  )
  if (preset) inputs.push(['accent', 'Highlight'])
  for (const [key, name, lo, hi, step] of inputs) {
    const target = key === 'speed' ? recipe : spec
    const v = target[key] ?? preset?.[key] ?? { speed: 1, color: '#ff571b', metal: 0.35 }[key]
    const section = document.createElement('div')
    section.innerHTML =
      '<label for="field-' +
      key +
      '">' +
      name +
      '<span class="data">' +
      (step ? v : '') +
      '</span></label>'
    const input = document.createElement('input')
    input.id = 'field-' + key
    input.type = step ? 'range' : 'color'
    if (step) {
      input.min = lo
      input.max = hi
      input.step = step
    }
    input.value = v
    if (step) section.querySelector('label').after(input)
    else section.querySelector('span').append(input)
    input.oninput = () => {
      target[key] = step ? Number(input.value) : input.value
      if (step) section.querySelector('span').textContent = input.value
      rebuild()
      $('#bytes').textContent = compact().length + ' B'
    }
    input.onchange = remember
    content.appendChild(section)
  }
  $('#bytes').textContent = compact().length + ' B'
  content.insertAdjacentHTML(
    'beforeend',
    '<hr><div class="row"><button id="reset">' +
      icon('reset') +
      'Reset</button><button id="edit" class="white">' +
      icon('code') +
      'Edit JSON</button></div>'
  )
  $('#reset').onclick = () => {
    mount(index < 0 ? original : starters[index])
    remember()
    tune()
  }
  $('#edit').onclick = () => open('code')
}
function guide() {
  content.innerHTML =
    '<strong>3D in a URL</strong><p>FoldGL is a small WebGL 2 renderer. A JSON recipe tells it how to build a sculpture. The same recipe works in a browser or a coding assistant.</p><pre>{"form":"fold","twist":5,\n "color":"#3159ff"}</pre><p>Paste this into Code. Try negative twist or add a second form with layers.</p><button class="white wide" id="edit">' +
    icon('code') +
    'Open code editor</button><hr><strong>Under the hood</strong><p class="data">' +
    CORE_SIZE.gzip.toLocaleString('en-US') +
    ' B · Engine<br>' +
    PLAYER_SIZE.gzip.toLocaleString('en-US') +
    ' B · Player including engine<br>' +
    compact().length +
    ' B · Current JSON</p><small>Engine and player are minified JS compressed with gzip level 9. JSON is plain UTF-8. These sizes exclude the gallery interface, font and thumbnails.</small><button class="wide" id="engine">' +
    icon('down') +
    'Download engine · ESM</button><hr><strong>Controls</strong><p>Drag to orbit. Scroll or pinch to zoom. Use ← and → to browse. Space pauses motion. F opens focus mode. S saves a PNG.</p><p class="data">FoldGL 0.1.0 · WebGL 2</p>'
  $('#edit').onclick = () => open('code')
  $('#engine').onclick = () => download('foldgl.js', new Blob([ENGINE], { type: 'text/javascript' }))
}
function open(name) {
  if (!opened) opener = document.activeElement
  opened = name
  panel.hidden = false
  document.body.classList.add('drawer')
  document.body.classList.toggle('tuning', name === 'tune')
  $('#panelTitle').textContent = {
    guide: 'Guide',
    code: 'Scene code',
    tune: 'Adjust scene',
    share: 'Share & export'
  }[name]
  ;({ guide, code: editor, tune, share })[name]()
  panel.scrollTop = 0
  $('.close').focus({ preventScroll: true })
}
function close() {
  if (!opened) return
  panel.hidden = true
  document.body.classList.remove('drawer', 'tuning')
  opened = null
  opener?.focus({ preventScroll: true })
}
function focusMode() {
  const on = document.body.classList.toggle('focus')
  $('#return').hidden = !on
  if (on) {
    close()
    if (document.fullscreenEnabled) document.documentElement.requestFullscreen().catch(() => {})
  } else if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
}
function bind() {
  init()
  $('#weight').textContent = kB(CORE_SIZE) + ' gzip'
  gallery.forEach((g, i) => {
    const b = document.createElement('button')
    b.title = names[i]
    b.setAttribute('aria-label', names[i])
    b.style.setProperty('--tint', g.color)
    b.innerHTML = '<img alt="" draggable="false" src="' + THUMBS[i] + '">'
    b.onclick = () => choose(i)
    $('#thumbs').append(b)
  })
  for (const el of document.querySelectorAll('[data-open]')) el.onclick = () => open(el.dataset.open)
  $('.close').onclick = close
  $('#prev').onclick = () => choose(index === -1 ? 5 : index - 1)
  $('#next').onclick = () => choose(index + 1)
  $('#toggle').onclick = () => {
    playing = !playing
    play()
  }
  $('#photo').onclick = snapshot
  $('#return').onclick = $('#full').onclick = focusMode
  $('#home').onclick = () => {
    if (original.view) recipe.view = clone(original.view)
    else delete recipe.view
    rebuild()
    remember()
  }
  document.onfullscreenchange = () => {
    if (!document.fullscreenElement) {
      document.body.classList.remove('focus')
      $('#return').hidden = true
    }
  }
  window.onhashchange = () => {
    close()
    load()
  }
  window.onkeydown = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if (e.key === 'Escape') {
      if (opened) close()
      else if (document.body.classList.contains('focus')) focusMode()
      return
    }
    if (opened || e.target.matches('textarea,input')) return
    if (e.key === ' ' && e.target.matches('button:focus-visible')) return
    const click = { ArrowLeft: 'prev', ArrowRight: 'next', ' ': 'toggle', s: 'photo', f: 'full' }[e.key]
    if (click) {
      e.preventDefault()
      $('#' + click).click()
    }
    if (e.key === 't') open('tune')
    if (e.key === 'c') open('code')
  }
  const points = new Map()
  const distance = () => {
    const [a, b] = points.values()
    return Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]))
  }
  function start() {
    press = recipe.view?.slice() || [0, 0, 1]
    drag = points.size ? [...points.values()][0] : null
    if (points.size === 2) zoom = distance()
  }
  function change(view) {
    recipe.view = view.map(num)

    dirty = true
    info()
  }
  canvas.onpointerdown = (e) => {
    if (opened) {
      close()
      return
    }
    if (e.button !== 0) return
    points.set(e.pointerId, [e.clientX, e.clientY])
    canvas.setPointerCapture(e.pointerId)
    start()
  }
  canvas.onpointermove = (e) => {
    if (!points.has(e.pointerId)) return
    points.set(e.pointerId, [e.clientX, e.clientY])
    let [a, b, c] = press
    if (points.size === 2) c = clamp((c * distance()) / zoom, 0.25, 3)
    else {
      a = (a + (e.clientX - drag[0]) * 0.009) % (2 * Math.PI)
      b = (b + (e.clientY - drag[1]) * 0.009) % (2 * Math.PI)
    }
    change([a, b, c])
  }
  canvas.onlostpointercapture = (e) => {
    points.delete(e.pointerId)
    start()
    remember()
  }
  canvas.onwheel = (e) => {
    if (opened) return
    e.preventDefault()
    const [a, b, c] = recipe.view || [0, 0, 1]
    change([a, b, clamp(c * Math.exp(-e.deltaY * 0.001), 0.25, 3)])
    remember()
  }
}

try {
  renderer = new Renderer(canvas)
  bind()
  load()
  play()
  new ResizeObserver(resize).observe(canvas)
  canvas.onwebglcontextlost = (e) => {
    e.preventDefault()
    notify('Graphics context lost. Waiting for recovery…')
  }
  canvas.onwebglcontextrestored = () => {
    renderer = new Renderer(canvas)
    rebuild()
  }
  requestAnimationFrame(frame)
} catch (e) {
  const fail = $('#failure')
  fail.hidden = false
  fail.innerHTML = '<img alt="" src="' + THUMBS[0] + '"><h2>FoldGL</h2>'
  fail.append(e.message)
  console.error(e)
}
