// Run from the repository root with Node 22 and esbuild installed.
import { build } from 'esbuild'
import { copyFileSync, mkdirSync, readFileSync as read, writeFileSync as write } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const {
  outputFiles: [script]
} = await build({
  absWorkingDir: process.cwd(),
  entryPoints: ['app.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  write: false
})
const font = read('../studio/manrope.woff2').toString('base64')
const license = [read('../LICENSE', 'utf8'), read('../studio/OFL.txt', 'utf8')]
  .join('\n')
  .replaceAll('--', '—')
function render(template) {
  return template
    .replace('<!-- FONT -->', () => '<!--' + license + '-->')
    .replace('FONTFILE', 'data:font/woff2;base64,' + font)
    .replace('/* APPLICATION */', () => script.text.replace(/<\/(script)/gi, '<\\/$1'))
}

const template = read('template.html', 'utf8')
write('index.html', render(template))

// Keep the offline repository layout. On Vercel the experiment is the home page.
mkdirSync('../public', { recursive: true })
write('../public/index.html', render(template
  .replace('href="../index.html"', 'href="./studio.html"')
  .replace('id="repo" hidden', 'id="repo" href="https://github.com/tobimark/FoldGL"')))
copyFileSync('../index.html', '../public/studio.html')
for (const file of ['one-byte.mjs', 'results.json']) copyFileSync(file, '../public/' + file)
