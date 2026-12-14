import { createServer } from 'node:http'
import { stat, readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { WebSocketServer } from 'ws'
import { createHub } from './src/rooms.js'
import { networkInterfaces } from 'node:os'
import { existsSync } from 'node:fs'
import { openTunnel, tunnelError } from './src/tunnel.js'

if (existsSync('.env')) {
  if (process.loadEnvFile) process.loadEnvFile('.env')
  else console.warn('Gunakan Node.js 22+ untuk membaca .env.')
}
const tunnelEnabled = !!process.env.NGROK_AUTHTOKEN?.trim()
if (process.argv.includes('--ngrok') && !tunnelEnabled) {
  console.error('Isi NGROK_AUTHTOKEN di pengaturan host atau .env sebelum memulai.')
  process.exit(1)
}
const root = resolve('build/www')
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ogg': 'audio/ogg',
  '.flac': 'audio/flac',
  '.glb': 'model/gltf-binary',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.apk': 'application/vnd.android.package-archive',
}
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    if (path === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify({ game: 'apex-rush', protocol: 1 }))
      return
    }
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
    if (!file.startsWith(root + sep)) throw Error()
    const target = path === '/ApexRush.apk' ? resolve('release/ApexRush.apk') : file
    if (path === '/ApexRush.apk' && !existsSync(target)) {
      res.writeHead(302, {
        Location: 'https://raw.githubusercontent.com/elzevircode/game-balap/main/release/ApexRush.apk',
      })
      res.end()
      return
    }
    const info = await stat(target)
    if (!info.isFile()) throw Error()
    const data = await readFile(target)
    res.writeHead(200, {
      'Content-Type': types[extname(target)] || 'text/plain',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end('Tidak ditemukan')
  }
})
const ws = new WebSocketServer({ server, path: '/race', maxPayload: 2048, perMessageDeflate: false })
const hub = createHub()
ws.on('connection', (socket) => {
  const client = hub.connect((m) => {
    if (socket.readyState === 1 && (socket.bufferedAmount < 65536 || m.type !== 'sync'))
      socket.send(JSON.stringify(m))
  })
  socket.alive = true
  socket.on('pong', () => (socket.alive = true))
  socket.on('message', (data) => {
    let msg
    try {
      msg = JSON.parse(data)
    } catch {
      return socket.close(1003)
    }
    client.handle(msg)
  })
  socket.on('close', client.close)
  socket.on('error', () => socket.terminate())
})
setInterval(() => {
  for (const sock of ws.clients) {
    if (!sock.alive) sock.terminate()
    else {
      sock.alive = false
      sock.ping()
    }
  }
}, 15000).unref()
let last = performance.now()
setInterval(() => {
  const now = performance.now()
  last = Math.max(last, now - 200)
  while (now - last >= 20) {
    hub.step()
    last += 20
  }
}, 10).unref()
const port = Number(process.env.SERVER_PORT || process.env.PORT || 3000)
server.listen(port, '0.0.0.0', async () => {
  const boundPort = server.address().port
  console.log('Apex Rush •', boundPort)
  for (const net of Object.values(networkInterfaces()).flat())
    if (net.family === 'IPv4' && !net.internal) console.log('LAN http://' + net.address + ':' + boundPort)
  if (!tunnelEnabled) return
  try {
    const listener = await openTunnel(boundPort, { domain: process.env.NGROK_DOMAIN })
    const shutdown = async () => {
      const timer = setTimeout(() => process.exit(0), 3000)
      timer.unref()
      try {
        await listener.close()
      } finally {
        process.exit(0)
      }
    }
    process.once('SIGTERM', shutdown)
    process.once('SIGINT', shutdown)
  } catch (error) {
    console.error(tunnelError(error))
    if (process.argv.includes('--ngrok')) process.exit(1)
    console.log('Server tetap aktif untuk LAN.')
  }
})
