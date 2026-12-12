import { build, transform } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
mkdirSync('dist', { recursive: true })
const sizes = {}
const read = (f) => readFileSync(f, 'utf8')
function emit(path, data) {
  writeFileSync(path, data)
  sizes[path] = { bytes: Buffer.byteLength(data), gzip: gzipSync(data, { level: 9 }).length }
}
async function bundle(file, globalName, define = {}) {
  const res = await build({
    absWorkingDir: process.cwd(),
    entryPoints: [file],
    platform: 'browser',
    format: globalName ? 'iife' : 'esm',
    globalName,
    target: 'es2020',
    bundle: true,
    treeShaking: true,
    minify: true,
    legalComments: 'none',
    write: false,
    define
  })
  return res.outputFiles[0].text
}

emit('dist/foldgl.js', await bundle('src/index.js'))
emit('dist/player.js', await bundle('src/player.js', 'FoldGL'))
if (!process.argv.includes('--core')) {
  const app = await bundle('studio/app.js', 'FoldStudio', {
    ENGINE: JSON.stringify(read('dist/foldgl.js')),
    CORE_SIZE: JSON.stringify(sizes['dist/foldgl.js']),
    PLAYER_SIZE: JSON.stringify(sizes['dist/player.js']),
    PLAYER: JSON.stringify('/*! FoldGL\n' + read('LICENSE') + '*/\n' + read('dist/player.js')),
    INSTRUCTIONS: JSON.stringify(read('llms.txt')),
    THUMBS: JSON.stringify(
      Array.from(
        { length: 6 },
        (_, i) =>
          'data:image/webp;base64,' + readFileSync('studio/thumbs/' + i + '.webp').toString('base64')
      )
    )
  })
  const styles = (
    await transform(read('studio/style.css'), { loader: 'css', minify: true })
  ).code.replace(
    'manrope.woff2',
    'data:font/woff2;base64,' + readFileSync('studio/manrope.woff2').toString('base64')
  )
  const credits = read('studio/OFL.txt').replaceAll('--', '—')
  emit(
    'index.html',
    read('studio/index.html')
      .replace('/* STYLE */', () => styles)
      .replace('/* SCRIPT */', () => app.replace(/<\/(script)/gi, '<\\/$1'))
      .replace('<!-- FONT -->', () => '<!-- Manrope variable font.\n' + credits + '\n-->')
  )
}
console.table(sizes)
