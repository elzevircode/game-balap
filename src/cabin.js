import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { surface, tex, basic, mesh, box, bar, batch, phong } from './parts.js'
import { cars, road } from './game.js'
import { profile } from './shapes.js'

const pi = Math.PI
export function cabin(driver, track = 0) {
  const p = profile(driver.id)
  const [model, max] = cars[p.id],
    dash = new T.Group(),
    wheel = new T.Group()
  const side = p.right ? -1 : 1,
    racing = [0, 4, 6, 10, 12, 21, 23, 24].includes(p.id)
  const tone = p.vintage ? '#eed39a' : p.exotic ? '#ffb82d' : p.id % 2 ? '#38c8ff' : '#ef512e'
  // Tile small procedural swatches in local UVs. One texture per material for all trim.
  const weave = tex(
    surface(256, 256, (c, w, h) => {
      c.fillStyle = '#1a1f28'
      c.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 8)
        for (let x = 0; x < w; x += 8) {
          const flip = (x + y) % 16
          c.fillStyle = flip ? '#363f49' : '#252932'
          c.fillRect(x, y, 7, 7)
          c.fillStyle = '#ffffff19'
          if (flip) c.fillRect(x, y, 7, 1)
          else c.fillRect(x, y, 1, 7)
        }
    }),
  )
  weave.repeat.set(4, 2)
  const grain = tex(
    surface(256, 256, (c, w, h) => {
      const data = c.createImageData(w, h)
      let seed = 7919
      for (let i = 0; i < data.data.length; i += 4) {
        seed = (seed * 16807) % 2147483647
        const q = (seed % 43) + 209
        data.data.set([q, q, q, 255], i)
      }
      c.putImageData(data, 0, 0)
    }),
  )
  grain.repeat.set(3, 2)
  const leather = new T.MeshStandardMaterial({
      map: grain,
      color: p.vintage ? 0x9c5739 : p.exotic ? 0x393f4b : 0x574638,
      roughness: 0.72,
      emissive: 0x12161d,
    }),
    carbon = new T.MeshPhysicalMaterial({
      map: weave,
      roughness: 0.34,
      metalness: 0.36,
      clearcoat: 0.61,
      emissive: 0x090d13,
    }),
    alloy = new T.MeshStandardMaterial({
      color: 0xc7cdd5,
      metalness: 0.81,
      roughness: 0.27,
      envMapIntensity: 1.45,
    }),
    color = phong(driver.paint),
    accent = new T.MeshBasicMaterial({ color: tone, toneMapped: false })
  const piping = (coords, r, material) => {
    const spline = new T.CatmullRomCurve3(coords.map((v) => new T.Vector3(...v)))
    mesh(dash, new T.TubeGeometry(spline, 32, r, 6), material)
  }
  const rounded = (g, m, x, y, z, w, h, l, r) => mesh(g, new RoundedBoxGeometry(w, h, l, 2, r), m, x, y, z)
  const consoleX = side * (p.width * 0.222)
  const roof = p.upright ? 0.589 : p.exotic ? 0.477 : 0.515
  const left = p.width * 0.484 - consoleX,
    right = p.width * 0.484 + consoleX
  // Curved instrument hood, stitching, side sills, windscreen pillars and bonnet.
  rounded(dash, leather, consoleX, -0.418, -0.837, p.width * 1.51, 0.451, 0.54, 0.062)
  rounded(dash, carbon, 0, -0.171, -0.917, 0.615, 0.242, 0.18, 0.052)
  rounded(dash, alloy, 0, -0.13, -0.822, 0.57, 0.193, 0.024, 0.012)
  rounded(dash, carbon, 0, -0.13, -0.815, 0.566, 0.19, 0.021, 0.01)
  for (const d of [-1, 1]) {
    const rim = [
      [0.252, -0.195, -0.69],
      [0.325, -0.197, -0.578],
      [0.461, -0.164, -0.567],
      [0.704, -0.165, -0.562],
      [0.95, -0.141, -0.53],
      [1.32, -0.14, -0.5],
    ]
    for (const [dy, r, m] of [
      [0, 0.009, alloy],
      [0.011, 0.003, accent],
      [-0.014, 0.007, carbon],
    ])
      piping(
        rim.map(([x, y, z]) => [d * x, y + dy, z]),
        r,
        m,
      )
    for (let n = 0; n < 3; n++)
      piping(
        [
          [d * 0.19, -0.416, -0.431],
          [d * 0.334, -0.385 + n * 0.024, -0.495],
          [d * 0.646, -0.382 + n * 0.01, -0.535],
          [d * 1.22, -0.33 + n * 0.01, -0.55],
        ],
        0.004,
        n === 1 ? accent : alloy,
      )
  }
  for (const d of [-1, 1]) {
    const x = d < 0 ? -left : right
    const top = x * 1.02
    bar(dash, leather, [x, -0.279, -1.044], [top, roof, -0.515], p.upright ? 0.065 : 0.076, 0.086)
    bar(dash, color, [x, -0.27, -1.111], [top, roof, -0.595], 0.073, 0.053)
    rounded(dash, leather, x, -0.36, -0.614, 0.148, 0.37, 1.08, 0.056)
    rounded(dash, color, x, -0.207, -0.55, 0.135, 0.012, 0.87, 0.005)
    rounded(dash, color, d * 0.525, -0.168, -1.44, 0.255, 0.063, 0.704, 0.03)
    box(dash, carbon, d * 0.524, -0.225, -0.56, 0.46, 0.012, 0.007)
    for (let j = 0; j < 22; j++)
      box(dash, alloy, d * (0.313 + j * 0.023), -0.216, -0.567, 0.012, 0.0018, 0.002)
  }
  if (p.form !== 'open')
    rounded(dash, carbon, consoleX, roof + 0.111, -0.593, p.width * 1.3, 0.18, 0.34, 0.04)
  // Vents, turbine vanes, switches and central navigation display.
  const roundVents = p.exotic || p.vintage || [2, 3, 8, 9, 14, 19, 29].includes(p.id)
  for (const x of [-0.351, 0.351, side * 0.676]) {
    const y = -0.278
    if (roundVents) {
      for (const [r, m] of [
        [0.061, carbon],
        [0.057, accent],
        [0.053, alloy],
        [0.017, alloy],
      ])
        mesh(dash, new T.TorusGeometry(r, m === accent ? 0.0018 : 0.004, 8, 40), m, x, y, -0.537)
      mesh(dash, new T.CircleGeometry(0.016, 24), alloy, x, y, -0.536)
      mesh(dash, new T.CircleGeometry(0.055, 32), carbon, x, y, -0.552)
      for (let i = 0; i < 9; i++) {
        const a = (pi * 2 * i) / 9
        bar(dash, alloy, [x, y, -0.55], [x + Math.cos(a) * 0.047, y + Math.sin(a) * 0.047, -0.55], 0.003)
      }
    } else {
      rounded(dash, carbon, x, y, -0.554, 0.089, 0.105, 0.029, 0.012)
      for (let i = 0; i < 6; i++) box(dash, alloy, x, y - 0.036 + i * 0.014, -0.538, 0.074, 0.003, 0.004)
    }
  }
  if (p.form === 'open') bar(dash, alloy, [-left * 0.78, roof, -0.515], [right * 0.78, roof, -0.515], 0.045)
  const nav = tex(
    surface(384, 288, (g, w, h) => {
      g.fillStyle = '#0d1520'
      g.fillRect(0, 0, w, h)
      if (!p.vintage) {
        for (let i = 0; i < 33; i++) {
          g.beginPath()
          g.moveTo(i * 21 - 120, 0)
          g.lineTo(i * 21 - 43, 288)
          g.strokeStyle = '#324054'
          g.lineWidth = 2
          g.moveTo(0, i * 20 + 40)
          g.lineTo(384, i * 20 - 104)
          g.stroke()
        }
        g.beginPath()
        for (let j = -110; j < 190; j += 2)
          g.lineTo(192 + (road(track, j + 110) - road(track, 110)) * 2.2, 192 - j)

        g.strokeStyle = tone
        g.lineWidth = 8
        g.stroke()
        g.fillStyle = 'white'
        g.font = 'bold 59px sans-serif'
        g.fillText('▲', 154, 190)
      }
      g.fillStyle = '#060b0f'
      g.fillRect(0, 0, w, 60)
      g.fillStyle = tone
      g.font = 'bold 27px sans-serif'
      g.textAlign = 'center'
      g.fillText(model.toUpperCase(), 192, 40, 352)
    }),
  )
  rounded(dash, carbon, side * 0.505, -0.269, -0.535, 0.206, 0.153, 0.05, 0.016)
  mesh(
    dash,
    new T.PlaneGeometry(0.181, 0.132),
    new T.MeshBasicMaterial({ map: nav, toneMapped: false }),
    side * 0.505,
    -0.269,
    -0.508,
  )
  for (let j = 0; j < 6; j++)
    rounded(
      dash,
      j === 2 ? color : alloy,
      side * (0.412 + j * 0.035),
      -0.366,
      -0.531,
      0.022,
      0.011,
      0.041,
      0.005,
    )
  // The instrument screen is uploaded at 20 Hz. The wheel moves at the render rate.
  const screen = tex(surface(960, 320, () => {})),
    g = screen.image.getContext('2d')
  screen.generateMipmaps = false
  screen.minFilter = T.LinearFilter
  mesh(
    dash,
    new T.PlaneGeometry(0.538, 0.161),
    new T.MeshBasicMaterial({ map: screen, toneMapped: false }),
    0,
    -0.13,
    -0.795,
  )
  function dial(x, fraction, label, limit) {
    g.save()
    g.translate(x, 162)
    g.strokeStyle = '#4d5865'
    g.lineWidth = 7
    g.beginPath()
    g.arc(0, 0, 123, 0, 2 * pi)
    g.stroke()
    for (let i = 0; i <= 40; i++) {
      g.save()
      g.rotate(((i / 40) * 1.5 + 0.75) * pi)
      g.fillStyle = i > 33 ? '#ef4437' : '#c9dded'
      g.fillRect(99, i % 5 ? -1 : -3, i % 5 ? 9 : 17, i % 5 ? 2 : 6)
      if (i % 5 === 0) {
        g.translate(78, 0)
        g.rotate(-((i / 40) * 1.5 + 0.75) * pi)
        g.font = 'bold 23px sans-serif'
        g.fillText(Math.round((limit * i) / 40), 0, 8)
      }
      g.restore()
    }
    g.fillStyle = tone
    g.font = 'bold 18px sans-serif'
    g.fillText(label, 0, 76)
    g.rotate((fraction * 1.5 + 0.75) * pi)
    g.fillStyle = '#ff4636'
    g.fillRect(-24, -4, 129, 8)
    g.fillStyle = '#cfcfcd'
    g.beginPath()
    g.arc(0, 0, 12, 0, 2 * pi)
    g.fill()
    g.restore()
  }
  let last
  function draw(now, speed, audio, steer) {
    wheel.rotation.z = -steer * 0.084
    if (now - last < 50) return
    last = now
    const km = Math.round(speed * 3.6),
      load = audio.load || 0
    g.textAlign = 'center'
    const glare = g.createLinearGradient(0, 0, 0, 300)
    glare.addColorStop(0, '#23384a')
    glare.addColorStop(0.35, '#090f19')
    glare.addColorStop(1, '#010308')
    g.fillStyle = glare
    g.fillRect(0, 0, 960, 320)
    if (racing) {
      for (let j = 0; j < 37; j++) {
        g.fillStyle = j < load * 37 ? (j > 30 ? '#ff3425' : tone) : '#273242'
        g.fillRect(22 + j * 25, 32, 20, 22 + j * 0.48)
      }
      g.fillStyle = tone
      g.font = 'bold italic 93px sans-serif'
      g.fillText(audio.rpm || 0, 177, 202)
      g.font = 'bold 24px sans-serif'
      g.fillText('RPM', 177, 246)
      g.font = 'bold italic 145px sans-serif'
      g.fillText(audio.gear || 1, 820, 210)
    } else {
      dial(154, km / max, 'KM/J', max)
      dial(806, load, 'RPM × 1000', Math.round((audio.rpm || 0) / Math.max(load, 0.01) / 1000) || 8)
      g.fillStyle = tone
      g.font = 'bold 35px sans-serif'
      g.fillText('GIGI  ' + (audio.gear || 1), 480, 67)
    }
    g.fillStyle = '#f4f8ff'
    g.font = 'italic 900 122px sans-serif'
    g.fillText(km, 480, 193)
    g.font = 'bold 22px sans-serif'
    g.fillText('KM/J', 480, 227)
    g.fillStyle = tone
    g.font = 'bold 26px sans-serif'
    g.fillText(model.toUpperCase(), 480, 283, 385)
    screen.needsUpdate = true
  }
  const r = p.upright ? 0.188 : racing ? 0.166 : p.vintage ? 0.183 : 0.173
  wheel.position.set(0, -0.294, -0.496)
  wheel.rotation.x = -0.19
  const path = []
  for (let j = 0; j < 48; j++) {
    const a = (2 * pi * j) / 48
    path.push(
      new T.Vector3(
        r * Math.cos(a),
        r * Math.min(racing ? 0.866 : 1, Math.max(p.vintage ? -1 : -0.806, Math.sin(a))),
        0,
      ),
    )
  }
  mesh(
    wheel,
    new T.TubeGeometry(new T.CatmullRomCurve3(path, true), 96, p.vintage ? 0.013 : 0.023, 10, true),
    leather,
  )
  const spline = new T.CatmullRomCurve3(
    path.map((pt) =>
      pt
        .clone()
        .multiplyScalar(0.912)
        .add(new T.Vector3(0, 0, 0.014)),
    ),
    true,
  )
  mesh(wheel, new T.TubeGeometry(spline, 96, 0.002, 5, true), accent)
  rounded(wheel, alloy, 0, -0.012, 0.004, 0.143, 0.111, 0.054, 0.026)
  rounded(wheel, carbon, 0, -0.012, 0.009, 0.133, 0.105, 0.058, 0.029)
  for (const d of [-1, 1]) {
    if (!p.vintage) {
      rounded(wheel, carbon, d * (r - 0.003), 0, 0, 0.061, 0.102, 0.046, 0.022)
      for (let k = 0; k < 2; k++) {
        const x = d * (0.083 + k * 0.029)
        mesh(wheel, new T.CircleGeometry(0.012, 20), k ? color : alloy, x, 0.035, 0.017)
        mesh(wheel, new T.TorusGeometry(0.013, 0.002, 5, 20), alloy, x, 0.035, 0.017)
      }
    }
    bar(wheel, p.vintage ? alloy : carbon, [d * 0.04, 0, 0], [d * r, 0.017, 0], 0.047, 0.042)
    bar(wheel, alloy, [d * 0.03, -0.018, 0.024], [d * r, -0.015, 0.021], 0.007)
    bar(wheel, carbon, [d * 0.026, -0.041, 0], [d * 0.038, -r * 0.795, 0], 0.032)
    if (!p.vintage) {
      rounded(wheel, alloy, d * 0.126, 0.046, -0.037, 0.032, 0.098, 0.011, 0.005)
      for (let j = 0; j < 3; j++)
        rounded(
          wheel,
          j === 2 ? color : alloy,
          d * (0.081 + j * 0.017),
          0.008,
          0.025,
          0.009,
          0.012,
          0.007,
          0.003,
        )
    }
  }
  if (!p.vintage) rounded(wheel, accent, 0, r * (racing ? 0.866 : 1), 0, 0.017, 0.048, 0.048, 0.008)
  const badge = tex(
    surface(256, 80, (c) => {
      c.fillStyle = '#12151a'
      c.fillRect(0, 0, 256, 80)
      c.fillStyle = tone
      c.font = 'italic bold 56px sans-serif'
      c.textAlign = 'center'
      c.fillText(model.split(' ')[0].toUpperCase(), 128, 61, 235)
    }),
  )
  mesh(wheel, new T.PlaneGeometry(0.09, 0.028), new T.MeshBasicMaterial({ map: badge }), 0, 0, 0.039)
  dash.add(batch(wheel))
  return { dash: batch(dash), draw }
}
