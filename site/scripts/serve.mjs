/**
 * Мини-сервер для готовой сборки out/ (как отдаст CDN): чистые адреса, gzip, кэш статики.
 * Запуск: npm run build && npm start → http://localhost:3000
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import zlib from 'node:zlib'

const ROOT = path.resolve(process.argv[2] ?? 'out')
const PORT = Number(process.env.PORT ?? 3000)
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.ico': 'image/x-icon', '.png': 'image/png' }

function resolve(urlPath) {
  const p = decodeURIComponent(urlPath.split('?')[0])
  const base = path.join(ROOT, p)
  if (!base.startsWith(ROOT)) return null
  for (const c of [base, `${base}.html`, path.join(base, 'index.html')]) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c
  }
  return null
}

http
  .createServer((req, res) => {
    const file = resolve(req.url ?? '/')
    const target = file ?? path.join(ROOT, '404.html')
    const ext = path.extname(target)
    const headers = { 'Content-Type': TYPES[ext] ?? 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' }
    if (req.url?.startsWith('/_next/static/')) headers['Cache-Control'] = 'public, max-age=31536000, immutable'
    else if (req.url?.startsWith('/img/')) headers['Cache-Control'] = 'public, max-age=2592000'
    let body = fs.readFileSync(target)
    if (/gzip/.test(req.headers['accept-encoding'] ?? '') && /html|javascript|css|json|svg|text/.test(headers['Content-Type'])) {
      body = zlib.brotliCompressSync(body)
      headers['Content-Encoding'] = 'br'
      if (!/br/.test(req.headers['accept-encoding'] ?? '')) {
        body = zlib.gzipSync(fs.readFileSync(target))
        headers['Content-Encoding'] = 'gzip'
      }
    }
    res.writeHead(file ? 200 : 404, headers)
    res.end(body)
  })
  .listen(PORT, () => console.log(`http://localhost:${PORT}  (${ROOT})`))
