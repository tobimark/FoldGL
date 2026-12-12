import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { decode, encode, gallery } from '../src/score.js'

const browser = await chromium.launch({
  downloadsPath: process.env.FOLDGL_TEST_DOWNLOADS,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const page = await browser.newPage({
    acceptDownloads: true,
    reducedMotion: 'reduce',
    viewport: { width: 1080, height: 720 }
  })
  page.setDefaultTimeout(20000)
  const errors = [],
    external = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) external.push(req.url())
  })
  await page.goto(new URL('../index.html', import.meta.url).href)
  const click = (selector) => page.locator(selector).click()
  const text = (selector) => page.locator(selector).textContent()
  const hash = () => decode(page.url().split('#')[1])
  const draw = () =>
    page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
    )
  async function save(selector) {
    const waiting = page.waitForEvent('download')
    await click(selector)
    return readFile(await (await waiting).path())
  }
  assert.equal(await page.isHidden('#failure'), true)
  assert.match(await text('#stats'), /^37 B JSON.*1 draw call$/)
  const seen = new Set()
  for (let i = 0; i < 6; i++) {
    await click('#thumbs button:nth-child(' + (i + 1) + ')')
    assert.deepEqual(hash(), { form: gallery[i].form, view: gallery[i].view })
    seen.add(await text('h1'))
    await draw()
    assert.equal(
      await page.evaluate(() => document.querySelector('canvas').getContext('webgl2').getError()),
      0
    )
  }
  assert.equal(seen.size, 6)
  await click('#next')
  await click('[data-open=code]')
  await click('#expand')
  const field = page.locator('#editor')
  assert.equal(JSON.parse(await field.inputValue()).count, 156)
  await field.fill('{"form":"fold","count":999999}')
  await click('#apply')
  assert.match(await text('#feedback'), /count/)
  assert.equal(await text('h1'), 'Ember Fold')
  const recipe = JSON.parse(await readFile(new URL('../examples/composition.json', import.meta.url)))
  await field.fill(JSON.stringify(recipe))
  await click('#apply')
  assert.deepEqual(hash(), recipe)
  await page.reload()
  assert.match(await text('#stats'), /3 draw calls/)
  await click('#thumbs button:first-child')
  await click('[data-open=tune]')
  await page.locator('#field-twist').press('ArrowLeft')
  assert.equal(hash().twist, 2)
  await click('.close')
  await page.mouse.move(520, 312)
  await page.mouse.down()
  await page.mouse.move(580, 352, { steps: 2 })
  await page.mouse.up()
  await draw()
  assert.notDeepEqual(hash().view, gallery[0].view)
  await click('#home')
  assert.deepEqual(hash().view, gallery[0].view)
  await click('#toggle')
  assert.equal(await page.getAttribute('#toggle', 'aria-label'), 'Pause')
  await click('#toggle')
  await click('[data-open=share]')
  assert.deepEqual(JSON.parse(await save('#savejson')), hash())
  const png = await save('#savepng')
  assert.equal(png.readUInt32BE(16), 1920)
  assert.equal(png.readUInt32BE(20), 1920)
  const html = (await save('#savehtml')).toString()
  assert.doesNotMatch(html, /<script[^>]+src=/)
  await click('.close')
  await click('.guideBtn')
  assert.equal(
    (await save('#engine')).toString(),
    await readFile(new URL('../dist/foldgl.js', import.meta.url), 'utf8')
  )
  await click('.close')
  await page.setViewportSize({ width: 390, height: 844 })
  await draw()
  for (const selector of ['.brand', '[data-open=share]', '#thumbs', '.tools', 'h1']) {
    const b = await page.locator(selector).boundingBox()
    assert.ok(
      b.x >= 0 && b.y >= 0 && b.x + b.width <= 391 && b.y + b.height <= 845,
      selector + ' off screen'
    )
  }
  await page.goto(new URL('../index.html#' + encode({ form: 'orbit' }), import.meta.url).href)
  await page.waitForFunction(() => document.querySelector('h1').textContent === 'Solar Orbit')

  // Follow the same relative links as an extracted archive, without a web server.
  const report = JSON.parse(await readFile(new URL('../launch/results.json', import.meta.url)))
  await page.goto(new URL('../launch/index.html', import.meta.url).href)
  assert.equal(await text('#code'), report.summary.seed)
  assert.equal(await text('#stat'), '104,832 triangles')
  await page.keyboard.press('Space')
  assert.equal(await text('#code'), '{"form":"fold","count":15␣,"twist":3}')
  assert.equal(await text('#stat'), '10,080 triangles')
  await click('#explore')
  const links = await page.evaluate(async (count) => {
    const hashes = []
    for (let i = 0; i < count; i++) {
      await new Promise(requestAnimationFrame)
      hashes.push(document.querySelector('#studio').hash.slice(1))
      document.querySelector('#next').click()
    }
    return hashes
  }, report.summary.uniqueRecipes)
  assert.deepEqual(
    new Set(links.map((link) => JSON.stringify(decode(link)))),
    new Set(report.variants.map((v) => v.compact))
  )
  await click('#studio')
  await click('[data-open=code]')
  assert.equal(page.url().split('#')[0], new URL('../index.html', import.meta.url).href)
  assert.deepEqual(JSON.parse(await field.inputValue()), { form: 'fold', count: 15, twist: 3 })

  await page.goto('about:blank')
  await page.setViewportSize({ width: 500, height: 500 })
  await page.setContent(html)
  await draw()
  assert.equal(
    await page.evaluate(() => document.querySelector('canvas').getContext('webgl2').getError()),
    0
  )
  const live = await page.screenshot()
  await page.locator('canvas').evaluate((el) => (el.style.visibility = 'hidden'))
  assert.ok(!live.equals(await page.screenshot()), 'Blank HTML export')
  assert.deepEqual(errors, [])
  assert.deepEqual(external, [])
  console.log(
    'Passed offline One Byte tour, Studio handoff, gallery, editing, links, mobile layout, exports and standalone WebGL2 playback.'
  )
} finally {
  await browser.close()
}
