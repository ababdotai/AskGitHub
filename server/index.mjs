import { statusText } from '../shared/search-status.mjs'
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { research } from './research.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT || 4317)
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}
let vite
const server = http.createServer(async (req, res) => {
  let pathname
  try {
    pathname = new URL(req.url, 'http://localhost').pathname
  } catch {
    return res.writeHead(400).end()
  }
  if (pathname !== '/api/research') {
    if (vite) return vite.middlewares(req, res)
    try {
      const target = path.resolve(
        root,
        'dist',
        '.' + decodeURIComponent(pathname === '/' ? '/index.html' : pathname),
      )
      if (!target.startsWith(path.join(root, 'dist') + path.sep))
        throw new Error()
      const contents = await readFile(target)
      res
        .writeHead(200, {
          'content-type':
            mime[path.extname(target)] || 'application/octet-stream',
        })
        .end(contents)
    } catch {
      res.writeHead(404).end('Not found')
    }
    return
  }
  if (req.method !== 'POST') return res.writeHead(405, { allow: 'POST' }).end()
  if (!req.headers['content-type']?.startsWith('application/json'))
    return res.writeHead(415).end()
  if (
    req.headers.origin &&
    req.headers.origin !== 'http://' + req.headers.host &&
    req.headers.origin !== 'https://' + req.headers.host
  )
    return res.writeHead(403).end()
  let input
  try {
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > 16000) return res.writeHead(413).end()
      chunks.push(chunk)
    }
    input = JSON.parse(Buffer.concat(chunks).toString())
    if (
      typeof input?.question !== 'string' ||
      !input.question.trim() ||
      input.question.length > 800
    )
      throw new Error()
    input.question = input.question.trim()
  } catch {
    return res.writeHead(400).end('Invalid search query')
  }
  const controller = new AbortController()
  res.on('close', () => controller.abort())
  res.writeHead(200, {
    'content-type': 'application/x-ndjson; charset=utf-8',
    'cache-control': 'no-store',
    'X-Accel-Buffering': 'no',
  })
  const emit = (event) => {
    if (!res.destroyed) res.write(JSON.stringify(event) + '\n')
  }
  try {
    emit({ result: await research(input, emit, controller.signal) })
  } catch (error) {
    if (!controller.signal.aborted)
      emit({
        error: error.message || statusText('unavailable', input.locale),
        statusKey: error.statusKey || 'unavailable',
        code: error.code,
      })
  }
  res.end()
})
if (dev) {
  const { createServer } = await import('vite')
  vite = await createServer({
    root,
    server: { middlewareMode: true, hmr: { server } },
    appType: 'spa',
  })
}
server.on('error', (e) => {
  console.error(e.message)
  process.exit(1)
})
server.listen(port, '127.0.0.1', () =>
  console.log('AskGitHub  http://127.0.0.1:' + port),
)
