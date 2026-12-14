import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cars, tracks, road, height, clamp } from './game.js'

const PI = Math.PI
function surface(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'), w, h)
  return c
}
function tex(canvas) {
  let t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
const basic = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide })
const phong = (color, props = {}) =>
  new T.MeshPhongMaterial({ color, specular: 0x444444, shininess: 45, side: T.DoubleSide, ...props })
function mesh(group, geo, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, mat)
  o.position.set(x, y, z)
  group.add(o)
  return o
}
function box(g, m, x, y, z, w, h, d) {
  return mesh(g, new T.BoxGeometry(w, h, d), m, x, y, z)
}
function bar(g, m, a, b, w, h = w) {
  const u = new T.Vector3(...a),
    v = new T.Vector3(...b)
  const part = box(g, m, ...u.clone().lerp(v, 0.5).toArray(), w, h, u.distanceTo(v))
  part.lookAt(v)
  return part
}
// Batch pieces with the same finish to keep mobile draw-call counts down.
function batch(g) {
  const sets = new Map()
  for (const o of [...g.children]) {
    if (!o.isMesh || o.userData.dynamic) continue
    o.updateMatrix()
    const geom = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geom.applyMatrix4(o.matrix)
    if (!geom.attributes.uv)
      geom.setAttribute(
        'uv',
        new T.Float32BufferAttribute(new Float32Array(geom.attributes.position.count * 2), 2),
      )
    if (!sets.has(o.material)) sets.set(o.material, [])
    sets.get(o.material).push(geom)
    o.geometry.dispose()
    g.remove(o)
  }
  for (const [mat, parts] of sets) {
    mesh(g, mergeGeometries(parts), mat)
    parts.forEach((p) => p.dispose())
  }
  return g
}
function studio() {
  const faces = Array.from({ length: 6 }, (_, i) =>
    surface(256, 256, (c, w, h) => {
      let grad = c.createLinearGradient(0, 0, 0, h)
      ;['#6382ab', '#dedce1', '#ffefd6', '#4d5261', '#161820', '#343236'].forEach((s, k) =>
        grad.addColorStop([0, 0.28, 0.45, 0.48, 0.58, 1][k], s),
      )
      c.fillStyle = i === 2 ? '#a9c7ee' : i === 3 ? '#242127' : grad
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#ffffff'
      c.fillRect(i * 27, 50, 95, 7)
      c.fillRect(20, 95, 180, 4)
    }),
  )
  let env = new T.CubeTexture(faces)
  env.colorSpace = T.SRGBColorSpace
  env.needsUpdate = true
  return env
}
function loft(group, material, rings) {
  let points = [],
    idx = [],
    n = rings[0].length
  rings.forEach((ring, i) =>
    ring.forEach((p, j) => {
      points.push(...p)
      const a = i * n + j,
        b = i * n + ((j + 1) % n)
      if (i) idx.push(a - n, a, b, b, b - n, a - n)
    }),
  )
  for (let j = 1; j < n - 1; j++) {
    let t = (rings.length - 1) * n
    idx.push(0, j, j + 1, t, t + j + 1, t + j)
  }
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mesh(group, geo, material)
}
function makeCar(p, env, high = true) {
  const g = new T.Group(),
    shape = cars[p.id][3],
    van = shape === 5,
    round = shape === 3
  const glossy = (c, r) =>
    phong(c, { envMap: env, combine: T.MixOperation, reflectivity: r, shininess: 100, specular: 0xaaaaaa })
  const paint = glossy(p.paint, 0.21),
    trim = glossy(p.trim, 0.12),
    glass = glossy(p.glass, 0.48),
    black = phong(0x090b12),
    rim = glossy(p.rim, 0.45),
    head = basic(0xf3fcff),
    tail = basic(p.light)
  const zRear = van ? 2.03 : round ? 1.55 : 1.31
  const top = van ? 1.8 : round ? 1.39 : shape === 4 ? 1.12 : shape === 1 ? 1.32 : 1.23
  // Sculpted fenders and waistline, nose toward -Z.
  const sections = [
    [-2.29, 0.77, 0.49],
    [-2.2, 0.94, 0.59],
    [-1.9, 1, 0.72],
    [-1.53, 1.045, 0.87],
    [-1.18, 1.01, 0.84],
    [-0.77, 0.99, 0.75],
    [0, 0.98, 0.7],
    [0.73, 1.01, 0.78],
    [1.3, 1.08, 0.92],
    [1.65, 1.06, 0.9],
    [2, 1, 0.84],
    [2.19, 0.94, 0.81],
    [2.23, 0.88, 0.72],
  ]
  loft(
    g,
    paint,
    sections.map(([z, w, h]) => {
      h += van ? 0.19 : 0
      return [
        [-w * 0.8, 0.15, z],
        [-w, 0.28, z],
        [-w, h * 0.86, z],
        [-w * 0.91, h, z],
        [-w * 0.68, h - 0.03, z],
        [0, h - (z < -0.9 && !van ? 0.11 : 0), z],
        [w * 0.68, h - 0.03, z],
        [w * 0.91, h, z],
        [w, h * 0.86, z],
        [w, 0.28, z],
        [w * 0.8, 0.15, z],
      ]
    }),
  )
  const roof = [
    [-1.12, 0.82, van ? 0.99 : 0.68],
    [-0.47, 0.77, top - 0.16],
    [-0.15, 0.725, top - 0.025],
    [0.1, 0.71, top],
    [van ? 1.5 : 0.66, 0.7, top - 0.012],
    [zRear, 0.79, van ? top - 0.06 : top - 0.25],
    [van ? 2.08 : 1.77, 0.84, van ? 0.96 : 0.8],
  ]
  loft(
    g,
    glass,
    roof.map(([z, w, h]) => [
      [-0.9, 0.64, z],
      [-w - 0.04, h - 0.1, z],
      [-w, h - 0.035, z],
      [0, h, z],
      [w, h - 0.035, z],
      [w + 0.04, h - 0.1, z],
      [0.9, 0.64, z],
    ]),
  )
  const end = van ? 1.65 : 0.69
  box(g, paint, 0, top - 0.012, (end - 0.12) / 2, 1.36, 0.045, end + 0.12)
  box(g, trim, 0, 0.16, 0, 1.96, 0.11, 4.58)
  box(g, black, 0, 0.46, 2.21, 1.74, 0.37, 0.08)
  box(g, trim, 0, 0.21, 2.25, 2.04, 0.09, 0.22)
  box(g, black, 0, 0.38, -2.26, 1.62, 0.19, 0.08)
  box(g, trim, 0, 0.13, -2.25, 2.04, 0.055, 0.26)
  if (p.stripe) {
    for (const d of [-1, 1]) {
      box(g, trim, d * 0.13, top + 0.013, 0.27, 0.18, 0.015, 0.83)
      bar(g, trim, [d * 0.13, 0.48, -2.28], [d * 0.13, 0.79, -1.08], 0.18, 0.023)
      box(g, trim, d * 0.13, 0.86, 1.97, 0.18, 0.02, 0.42)
    }
  }
  for (const d of [-1, 1]) {
    bar(g, paint, [d * 0.86, van ? 1 : 0.71, -1.1], [d * 0.68, top, -0.13], 0.075, 0.06)
    bar(g, paint, [d * 0.69, top, end], [d * 0.89, 0.83, van ? 2 : 1.68], 0.16, 0.08)
    box(g, trim, d * 0.986, 0.21, 0, 0.09, 0.12, 1.98)
    box(g, trim, d * 0.96, 0.89, -0.58, 0.25, 0.061, 0.09)
    box(g, paint, d * 1.11, 0.94, -0.6, 0.21, 0.115, 0.22)
    bar(g, black, [d * 0.98, 0.65, 0.37], [d * 1.035, 0.49, 0.92], 0.05, 0.3)
    bar(g, head, [d * 0.55, 0.58, -2.23], [d * 0.92, 0.723, -1.92], 0.067, 0.049)
    bar(g, head, [d * 0.57, 0.55, -2.24], [d * 0.91, 0.665, -2.01], 0.032, 0.027)
    const l = p.id % 4
    if (l === 2 || round) {
      for (const x of [0.56, 0.83])
        mesh(g, new T.TorusGeometry(0.096, 0.028, 6, 18), tail, d * x, 0.674, 2.237)
    } else {
      bar(g, tail, [d * (l === 0 ? 0.28 : 0.02), 0.655, 2.273], [d * 0.885, 0.705, 2.233], 0.045, 0.065)
      bar(g, tail, [d * 0.88, 0.705, 2.23], [d * 0.987, 0.718, 2.05], 0.045, 0.061)
      bar(g, tail, [d * 0.88, 0.69, 2.235], [d * 0.76, 0.545, 2.264], 0.033, 0.046)
    }
    for (const x of [0.59, 0.79]) {
      mesh(g, new T.TorusGeometry(0.074, 0.017, 6, 16), rim, d * x, 0.346, 2.292)
      mesh(g, new T.CircleGeometry(0.074, 14), black, d * x, 0.346, 2.29)
    }
    if (p.wing) {
      bar(g, trim, [d * 0.58, 0.78, 1.78], [d * 0.58, 1.13, 2.03], 0.06, 0.1)
      box(g, trim, d * 1.075, 1.14, 2.03, 0.045, 0.2, 0.36)
    }
    for (let j = 0; j < 3; j++) box(g, trim, d * (j + 0.5) * 0.16, 0.235, 2.28, 0.045, 0.18, 0.18)
    for (const z of [-1.46, 1.43]) {
      const cy = 0.395,
        wx = 1.011
      const tyre = mesh(
        g,
        new T.CylinderGeometry(0.399, 0.399, 0.34, high ? 36 : 18),
        black,
        d * 0.899,
        cy,
        z,
      )
      tyre.rotation.z = PI / 2
      mesh(g, new T.TorusGeometry(0.307, 0.024, 6, high ? 30 : 16), rim, d * 1.077, cy, z).rotation.y = PI / 2
      if (high) {
        mesh(g, new T.CylinderGeometry(0.195, 0.195, 0.03, 20), trim, d * 1.073, cy, z).rotation.z = PI / 2
        box(g, paint, d * 1.09, cy, z + 0.18, 0.035, 0.24, 0.073)
      }
      for (let j = 0; j < 8; j++) {
        const a = (j * PI) / 4
        bar(
          g,
          rim,
          [d * 1.117, cy, z],
          [d * 1.094, cy + 0.306 * Math.sin(a), z + 0.306 * Math.cos(a)],
          0.027,
          0.04,
        )
      }
      mesh(g, new T.CylinderGeometry(0.078, 0.078, 0.045, 10), trim, d * 1.122, cy, z).rotation.z = PI / 2
      mesh(g, new T.TorusGeometry(0.422, 0.035, 6, 24, PI), paint, d * wx, cy, z).rotation.y = PI / 2
    }
  }
  if (p.wing) box(g, trim, 0, 1.13, 2.035, 2.19, 0.062, 0.295)
  if (high) {
    if (!van)
      for (let i = 0; i < 6; i++) {
        const y = 0.86 + (0.036 * (5 - i)) / 6
        box(g, trim, 0, y + 0.025, 1.46 + i * 0.095, 1.07, 0.028, 0.052)
      }
    if (!van)
      for (const d of [-1, 1]) {
        bar(g, trim, [d * 0.72, 0.83, 1.92], [d * 0.66, top - 0.025, end], 0.11, 0.067)
        bar(g, paint, [d * 0.98, 0.32, 0.87], [d * 0.95, 0.57, -0.84], 0.078, 0.052)
        bar(g, black, [d * 0.29, 0.54, -2.05], [d * 0.39, 0.713, -1.48], 0.085, 0.035)
      }
    for (let j = 0; j < 5; j++) box(g, trim, 0, 0.374 + j * 0.046, -2.305, 1.5, 0.012, 0.01)
    if (shape === 1) {
      mesh(g, new T.TorusGeometry(0.19, 0.024, 6, 28), rim, 0, 0.399, -2.31).scale.x = 0.76
    }
  }
  if (van) {
    box(g, paint, 0, 1.19, 2.077, 1.8, 0.55, 0.1)
    box(g, glass, 0, 1.42, 2.14, 1.65, 0.49, 0.05)
  }

  box(g, black, 0, 0.442, 2.284, 0.54, 0.16, 0.045)
  const badge = tex(
    surface(256, 64, (c) => {
      c.fillStyle = '#101116'
      c.fillRect(0, 0, 256, 64)
      c.font = 'italic 900 45px sans-serif'
      c.textAlign = 'center'
      c.fillStyle = '#ffbd12'
      c.fillText('APEX', 128, 48)
    }),
  )
  mesh(g, new T.PlaneGeometry(0.5, 0.136), new T.MeshBasicMaterial({ map: badge }), 0, 0.442, 2.309)
  const shadow = tex(
    surface(128, 256, (c) => {
      c.filter = 'blur(9px)'
      c.fillStyle = '#000e'
      c.fillRect(15, 20, 98, 216)
    }),
  )
  mesh(
    g,
    new T.PlaneGeometry(3.25, 6.35),
    new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
    0,
    0.036,
    0,
  ).rotation.x = -PI / 2
  return batch(g)
}
function dispose(root) {
  const resources = new Set()
  root.traverse((o) => {
    if (o.isInstancedMesh) resources.add(o)
    if (o.geometry) resources.add(o.geometry)
    if (o.material) {
      resources.add(o.material)
      if (o.material.map) resources.add(o.material.map)
    }
  })
  resources.forEach((a) => a.dispose())
}
let renderer
function setup(parent) {
  if (!renderer)
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  parent.append(renderer.domElement)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.075, 1100),
    env = studio()
  scene.add(new T.HemisphereLight(0xfff9ee, 0xa6acbc, 1.42))
  let sun = new T.DirectionalLight(0xffedce, 2.3)
  sun.position.set(34, 50, -44)
  scene.add(sun)
  let rim = new T.DirectionalLight(0xc8e3ff, 1.1)
  rim.position.set(-20, 12, 10)
  scene.add(rim)
  function resize(scale = 1) {
    const w = parent.clientWidth,
      h = parent.clientHeight
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(2073600 / (w * h))) * scale)
    renderer.setSize(w, h)
  }
  resize()
  return {
    scene,
    camera,
    env,
    resize,
    close: () => {
      dispose(scene)
      env.dispose()
      renderer.domElement.remove()
    },
  }
}
export function showroom(parent, profile) {
  const { scene, camera, env, resize, close } = setup(parent)
  const car = makeCar(profile, env)
  scene.add(car)
  let angle = -2.48,
    frame,
    x,
    last = 0
  parent.onpointerdown = (e) => {
    x = e.clientX
    parent.setPointerCapture(e.pointerId)
  }
  parent.onpointermove = (e) => {
    if (x != null) {
      angle -= (e.clientX - x) * 0.012
      x = e.clientX
    }
  }
  parent.onpointerup = parent.onpointercancel = () => (x = null)
  function update() {
    resize(0.92)
    camera.fov = 36
    camera.updateProjectionMatrix()
  }
  update()
  function draw(now = 0) {
    if (now - last < 32 && last) {
      frame = requestAnimationFrame(draw)
      return
    }
    last = now
    const radius = Math.max(6, 8.8 / camera.aspect) * (parent.classList.contains('winner') ? 1.18 : 1)
    camera.position.set(Math.sin(angle) * radius, 1.85, Math.cos(angle) * radius)
    camera.lookAt(0, 0.7, 0)
    if (parent.classList.contains('winner')) camera.translateX(-0.79)
    renderer.render(scene, camera)
    if (x == null) angle += 0.004
    frame = requestAnimationFrame(draw)
  }
  draw()
  window.addEventListener('resize', update)
  return () => {
    window.removeEventListener('resize', update)
    cancelAnimationFrame(frame)
    close()
  }
}
function asphalt(night) {
  return tex(
    surface(1024, 1024, (c, w, h) => {
      const px = c.createImageData(w, h)
      for (let i = 0; i < w * h; i++) {
        const x = i % w,
          q = night ? 33 : 77
        const v = q + Math.random() * 29 - 16 + Math.cos((x + 1) / 20) * 3 + Math.sin(x / 43) * 5
        px.data.set([v, v + 2, v + 6, 255], i * 4)
      }
      c.putImageData(px, 0, 0)
      for (let i = 0; i < 580; i++) {
        c.fillStyle = '#0000000a'
        c.fillRect(Math.random() * w, 0, Math.random() * 4, 1024)
      }
      c.fillStyle = '#ffffffd9'
      for (const x of [256, 512, 768]) c.fillRect(x - 5, 0, 10, 390)
      for (const x of [22, 990]) {
        c.fillStyle = '#ffca36'
        c.fillRect(x, 0, 12, 1024)
      }
      for (let n = 0; n < 8; n++) {
        c.fillStyle = n % 2 ? '#f2e7de' : '#d33823'
        c.fillRect(0, n * 128, 13, 128)
        c.fillRect(1011, n * 128, 13, 128)
      }
    }),
  )
}
function ribbon(g, m, index, left, right, lift, lift2 = lift, start = -80, end = tracks[index][2] + 180) {
  const pos = [],
    uv = [],
    idx = []
  for (let s = start; s <= end; s += 4) {
    const x = road(index, s),
      y = height(index, s),
      a = pos.length / 3
    pos.push(x + left, y + lift, -s, x + right, y + lift2, -s)
    uv.push(0, s / 16, 1, s / 16)
    if (a > 0) idx.push(a - 2, a - 1, a, a - 1, a + 1, a)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(g, geo, m)
}
function forest(scene, i) {
  const [, , len, sky, tint, kind] = tracks[i],
    night = sky === 2
  const seed = (n) => Math.abs(Math.sin(n * 51.478 + i) * 147.78) % 1
  const field = tex(
    surface(512, 512, (c, w, h) => {
      c.fillStyle = '#bdbdb6'
      c.fillRect(0, 0, w, h)
      for (let j = 0; j < 40000; j++) {
        c.fillStyle = j % 2 ? '#fff8ea45' : '#1d161749'
        c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 6, 2)
      }
    }),
  )
  field.repeat.x = 4
  const m = phong(tint, { map: field, specular: 0x050505 }),
    stone = phong(0x838788),
    rail = phong(0xcad2d9),
    dark = phong(0x272e3a),
    red = phong(0xd2391c),
    light = basic(night ? 0x59eaff : 0xffe8a7)
  const bridge = kind === 'bridge',
    rise = bridge ? 80 : Math.round((len * 0.45) / 4) * 4,
    span = bridge ? 1300 : 320
  const roadMat = phong(0xffffff, {
    map: asphalt(night),
    specular: night ? 0x8888aa : 0x353332,
    shininess: 12,
  })
  ribbon(scene, roadMat, i, -8.5, 8.5, 0)
  const water = phong(sky === 2 ? 0x17304e : 0x377991)
  box(scene, water, 0, -23, -len / 2, 1700, 1, len + 1300)
  for (const d of [-1, 1]) {
    ribbon(scene, stone, i, d * 8.45, d * 8.68, 0, 0.52)
    ribbon(scene, rail, i, d * 8.47, d * 8.47, 0.56, 0.73)
    ribbon(scene, night ? light : rail, i, d * 8.48, d * 8.48, 0.85, 0.92)
    ribbon(scene, stone, i, d * 8.52, d * 8.52, 0, -1)
    for (const [a, b] of [
      [-80, rise],
      [rise + span, len + 160],
    ]) {
      const coast = (kind === 'palm' || kind === 'bridge') && d === 1
      ribbon(scene, m, i, d * 8.5, d * 65, -0.14, coast ? -26 : 1.2, a, b)
      ribbon(scene, m, i, d * 65, d * 260, coast ? -26 : 1.2, coast ? -28 : -1, a, b)
    }
  }
  function at(s, dx, dy = 0) {
    return [road(i, s) + dx, height(i, s) + dy, -s]
  }
  const towers = new T.Group()
  const edge = rise + span
  for (let s = rise + 40; s < edge; s += 160) {
    for (const d of [-1, 1]) {
      box(towers, red, ...at(s, d * 9.5, 12), 1.5, 33, 2)
      for (let b = Math.max(rise, s - 80); b <= Math.min(edge, s + 80); b += 16)
        bar(towers, rail, at(s, d * 9.6, 28), at(b, d * 9.3), 0.14)
    }
    for (const y of [13, 22, 27]) box(towers, red, ...at(s, 0, y), 20, 1.2, 1.5)
  }
  for (const s of [0, len]) {
    for (const d of [-1, 1]) box(towers, dark, ...at(s, d * 8, 3), 0.5, 6, 0.5)
    const mat = new T.MeshBasicMaterial({
      map: tex(
        surface(1024, 128, (c) => {
          c.fillStyle = '#10151b'
          c.fillRect(0, 0, 1024, 128)
          c.fillStyle = '#ffc11a'
          c.font = 'italic 900 92px sans-serif'
          c.textAlign = 'center'
          c.fillText(s ? 'FINISH' : 'APEX RUSH', 512, 98)
          for (let a = 0; a < 32; a++)
            for (let b = 0; b < 4; b++)
              if ((a < 6 || a > 25) && (a + b) % 2) c.fillRect(a * 32, b * 32, 32, 32)
        }),
      ),
    })
    mesh(towers, new T.PlaneGeometry(16.6, 2.1), mat, ...at(s, 0, 6))
  }
  scene.add(batch(towers))
  // Instances share one mesh per material across the route.
  function repeat(model, entries) {
    batch(model)
    const o = new T.Object3D()
    for (const piece of model.children) {
      for (let start = 0; start < entries.length; start += 40) {
        const group = entries.slice(start, start + 40)
        const set = new T.InstancedMesh(piece.geometry, piece.material, group.length)
        group.forEach(([s, x, y, scale, angle = 0], idx) => {
          o.position.set(...at(s, x, y))
          o.rotation.y = angle
          o.scale.setScalar(scale)
          o.updateMatrix()
          set.setMatrixAt(idx, o.matrix)
        })
        scene.add(set)
      }
    }
  }
  const lamp = new T.Group(),
    lamps = [],
    posts = [],
    trees = [],
    buildings = [],
    rocks = []
  box(lamp, dark, 0, 4, 0, 0.14, 8, 0.14)
  bar(lamp, dark, [0, 8, 0], [2.4, 8.7, 0], 0.13)
  box(lamp, light, 2.4, 8.6, 0, 1.3, 0.12, 0.39)
  for (let s = -60; s < len + 100; s += 8)
    for (const d of [-1, 1]) {
      posts.push([s, 8.57 * d, 0.55, 1])
      if (s % 40 === 4 || s % 40 === 0) lamps.push([s, 8.82 * d, 0, 1, d === 1 ? PI : 0])
      if (s > rise && s < edge) continue
      if ((kind === 'palm' || bridge) && d > 0) continue
      const k = seed(s + d)
      if (kind === 'city') {
        if (s % 16 === 4 || s % 16 === 0) buildings.push([s, (22 + 20 * k) * d, -3, 0.6 + seed(s) * 1.16])
      } else {
        if (!['rock', 'lava'].includes(kind) && k > 0.19)
          trees.push([s, d * (10 + k * (kind === 'palm' ? 3 : 13)), 0, 0.67 + seed(s + 2 * d) * 0.8, k * 6])
        if (kind !== 'palm' && kind !== 'tree' && k > 0.54)
          rocks.push([s, d * (31 + k * 40), -5, k * (kind === 'rock' || kind === 'lava' ? 22 : 5)])
      }
    }
  const post = new T.Group()
  box(post, rail, 0, 0, 0, 0.11, 0.88, 0.18)
  box(post, red, 0, 0.26, 0.095, 0.15, 0.16, 0.035)
  repeat(post, posts)
  repeat(lamp, lamps)
  if (trees.length) {
    const tree = new T.Group(),
      type = kind === 'jungle' ? 'tree' : kind
    const texture = new T.TextureLoader().load('./art/' + type + '.webp')
    texture.colorSpace = T.SRGBColorSpace
    const leaf = new T.MeshBasicMaterial({
      map: texture,
      side: T.DoubleSide,
      alphaTest: 0.46,
      color: night ? 0x566078 : 0xffffff,
    })
    const w = type === 'pine' ? 5.7 : type === 'palm' ? 7.9 : 9,
      h = type === 'pine' ? 13 : 11
    mesh(tree, new T.PlaneGeometry(w, h), leaf, 0, h * 0.48)
    mesh(tree, new T.PlaneGeometry(w, h), leaf, 0, h * 0.48).rotation.y = PI / 2
    const shadow = tex(
      surface(64, 64, (c) => {
        const fade = c.createRadialGradient(32, 32, 0, 32, 32, 32)
        fade.addColorStop(0, '#090906ab')
        fade.addColorStop(1, '#09090600')
        c.fillStyle = fade
        c.fillRect(0, 0, 64, 64)
      }),
    )
    mesh(
      tree,
      new T.PlaneGeometry(8, 11),
      new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
      0,
      0.08,
      0,
    ).rotation.x = -PI / 2
    repeat(tree, trees)
  }
  if (rocks.length) {
    const stoneGroup = new T.Group()
    mesh(
      stoneGroup,
      new T.DodecahedronGeometry(1),
      phong(kind === 'rock' ? 0xb26142 : kind === 'lava' ? 0x413533 : sky === 3 ? 0xacb6bc : 0x736455),
    ).scale.y = 1.68
    repeat(stoneGroup, rocks)
  }
  if (buildings.length) {
    const b = new T.Group(),
      map = tex(
        surface(256, 512, (c) => {
          c.fillStyle = '#202936'
          c.fillRect(0, 0, 256, 512)
          for (let x = 0; x < 256; x += 16)
            for (let y = 0; y < 512; y += 20) {
              c.fillStyle = Math.random() < 0.4 ? (night ? '#ffffc8' : '#a2c3d1') : '#456079'
              c.fillRect(x, y, 13, 15)
            }
        }),
      )
    box(b, new T.MeshBasicMaterial({ map }), 0, 16, 0, 13, 32, 13)
    box(b, light, 0, 32, 0, 13.3, 0.5, 13.3)
    repeat(b, buildings)
  }
}
export function world(parent, r, player, settings) {
  const { scene, camera, env, resize, close } = setup(parent)
  camera.far = 470
  camera.updateProjectionMatrix()
  const i = r.opt.track,
    sky = tracks[i][3],
    night = sky === 2
  const bg = new T.TextureLoader().load('./art/sky' + sky + '.webp')
  bg.colorSpace = T.SRGBColorSpace
  bg.wrapS = T.MirroredRepeatWrapping
  bg.wrapT = T.MirroredRepeatWrapping
  scene.background = bg
  scene.fog = new T.FogExp2([0xffce92, 0xbadbf0, 0x544276, 0xc5d3e4][sky], night ? 0.0038 : 0.0046)
  forest(scene, i)
  let vehicles = new Map()
  for (const p of r.list) {
    let car = makeCar(p, env, p === player)
    if (p === player) {
      const brake = basic(0xe71021)
      box(car, brake, 0, 0.77, 2.215, 0.39, 0.026, 0.046)
      car.userData.brake = brake
    }
    if (p !== player && !p.traffic) {
      const name = new T.Sprite(
        new T.SpriteMaterial({
          map: tex(
            surface(256, 48, (c) => {
              c.fillStyle = '#091019cc'
              c.fillRect(0, 0, 256, 48)
              c.font = 'bold 27px sans-serif'
              c.textAlign = 'center'
              c.fillStyle = 'white'
              c.fillText(p.name, 128, 34, 240)
            }),
          ),
          depthWrite: false,
        }),
      )
      name.scale.set(2.8, 0.525, 1)
      name.position.y = 2.14
      car.add(name)
    }
    vehicles.set(p, car)
    scene.add(car)
  }
  const dash = new T.Group(),
    carbon = phong(0x101116)
  box(dash, carbon, 0, -0.48, -0.68, 2.4, 0.5, 0.6)
  for (const d of [-1, 1]) bar(dash, carbon, [d * 0.9, -0.3, -1], [d * 0.7, 0.6, -0.45], 0.09, 0.12)
  const cluster = tex(
    surface(512, 200, (c) => {
      c.fillStyle = '#070916'
      c.fillRect(0, 0, 512, 200)
      for (let x of [155, 357]) {
        c.lineWidth = 5
        c.strokeStyle = '#e4e8ed'
        c.beginPath()
        c.arc(x, 99, 84, 0.8 * PI, 2.2 * PI)
        c.stroke()
        for (let a = 0; a < 23; a++) {
          c.save()
          c.translate(x, 99)
          c.rotate(PI * (0.8 + (a * 1.4) / 22))
          c.fillStyle = a > 16 ? '#ff381a' : '#eee'
          c.fillRect(69, 0, 10, 3)
          c.restore()
        }
        c.fillStyle = '#ffad0c'
        c.fillRect(x - 66, 96, 68, 6)
      }
    }),
  )
  mesh(dash, new T.PlaneGeometry(0.49, 0.19), new T.MeshBasicMaterial({ map: cluster }), 0, -0.19, -0.8)
  const wheel = mesh(dash, new T.TorusGeometry(0.205, 0.027, 8, 36), carbon, 0, -0.23, -0.52)
  const spokes = new T.Group()
  spokes.position.set(0, -0.23, -0.52)
  dash.add(spokes)
  box(spokes, carbon, 0, 0, 0, 0.39, 0.064, 0.05)
  box(spokes, phong(player.paint), 0, 0.027, 0.026, 0.34, 0.008, 0.01)
  mesh(spokes, new T.CylinderGeometry(0.082, 0.078, 0.04, 28), carbon, 0, 0, 0.025).rotation.x = PI / 2
  box(spokes, phong(player.paint), 0, 0, 0.047, 0.056, 0.02, 0.008)
  camera.add(dash)
  scene.add(camera)
  let scale = settings.res / 100,
    lastDraw = 0,
    slowFrames = 0
  function update() {
    resize(scale)
    bg.repeat.set(Math.min(1, camera.aspect * 0.14), 1)
  }
  update()
  window.addEventListener('resize', update)
  function draw(pov, clock, braking) {
    vehicles.get(player).userData.brake.color.set(braking ? 0xffdfd9 : 0xb80012)
    if (lastDraw && clock - lastDraw > Math.max(65, 1500 / settings.fps)) slowFrames++
    else slowFrames = Math.max(0, slowFrames - 1)
    if (slowFrames >= 12 && scale > 0.5) {
      scale = Math.max(0.5, scale - 0.2)
      update()
      slowFrames = 0
    }
    lastDraw = clock
    const p = player,
      s = p.s
    const slope = (road(i, s + 3) - road(i, s - 3)) / 6
    for (const [v, car] of vehicles) {
      car.visible = v.s - s < 330 && v.s - s > -38 && !v.left && (v !== p || ![2, 3].includes(pov))
      if (!car.visible) continue
      car.position.set(road(i, v.s) + v.x, height(i, v.s) + 0.025, -v.s)
      car.rotation.set(
        Math.atan((height(i, v.s + 2) - height(i, v.s - 2)) / 4),
        -Math.atan((road(i, v.s + 2) - road(i, v.s - 2)) / 4 + v.vx * 0.012),
        -v.vx * 0.003,
        'YXZ',
      )
    }
    const [back, up, look] = [
      [6.7, 3.12, 13],
      [10.5, 5, 17],
      [0.2, 1.15, 35],
      [-1.55, 0.93, 32],
      [-7, 2.75, -3],
    ][pov]
    const side = road(i, s) + p.x,
      y = height(i, s),
      bounce = p.hit > 0.15 ? Math.sin(clock * 0.11) * 0.05 : 0
    camera.position.set(side - back * slope, y + up + (height(i, s - back) - y) + bounce, -s + back)
    camera.lookAt(side + look * slope, height(i, s + look) + 0.52, -s - look)
    camera.fov = (pov === 2 ? 78 : 57) + p.v * 0.105 + (camera.aspect < 1 ? 18 : 0)
    camera.updateProjectionMatrix()
    dash.visible = pov === 2
    wheel.rotation.z = spokes.rotation.z = -p.vx * 0.13
    bg.offset.set(0.42 - slope * 0.27, -0.31 - ((height(i, s + look) - height(i, s)) / look) * 0.62)
    renderer.render(scene, camera)
  }
  return {
    draw,
    close: () => {
      window.removeEventListener('resize', update)
      close()
      bg.dispose()
    },
  }
}
