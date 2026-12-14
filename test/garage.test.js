import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { profile, bodyPoints, shapes } from '../src/shapes.js'
import { coachwork } from '../src/vehicles.js'
import { cabin } from '../src/cabin.js'
import { ride, cars, tracks, single, ranks, tick, initRace, drive } from '../src/game.js'
import { adaptiveScale } from '../src/quality.js'
import { createHub } from '../src/rooms.js'
import stereo from '../src/stereo.json' with { type: 'json' }

test('every route has a panorama, a menu thumbnail and room for ten plus traffic', () => {
  for (const [track] of tracks.entries()) {
    for (const name of ['env', 'thumb']) {
      const file = readFileSync(new URL('../public/art/' + name + track + '.webp', import.meta.url))
      assert.equal(file.subarray(8, 12).toString(), 'WEBP')
    }
    assert.ok(
      initRace(
        { track, traffic: true },
        cars.slice(0, 10).map((_, i) => ride(i)),
      ).list.length <= 64,
    )
  }
  for (const name of stereo)
    assert.equal(
      readFileSync(new URL('../web-audio/' + name + '.ogg', import.meta.url))
        .subarray(0, 4)
        .toString(),
      'OggS',
    )
})
test('32 unique body meshes, both levels of detail and working cockpit instruments', () => {
  const seen = new Set()
  const context = new Proxy(
    {
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      createLinearGradient: () => ({ addColorStop() {} }),
    },
    { get: (obj, k) => obj[k] || (() => {}) },
  )
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  try {
    assert.equal(shapes.length, cars.length)
    for (const [id] of cars.entries()) {
      const spec = { ...ride(id), stripe: true, wing: true }
      const points = bodyPoints(profile(id), 100)
      assert.ok(points.flat(2).every(Number.isFinite))
      seen.add(createHash('sha256').update(JSON.stringify(points)).digest('hex'))
      const cockpit = cabin(spec)
      cockpit.draw(10, 42, { gear: 2, rpm: 5400, load: 0.6 }, -0.25)
      for (const model of [cockpit.dash, coachwork(spec, true), coachwork(spec, false)]) {
        model.traverse((o) => {
          if (!o.isMesh) return
          o.geometry.computeBoundingSphere()
          assert.ok(Number.isFinite(o.geometry.boundingSphere.radius))
          o.material.dispose()
          o.geometry.dispose()
        })
      }
    }
    assert.equal(seen.size, 32)
  } finally {
    delete globalThis.document
  }
})
test('an intentional spin rotates once, scrubs speed and recovers', () => {
  const r = initRace({ track: 1 }, [ride()])
  const p = r.list[0]
  p.x = -3
  p.v = 44
  let max = 0
  for (let n = 0; n < 96; n++) {
    drive(p, { gas: 1, steer: n < 27 ? 1 : 0, drift: n < 27 ? 1 : 0, brake: 0 }, r.opt, 0.02)
    max = Math.max(p.spin, max)
  }
  assert.ok(max > 6.15 && max <= Math.PI * 2)
  assert.equal(p.spin, 0)
  assert.ok(p.v < 44 && Math.abs(p.x) < 7)
})
test('adaptive mode does not resize on a hitch and recovers gradually', () => {
  const scale = adaptiveScale(60)
  assert.equal(scale(200), 1)
  for (let n = 0; n < 250; n++) scale(35)
  assert.equal(scale(35), 0.56)
  for (let n = 0; n < 2200; n++) scale(16)
  assert.equal(scale(16), 1)
})
test('harder AI outpaces novices with traffic on identical roads', () => {
  function time(level, track) {
    const game = single({ level, track, traffic: true, limit: 180 }, { ...ride(1), name: 'Peter' })
    for (let i = 0; i < 9300 && !game.end; i++) tick(game, {}, 0.02)
    return ranks(game)[0].finish
  }
  for (const track of [1, 18, 27, 35]) {
    const best = time(7, track),
      slow = time(0, track)
    assert.ok(best > 0 && best < slow, `track ${track}: ${best} vs ${slow}`)
  }
})
test('friend presence is limited to watched codes and follows disconnect', () => {
  const hub = createHub(),
    messages = []
  const a = hub.connect((m) => messages.push(m)),
    b = hub.connect(() => {}),
    c = hub.connect(() => {})
  a.handle({ type: 'check' })
  assert.equal(messages.at(-1).version, 3)
  a.handle({ type: 'presence', id: 'ABCDEF123456', name: 'Zee', watch: ['112233445566'] })
  c.handle({ type: 'presence', id: 'AAAABBBBCCCC', name: 'Quiet', watch: [] })
  assert.deepEqual(messages.at(-1).online, [])
  b.handle({ type: 'presence', id: '112233445566', name: 'Rider', watch: [] })
  assert.deepEqual(messages.at(-1).online, [['112233445566', 'Rider']])
  b.close()
  assert.deepEqual(messages.at(-1).online, [])
  a.close()
  c.close()
})
