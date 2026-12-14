// Periodic, deterministic aggregate, grooves, worn paint and tyre rubber.
import sharp from 'sharp'
let seed = 800
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const clamp = (v) => Math.min(255, Math.max(0, v))
const tile = (size) => {
  const values = Float32Array.from({ length: size * size }, () => random() - 0.5)
  function at(x, y) {
    return values[(y & (size - 1)) * size + (x & (size - 1))]
  }
  return (u, v) => {
    const x = u * size,
      y = v * size,
      i = x | 0,
      j = y | 0,
      a = x - i,
      b = y - j
    return (
      ((1 - a) * at(i, j) + a * at(i + 1, j)) * (1 - b) + ((1 - a) * at(i, j + 1) + a * at(i + 1, j + 1)) * b
    )
  }
}
const clouds = tile(16),
  grit = tile(1024),
  cracks = tile(128)
for (const [name, n, q] of [
  ['asphalt', 4096, 78],
  ['normal', 2048, 86],
  ['roughness', 1024, 89],
  ['ground', 2048, 83],
]) {
  const data = Buffer.alloc(n * n * 3)
  for (let x = 0; x < n; x++) {
    const u = x / n,
      groove = Math.cos(32 * Math.PI * u) * 5 + Math.cos(64 * Math.PI * u) * 2 + random() * 8
    for (let y = 0; y < n; y++) {
      const v = y / n,
        k = (x + y * n) * 3,
        micro = grit(u, v),
        c = clouds(u, v),
        d = cracks(u, v)
      const stone = micro * 46 + c * 14 + d * 18 + (random() - 0.5) * 41
      let a = 72 + stone + groove
      let r = a,
        g = a + 1,
        b = a + 5
      if (name === 'normal') {
        r = 128 + 64 * (micro - grit(u + 1 / n, v))
        g = 128 + 64 * (micro - grit(u, v + 1 / n))
        b = 248
      } else if (name === 'roughness') r = g = b = 199 + stone * 1.4 + groove * 2
      else if (name === 'ground') {
        r = 180 + stone * 1.55 + c * 42
        g = r + 7 * d
        b = r - 13
      } else {
        const edge = Math.min(u, 1 - u)
        if (edge < 0.015) {
          r += 128
          g += Math.floor(v * 8) % 2 ? 126 : -48
          b = g
        } else if (Math.abs(edge - 0.026) < 0.005) {
          r += 170
          g += 103
          b -= 45
        } else if (Math.abs(u * 4 - Math.round(u * 4)) < 0.02 && v < 0.42) {
          r += 149
          g += 150
          b += 144
        }
      }
      data[k] = clamp(r)
      data[k + 1] = clamp(g)
      data[k + 2] = clamp(b)
    }
  }
  await sharp(data, { raw: { width: n, height: n, channels: 3 } })
    .webp({ quality: q })
    .toFile('public/textures/' + name + '.webp')
}
await sharp('public/textures/asphalt.webp')
  .resize(2048)
  .webp({ quality: 86 })
  .toFile('public/textures/asphalt-hd.webp')
