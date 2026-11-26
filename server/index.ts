import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { headersForPath } from './headers.ts'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const types: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8' }
const server = createServer((req, res) => {
  void serveStatic()
  async function serveStatic() {
    for (const [name, value] of Object.entries(headersForPath(''))) res.setHeader(name, value)
    try {
      if (!['GET', 'HEAD'].includes(req.method || '')) { res.writeHead(405); res.end(); return }
      const url = new URL(req.url || '/', 'http://localhost')
      const relative = decodeURIComponent(url.pathname)
      for (const [name, value] of Object.entries(headersForPath(relative))) res.setHeader(name, value)
      const target = resolve(root, `.${relative === '/' ? '/index.html' : relative}`)
      if (!target.startsWith(resolve(root) + sep) || relative.includes('\\') || relative.split('/').some(part => part.startsWith('.')) || relative === '/_headers' || relative.startsWith('/api/')) { res.writeHead(404); res.end(); return }
      const data = await readFile(target)
      res.writeHead(200, { 'Content-Type': types[extname(target)] || 'application/octet-stream', 'Cache-Control': res.getHeader('Cache-Control') || 'no-cache' })
      res.end(req.method === 'HEAD' ? undefined : data)
    } catch { res.writeHead(404); res.end('Not found') }
  }
})
server.requestTimeout = 60000
const port = Number(process.env.PORT) || 4173
server.listen(port, '0.0.0.0', () => console.log(`한뼘 실행: http://localhost:${port} (같은 네트워크의 휴대폰에서도 PC 주소로 접속할 수 있어요.)`))
