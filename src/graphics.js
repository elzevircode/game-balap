import { cabin } from './cabin.js'
import { renderSize, adaptiveScale } from './quality.js'
import { asset } from './assets.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import * as T from 'three'
import { surface, tex, basic, phong, mesh, box, bar, batch } from './parts.js'
import { coachwork } from './vehicles.js'
import { profile } from './shapes.js'
import { cars, tracks, routes, road, height, clamp } from './game.js'

const PI = Math.PI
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
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const models = new Map()
function model(file) {
  if (!models.has(file))
    models.set(
      file,
      loader.loadAsync(asset('./models/' + file + '.glb')).then(({ scene }) => scene),
    )
  return models.get(file)
}
// Body, glass, trim, wheel hubs and tyres are separate batches in the Godot export.
export function prepareVehicles() {
  return Promise.all(
    ['velocity', 'velocity-low', 'paddock'].map((file) => model(file).catch(() => models.delete(file))),
  )
}
function vehicle(p, high = true) {
  if (p.traffic) return coachwork(p, false)
  if (p.id !== 0) return coachwork(p, high)
  const root = new T.Group(),
    fallback = coachwork(p, false)
  root.add(fallback)
  const file = high ? 'velocity' : 'velocity-low'
  model(file)
    .then((source) => {
      if (root.userData.disposed) return
      const body = source.clone(),
        wheels = []
      const metal = (color, metalness, roughness) =>
        new T.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity: 1.15 })
      const finishes = {
        Paint: new T.MeshPhysicalMaterial({
          color: p.paint,
          metalness: 0.53,
          roughness: 0.22,
          clearcoat: 1,
          clearcoatRoughness: 0.1,
          envMapIntensity: 1.25,
        }),
        Trim: metal(p.trim, 0.42, 0.28),
        Rim: metal(p.rim, 0.85, 0.18),
        Tyre: metal(0x101114, 0.06, 0.68),
        Caliper: metal(0xe0140d, 0.25, 0.35),
        Glass: metal(p.glass, 0.64, 0.085),
        Tail: basic(new T.Color(p.light).multiplyScalar(2.2)),
        Beam: basic(new T.Color(0xdcf5ff).multiplyScalar(4)),
      }
      body.traverse((child) => {
        if (!child.isMesh) return
        const key = child.parent.name.split('_').pop()
        child.material = finishes[key] || finishes.Trim
        child.geometry.userData.shared = true
      })
      root.userData.tail = finishes.Tail
      body.updateMatrixWorld(true)
      for (const axle of ['Front', 'Rear'])
        for (const d of ['L', 'R']) {
          const name = 'Wheel' + axle + d
          const tyre = body.getObjectByName(name + '_Tyre')
          if (!tyre) continue
          const pivot = new T.Group()
          new T.Box3().setFromObject(tyre, true).getCenter(pivot.position)
          body.add(pivot)
          pivot.attach(tyre)
          const rim = body.getObjectByName(name + '_Rim')
          if (rim) pivot.attach(rim)
          wheels.push(pivot)
        }
      if (p.wing) {
        const h = 1.16 + (p.id % 3) * 0.058
        for (const d of [-1, 1]) {
          bar(body, finishes.Trim, [d * 0.55, 0.84, 1.66], [d * 0.55, h, 1.94], 0.043, 0.082)
          box(body, finishes.Paint, d * 1.025, h + 0.025, 1.94, 0.028, 0.155, 0.36)
        }
        box(body, finishes.Trim, 0, h, 1.94, 2.05, 0.055, 0.31).rotation.x = -0.11
      }
      if (p.stripe) {
        // Project wrap stripes in object space, conforming to all body panels.
        finishes.Paint.onBeforeCompile = (shader) => {
          shader.vertexShader =
            'varying vec3 worldPoint;\n' +
            shader.vertexShader.replace(
              '#include <project_vertex>',
              '#include <project_vertex>\nworldPoint = (modelMatrix * vec4(transformed,1.)).xyz;',
            )
          shader.fragmentShader =
            'varying vec3 worldPoint; uniform mat4 toBody;\n' +
            shader.fragmentShader.replace(
              '#include <color_fragment>',
              '#include <color_fragment>\nif(abs(abs((toBody * vec4(worldPoint,1.)).x)-.13)<.095)diffuseColor.rgb=vec3(.82);',
            )
          shader.uniforms.toBody = { value: body.matrixWorldInverse }
        }
        body.matrixWorldInverse = new T.Matrix4()
        body.getObjectByName('Paint').traverse((o) => {
          if (o.isMesh) o.onBeforeRender = () => body.matrixWorldInverse.copy(body.matrixWorld).invert()
        })
      }
      const details = new T.Group()
      const carbon = metal(0x090b0e, 0.35, 0.45)
      const plate = tex(
        surface(512, 144, (c, w, h) => {
          c.fillStyle = '#11151b'
          c.fillRect(0, 0, w, h)
          c.strokeStyle = '#b1b6bb'
          c.lineWidth = 8
          c.strokeRect(6, 6, w - 12, h - 12)
          c.fillStyle = '#ffbe08'
          c.font = 'italic 900 109px sans-serif'
          c.textAlign = 'center'
          c.fillText('APEX', 256, 110)
        }),
      )
      box(details, carbon, 0, 0.535, 2.176, 0.78, 0.285, 0.06)
      mesh(details, new T.PlaneGeometry(0.53, 0.155), new T.MeshBasicMaterial({ map: plate }), 0, 0.54, 2.212)
      box(details, carbon, 0, 0.754, 2.154, 1.25, 0.1, 0.048)
      box(details, finishes.Tail, 0, 0.763, 2.18, 1.19, 0.023, 0.018)
      for (const d of [-1, 1]) {
        const vent = box(details, carbon, d * 0.675, 0.536, 2.148, 0.638, 0.247, 0.054)
        vent.rotation.y = 0.14 * d
        for (let j = 0; j < 3; j++)
          bar(
            details,
            finishes.Trim,
            [0.396 * d, 0.475 + j * 0.064, 2.22],
            [0.966 * d, 0.475 + j * 0.064, 2.144],
            0.018,
          )
        bar(details, carbon, [0.59 * d, 0.754, 2.15], [0.966 * d, 0.809, 2.043], 0.092, 0.09)
        bar(details, finishes.Tail, [0.59 * d, 0.763, 2.19], [0.966 * d, 0.815, 2.088], 0.027, 0.039)
        for (let j = 0; j < 2; j++) {
          const x = d * (0.695 + j * 0.148)
          mesh(
            details,
            new T.CylinderGeometry(0.074, 0.079, 0.19, 16),
            finishes.Rim,
            x,
            0.275,
            2.094,
          ).rotation.x = PI / 2
          mesh(details, new T.CircleGeometry(0.058, 16), basic(0x050507), x, 0.275, 2.192)
        }
        for (let j = 0; j < 3; j++)
          box(details, carbon, d * (0.09 + j * 0.174), 0.248, 2.106, 0.029, 0.136, 0.24)
        bar(details, carbon, [0.09 * d, 0.22, -2.146], [0.61 * d, 0.24, -2.06], 0.14, 0.115)
      }
      body.add(batch(details))
      const variant = cars[p.id][3]
      body.scale.set(
        [1, 0.99, 0.97, 0.96, 1.03][variant],
        [1, 1.075, 1, 1.09, 0.96][variant],
        [1, 1.035, 0.985, 0.95, 1.035][variant],
      )
      const shade = tex(
        surface(128, 128, (c) => {
          const fill = c.createRadialGradient(64, 64, 0, 64, 64, 64)
          fill.addColorStop(0, '#000f')
          fill.addColorStop(0.63, '#000a')
          fill.addColorStop(1, '#0000')
          c.fillStyle = fill
          c.fillRect(0, 0, 128, 128)
        }),
      )
      mesh(
        body,
        new T.PlaneGeometry(3.35, 5.9),
        new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
        0,
        0.037,
        0,
      ).rotation.x = -PI / 2
      root.userData.wheels = wheels
      root.remove(fallback)
      dispose(fallback)
      body.traverse((o) => {
        if (o.isMesh && !o.material.transparent) {
          o.castShadow = true
          o.receiveShadow = true
        }
      })
      root.add(body)
    })
    .catch((err) => console.warn('GLB', err.message))
  return root
}
function dispose(root) {
  root.userData.disposed = true
  const resources = new Set()
  root.traverse((o) => {
    if (o.isInstancedMesh) resources.add(o)
    o.userData.disposed = true
    if (o.geometry && !o.geometry.userData.shared) resources.add(o.geometry)
    if (o.material) {
      resources.add(o.material)
      for (const k of ['map', 'roughnessMap', 'normalMap']) if (o.material[k]) resources.add(o.material[k])
    }
  })
  resources.forEach((a) => a.dispose())
}
let renderer
function setup(parent) {
  if (!renderer)
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = false
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06
  parent.append(renderer.domElement)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.075, 1100),
    env = studio()
  scene.environment = env
  scene.environmentIntensity = 0.84
  scene.add(new T.HemisphereLight(0xfff9ee, 0x788399, 1.02))
  let sun = new T.DirectionalLight(0xffedce, 2.3)
  sun.position.set(34, 50, -44)
  scene.add(sun)
  let rim = new T.DirectionalLight(0xc8e3ff, 0.85)
  rim.position.set(-20, 12, 10)
  scene.add(rim)
  function resize(scale = 1, factor = 1) {
    const w = parent.clientWidth,
      h = parent.clientHeight
    if (!w || !h) return
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const gl = renderer.getContext()
    const maxSide = Math.min(
      renderer.capabilities.maxTextureSize,
      gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
      4096,
    )
    const [pw, ph] = renderSize(w, h, scale, devicePixelRatio, maxSide)
    renderer.setSize(Math.round(pw * factor), Math.round(ph * factor), false)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
  }
  resize()
  return {
    scene,
    camera,
    sun,
    resize,
    close: () => {
      dispose(scene)
      scene.background?.dispose?.()
      sun.shadow.dispose()
      if (scene.environment !== env) scene.environment?.dispose()
      env.dispose()
      renderer.domElement.remove()
    },
  }
}
export function showroom(parent, profile) {
  const { scene, camera, resize, close } = setup(parent)
  const car = vehicle(profile)
  const entered = performance.now()
  scene.add(car)
  let angle = -2.48,
    frame,
    x,
    last = 0
  parent.onpointerdown = (e) => {
    if (e.target.closest('button')) return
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
    const podium = parent.classList.contains('winner')
    const sweep = podium ? Math.max(0, 1 - (performance.now() - entered) / 2800) ** 3 : 0
    const radius = Math.max(5.85, 8.65 / camera.aspect) * (podium ? 1.22 - 0.24 * sweep : 1)
    camera.position.set(
      Math.sin(angle - sweep * 2) * radius,
      1.7 - sweep * 0.88,
      Math.cos(angle - sweep * 2) * radius,
    )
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
function materialMap(name, color = false) {
  const t = new T.TextureLoader().load(asset('./textures/' + name + '.webp'))
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = Math.min(12, renderer.capabilities.getMaxAnisotropy())
  if (color) t.colorSpace = T.SRGBColorSpace
  return t
}
function asphalt(night, quality) {
  return new T.MeshStandardMaterial({
    map: materialMap(
      quality < 100 || renderer.capabilities.maxTextureSize < 4096 ? 'asphalt-hd' : 'asphalt',
      true,
    ),
    normalMap: materialMap('normal'),
    normalScale: new T.Vector2(0.45, 0.45),
    roughnessMap: materialMap('roughness'),
    roughness: night ? 0.52 : 0.96,
    metalness: night ? 0.25 : 0.025,
    envMapIntensity: night ? 0.46 : 0.75,
  })
}
function berms(scene, i, side, a, b, mat) {
  const pos = [],
    uv = [],
    idx = []
  const rugged = [0, 3, 4, 5, 9, 10, 12, 14, 16, 19, 20, 22, 23, 24, 27, 29, 31, 32, 34].includes(i)
  const ridge = [8.5, 12, 19, 27, 41, 65, 102, 176, 300]
  const n = ridge.length
  for (let s = a; s <= b; s += 4) {
    ridge.forEach((x, j) => {
      const r = road(i, s),
        h = height(i, s)
      const fold = 0.52 + 0.3 * Math.sin(0.032 * s + side + x * 0.19) + 0.18 * Math.sin(0.081 * s + x * 0.41)
      const lift = j < 3 ? -0.12 : Math.min(x - 19, 68) * fold * (rugged ? 0.43 : 0.09)
      const k = pos.length / 3
      pos.push(r + x * side, h + lift, -s)
      uv.push(x / 21, s / 21)
      if (s > a && j > 0) idx.push(k - n - 1, k - n, k - 1, k - n, k, k - 1)
    })
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  mesh(scene, g, mat)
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
// Short irregular verges break up the hard transition between the road and mountains.
function verge(scene, i, start, end, side, seed) {
  const light =
    [
      0xc9a25a, 0x90c05c, 0, 0x92a880, 0xc69854, 0x76a946, 0, 0, 0xb5bd7e, 0x33765c, 0x99bc55, 0xb6c569,
      0x886457, 0, 0x6e953d,
    ][i] ?? { jungle: 0x618847, tree: 0x879448, palm: 0xb09a4d, pine: 0x62865b }[tracks[i][5]]
  if (!light) return
  const tint = new T.Color(light)
  const leaf = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  for (let origin = start; origin < end; origin += 128) {
    const pos = [],
      col = []
    for (let n = 0; n < 210; n++) {
      const key = n * 117 + origin + side
      const s = origin + seed(key + 7) * 128
      if (s > end) continue
      const dx = (9.35 + seed(key) * 8) * side,
        x = road(i, s) + dx,
        y = height(i, s) - 0.18
      const scale = 0.3 + 0.88 * seed(key - 3)
      for (let j = 0; j < 12; j++) {
        const k = key + j * 31
        const px = x + seed(k) * 1.25,
          pz = -s + seed(k + 5) * 1.4,
          sz = scale * (0.2 + 0.52 * seed(k + 3))
        const width = 0.025 + 0.065 * seed(k - 1)
        const color = tint.clone().multiplyScalar(0.53 + 0.68 * seed(k + 1))
        pos.push(
          px - width,
          y,
          pz,
          px + width,
          y,
          pz + 0.04,
          px + sz * (seed(k + 8) - 0.55),
          y + sz,
          pz + 0.02,
        )
        col.push(
          ...color.clone().multiplyScalar(0.23).toArray(),
          ...color.clone().multiplyScalar(0.48).toArray(),
          ...color.toArray(),
        )
      }
    }
    if (!pos.length) continue
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    mesh(scene, geometry, leaf)
  }
}
function routeBanner(scene, i, side, light) {
  const skin = tex(
    surface(2048, 128, (c, w, h) => {
      c.fillStyle = '#101821'
      c.fillRect(0, 0, w, h)
      c.fillStyle = light
      c.fillRect(0, 0, w, 8)
      c.fillRect(0, h - 8, w, 8)
      for (let j = 0; j < 2; j++) {
        c.save()
        c.translate(j * 1024, 0)
        c.font = 'italic 900 81px sans-serif'
        c.textAlign = 'center'
        c.fillStyle = '#f7f8ff'
        c.fillText(tracks[i][1].toUpperCase(), 500, 94, 516)
        c.fillStyle = light

        for (const x of [62, 107, 152, 792, 837, 882]) {
          c.beginPath()
          c.moveTo(x, 28)
          c.lineTo(x + 41, 64)
          c.lineTo(x, 100)
          c.lineTo(x + 20, 100)
          c.lineTo(x + 62, 64)
          c.lineTo(x + 20, 28)
          c.fill()
        }
        c.restore()
      }
    }),
  )
  const mat = new T.MeshBasicMaterial({ map: skin, side: T.DoubleSide })
  const points = [],
    uv = [],
    indices = []
  for (let base = 32; base < tracks[i][2]; base += 210) {
    for (let j = 0; j <= 16; j++) {
      const s = base + j * 2,
        x = road(i, s) + side * 8.415,
        y = height(i, s),
        k = points.length / 3
      points.push(x, y + 0.22, -s, x, y + 1.01, -s)
      const u = side === -1 ? j / 8 : -j / 8
      uv.push(u, 0, u, 1)
      if (j > 0) indices.push(k - 2, k - 1, k, k - 1, k + 1, k)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  mesh(scene, geo, mat)
}
function forest(scene, i, quality) {
  const [, , len, sky, tint, kind] = tracks[i],
    night = sky === 2
  const seed = (n) => Math.abs(Math.sin(n * 51.478 + i) * 147.78) % 1
  const field = materialMap('ground', true)
  const m = phong(i === 0 ? 0x646836 : tint, { map: field, specular: 0x050505 }),
    stone = phong(0x838788),
    rail = phong(0xcad2d9),
    dark = phong(0x272e3a),
    red = phong([0xd23814, 0xffdb60, 0x7e39ea, 0x4298b1, 0x922914][i % 5]),
    light = basic(night ? 0x59eaff : 0xffe8a7)
  const [theme, hue] = routes[i]
  red.color.set(hue)
  const bridge = kind === 'bridge',
    rise = bridge ? 80 : Math.round((len * (0.27 + ((i * 5) % 11) * 0.03)) / 4) * 4,
    span = bridge ? 1300 : theme === 'truss' ? 784 : 0
  const roadMat = asphalt(night, quality)
  roadMat.color.set(
    kind === 'rock'
      ? 0xffd4ad
      : sky === 3
        ? 0xd6e8ff
        : night
          ? 0xbdaee2
          : kind === 'palm'
            ? 0xffebd9
            : 0xffffff,
  )
  ribbon(scene, roadMat, i, -8.5, 8.5, 0)
  // Inlaid reflective edge paint and a raised, alternating rumble strip.
  const rumble = new T.MeshStandardMaterial({
    roughness: 0.83,
    map: tex(
      surface(128, 512, (c, w, h) => {
        c.fillStyle = '#f3f0da'
        c.fillRect(0, 0, w, h)
        c.fillStyle = hue
        for (let y = 0; y < h; y += 128) c.fillRect(0, y, w, 64)
        for (let y = 0; y < h; y += 8) {
          c.fillStyle = '#392c2844'
          c.fillRect(0, y, w, 1)
        }
      }),
    ),
  })
  const edgeLine = basic(night ? 0xa4c6f2 : 0xf3eee4)
  const water = phong(sky === 2 ? 0x17304e : 0x377991)
  const seaLevel = Math.min(-4, -tracks[i][6] * 1.86 - 1.5)
  box(scene, water, 0, seaLevel, -len / 2, 1700, 1, len + 1300)
  for (const d of [-1, 1]) {
    const xx = d > 0 ? [7.96, 8.435] : [-8.435, -7.96]
    ribbon(scene, rumble, i, ...xx, 0.018)
    ribbon(scene, edgeLine, i, xx[d > 0 ? 0 : 1] - 0.035, xx[d > 0 ? 0 : 1] + 0.035, 0.022)
    routeBanner(scene, i, d, hue)
    ribbon(scene, stone, i, d * 8.45, d * 8.68, 0, 0.52)
    ribbon(scene, rail, i, d * 8.47, d * 8.47, 0.56, 0.73)
    ribbon(scene, night ? light : rail, i, d * 8.48, d * 8.48, 0.85, 0.92)
    ribbon(scene, stone, i, d * 8.52, d * 8.52, 0, -1)
    for (const [a, b] of [
      [-80, rise],
      [rise + span, len + 160],
    ]) {
      const coast = (kind === 'palm' || kind === 'bridge') && d === 1
      if (coast) ribbon(scene, m, i, d * 8.5, d * 37, -0.14, -26, a, b)
      else {
        berms(scene, i, d, a, b, m)
        if (quality >= 100) verge(scene, i, a, b, d, seed)
      }
    }
  }
  function at(s, dx, dy = 0) {
    return [road(i, s) + dx, height(i, s) + dy, -s]
  }
  model('paddock')
    .then((src) => {
      if (scene.userData.disposed) return
      for (const s of [-12, 12, len - 12, len + 12]) {
        const tent = src.clone()
        tent.traverse((o) => {
          if (o.isMesh) o.geometry.userData.shared = true
        })
        tent.position.set(...at(s, -15, -0.06))
        tent.rotation.y = PI / 2
        scene.add(tent)
      }
    })
    .catch((err) => console.warn('Paddock', err.message))
  const towers = new T.Group()
  const edge = rise + span
  if (theme === 'suspension')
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
          c.fillText(s ? 'FINISH' : tracks[i][0].toUpperCase(), 512, 98, 590)
          for (let a = 0; a < 32; a++)
            for (let b = 0; b < 4; b++)
              if ((a < 6 || a > 25) && (a + b) % 2) c.fillRect(a * 32, b * 32, 32, 32)
        }),
      ),
    })
    mesh(towers, new T.PlaneGeometry(16.6, 2.1), mat, ...at(s, 0, 6))
    box(towers, dark, ...at(s + 0.38, 0, 6), 16.8, 2.34, 0.65)
    box(towers, light, ...at(s, 0, 4.86), 16.5, 0.08, 0.28)
    for (let j = 0; j < 32; j++)
      for (let k = 0; k < 2; k++)
        box(towers, (j + k) % 2 ? rail : dark, ...at(s + k * 0.5, -7.75 + j * 0.5, 0.02), 0.5, 0.025, 0.5)
  }
  scene.add(batch(towers))
  // Instances share one mesh per material across the route.
  function repeat(model, entries) {
    batch(model)
    entries.sort((a, b) => a[0] - b[0])
    const o = new T.Object3D()
    for (const piece of model.children) {
      // Bound each batch by distance as well as instance count. Otherwise a few
      // trees in view submit thousands of metres of unseen foliage on mobile.
      for (let start = 0; start < entries.length;) {
        let end = start + 1
        while (end < entries.length && end - start < 60 && entries[end][0] - entries[start][0] < 315) end++
        const group = entries.slice(start, end)
        start = end
        const set = new T.InstancedMesh(piece.geometry, piece.material, group.length)
        group.forEach(([s, x, y, scale, angle = 0], idx) => {
          o.position.set(...at(s, x, y))
          o.rotation.y = angle
          o.scale.setScalar(scale)
          o.updateMatrix()
          set.setMatrixAt(idx, o.matrix)
        })
        set.computeBoundingSphere()
        scene.add(set)
      }
    }
  }
  // Place the features in bounded groups, using the same mesh for every instance.
  const landmark = new T.Group(),
    entries = []
  const lacquer = phong(theme === 'torii' ? 0xc93117 : theme === 'temple' ? 0x7c4e36 : 0x584033)
  const beacon = basic(hue)
  const steel = phong(0x65798a)
  const canvas = phong(0xf6f4dc)
  if (theme === 'torii' || theme === 'temple' || theme === 'lantern') {
    if (theme === 'lantern') {
      for (let d of [-1, 1]) box(landmark, dark, d * 9, 4.5, 0, 0.2, 9, 0.2)
      box(landmark, dark, 0, 9, 0, 18, 0.1, 0.1)
      for (let j = -4; j <= 4; j++) {
        const y = 7.1 + 0.05 * j * j
        box(landmark, dark, j * 1.85, (9 + y) / 2, 0, 0.04, 9 - y, 0.04)
        mesh(landmark, new T.SphereGeometry(0.58, 10, 8), beacon, j * 1.85, y).scale.y = 1.36
        box(landmark, light, j * 1.85, y - 0.7, 0, 0.48, 0.14, 0.48)
      }
    } else {
      for (const d of [-1, 1]) {
        mesh(landmark, new T.CylinderGeometry(0.38, 0.55, 10, 14), lacquer, d * 9, 5)
        box(landmark, dark, d * 9, 0.84, 0, 1.27, 1.68, 1.27)
        bar(landmark, dark, [d * 7.7, 10, 0], [d * 12.5, 10.94, 0], 0.86, 1.15)
        if (theme === 'temple')
          for (let j = 0; j < 5; j++)
            box(landmark, stone, d * (10 + j * 0.23), 6 + j * 0.77, 0, 3.3 - j * 0.38, 0.72, 3.7 - j * 0.31)
      }
      box(landmark, lacquer, 0, 7.55, 0, 21, 0.54, 0.57)
      box(landmark, lacquer, 0, 9.47, 0, 22, 0.87, 1.1)
      box(landmark, dark, 0, 10, 0, 16, 0.74, 1.1)
      box(landmark, lacquer, 0, 8.52, 0, 1.1, 1.5, 0.51)
    }
    for (let s = 60; s < len; s += theme === 'lantern' ? 181 : 470)
      for (let n = 0; n < (theme === 'torii' ? 5 : 1); n++) entries.push([s + n * 14, 0, 0, 1])
  } else if (theme === 'arches') {
    const sandstone = phong(kind === 'lava' ? 0x423f40 : i === 4 ? 0xcc663b : 0xb9774c)
    for (const d of [-1, 1])
      for (let j = 0; j < 11; j++) {
        const a = (j * PI) / 20,
          x = Math.cos(a) * 16,
          y = Math.sin(a) * 16
        const rock = mesh(landmark, new T.DodecahedronGeometry(1, 1), sandstone, d * x, y, 0)
        rock.scale.set(4.2 - j * 0.17 + seed(j), 4.1, 4.6 + seed(j) * 3)
        rock.rotation.z = d * a
      }
    for (let s = 89; s < len; s += i === 19 ? 470 : 790) entries.push([s, 0, 0, 1 + seed(s) * 0.26])
  } else if (theme === 'marina') {
    for (const d of [-1, 1]) {
      const sail = new T.BufferGeometry()
      sail.setAttribute(
        'position',
        new T.Float32BufferAttribute([d * 0.22, 1, 0, d * 6, 1.6, 0, d * 0.15, 18 + d * 3, 0], 3),
      )
      sail.computeVertexNormals()
      mesh(landmark, sail, d < 0 ? canvas : beacon)
    }
    mesh(landmark, new T.CylinderGeometry(0.073, 0.16, 22, 7), steel, 0, 10)
    mesh(landmark, new T.SphereGeometry(1, 16, 6), canvas, 0, 0).scale.set(10, 1.65, 3)
    for (let s = 94; s < len; s += 119)
      entries.push([
        s,
        62 + seed(s) * 83,
        seaLevel + 0.15 - height(i, s),
        1 + seed(s + 7) * 1.33,
        seed(s) * PI,
      ])
  } else if (theme === 'wind') {
    mesh(landmark, new T.CylinderGeometry(0.63, 1.58, 46, 10), canvas, 0, 20)
    mesh(landmark, new T.SphereGeometry(1.78, 12, 7), steel, 0, 43)
    for (let j = 0; j < 3; j++) {
      const a = (j * PI * 2) / 3 + 0.57
      const blade = mesh(
        landmark,
        new T.CylinderGeometry(0.14, 0.93, 22, 6),
        canvas,
        -11 * Math.sin(a),
        43 + 11 * Math.cos(a),
        0.98,
      )
      blade.rotation.z = a
    }
    for (let s = 70; s < len; s += 126)
      entries.push([s, (s % 4 ? 1 : -1) * (49 + seed(s) * 35), -2, 0.81 + seed(s + 2) * 0.53, 0.36])
  } else if (theme === 'balloons') {
    for (let j = 0; j < 12; j++) {
      const slice = mesh(
        landmark,
        new T.SphereGeometry(10, 3, 12, (j * PI) / 6, PI / 6),
        j % 2 ? canvas : red,
      )
      slice.scale.y = 1.28
    }
    for (let d of [-1, 1]) bar(landmark, dark, [d * 4, -10, 0], [d, -16, 0], 0.13)
    box(landmark, lacquer, 0, -16, 0, 3.5, 3, 3.5)
    for (let s = 115; s < len; s += 159)
      entries.push([s, (seed(s) - 0.5) * 180, 51 + seed(s + 1) * 40, 0.64 + seed(s + 2), seed(s) * PI])
  } else if (theme === 'castle' || theme === 'lodge') {
    for (let d of [-1, 1]) {
      const x = d * (theme === 'lodge' ? 24 : 11.5)
      if (theme === 'lodge') {
        box(landmark, lacquer, x, 3, 0, 11, 10, 11)
        for (let side of [-1, 1])
          box(landmark, i === 23 ? canvas : dark, x + side * 3, 10, 0, 8, 0.7, 12).rotation.z = -side * 0.64
        for (let j = -1; j <= 1; j++) box(landmark, light, x + j * 3, 6, 5.6, 1.4, 2, 0.1)
      } else {
        const mat = i === 22 ? phong(0xc3804e) : stone
        box(landmark, mat, x, 10, 0, 5.6, 28, 6)
        mesh(landmark, new T.ConeGeometry(4.55, 8, 4), dark, x, 28).rotation.y = PI / 4
        for (let y = 3; y < 23; y += 4)
          for (let t of [-1, 1]) box(landmark, steel, x + t, y, 3.06, 0.75, 2.1, 0.14)
      }
    }
    if (theme === 'castle') box(landmark, red, 0, 15, 0, 19, 2.5, 4)
    for (let s = 78; s < len; s += i === 21 ? 610 : 287) entries.push([s, 0, 0, 1])
  } else if (theme === 'skyline') {
    const twin = i === 35
    for (const d of twin ? [-1, 1] : [1]) {
      for (let j = 0; j < 10; j++) {
        const x = d * (twin ? 11 : 0),
          rad = (11 - j) * 0.67
        mesh(landmark, new T.CylinderGeometry(rad, rad + 0.29, 10, 12), steel, x, 5 + j * 10)
        for (let y = 1; y <= 3; y++)
          mesh(landmark, new T.CylinderGeometry(rad + 0.34, rad + 0.34, 0.28, 12), beacon, x, y * 3 + j * 10)
      }
      mesh(landmark, new T.ConeGeometry(1.32, 25, 8), rail, d * (twin ? 11 : 0), 112)
    }
    if (twin) box(landmark, rail, 0, 46, 0, 23, 4, 5)
    for (let s = 180; s < len; s += 526)
      entries.push([s, (seed(s) < 0.5 ? -1 : 1) * 45, -4, 0.75 + seed(s) * 0.55, 0])
  }
  if (entries.length) repeat(landmark, entries)
  if (theme === 'gallery' || theme === 'truss') {
    const roof = new T.Group(),
      arches = []
    for (const d of [-1, 1]) {
      box(roof, steel, d * 9.5, 4.5, 0, 0.78, 9, 1)
      bar(roof, steel, [d * 9.5, 6, 0], [d * 6.5, 9, 0], 0.56)
      box(roof, beacon, d * 8.96, 4.8, 0.55, 0.17, 6, 0.19)
    }
    box(roof, steel, 0, 9, 0, 19.9, 0.7, 1)
    if (theme === 'gallery') {
      box(roof, dark, 0, 9.67, 0, 24, 0.85, 11)
      box(roof, light, 0, 8.57, 0, 10, 0.12, 0.37)
    }
    for (
      let s = theme === 'gallery' ? 72 : rise + 16;
      s < (theme === 'gallery' ? len - 138 : edge - 110);
      s += theme === 'gallery' ? 850 : 132
    )
      for (let j = 0; j < 13; j++) arches.push([s + j * 9, 0, 0, 1])
    repeat(roof, arches)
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
      if (Math.abs(s) < 20 || Math.abs(s - len) < 20) continue
      const k = seed(s + d)
      if (kind === 'city') {
        if (s % 16 === 4 || s % 16 === 0)
          buildings.push([s, (26 + 26 * k) * d, -3, 0.48 + seed(s + d * 3) * 1.17])
        if (k > 0.68) trees.push([s, d * (12 + k * 3), -0.06, 0.7 + k * 0.24, k * 3])
      } else {
        if ((kind === 'palm' || bridge) && k > 0.6)
          buildings.push([s, d * (31 + 15 * k), -4, 0.44 + 0.47 * k])
        if (!['rock', 'lava'].includes(kind) && k > 0.19)
          trees.push([s, d * (10 + k * (kind === 'palm' ? 3 : 13)), 0, 0.67 + seed(s + 2 * d) * 0.8, k * 6])
        if (['pine', 'jungle', 'tree', 'sakura'].includes(kind) && k > 0.29)
          trees.push([s + 4, d * (22 + k * 9), 0, 0.75 + k * 0.8, seed(s) * 6])
        if (kind !== 'palm' && kind !== 'tree' && k > 0.54)
          rocks.push([s, d * (31 + k * 40), -5, k * (kind === 'rock' || kind === 'lava' ? 22 : 5)])
      }
    }
  const post = new T.Group()
  box(post, rail, 0, 0, 0, 0.11, 0.88, 0.18)
  box(post, red, 0, 0.26, 0.095, 0.15, 0.16, 0.035)
  repeat(post, posts)
  repeat(lamp, lamps)
  for (const d of [1, -1]) {
    const entries = [],
      sign = new T.Group()
    box(sign, dark, 0, 0, 0, 2.62, 1.46, 0.14)
    for (const x of [-0.78, 0, 0.78])
      for (const h of [-1, 1])
        bar(sign, light, [x - 0.21 * d, 0.54 * h, 0.09], [x + 0.23 * d, 0, 0.09], 0.23, 0.19)
    for (let s = 44; s < len; s += 24) {
      const bend = road(i, s + 22) - 2 * road(i, s) + road(i, s - 22)
      if (bend * d > 1.21) entries.push([s, -d * 9.35, 1.78, 1, d * 0.28])
    }
    repeat(sign, entries)
  }
  if (theme === 'neon') {
    const arch = new T.Group(),
      frames = []
    const accent = basic(hue)
    for (const d of [-1, 1]) {
      box(arch, dark, d * 9.1, 4.8, 0, 0.62, 10, 0.62)
      bar(arch, accent, [d * 8.78, 0.55, 0.36], [d * 8.78, 9.3, 0.36], 0.18)
    }
    box(arch, dark, 0, 9.6, 0, 18.8, 0.7, 0.7)
    box(arch, light, 0, 9.55, 0.38, 18.6, 0.13, 0.12)
    for (let s = 90; s < len; s += 530) for (let j = 0; j < 10; j++) frames.push([s + j * 10, 0, 0, 1])
    repeat(arch, frames)
  }
  if (trees.length) {
    const tree = new T.Group(),
      type = ['jungle', 'bridge', 'city'].includes(kind) ? 'tree' : kind
    const texture = new T.TextureLoader().load(asset('./art/' + type + '.webp'))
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
    const bark = phong(type === 'palm' ? 0x67513e : 0x42392b)
    mesh(tree, new T.CylinderGeometry(0.088, 0.226, h * 0.57, 7), bark, 0, h * 0.26)
    if (quality >= 100) {
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4,
          y = h * (0.25 + 0.044 * j)
        bar(tree, bark, [0, y, 0], [Math.cos(a) * w * 0.212, y + h * 0.164, Math.sin(a) * w * 0.212], 0.083)
      }
      const crown = new T.PlaneGeometry(w * 0.93, h * 0.94)
      const layer = mesh(tree, crown, leaf, 0, h * 0.495)
      layer.rotation.set(0.087, Math.PI * 0.273, 0)
    }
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
    const atlas = tex(
      surface(768, 1536, (c, w, h) => {
        const sky = c.createLinearGradient(0, 0, w, h)
        const hues = night
          ? ['#1c314f', '#102039', '#1b2536', '#040917']
          : ['#a7c4d9', '#45637d', '#889aa6', '#273844']
        hues.forEach((v, j) => sky.addColorStop(j / 3, v))
        c.fillStyle = sky
        c.fillRect(0, 0, w, h)
        for (let y = 0; y < h; y += 96) {
          for (let x = 0; x < w; x += 48) {
            const k = seed(x + y * 77)
            const lit = night && k > 0.71
            c.fillStyle = lit ? (k > 0.935 ? '#acd7ff' : '#e6bc88') : k > 0.53 ? '#02051b42' : '#afd1e214'
            c.fillRect(x, y, 46, 78)
            if (lit) {
              c.fillStyle = '#ffffffba'
              c.fillRect(x + 6, y + 9, 31, 4)
            }
            c.fillStyle = '#070d16ad'
            c.fillRect(x, y, 3, 96)
            c.fillRect(x, y + 71, 48, 13)
            c.fillRect(x + 4, y + 69 - k * 24, 9, 24 * k)
            c.fillStyle = '#a8bec455'
            c.fillRect(x + 3, y, 1, 72)
          }
          c.fillStyle = '#182132'
          c.fillRect(0, y + 80, w, 16)
          c.fillStyle = '#c7d3d5a8'
          c.fillRect(0, y + 83, w, 2)
        }
      }),
    )
    const windows = night
      ? new T.MeshBasicMaterial({ map: atlas })
      : new T.MeshStandardMaterial({ map: atlas, metalness: 0.35, roughness: 0.25 })
    for (let j = 0; j < 3; j++) {
      const b = new T.Group(),
        h = [44, 26, 33][j],
        w = [13, 16, 14][j]
      const wall = night ? dark : rail
      box(b, windows, 0, h / 2, 0, w, h, 13)
      for (const d of [-1, 1]) {
        box(b, wall, d * w * 0.5, h / 2, 6.42, 0.33, h, 0.32)
        box(b, night ? light : rail, d * w * 0.485, h / 2, 6.54, 0.115, h, 0.146)
      }
      if (j === 1) for (let y = 4; y < h; y += 3) box(b, wall, 0, y, 0, w + 1.4, 0.21, 14.4)
      if (j === 0) {
        box(b, windows, 0, h + 3, 0, w * 0.77, 6, 10)
        box(b, light, 0, h + 6, 0, w * 0.78, 0.32, 10.2)
        box(b, rail, 0, h + 8, 0, 0.16, 9, 0.16)
        box(b, red, 0, h + 12.5, 0, 0.28, 0.46, 0.28)
      }
      box(b, windows, 0, 3.4, 0, w + 2, 6.8, 15)
      box(b, wall, 0, 7, 0, w + 3, 0.38, 16)
      box(b, light, 0, 6.78, 0, w + 3, 0.09, 16)
      box(b, wall, 0, h, 0, w + 0.44, 0.47, 13.44)
      repeat(
        b,
        buildings.filter((_, k) => k % 3 === j),
      )
    }
  }
}
// Render in linear space. Edge-weighted, radial multi-tap blur leaves the HUD and centre sharp.
function motion() {
  const gl = renderer.getContext()
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const supported = gl.getInternalformatParameter(gl.RENDERBUFFER, hdr ? gl.RGBA16F : gl.RGBA8, gl.SAMPLES)
  const samples = Math.max(0, ...Array.from(supported || []).filter((n) => n <= 4))
  const target = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    samples: renderer.domElement.width * renderer.domElement.height > 3500000 ? 0 : samples,
  })
  const post = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const amount = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { frame: { value: target.texture }, amount },
    vertexShader: 'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
  varying vec2 st;uniform sampler2D frame;uniform float amount;
  void main(){
   vec2 delta=st-vec2(.5,.54);
   float edge=smoothstep(.245,.72,length(delta));
   vec2 dir=delta*amount*edge;
   vec3 sum=vec3(0.);
   for(int j=0;j<7;j++)sum+=texture2D(frame,st-dir*float(j)/6.).rgb;
   gl_FragColor=vec4(sum*(1.-edge*.16)/7.,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
  })
  mesh(post, new T.PlaneGeometry(2, 2), material)
  return {
    draw(scene, camera, v) {
      if (v < 20) {
        renderer.render(scene, camera)
        return
      }
      amount.value = clamp((v - 20) * 0.00062, 0, 0.065)
      target.setSize(renderer.domElement.width, renderer.domElement.height)
      renderer.setRenderTarget(target)
      try {
        renderer.render(scene, camera)
      } finally {
        renderer.setRenderTarget(null)
      }
      renderer.render(post, lens)
    },
    close() {
      dispose(post)
      target.dispose()
    },
  }
}
function driftSmoke(scene) {
  const haze = tex(
    surface(64, 64, (c) => {
      const cloud = c.createRadialGradient(32, 32, 0, 32, 32, 32)
      cloud.addColorStop(0, '#edf1ffbd')
      cloud.addColorStop(1, '#8490aa00')
      c.fillStyle = cloud
      c.fillRect(0, 0, 64, 64)
    }),
  )
  const dust = Array.from({ length: 24 }, () => {
    const o = new T.Sprite(new T.SpriteMaterial({ map: haze, transparent: true, depthWrite: false }))
    o.visible = false
    scene.add(o)
    return o
  })
  let last = 0,
    index = 0
  return (car, p, clock) => {
    if (Math.abs(p.slip) > 0.09 && clock - last > 27) {
      last = clock
      for (const side of [-1, 1]) {
        const o = dust[index++ % dust.length]
        o.position
          .set(0.92 * side, 0.25, 1.6)
          .applyQuaternion(car.quaternion)
          .add(car.position)
        o.userData.born = clock
        o.visible = true
      }
    }
    for (const o of dust)
      if (o.visible) {
        const age = (clock - o.userData.born) / 660
        o.visible = age < 1
        o.material.opacity = (1 - age) * 0.6
        o.scale.setScalar(1 + age * 3)
        o.position.y += 0.013
      }
  }
}
// Reflected landscape and asphalt share the lighting palette of the route.
function routeLight(image, night) {
  const canvas = surface(1024, 512, (c, w, h) => {
    c.drawImage(image, 0, 0, w, 280)
    const g = c.createLinearGradient(0, 230, 0, 440)
    g.addColorStop(0, '#1a213000')
    g.addColorStop(0.22, night ? '#141528' : '#474038')
    g.addColorStop(0.36, night ? '#2b3459' : '#88827c')
    g.addColorStop(1, '#1a1d26')
    c.fillStyle = g
    c.fillRect(0, 230, w, h - 230)
    c.fillStyle = night ? '#99dbff' : '#fffbeb'
    for (let j = 0; j < 6; j++) c.fillRect(54 + j * 174, 169, 79, 4)
  })
  const t = tex(canvas)
  t.mapping = T.EquirectangularReflectionMapping
  return t
}
function trackShadows(scene, sun, quality) {
  const enabled = quality >= 100
  renderer.shadowMap.enabled = enabled
  if (!enabled) return
  renderer.shadowMap.type = T.PCFShadowMap
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00019
  sun.shadow.normalBias = 0.029
  sun.shadow.radius = 2
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 155 })
  sun.shadow.camera.updateProjectionMatrix()
  scene.add(sun.target)
  scene.traverse((o) => {
    if (!o.isMesh || o.material.transparent) return
    o.receiveShadow = true
    o.castShadow = o.isInstancedMesh || o.geometry.attributes.position.count < 3500
  })
}
// Tail lights and overrun fire follow the exhaust cut in the audio mixer.
function tailFx(car, p, night) {
  const shell = profile(p.id)
  const end = p.id === 0 ? 2.2 : shell.end + 0.08
  const tail = p.id === 0 ? 0.8 : shell.tailHeight - 0.12
  const halo = tex(
    surface(128, 128, (c) => {
      const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      grad.addColorStop(0, '#fff')
      grad.addColorStop(0.19, '#ffffffa8')
      grad.addColorStop(0.57, '#ffffff2c')
      grad.addColorStop(1, '#ffffff00')
      c.fillStyle = grad
      c.fillRect(0, 0, 128, 128)
    }),
  )
  const flare = (color) =>
    new T.SpriteMaterial({
      map: halo,
      color,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
  const glow = flare(p.light),
    flame = flare(0xff601a),
    core = flare(0x97ceff)
  const exhaust = new T.Group()
  car.add(exhaust)
  const jets = []
  for (const d of [-1, 1]) {
    const lamp = new T.Sprite(glow)
    lamp.position.set(0.74 * shell.tailWidth * d, tail, end)
    lamp.scale.set(1.15, 0.37, 1)
    car.add(lamp)
    for (let k = 0; k < (p.id === 0 ? 2 : 1); k++) {
      const x = d * (p.id === 0 ? 0.695 + k * 0.148 : shell.tailWidth * 0.694)
      const jet = mesh(exhaust, new T.ConeGeometry(0.06, 0.55, 10), basic(0xffc369), x, 0.275, end + 0.275)
      jet.rotation.x = Math.PI / 2
      jets.push(jet)
      for (const [mat, size, z] of [
        [flame, 0.59, end + 0.25],
        [core, 0.28, end + 0.06],
      ]) {
        const o = new T.Sprite(mat)
        o.position.set(x, 0.275, z)
        o.scale.setScalar(size)
        exhaust.add(o)
      }
    }
  }
  return (brake, flash, clock) => {
    glow.opacity = brake ? 0.92 : night ? 0.52 : 0.21
    exhaust.visible = flash > 0.02
    flame.opacity = flash
    core.opacity = flash
    for (let j = 0; j < jets.length; j++) {
      const jet = jets[j],
        length = flash * (1 + 0.27 * Math.sin(j * 4 + clock * 0.15))
      jet.scale.y = length
      jet.position.z = end + length * 0.275
    }
  }
}
export function world(parent, r, player, settings) {
  const { scene, camera, sun, resize, close } = setup(parent)
  const adaptive = settings.res === 90
  const compact =
    adaptive || settings.res < 100 || ((window.ApexLAN || navigator.maxTouchPoints) && settings.res === 100)
  const balance = adaptiveScale(settings.fps)
  let factor = 1
  camera.far = compact ? 305 : 470
  camera.updateProjectionMatrix()
  const i = r.opt.track,
    sky = tracks[i][3],
    night = sky === 2
  const bg = new T.TextureLoader().load(asset('./art/env' + i + '.webp'), (t) => {
    if (scene.userData.disposed) return
    if (!compact) scene.environment = routeLight(t.image, night)
    const original = t.image
    t.image = surface(original.width, original.height, (c, w, h) => {
      c.drawImage(original, 0, 0)
      const g = c.createLinearGradient(0, h * 0.24, 0, h * 0.68)
      const tint = '#' + scene.fog.color.getHexString()
      g.addColorStop(0, tint + '00')
      g.addColorStop(0.52, tint + '40')
      g.addColorStop(1, tint)
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
    })
    t.needsUpdate = true
  })
  bg.colorSpace = T.SRGBColorSpace
  bg.wrapS = T.MirroredRepeatWrapping
  bg.wrapT = T.MirroredRepeatWrapping
  scene.background = bg
  scene.fog = new T.FogExp2([0xffce92, 0xbadbf0, 0x544276, 0xc5d3e4][sky], night ? 0.0041 : 0.005)
  if (night) {
    for (const l of scene.children)
      if (l.isLight) {
        l.intensity *= 0.57
        l.color.set(0xb6caff)
      }
    scene.environmentIntensity = 0.77
  }
  if (sky === 0) {
    sun.color.set(0xffc277)
    sun.intensity = 3.4
  }
  if (sky === 3) {
    sun.color.set(0xe3f0ff)
    sun.intensity = 2.85
  }
  const staticWorld = new T.Group()
  scene.add(staticWorld)
  forest(staticWorld, i, compact ? 75 : settings.res)
  staticWorld.traverse((o) => {
    o.updateMatrix()
    o.matrixAutoUpdate = false
  })
  trackShadows(scene, sun, compact ? 75 : settings.res)
  const smoke = driftSmoke(scene)

  const lamps = new T.Group()
  for (const d of [-1, 1]) {
    const beam = new T.SpotLight(0xe8f5ff, night ? 920 : 50, 58, 0.33, 0.6, 1.38)
    beam.position.set(0.73 * d, 0.72, -1.85)
    beam.target.position.set(1.9 * d, -0.56, -20)
    lamps.add(beam, beam.target)
  }
  scene.add(lamps)
  const vehicles = new Map(),
    trafficModels = new Map()
  for (const p of r.list) {
    // Reuse meshes, materials and textures throughout traffic instead of
    // generating an entire vehicle for every 95 m of road.
    const key = p.id + '-' + p.paint
    const source = p.traffic && trafficModels.get(key)
    let car = source ? source.clone() : vehicle(p, p === player)
    if (p.traffic && !source) trafficModels.set(key, car)
    if (p === player) {
      const brake = basic(0xe71021)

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
      car.userData.tag = name
    }
    if (!compact)
      car.traverse((o) => {
        if (o.isMesh && !o.material.transparent) {
          o.castShadow = true
          o.receiveShadow = true
        }
      })
    vehicles.set(p, car)
    scene.add(car)
  }
  const lights = [5, 24, 25, 26].includes(player.id) ? null : tailFx(vehicles.get(player), player, night)
  const { dash, draw: dashboard } = cabin(player, i)
  const driver = profile(player.id)
  camera.add(dash)
  scene.add(camera)
  let scale = adaptive ? 1 : settings.res / 100,
    lastDraw = 0,
    slowFrames = 0
  function update() {
    resize(scale, factor)
    bg.repeat.set(Math.min(1, camera.aspect * 0.31), 0.98)
  }
  update()
  const pass = settings.blur && !compact ? motion() : null
  window.addEventListener('resize', update)
  function draw(pov, clock, braking, audio = {}, orbit = 0, remainder = 0) {
    lights?.(braking, audio.flash || 0, clock)
    vehicles.get(player).userData.brake.color.set(braking ? 0xffdfd9 : 0xb80012)
    if (lastDraw && clock - lastDraw > Math.max(65, 1500 / settings.fps)) slowFrames++
    else slowFrames = Math.max(0, slowFrames - 1)
    if (adaptive && lastDraw) {
      const next = balance(clock - lastDraw)
      if (next !== factor) {
        factor = next
        update()
      }
    } else if (!adaptive && settings.res < 100 && slowFrames >= 8 && scale > 0.5) {
      scale = Math.max(0.5, scale - 0.2)
      update()
      slowFrames = 0
    }
    const delta = lastDraw ? Math.min(0.12, (clock - lastDraw) / 1000) : 0
    lastDraw = clock
    const p = player,
      s = p.s + p.v * remainder
    const internal = pov === 2 || pov === 3
    const slope = (road(i, s + 3) - road(i, s - 3)) / 6
    for (const [v, car] of vehicles) {
      const ahead = (v.s - s) * (pov === 4 ? -1 : 1)
      // Keep cars behind the chase camera from obscuring the player's car.
      car.visible =
        (Math.abs(orbit) > 0.25
          ? Math.abs(ahead) < (compact ? 165 : 260)
          : ahead < (compact ? 195 : 330) && ahead > -2.8) &&
        !(v !== p && !v.traffic && r.opt.ghost && Math.abs(ahead) < 4.75 && Math.abs(v.x - p.x) < 2.2) &&
        !v.left &&
        (v !== p || !internal)
      if (car.userData.tag) car.userData.tag.visible = ahead > 1 && ahead < 72
      if (!car.visible && v !== player) continue
      if (car.userData.wheels)
        for (const wheel of car.userData.wheels)
          wheel.rotation.x -= (v.v * delta) / (car.userData.radius || 0.38)
      if (car.userData.tail && v === p) car.userData.tail.color.set(v.light).multiplyScalar(braking ? 7 : 1.8)
      // Draw the exact substep pose. At 400 km/h 10ms would otherwise be a 1.1m jump.
      const distance = v.s + v.v * remainder
      car.position.set(road(i, distance) + v.x + v.vx * remainder, height(i, distance) + 0.025, -distance)
      car.rotation.set(
        Math.atan((height(i, v.s + 2) - height(i, v.s - 2)) / 4),
        -Math.atan((road(i, v.s + 2) - road(i, v.s - 2)) / 4 + v.vx * 0.012) - (v.slip || 0) - (v.spin || 0),
        -v.vx * 0.003,
        'YXZ',
      )
    }
    const lead = vehicles.get(p)
    if (sun.castShadow) {
      const focus = pov === 4 ? s - 12 : s + 14
      sun.target.position.set(road(i, focus), height(i, focus), -focus)
      sun.position.copy(sun.target.position)
      sun.position.x += sky === 0 ? -42 : 42
      sun.position.y += sky === 0 ? 32 : 52
      sun.position.z -= 41
    }
    if (!compact) scene.environmentRotation.y = Math.atan(slope) * 0.6
    lamps.position.copy(lead.position)
    lamps.quaternion.copy(lead.quaternion)
    smoke(lead, p, clock)
    const [back, up, look] = [
      [6.1, driver.upright ? 2.96 : 2.47, 11],
      [10.5, 5, 17],
      [0.2, driver.h * 0.89, 35],
      [-1.55, 0.93, 32],
      [-7, 2.75, -3],
    ][pov]
    const side = lead.position.x,
      bounce = p.hit > 0.15 ? Math.sin(clock * 0.11) * 0.05 : 0
    // Rotate the ordinary chase boom and its focal point together. With zero
    // swivel this is exactly the selected POV, including its height on a hill.
    const sin = Math.sin(orbit),
      cos = Math.cos(orbit)
    const boomX = -back * slope - p.slip * 1.53
    const bx = internal ? boomX : boomX * cos + back * sin
    const bz = internal ? back : back * cos - boomX * sin
    camera.position.set(side + bx, up + height(i, s - bz) + bounce, -s + bz)
    const toward = internal ? look - back : look
    const focusZ = toward * (cos + slope * sin)
    const focusX = toward * (slope * cos - sin)
    const dz = internal ? focusZ - back : focusZ
    camera.lookAt(side + (internal ? boomX : 0) + focusX, height(i, s + dz) + 0.52, -s - dz)
    // Keep the dashboard in the car while the driver looks to either side.
    dash.rotation.y = -orbit
    if (pov !== 2 && pov !== 4) camera.rotateZ(-p.slip * 0.058)
    const targetFov =
      (pov === 2 ? 72 : 56) +
      p.v * (pov === 2 ? 0.065 : 0.126) +
      Math.abs(p.slip) * 6 +
      (camera.aspect < 1 ? 18 : 0)
    camera.fov = delta ? T.MathUtils.damp(camera.fov, targetFov, 9, delta) : targetFov
    camera.updateProjectionMatrix()
    dash.visible = pov === 2
    if (dash.visible) dashboard(clock, p.v, audio, p.vx)
    bg.offset.set(
      (1 - bg.repeat.x) * 0.5 + slope * 0.34 - orbit / Math.PI,
      -0.12 - ((height(i, s + dz) - height(i, s)) / Math.abs(look)) * 0.62,
    )
    if (pass && scale >= 0.75) pass.draw(scene, camera, p.v)
    else renderer.render(scene, camera)
  }
  return {
    draw,
    close: () => {
      window.removeEventListener('resize', update)
      close()
      pass?.close()
      bg.dispose()
    },
  }
}
