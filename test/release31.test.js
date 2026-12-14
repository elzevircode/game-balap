import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initRace, ride, tick, single, ranks, tracks, routes, height, road, curve } from '../src/game.js'
import { frameClock, swivel } from '../src/quality.js'
import { invitation } from '../src/qr.js'
import { appLink } from '../src/online.js'
const players = ['Arka', 'Bima'].map((name, i) => ({ ...ride(i), name }))
function delayed() {
  const r = initRace({ limit: 90, track: 0 }, players)
  r.t = 35
  Object.assign(r.list[0], { s: r.length - 1, v: 75 })
  tick(r, {}, 0.02)
  for (let j = 0; j < 1600; j++) tick(r, {}, 0.02)
  assert.ok(r.t > 67 && r.list[0].finish && !r.end)
  return r
}
test('a 32-second gap still allows the last human to finish', () => {
  const r = delayed()
  Object.assign(r.list[1], { s: r.length - 0.8, v: 60 })
  tick(r, {}, 0.02)
  assert.ok(r.end && r.list[1].finish - r.list[0].finish > 30)
  assert.equal(ranks(r)[0].name, 'Arka')
})
test('the host timer and last disconnect can both end a race', () => {
  const r = delayed()
  for (let i = 0; i < 1200; i++) tick(r, {}, 0.02)
  assert.ok(r.end && r.t === 90 && !r.list[1].finish)
  const q = delayed()
  q.list[1].left = true
  tick(q, {}, 0.02)
  assert.ok(q.end)
})
test('solo practice removes every other vehicle and ghost racers have no impulse', () => {
  const game = single({ practice: true, traffic: true, track: 11 }, players[0])
  assert.equal(game.list.length, 1)
  assert.equal(game.list[0].x, 0)
  const r = initRace({ ghost: true, track: 11, limit: 60 }, players)
  r.t = 0
  for (const p of r.list) Object.assign(p, { s: 10, x: 0, v: 19 })
  tick(r, {}, 0.02)
  assert.ok(r.list.every((p) => !p.hit && !p.scrub))
})
test('all 36 road profiles have continuous corners, gentle slopes and distinct authored paths', () => {
  assert.equal(routes.length, tracks.length)
  assert.equal(new Set(routes.map((r) => r[2].join(','))).size, tracks.length)
  tracks.forEach((t, i) => {
    for (let s = 0; s <= t[2]; s += 5) {
      assert.ok(Math.abs(curve(i, s)) < 0.013)
      assert.ok(Math.abs(road(i, s + 1) - road(i, s)) < 1.22)
      assert.ok(Math.abs(height(i, s + 1) - height(i, s)) < 0.29)
    }
  })
})
test('return from rear view is continuous and independent of display refresh rate', () => {
  const angles = []
  for (const fps of [24, 30, 60, 90, 120]) {
    const look = swivel()
    for (let j = 0; j < fps; j++) look(Math.PI, 1 / fps)
    let angle = Math.PI
    for (let j = 0; j < fps * 1.5; j++) {
      const next = look(0, 1 / fps)
      assert.ok(next >= 0 && next <= angle && angle - next < 15 / fps)
      angle = next
      if (j + 1 === fps / 2) angles.push(angle)
    }
    assert.equal(angle, 0)
  }
  assert.ok(Math.max(...angles) - Math.min(...angles) < 0.0001)
})
test('pacing on 59.94, 60, 90, 120 and 144 Hz screens stays near the requested FPS', () => {
  for (const hz of [59.94, 60, 90, 120, 144]) {
    for (const fps of [30, 60, 90, 120]) {
      const draw = frameClock(fps)
      let count = 0
      for (let j = 0; j < hz * 10; j++) if (draw((j * 1000) / hz)) count++
      assert.ok(Math.abs(count - Math.min(fps, hz) * 10) <= 2, hz + ' ' + fps + ' ' + count)
    }
  }
})
test('QR accepts app, local, web and code-only invites and rejects malformed or unsafe data', () => {
  const prod = 'https://example.ngrok-free.dev',
    room = 'ABCD28'
  for (const url of [appLink(prod, room), prod + '/?room=abcd28'])
    assert.deepEqual(invitation(url), { room, server: prod })
  assert.deepEqual(invitation('http://192.168.43.1:8787/?room=ABCD28'), {
    room,
    server: 'http://192.168.43.1:8787',
  })
  assert.deepEqual(invitation(' abcd28 '), { room, server: '' })
  for (const raw of [
    'ABC',
    'javascript:foo?room=ABCD28',
    'https://u:p@example.com/?room=ABCD28',
    prod + '/?room=ABC100',
    appLink(prod),
    null,
  ])
    assert.equal(invitation(raw), null)
})
test('lobby and podium music are available offline', () => {
  for (const song of ['paddock', 'victory']) {
    const buf = readFileSync(new URL('../public/audio/' + song + '.ogg', import.meta.url))
    assert.equal(buf.subarray(0, 4).toString(), 'OggS')
    assert.ok(buf.includes('OpusHead'))
  }
})
