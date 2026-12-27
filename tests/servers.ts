import { createServer } from 'vite'
import { createServer as http } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { once } from 'node:events'

// Bind loopback only. Keep both servers in-process for clean Windows teardown.
export default async function serve() {
  const dev = await createServer({
    server: { host: '127.0.0.1', port: 12573, strictPort: true, hmr: false, watch: null },
  })
  await dev.listen()
  const types: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
  }
  const build = http(async (req, res) => {
    const path = new URL(req.url!, 'http://localhost').pathname.replace(/^\/DaesongAscent\//, '/')
    const name = path === '/' ? 'index.html' : path.slice(1)
    try {
      if (!/^[\w./-]+$/.test(name) || name.includes('..')) throw Error()
      const file = await readFile(new URL('../dist/' + name, import.meta.url))
      res.writeHead(200, { 'Content-Type': types[extname(name)] ?? 'text/plain' }).end(file)
    } catch {
      res.writeHead(404).end()
    }
  })
  build.listen(12574, '127.0.0.1')
  await once(build, 'listening')
  return async () => {
    build.close()
    build.closeAllConnections()
    await dev.close()
  }
}
