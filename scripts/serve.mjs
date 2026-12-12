import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
const types = {
  html: 'text/html',
  js: 'text/javascript',
  mjs: 'text/javascript',
  json: 'application/json',
  txt: 'text/plain',
  md: 'text/plain',
  webp: 'image/webp'
}
const port = Number(process.env.PORT || 4173)
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname === '/launch') return res.writeHead(308, { Location: '/launch/' + url.search }).end()
    const path = url.pathname.replace(/\/$/, '/index.html').slice(1)
    if (!/^([a-z0-9_-]+\/)*[a-z0-9_-]+\.[a-z0-9]+$/i.test(path)) throw Error()
    const file = await readFile(new URL('../' + path, import.meta.url))
    res.writeHead(200, {
      'Content-Type': (types[path.split('.').at(-1)] || 'application/octet-stream') + '; charset=utf-8',
      'Cache-Control': 'no-store'
    })
    res.end(file)
  } catch {
    res.writeHead(404).end('Missing file')
  }
}).listen(port, '127.0.0.1', () => console.log('FoldGL → http://127.0.0.1:' + server.address().port))
