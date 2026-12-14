import { readFile } from 'node:fs/promises'
import { cloudOrigin } from './online.js'

export function ngrokOrigin(value) {
  const s = value?.trim()
  if (!s) throw Error('Invalid ngrok domain')
  const origin = cloudOrigin(s.includes('://') ? s : 'https://' + s)
  if (!origin || origin.endsWith('.onrender.com')) throw Error('Invalid ngrok domain')
  return origin
}

// Only start the agent on the host. The SDK reads NGROK_AUTHTOKEN directly.
export async function openTunnel(port, { domain, sdk, log = console.log } = {}) {
  const origin =
    domain?.trim() || JSON.parse(await readFile(new URL('../online.json', import.meta.url), 'utf8')).server
  const requested = ngrokOrigin(origin)
  const agent = sdk || (await import('@ngrok/ngrok')).default
  const listener = await agent.forward({
    addr: '127.0.0.1:' + port,
    authtoken_from_env: true,
    domain: new URL(requested).hostname,
    onStatusChange(status) {
      if (status === 'closed') log('ngrok terputus. Menunggu koneksi ulang.')
      if (status === 'connected') log('ngrok tersambung.')
    },
  })
  try {
    const url = cloudOrigin(listener.url())
    if (url !== requested) throw Error('Unexpected tunnel URL')
    log('Apex Rush online • ' + url)
    return listener
  } catch (e) {
    await listener.close()
    throw e
  }
}

export function tunnelError(error) {
  // SDK errors may contain credentials. Surface only a known error identifier.
  const code = String(error?.errorCode || error?.message || '').match(/ERR_NGROK_\d+/)?.[0]
  if (error?.message === 'Invalid ngrok domain')
    return 'Periksa NGROK_DOMAIN atau online.json. Gunakan domain ngrok milik akun ini.'
  if (error?.message === 'Unexpected tunnel URL')
    return 'URL ngrok berbeda dari domain yang diminta. Tunnel ditutup.'
  if (error?.code === 'ERR_MODULE_NOT_FOUND' || /native binding/i.test(error?.message))
    return 'Paket ngrok tidak tersedia untuk mesin ini. Jalankan npm install --include=optional di host.'
  return (
    'Gagal membuka ngrok' +
    (code ? ' (' + code + ')' : '') +
    '. Periksa authtoken, domain, dan akses jaringan host.'
  )
}
