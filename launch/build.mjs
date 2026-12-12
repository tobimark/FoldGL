// Run from the repository root with Node 22 and esbuild installed.
import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as write } from 'node:fs'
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
write(
  'index.html',
  read('template.html', 'utf8')
    .replace('<!-- FONT -->', () => '<!--' + license + '-->')
    .replace('FONTFILE', 'data:font/woff2;base64,' + font)
    .replace('/* APPLICATION */', () => script.text.replace(/<\/(script)/gi, '<\\/$1'))
)
