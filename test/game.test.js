import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ride, tracks, initRace, tick, single, ranks, drive } from '../src/game.js'
import { createHub, validName } from '../src/rooms.js'
function fixtures(n) {
  const hub = createHub()
  const users = Array.from({ length: n }, (_, i) => {
    const name = 'User' + i,
      u = { name }
    const c = hub.connect((msg) => (u[msg.type] = structuredClone(msg)))
    u.send = (type, m = {}) => c.handle({ type, name, car: ride(), ...m })
    u.close = c.close
    return u
  })
  return { users, hub }
}
test('username rules and duplicate names', () => {
  for (const s of ['__proto__', '<img>', 'aa', 'a/b', null]) assert.equal(validName(s), false)
  const {
    users: [a, b],
  } = fixtures(2)
  a.send('create')
  b.send('join', { name: a.name.toLowerCase(), code: a.room.code })
  assert.match(b.error.error, /Nama/)
})
test('10 cars, unique colors, capacity, host authority and voting', () => {
  const { users, hub } = fixtures(11)
  const [a, b] = users
  a.send('create', { traffic: true, equal: true, limit: 60 })
  for (const u of users.slice(1)) u.send('join', { code: a.room.code })
  assert.match(users.pop().error.error, /penuh/)
  assert.equal(new Set(a.room.players.map((p) => p.paint)).size, 10)
  a.send('choose')
  assert.equal(a.room.phase, 'lobby')
  users.forEach((u) => u.send('ready'))
  b.send('choose')
  assert.equal(a.room.phase, 'lobby')
  a.send('choose')
  b.send('random')
  assert.equal(a.room.phase, 'choose')
  a.send('vote')
  assert.equal(b.room.phase, 'vote')
  b.send('ballot', { track: 99 })
  assert.equal(a.room.players[1].vote, undefined)
  users.slice(1).forEach((u, i) => u.send('ballot', { track: i < 6 ? 2 : 3 }))
  assert.equal(a.start, undefined)
  a.send('ballot', { track: 3 })
  assert.equal(b.start.game.opt.track, 2)
  assert.equal(b.start.game.opt.limit, 60)
  assert.ok(b.start.game.list.length > 10)
  a.send('input', { gas: 1, steer: 800 })
  for (let j = 0; j < 244; j++) hub.step()
  a.send('input', { gas: 1, steer: 0 })
  assert.equal(a.sync.rows[0][0], 0)
  for (let j = 0; j < 100; j++) hub.step()
  assert.ok(a.sync.rows[0][0] > 0)
  b.close()
  for (let j = 0; j < 3100; j++) hub.step()
  assert.equal(a.result.game.end, true)
  assert.equal(ranks(a.result.game).at(-1).name, b.name)
})
test('host transfers and random map starts', () => {
  const {
    users: [a, b, c],
  } = fixtures(3)
  a.send('create')
  for (const u of [b, c]) {
    u.send('join', { code: a.room.code })
    u.send('ready')
  }
  a.close()
  assert.equal(c.room.players[0].name, b.name)
  b.send('choose')
  b.send('random')
  assert.ok(tracks[c.start.game.opt.track])
})
test('quick match joins two distinct racers and starts immediately', () => {
  const {
    users: [a, b],
  } = fixtures(2)
  a.send('quick')
  assert.equal(a.room.quick, true)
  b.send('quick')
  assert.equal(b.start.game.list.length, 2)
  assert.deepEqual(a.start, b.start)
})
test('departure during voting does not deadlock', () => {
  const {
    users: [a, b, c],
  } = fixtures(3)
  a.send('create')
  for (const u of [b, c]) u.send('join', { code: a.room.code })
  for (const u of [a, b, c]) u.send('ready')
  a.send('choose')
  a.send('vote')
  a.send('ballot', { track: 9 })
  b.send('ballot', { track: 9 })
  c.close()
  assert.equal(b.start.game.opt.track, 9)
})
test('brakes, walls, equal performance and collisions affect physics', () => {
  let r = initRace({ equal: true, track: 1, limit: 60 }, [
    { ...ride(5), name: 'Alpha' },
    { ...ride(0), name: 'Bravo' },
  ])
  let [a, b] = r.list
  const gas = { gas: 1, steer: 0, brake: 0 }
  for (const p of r.list) drive(p, gas, r.opt, 0.02)
  assert.equal(a.v, b.v)
  a.v = 35
  drive(a, { ...gas, brake: 1, gas: 0 }, r.opt, 0.02)
  assert.ok(a.v < 35)
  a.x = 8
  drive(a, gas, r.opt, 0.02)
  assert.ok(a.hit > 0 && a.x < 8)
  a.x = b.x = 0
  a.s = 0
  b.s = 4
  a.hit = 0
  r.t = 1
  tick(r, {}, 0.02)
  assert.ok(a.hit && b.hit && a.v > 32 && a.scrub > 0)
  const atImpact = a.v
  for (let j = 0; j < 20; j++) tick(r, {}, 0.02)
  assert.ok(a.v < atImpact - 2 && a.v > 20)
  assert.ok(Math.abs(a.x - b.x) > 1.8 || a.s > b.s + 4.4)
})
test('36 courses complete with AI, stable coordinates and ordered results', () => {
  assert.equal(tracks.length, 36)
  tracks.forEach((t, i) => {
    const r = single({ level: i % 8, traffic: i % 2, track: i, limit: 180 }, { ...ride(), name: 'Player' })
    for (let j = 0; j < 9400 && !r.end; j++) tick(r, { Player: { gas: 1, steer: 0, brake: 0 } }, 0.02)
    assert.ok(r.end)
    assert.equal(ranks(r).length, 8)
    assert.ok(r.list.every((p) => [p.x, p.s, p.v].every(Number.isFinite)))
    assert.ok(ranks(r)[0].finish > 0 || r.t >= 180)
  })
})
test('a lone player can invite others again if the other player leaves before launch', () => {
  const {
    users: [a, b],
  } = fixtures(2)
  a.send('create')
  b.send('join', { code: a.room.code })
  a.send('ready')
  b.send('ready')
  a.send('choose')
  a.send('vote')
  a.send('ballot', { track: 2 })
  b.close()
  assert.equal(a.room.phase, 'lobby')
  assert.equal(a.room.players[0].vote, undefined)
  assert.equal(a.start, undefined)
})

test('drift requires speed, keeps lateral momentum, then regains grip', () => {
  const opt = { track: 1, limit: 60, equal: true }
  const [driver] = initRace(opt, [{ name: 'Peter', ...ride(0) }]).list
  const turn = { gas: 1, steer: 1, brake: 0, drift: 1 }
  drive(driver, turn, opt, 0.02)
  assert.equal(driver.slip, 0)
  driver.v = 48
  for (let j = 0; j < 20; j++) drive(driver, turn, opt, 0.02)
  assert.ok(driver.slip > 0.42)
  assert.ok(driver.driftMeters > 10)
  const vx = driver.vx
  drive(driver, { ...turn, steer: -1 }, opt, 0.02)
  assert.ok(driver.vx > 0 && driver.vx < vx)
  for (let j = 0; j < 60; j++) drive(driver, { ...turn, drift: 0, steer: 0 }, opt, 0.02)
  assert.ok(Math.abs(driver.slip) < 0.01)
  assert.ok(Math.abs(driver.vx) < 3)
})
test('authoritative slide angle is sent beside compatible eight-value rows', () => {
  const {
    hub,
    users: [a, b],
  } = fixtures(2)
  a.send('create')
  b.send('join', { code: a.room.code })
  a.send('ready')
  b.send('ready')
  a.send('choose')
  a.send('random')
  for (let i = 0; i < 400; i++) {
    if (i % 10 === 0) a.send('input', { gas: 1, steer: 0.5, drift: 1 })
    hub.step()
  }
  assert.ok(a.sync.slides[0] > 0.1)
  assert.deepEqual(a.sync.slides, b.sync.slides)
  assert.ok(a.sync.rows.every((row) => row.length === 8))
})
