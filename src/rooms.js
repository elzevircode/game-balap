import { initRace, tick, cars, paints, ride, tracks, clamp } from './game.js'
export const validName = (s) =>
  typeof s === 'string' && /^[a-zA-Z0-9_]{3,16}$/.test(s) && !(s in Object.prototype)
function clean(data) {
  let c = ride(Number.isInteger(data.id) && cars[data.id] ? data.id : 0)
  for (const key in c) {
    if (typeof c[key] === 'string' && typeof data[key] === 'string' && /^#[a-f0-9]{6}$/i.test(data[key]))
      c[key] = data[key].toLowerCase()
    if (typeof c[key] === 'boolean') c[key] = !!data[key]
  }
  return c
}
export function createHub() {
  const rooms = new Map()
  const drivers = new Map(),
    followers = new Map()
  function publish(u) {
    const online = []
    for (const id of u.watch) if (drivers.has(id)) online.push([id, drivers.get(id).name])
    u.send({ type: 'presence', online })
  }
  function unregister(u) {
    if (!u.id) return
    for (const id of u.watch) {
      const set = followers.get(id)
      set?.delete(u)
      if (!set?.size) followers.delete(id)
    }
    drivers.delete(u.id)
    followers.get(u.id)?.forEach(publish)
  }
  function presence(u, m) {
    const valid = (id) => typeof id === 'string' && /^[A-F0-9]{12}$/.test(id)
    if (
      !valid(m.id) ||
      !validName(m.name) ||
      !Array.isArray(m.watch) ||
      m.watch.length > 30 ||
      !m.watch.every(valid)
    )
      return
    if ((u.id && u.id !== m.id) || (drivers.has(m.id) && drivers.get(m.id) !== u)) return

    const first = !u.id
    for (const code of u.watch || []) {
      const set = followers.get(code)
      set?.delete(u)
      if (!set?.size) followers.delete(code)
    }
    u.id = m.id
    u.name = m.name
    u.watch = new Set(m.watch)
    drivers.set(u.id, u)
    for (const id of u.watch) {
      if (!followers.has(id)) followers.set(id, new Set())
      followers.get(id).add(u)
    }
    publish(u)
    if (first) followers.get(u.id)?.forEach(publish)
  }
  const tell = (r, payload) => r.users.forEach((u) => u.send(payload))
  function lobby(r) {
    tell(r, {
      type: 'room',
      code: r.code,
      quick: r.quick,
      phase: r.phase,
      opt: r.opt,
      players: r.users.map((u) => u.profile),
    })
  }
  function race(r, chosen) {
    r.phase = 'race'
    r.opt.track = chosen
    r.controls = Object.create(null)
    r.game = initRace(
      r.opt,
      r.users.map((u) => u.profile),
    )
    tell(r, { type: 'start', game: r.game })
  }
  function tally(r) {
    if (!r.users.every((u) => Number.isInteger(u.profile.vote))) return lobby(r)
    const scores = tracks.map((_, i) => r.users.filter((u) => u.profile.vote === i).length)
    const best = scores.flatMap((s, i) => (s === Math.max(...scores) ? [i] : []))
    race(r, best[Math.floor(Math.random() * best.length)])
  }
  function disconnect(u) {
    let r = u.room
    if (!r) return
    u.room = null
    r.users = r.users.filter((x) => x !== u)
    if (!r.users.length) {
      rooms.delete(r.code)
      return
    }
    if (r.phase === 'race') {
      const p = r.game.list.find((p) => p.name === u.profile.name)
      if (!p.finish) p.left = true
      delete r.controls[u.profile.name]
    } else if (r.users.length < 2 && !r.quick && r.phase !== 'end') {
      r.phase = 'lobby'
      r.users[0].profile.ready = false
      delete r.users[0].profile.vote
      lobby(r)
    } else if (r.phase === 'vote') tally(r)
    else lobby(r)
  }
  function connect(send) {
    let u = { send, room: null, stamp: 0, count: 0 }
    const fail = (error) => send({ type: 'error', error })
    return {
      close: () => {
        unregister(u)
        disconnect(u)
      },
      handle(m) {
        if (!m || typeof m !== 'object') return
        let now = Date.now()
        if (now - u.stamp > 1000) {
          u.count = 0
          u.stamp = now
        }
        if (++u.count > 100) return
        if (m.type === 'check') return send({ type: 'compatibility', game: 'apex-rush', version: 3 })
        if (m.type === 'presence' && !u.room) return presence(u, m)
        if (u.id) return
        if (m.type === 'ping') return send({ type: 'pong', at: m.at })
        let r = u.room
        if (!r) {
          if (!['quick', 'join', 'create'].includes(m.type) || !validName(m.name))
            return fail('Periksa nama pembalap.')
          const quick = m.type === 'quick'
          const clash = (x) => x.users.some((a) => a.profile.name.toLowerCase() === m.name.toLowerCase())
          if (quick) r = [...rooms.values()].find((x) => x.quick && x.phase === 'lobby' && !clash(x))
          if (m.type === 'join') {
            r = rooms.get(m.code)
            if (!r || r.quick) return fail('Room tidak ditemukan.')
            if (r.phase !== 'lobby') return fail('Balapan sudah dimulai.')
            if (r.users.length >= 10) return fail('Room penuh.')
            if (clash(r)) return fail('Nama sudah digunakan di room ini.')
          }
          if (!r) {
            let code
            do {
              code = Array.from(
                crypto.getRandomValues(new Uint8Array(6)),
                (v) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v % 32],
              ).join('')
            } while (rooms.has(code))
            r = {
              code,
              quick,
              users: [],
              phase: 'lobby',
              opt: {
                equal: quick || !!m.equal,
                traffic: !quick && !!m.traffic,
                ghost: !quick && !!m.ghost,
                limit: [60, 90, 120, 180, 300].includes(m.limit) ? m.limit : 120,
              },
            }
            rooms.set(code, r)
          }
          let car = clean(m.car || {})
          const used = (color) => r.users.some((a) => a.profile.paint === color)
          if (used(car.paint)) car.paint = paints.find((c) => !used(c))
          u.profile = { name: m.name, ...car, ready: quick }
          u.room = r
          r.users.push(u)
          if (quick && r.users.length === 2) return race(r, Math.floor(Math.random() * tracks.length))
          return lobby(r)
        }
        const host = r.users[0] === u
        if (m.type === 'horn' && (!u.horn || now - u.horn > 400)) {
          u.horn = now
          tell(r, { type: 'horn', name: u.profile.name })
        }
        if (r.phase === 'lobby' && !r.quick) {
          if (m.type === 'ready') {
            u.profile.ready = !u.profile.ready
            lobby(r)
          }
          if (host && m.type === 'choose' && r.users.length >= 2 && r.users.every((x) => x.profile.ready)) {
            r.phase = 'choose'
            lobby(r)
          }
        } else if (r.phase === 'choose' && host) {
          if (m.type === 'vote') {
            r.phase = 'vote'
            lobby(r)
          }
          if (m.type === 'random') race(r, Math.floor(Math.random() * tracks.length))
        } else if (
          r.phase === 'vote' &&
          m.type === 'ballot' &&
          Number.isInteger(m.track) &&
          tracks[m.track]
        ) {
          u.profile.vote = m.track
          tally(r)
        } else if (r.phase === 'race' && m.type === 'input') {
          r.controls[u.profile.name] = {
            at: r.game.t,
            steer: clamp(+m.steer || 0, -1, 1),
            gas: +!!m.gas,
            brake: +!!m.brake,
            drift: +!!m.drift,
          }
        }
      },
    }
  }
  let frame = 0
  function step() {
    frame++
    for (const r of rooms.values())
      if (r.phase === 'race') {
        const g = r.game
        for (const id in r.controls) if (g.t - r.controls[id].at > 1.5) delete r.controls[id]
        tick(g, r.controls, 0.02)
        if (g.end) {
          r.phase = 'end'
          tell(r, { type: 'result', game: g })
          continue
        }
        if (frame % 2 === 0)
          tell(r, {
            type: 'sync',
            t: g.t,
            spins: g.list.filter((p) => !p.traffic).map((p) => +p.spin.toFixed(3)),
            slides: g.list.filter((p) => !p.traffic).map((p) => +p.slip.toFixed(3)),
            rows: g.list
              .filter((p) => !p.traffic)
              .map((p) => [
                +p.s.toFixed(2),
                +p.x.toFixed(2),
                +p.v.toFixed(2),
                +p.vx.toFixed(2),
                p.top,
                p.hit,
                p.finish,
                !!p.left,
              ]),
          })
      }
  }
  return { connect, step }
}
