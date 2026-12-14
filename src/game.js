import { Body, Box, Vec3 } from 'cannon-es'
// Constrain the rigid bodies to the local road plane. Keep solver state out of network snapshots.
const bodies = new WeakMap()
const hull = new Box(new Vec3(1, 0.6, 2.225))
function bodyFor(p) {
  if (!bodies.has(p))
    bodies.set(
      p,
      new Body({
        mass: p.traffic ? 0 : p.id === 5 ? 1520 : 1380,
        shape: hull,
        fixedRotation: true,
        linearDamping: 0,
      }),
    )
  const body = bodies.get(p)
  body.force.setZero()
  body.position.set(p.x, 0, p.s)
  body.velocity.set(p.vx, 0, p.v)
  return body
}
function impact(a, b, side) {
  const left = bodyFor(a),
    right = bodyFor(b)
  const normal = side ? new Vec3(a.x > b.x ? 1 : -1, 0, 0) : new Vec3(0, 0, -1)
  const closing = left.velocity.vsub(right.velocity).dot(normal)
  const speed = Math.max(0, -closing * 1.12 + (side ? 4 : 0))
  const j = normal.scale(speed / (left.invMass + right.invMass))
  left.applyImpulse(j)
  right.applyImpulse(j.negate())
  for (const [p, body] of [
    [a, left],
    [b, right],
  ])
    if (!p.traffic) {
      p.vx = clamp(body.velocity.x, -13, 13)
      p.v = Math.max(0, body.velocity.z)
    }
}
// World coordinates are metres. s is distance along the road, x is lane offset.
export const cars = [
  ['McLaren P1 GTR', 350, 12.3, 0],
  ['Bugatti Chiron', 420, 11.2, 1],
  ['Ferrari 488 Pista', 340, 12.9, 2],
  ['Porsche 911 GT3', 320, 12.6, 3],
  ['Lamborghini Aventador', 355, 12, 4],
  ['Toyota Avanza', 185, 6, 5],
  ['Koenigsegg Jesko', 440, 11.5, 0],
  ['Nissan GT-R', 315, 13, 1],
  ['Pagani Huayra', 370, 11.9, 2],
  ['Mercedes AMG GT', 330, 12, 3],
  ['Aston Martin Valkyrie', 380, 12.5, 4],
  ['Toyota Supra', 295, 11, 1],
]
export const paints = [
  '#ffb300',
  '#1274ff',
  '#ed253e',
  '#f6f9ff',
  '#29ce98',
  '#8996a3',
  '#ab66ff',
  '#04caf1',
  '#ee5c12',
  '#ee449d',
  '#242932',
  '#95e728',
]
export const levels = ['Pemula', 'Santai', 'Amatir', 'Terampil', 'Profesional', 'Master', 'Elite', 'Legenda']
export const tracks = [
  // title, locale, distance, sky, terrain, trees, hill, bends
  ['Alpine Rush', 'Italia', 2300, 0, 0x79603d, 'pine', 8, 1],
  ['Ocean Drive', 'Miami', 1800, 1, 0xe4c793, 'palm', 2, 0.75],
  ['Neon Express', 'Tokyo', 2600, 2, 0x293144, 'city', 3, 1.2],
  ['Glacier Pass', 'Swiss', 3100, 3, 0xddeaf2, 'pine', 14, 1.3],
  ['Red Canyon', 'Arizona', 2400, 0, 0xb15b31, 'rock', 9, 1.3],
  ['Emerald Run', 'Bali', 2100, 1, 0x366c36, 'jungle', 6, 1.45],
  ['Golden Gate', 'San Francisco', 3200, 0, 0x405865, 'bridge', 4, 0.7],
  ['Mirage Mile', 'Dubai', 4100, 0, 0xdabe82, 'city', 2, 0.6],
  ['Lavender Hills', 'Provence', 2700, 1, 0x876597, 'tree', 11, 1],
  ['Midnight Fjord', 'Norwegia', 3500, 2, 0x213e51, 'pine', 12, 1.5],
  ['Amalfi Sprint', 'Italia', 1900, 1, 0x988452, 'palm', 6, 1.35],
  ['Sakura Road', 'Kyoto', 2200, 3, 0x6e8150, 'sakura', 5, 1.1],
  ['Lava Ridge', 'Islandia', 3300, 0, 0x3e3231, 'lava', 10, 1.6],
  ['Riviera GT', 'Monako', 2800, 1, 0xa9ada4, 'city', 7, 1.5],
  ['Black Forest', 'Jerman', 3000, 3, 0x314a35, 'pine', 8, 1.7],
]
export const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
export function road(i, s) {
  const f = [1, 0.81, 1.12, 0.94, 0.86, 1.18, 0.7, 0.85, 1.21, 1, 0.97, 1.1, 0.94, 1.13, 1.04][i]
  return (
    tracks[i][7] *
    (Math.sin((s / 139) * f) * 31 +
      Math.sin(s / 69 + i) * 9 +
      Math.cos(s / (230 + 7 * i) + i) * 44 +
      Math.sin(s / (41 + i) + i * 2) * 3)
  )
}
export function height(i, s) {
  return tracks[i][6] * (Math.sin(s / 108 + i) + 0.42 * Math.cos(s / 61))
}
export function curve(i, s) {
  return (road(i, s + 10) - 2 * road(i, s) + road(i, s - 10)) / 100
}
export function ride(id = 0) {
  return {
    id,
    paint: paints[id],
    rim: '#c2c5c9',
    trim: '#16181d',
    glass: '#142334',
    light: '#fc1733',
    wing: id !== 5,
    stripe: false,
  }
}
export function initRace(opt, people) {
  let list = people.map((p, i) => ({
    ...p,
    s: -Math.floor(i / 3) * 6,
    x: ((i % 3) - 1) * 4,
    v: 0,
    vx: 0,
    slip: 0,
    driftMeters: 0,
    top: 0,
    hit: 0,
    finish: 0,
  }))
  if (opt.traffic)
    for (let s = 165, n = 1; s < tracks[opt.track][2]; s += 95, n++) {
      list.push({
        ...ride(n % 3 ? 5 : 7),
        paint: paints[(n + 4) % 12],
        traffic: true,
        s,
        x: (((n * 7) % 4) - 1.5) * 3.7,
        v: 13 + 7 * Math.sin(n),
        vx: 0,
        hit: 0,
      })
    }
  return { opt, list, t: -5, length: tracks[opt.track][2], end: false }
}
export function single(opt, me) {
  const used = new Set([me.paint])
  return initRace(opt, [
    me,
    ...['Niko', 'Sierra', 'Arka', 'Lucas', 'Enzo', 'Kira', 'Ryo'].map((name, i) => {
      let id = (i + opt.track + 1) % cars.length
      let paint = paints.find((c) => !used.has(c))
      used.add(paint)
      return {
        ...ride(id),
        paint,
        name: name.toLowerCase() === me.name.toLowerCase() ? name + '_AI' : name,
        ai: i + 1,
      }
    }),
  ])
}
export function drive(p, input, opt, dt) {
  const car = cars[p.id],
    vmax = (opt.equal ? 350 : car[1]) / 3.6
  const accel = opt.equal ? 12.3 : car[2],
    k = curve(opt.track, p.s)
  const grade = (height(opt.track, p.s + 2) - height(opt.track, p.s - 2)) / 4
  let steer = input.steer,
    gas = input.gas,
    brake = input.brake
  if (p.ai) {
    const target =
      Math.min(96, 38 + opt.level * 8.3 - p.ai * 1.1) * (1 - 0.15 * Math.abs(Math.sin(p.s / 150 + p.ai)))
    gas = p.v < target ? 0.61 + opt.level * 0.059 : 0
    brake = p.v > target + 2 ? 0.45 : 0
    const lane = Math.sin(p.s / 180 + p.ai * 9) * 5
    steer = clamp((lane - p.x) * 0.6 + k * p.v * p.v * 0.055, -1, 1)
  }
  p.v = clamp(
    p.v +
      dt *
        (gas * accel * (1 - 0.6 * (p.v / vmax) ** 3) - brake * 24 - grade * 8 - 1.36 - 0.00025 * p.v * p.v),
    0,
    vmax,
  )
  const grip = Math.min(1, p.v * 0.21)
  const sliding = input.drift && p.v > 11 && !p.ai
  const yaw = sliding ? steer * clamp(p.v / 45, 0.34, 1) * 0.62 : 0
  p.slip += (yaw - p.slip) * (1 - Math.exp(-dt * (sliding ? 6 : 4.4)))
  if (Math.abs(p.slip) > 0.12) p.driftMeters += p.v * dt
  const lateral = steer * (6 + Math.min(6, p.v * 0.09)) * grip - k * p.v * p.v * 0.36
  const body = bodyFor(p)
  // Rear tyres lose lateral grip under handbrake, retaining momentum during countersteer.
  body.applyForce(
    new Vec3(
      (lateral - p.vx) * (sliding ? 2.5 : 7) * body.mass,
      0,
      sliding ? -body.mass * (4 + Math.abs(p.slip) * 8) : 0,
    ),
  )
  body.integrate(dt, false, false)
  p.vx = body.velocity.x
  p.v = Math.max(0, body.velocity.z)
  p.x = body.position.x
  p.s = body.position.z
  if (Math.abs(p.x) > 7.35) {
    if (p.v > 15 && p.hit <= 0) {
      p.v *= 0.74
      p.hit = 0.38
    }
    p.x = Math.sign(p.x) * 7.3
    p.vx *= -0.5
  }
  p.top = Math.max(p.top, p.v)
}
export function tick(r, controls, dt) {
  if (r.end) return
  r.t += dt
  if (r.t < 0) return
  for (const p of r.list) {
    p.hit = Math.max(0, p.hit - dt)
    if (p.finish || p.left) continue
    if (p.traffic) {
      p.s += p.v * dt
      continue
    }
    drive(p, controls[p.name] || { gas: 0, steer: 0, brake: 0 }, r.opt, dt)
    if (p.s >= r.length) {
      p.finish = r.t - (p.s - r.length) / p.v
      p.s = r.length
      p.v = 0
    }
  }
  for (let i = 0; i < r.list.length; i++)
    for (let j = i + 1; j < r.list.length; j++) {
      let a = r.list[i],
        b = r.list[j]
      if (
        a.left ||
        b.left ||
        a.finish ||
        b.finish ||
        (a.traffic && b.traffic) ||
        Math.abs(a.x - b.x) >= 2 ||
        Math.abs(a.s - b.s) >= 4.45
      )
        continue
      if (a.s > b.s) [a, b] = [b, a]
      if (a.traffic && b.v < a.v) continue
      if (b.s - a.s > 2.8) {
        if (a.v > b.v) {
          const approach = a.v - b.v
          impact(a, b, false)
          // Crumple loss limits the speed transferred by a rear-end shunt.
          if (!a.traffic) a.v = Math.max(0, Math.min(a.v, b.v, a.v - approach * 0.28))
          if (!b.traffic) b.v = Math.max(0, b.v - approach * 0.29)
        }
        if (!a.traffic) a.s = b.s - 4.46
        else b.s = a.s + 4.46
      } else {
        impact(a, b, true)
        const dir = a.x > b.x ? 1 : -1
        if (!a.traffic) {
          a.x = clamp(a.x + dir * 0.15, -7.35, 7.35)
        }
        if (!b.traffic) {
          b.x = clamp(b.x - dir * 0.15, -7.35, 7.35)
        }
      }
      if (!a.traffic && a.hit <= 0) {
        a.hit = 0.32
        a.v *= 0.91
      }
      if (!b.traffic && b.hit <= 0) {
        b.hit = 0.32
        b.v *= 0.91
      }
    }
  const racers = r.list.filter((p) => !p.traffic)
  if (racers.some((p) => p.finish) && !r.cutoff) r.cutoff = r.t + 12
  r.end = r.t >= r.opt.limit || r.t >= r.cutoff || racers.every((p) => p.finish || p.left || p.ai)
}
export const ranks = (r) =>
  r.list
    .filter((p) => !p.traffic)
    .sort(
      (a, b) =>
        Number(!!a.left) - Number(!!b.left) || (a.finish || Infinity) - (b.finish || Infinity) || b.s - a.s,
    )
