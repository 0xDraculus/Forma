import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { randomBytes } from 'node:crypto'
import { readFileSync, existsSync, renameSync, writeFileSync, mkdirSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { join } from 'node:path'
import { accept, merge, type Ledger } from '../mobile/shared/ledger'
import { local, seal, unseal } from '../mobile/shared/wire'

export function addresses() {
  return [
    ...new Set(
      Object.values(networkInterfaces()).flatMap((entries) =>
        (entries ?? [])
          .filter((x) => x.family === 'IPv4' && !x.internal && local(x.address))
          .map((x) => x.address),
      ),
    ),
  ]
}
export async function homeServer({
  directory,
  desktop,
  code,
  port,
  hosts,
}: {
  directory: string
  desktop: string
  code: string
  port: number
  hosts: string[]
}) {
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const file = join(directory, 'home-v1.json')
  let rows: Ledger = existsSync(file) ? accept(JSON.parse(readFileSync(file, 'utf8'))) : {}
  const servers: ReturnType<typeof createServer>[] = []
  const request = async (req: IncomingMessage, res: ServerResponse) => {
    const end = (status: number, data = '') => {
      res.writeHead(status)
      res.end(data)
    }
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    const localClient = req.socket.localAddress === '127.0.0.1'
    if (
      !local(req.socket.remoteAddress || '') ||
      req.headers.host !== req.socket.localAddress + ':' + port
    )
      return end(403)
    const origin = req.headers.origin
    if (origin && origin !== 'http://127.0.0.1:' + port) return end(403)
    if (origin && req.url === '/v1/merge') {
      res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Vary', 'Origin')
      res.setHeader('Access-Control-Allow-Methods', 'POST')
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
      if (req.method === 'OPTIONS') return end(204)
    }
    if (req.method === 'GET' && localClient) {
      const files = new Map([
        ['/', 'index.html'],
        ['/addon.js', 'addon.js'],
        ['/Forma.html', 'Forma.html'],
      ])
      const name = files.get(req.url ?? '')
      if (!name) return end(404)
      res.setHeader('X-Frame-Options', 'SAMEORIGIN')
      res.setHeader(
        'Content-Type',
        name.endsWith('js') ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8',
      )
      return end(200, readFileSync(join(desktop, name), 'utf8'))
    }
    if (
      req.method !== 'POST' ||
      req.url !== '/v1/merge' ||
      req.headers['content-type'] !== 'application/json'
    )
      return end(404)
    const chunks: Buffer[] = []
    let length = 0
    for await (const chunk of req) {
      length += chunk.length
      if (length > 12582912) return end(413)
      chunks.push(chunk)
    }
    let incoming, packet
    try {
      packet = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      incoming = unseal(packet, code)
    } catch {
      return end(401)
    }
    let next
    try {
      next = accept(merge(rows, incoming))
    } catch {
      return end(422)
    }
    const json = JSON.stringify(next)
    if (Buffer.byteLength(json) > 6000000) return end(413)
    // Compare, merge, and commit without yielding, so simultaneous requests cannot lose an edit.
    if (json !== JSON.stringify(rows)) {
      writeFileSync(file + '.next', json, { mode: 0o600, flush: true })
      renameSync(file + '.next', file)
      rows = next
    }
    res.setHeader('Content-Type', 'application/json')
    end(200, JSON.stringify(seal(rows, code, randomBytes, 'reply/' + packet.nonce)))
  }
  const stop = async () =>
    Promise.all(
      servers.map(
        (s) =>
          new Promise<void>((resolve) => {
            s.close(() => resolve())
            s.closeAllConnections()
          }),
      ),
    )
  try {
    for (const host of new Set(['127.0.0.1', ...hosts])) {
      if (!local(host)) throw Error('Use a private IP.')
      const server = createServer(
        (req, res) =>
          void request(req, res).catch(() => {
            if (!res.headersSent) res.writeHead(500)
            res.end()
          }),
      )
      server.requestTimeout = 15000
      server.headersTimeout = 10000
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject)
        server.listen(port, host, resolve)
      })
      const addr = server.address()
      if (addr && typeof addr !== 'string') port = addr.port
      servers.push(server)
    }
  } catch (error) {
    await stop()
    throw error
  }
  return { port, stop }
}
