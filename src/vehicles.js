import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import { surface, tex, basic, mesh, box, bar, batch } from './parts.js'
import { bodyPoints, profile, section } from './shapes.js'
import { cars } from './game.js'
const pi = Math.PI
const metal = (color, metalness, roughness) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
function panel(group, mat, rows) {
  const geometry = new T.BufferGeometry(),
    tri = [],
    points = [],
    size = rows[0].length
  for (const [r, row] of rows.entries())
    for (const [c, point] of row.entries()) {
      const n = r * size + c
      if (r > 0 && c > 0) tri.push(n - size - 1, n - size, n, n - size - 1, n, n - 1)
      points.push(...point)
    }
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setIndex(tri)
  geometry.computeVertexNormals()
  return mesh(group, geometry, mat)
}
function ellipsoid(g, m, x, y, z, w, h, d) {
  const o = mesh(g, new T.SphereGeometry(1, 16, 9), m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
function tube(g, m, points, r) {
  const curve = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)))
  return mesh(g, new T.TubeGeometry(curve, points.length * 2, r, 6), m)
}
function circle(g, m, x, y, z, r, t) {
  return mesh(g, new T.TorusGeometry(r, t, 6, 24), m, x, y, z)
}
function rolling(g, p, high, rim, black, alloy, caliper) {
  const { width, axles, radius, spokes } = p
  const wheels = []
  const tyreWidth = p.upright ? 0.236 : p.vintage ? 0.2 : 0.285
  const segments = high ? 36 : 16
  for (const d of [-1, 1])
    for (const axle of [-1, 1]) {
      const hub = new T.Group()
      hub.position.set(d * (width / 2 - tyreWidth / 2 - 0.009), radius, (axle * axles) / 2)
      g.add(hub)
      wheels.push(hub)
      function disk(mat, x, r, depth) {
        mesh(hub, new T.CylinderGeometry(r, r, depth, segments), mat, d * x, 0, 0).rotation.z = pi / 2
      }
      const face = tyreWidth / 2,
        size = radius * (p.vintage ? 0.63 : p.upright ? 0.684 : 0.78)
      disk(black, 0, radius, tyreWidth - 0.015)
      disk(alloy, face, size, 0.009)
      disk(black, face + 0.007, size * 0.94, 0.009)
      if (high) {
        disk(alloy, face + 0.014, size * 0.79, 0.008)
        circle(hub, black, d * (face - 0.021), 0, 0, radius - 0.033, 0.031).rotation.y = pi / 2
        circle(hub, rim, d * (face + 0.013), 0, 0, size, 0.012).rotation.y = pi / 2
        box(
          g,
          caliper,
          d * (width / 2 + 0.008),
          radius,
          (axle * axles) / 2 + size * 0.69,
          0.022,
          size * 0.62,
          0.069,
        )
      }
      for (let j = 0; j < (high ? spokes : 5); j++) {
        const a = (j * 2 * pi) / (high ? spokes : 5)
        const spoke = box(
          hub,
          rim,
          d * (face + 0.026),
          size * 0.53 * Math.sin(a),
          size * 0.53 * Math.cos(a),
          0.018,
          size * 0.97,
          high && spokes > 9 ? 0.019 : 0.04,
        )
        spoke.rotation.x = pi / 2 - a + (high ? 0.14 : 0)
      }
      disk(rim, face + 0.029, 0.066, 0.027)
      disk(black, face + 0.05, 0.037, 0.02)
      if (high) batch(hub)
      else {
        hub.updateMatrix()
        for (const part of [...hub.children]) {
          part.position.add(hub.position)
          g.add(part)
        }
        g.remove(hub)
      }
    }
  return high ? wheels : []
}
function canopy(g, p, paint, glass, trim, seat) {
  const { a, b, c, d, h, form, length, end, angular } = p
  const z = (u) => u * length - end
  const point = (u, k) => {
    const { top, side, narrow, roof } = section(p, u)
    const dy = (roof - top) * k
    return [(side - 0.01) * (1 - k) + narrow * k, top - 0.016 + dy, z(u)]
  }
  if (form === 'open') {
    const bottom = point(a, 0),
      top = point(b, 1)
    panel(g, glass, [
      [bottom, [-bottom[0], bottom[1], bottom[2]]],
      [top, [-top[0], top[1], top[2]]],
    ])
    for (const sign of [-1, 1]) {
      bar(g, trim, [sign * bottom[0], bottom[1], bottom[2]], [sign * top[0], top[1], top[2]], 0.04)
      ellipsoid(g, seat, sign * 0.36, h * 0.73, z(0.627), 0.234, 0.238, 0.109)
      ellipsoid(g, trim, sign * 0.36, h * 0.88, z(0.636), 0.14, 0.13, 0.079)
      circle(g, trim, sign * 0.36, h * 0.803, z(0.657), 0.204, 0.027)
    }
    box(g, trim, 0, top[1], z(b), top[0] * 2, 0.034, 0.035)
    box(g, seat, 0, section(p, 0.6).top + 0.009, z(0.572), 1.23, 0.028, 0.59)
    return
  }
  // Independent side glass, windscreen, backlight, roof skin and pillars.
  for (const [from, to, mat] of [
    [a, b, glass],
    [b, c, paint],
    [c, d, glass],
  ]) {
    const rows = []
    for (let k = 0; k <= 10; k++) {
      const u = from + ((to - from) * k) / 10
      const [x, y, depth] = point(u, 1)
      const bow =
        mat === glass ? (from === a ? -1 : 1) * Math.sin((k * pi) / 10) * (p.upright ? 0.034 : 0.115) : 0
      rows.push(
        Array.from({ length: 17 }, (_, j) => {
          const q = 1 - j / 8
          const crown = Math.sqrt(1 - q * q)
          return [x * q, y + 0.057 * crown, depth + bow * (1 - q * q)]
        }),
      )
    }
    panel(g, mat, rows)
  }
  for (const sign of [-1, 1]) {
    const pt = (u, k) => {
      const [x, y, z] = point(u, k)
      return [x * sign, y, z]
    }
    const rows = []
    for (let j = 0; j <= 54; j++) {
      const u = a + ((d - a) * j) / 54
      rows.push([pt(u, 0), pt(u, 0.52), pt(u, 1)])
    }
    panel(g, glass, rows)
    tube(
      g,
      trim,
      rows.map((row) => row[0]),
      0.019,
    )
    for (const [from, to, r] of [
      [a, b, 0.032],
      [b, c, 0.034],
      [c, d, p.exotic ? 0.075 : 0.051],
    ]) {
      tube(
        g,
        paint,
        Array.from({ length: 8 }, (_, i) => pt(from + ((to - from) * i) / 7, 1)),
        r,
      )
    }
    if (!p.exotic)
      for (const u of p.upright ? [0.549, 0.754] : [Math.min(c - 0.025, 0.604)]) {
        bar(g, trim, pt(u, 0), pt(u - 0.012, 1), angular ? 0.048 : 0.035, 0.063)
      }
    if (p.id === 1) {
      tube(
        g,
        paint,
        [
          pt(0.56, 1),
          pt(0.65, 0.9),
          [sign * 0.959, h * 0.6, z(0.68)],
          [sign * 0.948, 0.28, z(0.59)],
          [sign * 0.935, 0.234, z(0.39)],
        ],
        0.046,
      )
    }
    const [px, py, pz] = pt(a + 0.091, 0.22)
    bar(g, trim, [px, py, pz], [sign * (p.width / 2 + 0.046), py + 0.026, pz - 0.035], 0.039)
    ellipsoid(g, paint, sign * (p.width / 2 + 0.074), py + 0.049, pz - 0.046, 0.137, 0.064, 0.087)
    ellipsoid(g, glass, sign * (p.width / 2 + 0.074), py + 0.049, pz + 0.003, 0.116, 0.05, 0.038)
  }
}
function fascias(g, p, paint, trim, black, rim, tail, beam, high, alloy) {
  const { id, form, angular, lights, tailHeight, tailWidth: w, width, h, end: e, exotic, upright } = p
  const y = tailHeight - 0.125
  const wrap = section(p, 0)
  const front = wrap.w,
    level = wrap.top - 0.124
  const round = [3, 8, 16, 22, 25, 28, 30].includes(id)
  const rounded = (mat, x, y, z, w, h, l, r) =>
    mesh(g, new RoundedBoxGeometry(w, h, l, high ? 2 : 1, r), mat, x, y, z)
  // Bumper skins roll into the overhangs. The contrasting return, grille and
  // intake surrounds break up the nose below the lamps on taller vehicles.
  const noseY = upright ? 0.45 : angular ? 0.348 : 0.253
  const height = upright ? 0.343 : angular ? 0.261 : 0.166
  rounded(paint, 0, noseY, -e + 0.053, front * 2.02, height, 0.274, 0.078)
  rounded(paint, 0, 0.365, e - 0.074, w * 2.018, 0.336, 0.218, 0.076)
  rounded(trim, 0, 0.198, e - 0.019, w * 1.962, 0.128, 0.252, 0.059)
  const mouth = id === 1 ? 0.321 : id === 25 ? 0.47 : angular ? 0.938 : exotic ? 0.723 : 0.963
  rounded(black, 0, noseY, -e - 0.078, front * mouth, height * 0.773, 0.06, 0.032)
  for (const sign of [-1, 1]) {
    const px = sign * front * (exotic ? 0.718 : 0.792)
    rounded(trim, px, noseY, -e - 0.072, front * (exotic ? 0.435 : 0.271), height * 0.68, 0.062, 0.027)
    rounded(black, px, noseY, -e - 0.094, front * (exotic ? 0.352 : 0.207), height * 0.52, 0.045, 0.016)
    if (upright || angular) rounded(beam, px, noseY, -e - 0.111, 0.098, 0.038, 0.027, 0.012)
    if (high)
      for (let j = 0; j < 3; j++)
        box(g, alloy, px, noseY + height * (j - 1) * 0.136, -e - 0.119, front * 0.195, 0.008, 0.009)
    bar(
      g,
      paint,
      [front * 0.966 * sign, 0.185, -e - 0.067],
      [front * 0.963 * sign, noseY + 0.082, -e - 0.018],
      0.042,
      0.063,
    )
  }
  if (high) {
    const bars = id === 9 || id === 25 || id === 22
    const n = bars ? 11 : 4
    for (let j = 0; j < n; j++) {
      const t = j / (n - 1) - 0.5
      box(
        g,
        bars ? rim : alloy,
        bars ? front * mouth * t * 0.87 : 0,
        bars ? noseY : noseY + t * height * 0.51,
        -e - 0.112,
        bars ? 0.017 : front * mouth * 0.896,
        bars ? height * 0.63 : 0.011,
        0.009,
      )
    }
    if (!exotic) rounded(alloy, 0, level + 0.035, -e - 0.051, front * 1.755, 0.024, 0.017, 0.006)
    if (angular || upright) rounded(black, 0, noseY + 0.018, -e - 0.123, 0.373, 0.102, 0.026, 0.013)
    for (const sign of [-1, 1]) {
      const hood = []
      for (let k = 0; k < 11; k++) {
        const q = section(p, 0.026 + ((p.a - 0.045) * k) / 10)
        hood.push([sign * q.w * (0.43 + 0.013 * k), q.top + 0.002, q.z])
      }
      tube(g, paint, hood, 0.009)
      if (!exotic && form !== 'open') {
        const seam = []
        for (let k = 0; k < 7; k++) {
          const u = p.a + 0.046 + k * 0.039,
            q = section(p, u)
          seam.push([sign * q.w * 0.991, q.top * 0.76, q.z])
        }
        tube(g, trim, seam, 0.003)
      }
    }
  }
  if (id === 28 || id === 22) {
    ellipsoid(g, black, 0, level - 0.037, -e - 0.057, front * 0.539, 0.123, 0.061)
    circle(g, rim, 0, level - 0.037, -e - 0.109, 0.127, 0.008).scale.x = front * 4
  }
  const bodyColor = [2, 3, 22, 28, 29].includes(id) ? paint : trim
  mesh(g, new T.BoxGeometry(w * 1.92, 0.196, 0.04, 22, 4), bodyColor, 0, y, e + 0.016)
  if (![3, 22, 28].includes(id))
    rounded(black, 0, level - 0.046, -e - 0.006, front * 1.779, exotic ? 0.159 : 0.196, 0.055, 0.026)
  mesh(g, new T.BoxGeometry(front * 1.98, 0.052, 0.132, 22), trim, 0, 0.171, -e - 0.068)
  mesh(g, new T.BoxGeometry(w * 1.86, 0.193, 0.082, 22), black, 0, 0.255, e + 0.025)
  if (lights === 'bar' || lights === 'arc')
    mesh(g, new T.BoxGeometry(w * 1.736, 0.029, 0.016, 22), tail, 0, y + 0.012, e + 0.051)
  if (id === 1) {
    ellipsoid(g, black, 0, 0.389, -e - 0.06, 0.17, 0.222, 0.06)
    circle(g, rim, 0, 0.389, -e - 0.116, 0.17, 0.016).scale.y = 1.22
  }
  if (id === 25) {
    mesh(g, new T.CylinderGeometry(0.35, 0.35, 0.23, 28), black, 0, 0.942, e + 0.105).rotation.x = pi / 2
    mesh(g, new T.CylinderGeometry(0.266, 0.266, 0.24, 28), trim, 0, 0.942, e + 0.111).rotation.x = pi / 2
  }
  for (const d of [-1, 1]) {
    const x = d * w
    const line = (a, b, r = 0.035) =>
      bar(g, tail, [a[0] * x, y + a[1], e + 0.055], [b[0] * x, y + b[1], e + 0.055], r, r)
    if (['circle', 'trio', 'four'].includes(lights)) {
      const n = lights === 'circle' ? 1 : lights === 'four' ? 2 : 3
      for (let j = 0; j < n; j++) {
        const r = n === 1 ? 0.093 : n === 2 ? 0.079 : 0.055,
          px = x * 0.818 - d * j * r * 2.47
        ellipsoid(g, black, px, y, e + 0.035, r * 1.22, r * 1.22, 0.041)
        circle(g, tail, px, y, e + 0.074, r * 0.87, 0.018)
        ellipsoid(g, tail, px, y, e + 0.076, r * 0.26, r * 0.26, 0.008)
      }
    } else if (lights === 'claw') {
      for (let j = 0; j < 3; j++) line([0.5 + j * 0.165, -0.071], [0.54 + j * 0.165, 0.072], 0.064)
    } else if (lights === 'arrow') {
      for (let j = 0; j < 3; j++) {
        const k = 0.286 + j * 0.195
        line([k, 0.001], [k + 0.15, 0.054])
        line([k, 0.001], [k + 0.15, -0.054])
      }
    } else if (lights === 'oval' || lights === 'loop') {
      circle(g, tail, x * 0.624, y, e + 0.052, 0.087, 0.014).scale.set(
        2.64,
        lights === 'loop' ? 1.42 : 0.68,
        1,
      )
    } else if (lights === 'rise' || lights === 'low') {
      box(
        g,
        tail,
        x * 0.823,
        lights === 'low' ? 0.352 : y + 0.097,
        e + 0.053,
        0.115,
        lights === 'low' ? 0.123 : 0.351,
        0.043,
      )
      line([0.52, 0], [0.85, 0])
    } else {
      line([0.44, 0.012], [0.693, 0.012])
      line([0.69, 0.012], [0.916, lights === 'bar' ? 0.012 : 0.052])
      if (lights !== 'bar') line([0.916, 0.052], [0.862, -0.053])
      if (lights === 'split' || lights === 'hook') line([0.862, -0.053], [0.544, -0.043])
    }
    if (round) {
      for (let j = 0; j < ([8, 16, 30].includes(id) ? 2 : 1); j++) {
        const x = d * (front * 0.738 - j * 0.192)
        ellipsoid(g, black, x, level, -e - 0.036, 0.119, 0.115, 0.026)
        circle(g, beam, x, level, -e - 0.057, 0.08, 0.014)
        ellipsoid(g, beam, x, level, -e - 0.063, 0.047, 0.049, 0.018)
      }
    } else {
      const q = d * front
      const rake = angular ? 0.034 : exotic ? 0.122 + (id % 3) * 0.018 : 0.08
      const strip = [],
        edge = [],
        lower = []
      for (let k = 0; k <= 14; k++) {
        const u = k / 14
        const x = q * (0.393 + u * 0.594)
        const h = level + rake * u ** 1.42
        const z = -e - 0.059 + 0.096 * u * u
        const half = (angular ? 0.061 : 0.046) * (0.46 + Math.sin(Math.PI * u) * 0.66)
        strip.push([
          [x, h - half, z],
          [x, h, z - 0.009],
          [x, h + half, z],
        ])
        edge.push([x, h - half + 0.009, z - 0.011])
        lower.push([x, h + half, z])
      }
      panel(g, trim, strip)
      tube(g, beam, edge, 0.011)
      if (id % 3 === 0) tube(g, beam, lower, 0.006)
      for (let j = 0; j < (id === 1 ? 4 : 2); j++) {
        const [x, h, z] = strip[4 + j * 2][1]
        ellipsoid(g, beam, x, h + 0.008, z - 0.007, 0.025, 0.018, 0.014)
      }
    }
    if (id === 15 || id === 30) {
      box(g, rim, d * 0.137, level - 0.03, -e - 0.051, 0.251, id === 15 ? 0.378 : 0.17, 0.02)
      box(g, black, d * 0.137, level - 0.03, -e - 0.068, 0.216, id === 15 ? 0.35 : 0.14, 0.03)
    }
    if (id !== 24) {
      const tip = x * 0.694
      circle(g, rim, tip, 0.275, e + 0.087, 0.061, 0.014)
      ellipsoid(g, black, tip, 0.275, e + 0.082, 0.061, 0.061, 0.01)
    }
    if (!high) continue
    for (let j = 0; j < 5; j++) {
      box(g, trim, x * (0.063 + j * 0.097), 0.184, e + 0.018, 0.023, 0.12, 0.262)
      box(g, trim, d * front * 0.304, level - 0.131 + 0.033 * j, -e - 0.04, 0.33, 0.014, 0.017)
    }
    if (exotic || form === 'fast') {
      for (let j = 0; j < 6; j++)
        box(g, black, x * 0.64, y - 0.147 - j * 0.022, e + 0.02, w * 0.53, 0.014, 0.04)
      if (exotic) {
        const side = [0.505, 0.624, 0.67, 0.619, 0.505].map((u, j) => {
          const { w, z, top } = section(p, u)
          return [d * (w + 0.006), [0.29, 0.312, top - 0.063, top - 0.153, 0.29][j], z]
        })
        panel(g, trim, [side, side.map(() => side[1])])
        tube(g, paint, side.slice(0, 3), 0.023)
      }
    }
    box(g, trim, d * (width * 0.481), upright ? 0.235 : 0.146, 0, 0.079, 0.086, p.axles - p.radius * 2)
    for (const u of upright ? [0.506, 0.72] : [0.574]) {
      const q = section(p, u)
      box(g, rim, d * q.w, q.shoulder - 0.089, q.z, 0.025, 0.027, 0.159)
    }
  }
  if (high) {
    const plate = tex(
      surface(512, 128, (c) => {
        c.fillStyle = '#080b11'
        c.fillRect(0, 0, 512, 128)
        c.strokeStyle = '#bdc3ca'
        c.lineWidth = 7
        c.strokeRect(5, 5, 502, 118)
        c.font = 'italic bold 83px sans-serif'
        c.textAlign = 'center'
        c.fillStyle = '#ffcd4e'
        c.fillText(cars[id][0].split(' ').slice(1).join(' ').toUpperCase(), 256, 93, 448)
      }),
    )
    mesh(
      g,
      new T.PlaneGeometry(0.48, 0.125),
      new T.MeshBasicMaterial({ map: plate }),
      0,
      Math.max(0.429, y - 0.19),
      e + 0.072,
    )
  }
}
function sculpt(g, p) {
  // Coordinates in car space keep lamps, glass and bumper trim flush with the body.
  for (const part of g.children) {
    if (!part.isMesh) continue
    const geo = part.geometry
    part.updateMatrix()
    geo.applyMatrix4(part.matrix)
    part.position.setScalar(0)
    part.quaternion.identity()
    part.scale.setScalar(1)
    const xyz = geo.attributes.position
    for (let j = 0; j < xyz.count; j++) {
      const x = xyz.getX(j),
        y = xyz.getY(j),
        z = xyz.getZ(j)
      const ext = Math.abs(z) / p.end
      if (ext < 0.74) continue
      const u = T.MathUtils.smoothstep(ext, 0.74, 1)
      const f = Math.min(1, (Math.abs(x) * 2) / p.width)
      const rounding = p.angular ? 0.126 : p.exotic ? 0.365 : 0.265
      const lip = z < 0 ? rounding : rounding * 0.62
      const bend = lip * (0.42 * f * f + 0.58 * f ** 3) + 0.026 * Math.cos(6 * y)
      xyz.setXYZ(
        j,
        x * (1 - 0.036 * u * f),
        y + u * f * f * (p.exotic ? 0.055 : 0.015),
        z - Math.sign(z) * u * bend,
      )
    }
    geo.computeVertexNormals()
  }
}
export function coachwork(spec, high = true) {
  const p = profile(spec.id),
    g = new T.Group()
  const paint = new T.MeshPhysicalMaterial({
    color: spec.paint,
    roughness: 0.212,
    metalness: 0.48,
    clearcoat: high ? 1 : 0,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.26,
    side: T.DoubleSide,
  })
  const trim = metal(spec.trim, 0.35, 0.32),
    glass = metal(spec.glass, 0.72, 0.086),
    rim = metal(spec.rim, 0.87, 0.22),
    black = metal(0x101116, 0.01, 0.79),
    alloy = metal(0x52565d, 0.64, 0.34),
    tail = basic(new T.Color(spec.light).multiplyScalar(2.1)),
    beam = basic(new T.Color(0xe6f5ff).multiplyScalar(3))
  const rows = bodyPoints(p, high ? 100 : 42)
  panel(g, paint, rows)
  for (const i of [0, rows.length - 1]) {
    const row = rows[i]
    panel(g, paint, [row, row.map(([x, y, z]) => [x, row[0][1], z])])
  }
  if (spec.stripe) {
    paint.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float bodyX;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nbodyX=position.x;')
      shader.fragmentShader =
        'varying float bodyX;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nif(abs(abs(bodyX)-.123)<.084) diffuseColor.rgb=vec3(.88);',
        )
    }
  }
  canopy(g, p, paint, glass, trim, black)
  fascias(g, p, paint, trim, black, rim, tail, beam, high, alloy)
  sculpt(g, p)
  if (spec.wing) {
    const y = p.upright ? p.h + 0.044 : p.tailHeight + (p.id === 21 ? 0.306 : 0.231)
    const z = p.end - 0.2
    for (const d of [-1, 1]) {
      const outer = p.id === 21 ? 0.445 : 0.285
      bar(
        g,
        p.id === 21 ? paint : trim,
        [d * p.width * outer, p.upright ? p.h - 0.1 : p.tailHeight - 0.126, z - 0.139],
        [d * p.width * outer, y, z],
        0.061,
        0.124,
      )
      box(g, paint, d * p.width * 0.471, y, z, 0.037, 0.143, 0.31)
    }
    const foil = []
    for (let j = -16; j <= 16; j++) {
      const u = j / 16,
        x = p.width * 0.471 * u,
        lift = y - 0.044 * (1 - u * u)
      foil.push([
        [x, lift - 0.015, z - 0.13],
        [x, lift + 0.024, z - 0.06],
        [x, lift + 0.049, z + 0.14],
        [x, lift + 0.017, z + 0.14],
        [x, lift - 0.015, z - 0.13],
      ])
    }
    panel(g, p.id === 21 ? paint : trim, foil)
  }
  const shadow = tex(
    surface(128, 256, (c) => {
      c.filter = 'blur(8px)'
      c.fillStyle = '#000d'
      c.fillRect(14, 19, 100, 218)
    }),
  )
  mesh(
    g,
    new T.PlaneGeometry(p.width * 1.5, p.length * 1.26),
    new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
    0,
    0.039,
    0,
  ).rotation.x = -pi / 2
  g.userData.wheels = rolling(g, p, high, rim, black, alloy, metal(0xdd1607, 0.3, 0.34))
  g.userData.radius = p.radius
  g.userData.tail = tail
  return batch(g)
}
