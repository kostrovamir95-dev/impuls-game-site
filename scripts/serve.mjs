import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { output } from './lib.mjs'

const port = Number(process.env.PORT || 4173)
const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'))
const securityHeaders = Object.fromEntries(config.headers[0].headers.map(item => [item.key, item.value]))
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8',
}

const server = createServer(async (req, res) => {
  for (const [name, value] of Object.entries(securityHeaders)) res.setHeader(name, value)
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
    const file = path.resolve(output, relative)
    if (!file.startsWith(output + path.sep)) {
      res.writeHead(403).end()
      return
    }
    const info = await stat(file)
    if (!info.isFile()) throw new Error('Not a file')
    const download = relative.startsWith('downloads/')
    res.setHeader('Content-Type', download ? 'application/octet-stream' : mime[path.extname(file)] || 'application/octet-stream')
    res.setHeader('Content-Length', info.size)
    if (download) res.setHeader('Content-Disposition', `attachment; filename="${path.basename(file)}"`)
    if (req.method === 'HEAD') { res.writeHead(200).end(); return }
    const stream = createReadStream(file)
    stream.on('error', () => res.destroy())
    res.on('close', () => stream.destroy())
    stream.pipe(res)
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
    if (req.method === 'HEAD') res.end()
    else res.end(await readFile(path.join(output, '404.html')))
  }
})

server.listen(port, '127.0.0.1', () => console.log(`Импульс: http://localhost:${port}`))
