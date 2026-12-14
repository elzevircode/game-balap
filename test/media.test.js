import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { renderSize } from '../src/quality.js'
import { cars } from '../src/game.js'
import { powertrain, voices, weights } from '../src/powertrain.js'
import banks from '../src/banks.json' with { type: 'json' }

test('fixed HD is independent of device scale, including low-density small screens', () => {
  for (const dpr of [1, 1.25, 2, 3]) {
    for (const w of [640, 960, 1280, 1920, 3840]) {
      assert.deepEqual(renderSize(w, (w * 9) / 16, 1, dpr, 4096), [1920, 1080])
    }
  }
  const [width, height] = renderSize(844, 390, 1, 1, 4096)
  assert.equal(height, 1080)
  assert.ok(Math.abs(width / height - 844 / 390) < 0.001)
  assert.deepEqual(renderSize(540, 960, 1, 1, 4096), [1080, 1920])
  assert.deepEqual(renderSize(1920, 1080, 1.5, 1, 4096), [3840, 2160])
  assert.deepEqual(renderSize(1280, 720, 0.5, 1, 4096), [640, 360])
  assert.equal(Math.max(...renderSize(844, 390, 1, 3, 2048)), 2048)
})

test('all car banks and the exhaust have valid frame offsets and lossless 48 kHz data', () => {
  assert.equal(voices.length, cars.length)
  assert.equal(new Set(voices).size, cars.length)
  for (const name of [...voices, 'exh']) {
    const file = readFileSync(new URL('../public/audio/' + name + '.flac', import.meta.url))
    assert.equal(file.subarray(0, 4).toString(), 'fLaC')
    const stream = file.readBigUInt64BE(18)
    assert.equal(Number(stream >> 44n), 48000)
    assert.equal(Number((stream >> 36n) & 31n) + 1, 16)
    const offsets = banks[name]
    assert.equal(offsets[0], 0)
    assert.equal(offsets.at(-1), Number(stream & ((1n << 36n) - 1n)))
    for (let i = 1; i < offsets.length; i++) assert.ok(offsets[i] - offsets[i - 1] > 48000)
  }
})

test('crossfades keep unit power and never read outside the selected engine bank', () => {
  for (const count of [7, 8, 9, 10]) {
    for (let rpm = 0; rpm <= 11000; rpm += 7) {
      const voices = weights(rpm, count)
      assert.ok(voices.every(([id, w]) => id >= 1 && id <= count && w >= 0 && w <= 1))
      assert.ok(Math.abs(voices.reduce((power, [, w]) => power + w * w, 0) - 1) < 1e-8)
    }
  }
})

test('all automatic gearboxes shift under acceleration and recover under braking', () => {
  for (const [id, car] of cars.entries()) {
    let last = 1
    const gears = new Set()
    for (let speed = 0; speed <= car[1]; speed++) {
      const { gear, load } = powertrain(id, speed / 3.6, last, 1, false)
      assert.ok(load > 0 && load <= 1)
      assert.ok(gear >= last)
      gears.add(gear)
      last = gear
    }
    assert.equal(gears.size, 7)
    assert.equal(powertrain(id, 0, last, 0, false).gear, 1)
    const before = powertrain(id, (car[1] * 0.231) / 3.6, 1, 1, false)
    const after = powertrain(id, (car[1] * 0.233) / 3.6, 1, 1, false)
    assert.ok(after.load < before.load && after.gear > before.gear)
    assert.equal(powertrain(id, (car[1] * 0.229) / 3.6, 2, 1, false).gear, 2)
  }
})
