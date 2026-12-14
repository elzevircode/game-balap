import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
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

export { surface, tex, basic, phong, mesh, box, bar, batch }
