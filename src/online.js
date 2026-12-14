// The public directory contains an origin only. Profiles, passwords and tokens stay out of it.
export function cloudOrigin(value) {
  if (typeof value !== 'string') return ''
  const match =
    /^https:\/\/([a-z0-9][a-z0-9-]{0,62}\.(?:onrender\.com|ngrok-free\.app|ngrok-free\.dev|ngrok\.app))\/?$/i.exec(
      value,
    )
  return match ? 'https://' + match[1].toLowerCase() : ''
}
export function appLink(origin, room = '') {
  const server = cloudOrigin(origin)
  if (!server) return ''
  const params = new URLSearchParams({ server })
  if (/^[A-Z2-9]{6}$/.test(room)) params.set('room', room)
  return 'apexrush://online?' + params
}
export function readLink(raw) {
  try {
    const u = new URL(raw)
    if (u.protocol !== 'apexrush:' || u.host !== 'online' || u.pathname || u.username || u.password)
      return null
    const server = cloudOrigin(u.searchParams.get('server'))
    const room = u.searchParams.get('room') || ''
    if (!server || (room && !/^[A-Z2-9]{6}$/.test(room))) return null
    return { server, room }
  } catch {
    return null
  }
}

export async function discover(cached, fetcher = fetch) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 5500)
  try {
    const res = await fetcher('./online.json', {
      signal: controller.signal,
      cache: 'no-store',
      credentials: 'omit',
    })
    if (!res.ok) throw Error('Directory unavailable')
    const data = await res.json()
    // Null means that a public service has not been provisioned yet.
    if (data.server === null) return cloudOrigin(cached)
    return cloudOrigin(data.server)
  } catch {
    return cloudOrigin(cached)
  } finally {
    clearTimeout(timeout)
  }
}
