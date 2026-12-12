import { build, version } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('.', import.meta.url))
const manifest = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'))
const entries = [
  ['FoldGL', 'foldgl.js', '../package.json'],
  ['OGL', 'ogl.js', './node_modules/ogl/package.json'],
  ['Three.js', 'three.js', './node_modules/three/package.json']
]

const bundles = []
const rows = []
for (const [name, entry, pkg] of entries) {
  const {
    outputFiles: [file]
  } = await build({
    absWorkingDir: dir,
    entryPoints: [entry],
    platform: 'browser',
    target: 'es2020',
    format: 'esm',
    bundle: true,
    treeShaking: true,
    minify: true,
    legalComments: 'none',
    write: false
  })
  const bytes = file.contents.length
  const compressed = gzipSync(file.contents, { level: 9 }).length
  const release = (await manifest(pkg)).version
  rows.push(`| [${name} ${release}](./${entry}) | ${bytes} | ${compressed} |`)
  bundles.push({ name, source: file.text })
}

const report = [
  '# Spinning cube · browser JS bytes',
  '',
  '| Entry | Minified | Minified + gzip |',
  '| --- | ---: | ---: |',
  ...rows,
  '',
  `Node ${process.version}, zlib ${process.versions.zlib}, esbuild ${version}. See the [method](./README.md).`,
  ''
].join('\n')
process.stdout.write(report)

if (process.argv.includes('--smoke')) {
  const { smoke } = await import('./smoke.mjs')
  await smoke(bundles)
}
if (process.argv.includes('--write')) {
  await writeFile(new URL('RESULTS.md', import.meta.url), report)
}
