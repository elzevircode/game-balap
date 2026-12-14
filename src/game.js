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
      // Resolve the lateral impulse now, spread longitudinal scrub over the next frames.
      if (p.hit <= 0) p.scrub = Math.min(8, (p.scrub || 0) + Math.max(0, p.v - body.velocity.z) * 0.3)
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
  ['Chevrolet Corvette C8', 312, 12, 2],
  ['Ford Mustang GT', 266, 10.4, 1],
  ['Audi R8 V10', 330, 12.4, 0],
  ['BMW M4 Competition', 290, 11.5, 1],
  ['Dodge Challenger SRT', 326, 11.9, 1],
  ['Lamborghini Urus', 305, 10.3, 5],
  ['Honda NSX', 307, 12.1, 2],
  ['Mazda RX-7 FD', 259, 9.7, 3],
  ['Subaru BRZ', 226, 8.7, 1],
  ['Ferrari F40', 324, 11.7, 4],
  ['Jaguar E-Type', 241, 8.1, 3],
  ['Ford GT', 347, 12.3, 0],
  ['Lotus Evija', 350, 14.2, 4],
  ['Suzuki Jimny', 155, 5.5, 5],
  ['Range Rover Sport', 290, 10.1, 5],
  ['Nissan Skyline GT-R R34', 285, 10.7, 1],
  ['Shelby Cobra 427', 266, 10.3, 3],
  ['Mazda MX-5 ND', 219, 8.6, 3],
  ['BMW M3 E30', 248, 9.5, 1],
  ['Mitsubishi Lancer Evo X', 252, 10.4, 1],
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
  '#fb5411',
  '#3b83a4',
  '#b3b8c5',
  '#cfec46',
  '#913bdd',
  '#edff9a',
  '#ff5149',
  '#f5cc1e',
  '#2047e1',
  '#e31a16',
  '#236a52',
  '#1762a9',
  '#70eda7',
  '#a2b281',
  '#dcdfed',
  '#3d82fc',
  '#1c3d84',
  '#af123b',
  '#eee6cd',
  '#ac343e',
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
  ['Victoria Lights', 'Hong Kong', 3280, 2, 0x1f3745, 'city', 5, 1.05],
  ['Bow Valley', 'Banff', 4200, 1, 0x597746, 'pine', 13, 1.53],
  ['Ningaloo Coast', 'Australia', 2360, 1, 0xd3bb85, 'palm', 4, 0.84],
  ['Han River', 'Seoul', 3080, 2, 0x1f2635, 'city', 5, 1.35],
  ['Sandstone Arch', 'Utah', 3860, 0, 0xb25c34, 'rock', 11, 1.2],
  ['Lembah Kabut', 'Sumatra', 3400, 3, 0x284936, 'jungle', 15, 1.68],
  ['Tower Bridge', 'London', 2740, 0, 0x64686f, 'bridge', 5, 0.85],
  ['Kasbah', 'Marrakech', 2960, 0, 0xb57944, 'rock', 7, 1.38],
  ['Aurora Run', 'Lapland', 4100, 2, 0xa9b8ce, 'pine', 8, 1.12],
  ['Highland Mist', 'Skotlandia', 4400, 3, 0x617047, 'tree', 14, 1.54],
  ['Marina Lights', 'Singapura', 2520, 2, 0x2f3949, 'city', 3, 1.26],
  ['Sugarloaf Coast', 'Rio de Janeiro', 3680, 0, 0x798243, 'palm', 9, 1.27],
  ['Patagonia', 'Chile', 4500, 3, 0x605f42, 'pine', 16, 1.47],
  ['Pudong Sprint', 'Shanghai', 2040, 0, 0x474d58, 'city', 4, 0.91],
  ['Balloon Valley', 'Kapadokia', 3820, 0, 0xba815c, 'rock', 13, 1.21],
  ['Sudirman Twilight', 'Jakarta', 3180, 0, 0x49535d, 'city', 4, 1.38],
  ['Milford Sound', 'Selandia Baru', 4380, 1, 0x335c37, 'jungle', 14, 1.56],
  ['Dune Runner', 'Sahara', 4080, 0, 0xe0ab5a, 'rock', 10, 0.8],
  ['Port Vell', 'Barcelona', 2240, 1, 0xd7c88e, 'palm', 3, 1.04],
  ['Arctic Descent', 'Lofoten', 3920, 3, 0xe7efff, 'pine', 17, 1.4],
  ['Petronas Nights', 'Kuala Lumpur', 3540, 2, 0x31304c, 'city', 4, 1.42],
]
export const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
// Each route has a landmark family, road-edge colour, corner sequence and
// elevation trend. Stations use C2 interpolation, avoiding seams at high speed.
export const routes = [
  ['gallery', '#da4731', [0, 3, -2, 4, -4, 2, -3, 1], 1],
  ['marina', '#28dfcf', [0, -3, -3, 1, 1, 3, 0], 0],
  ['neon', '#ff368a', [0, 0, 4, 0, -3, 2, -1, -4, 0], 0],
  ['gallery', '#48bdea', [0, -2, 4, -3, 2, -4, 1, 4, -3, 1], -1],
  ['arches', '#ff813b', [0, 4, -3, 0, 3, -4, 2, 1], 1],
  ['temple', '#ffb220', [0, 2, -3, 3, -2, -2, 4, -1], 0],
  ['suspension', '#eb4c27', [0, -1, 0, 0, 1, -4, 3, 0], 0],
  ['skyline', '#ffd55c', [0, 0, 3, 1, -3, -3, 0, 0, 4, 0], 0],
  ['wind', '#c992f0', [0, 2, -1, 4, 1, -3, 2, -3, 0], 1],
  ['truss', '#49d2e9', [0, -3, 3, -4, 4, -2, 0, 4, -3, 3, 0], -1],
  ['marina', '#36a3df', [0, 2, -4, 3, -4, 2, 1], -1],
  ['torii', '#f16887', [0, -4, 2, 0, -2, 4, 1, -3], 0],
  ['arches', '#ff5520', [0, 4, 1, -4, 2, 0, 3, -3, 4, -2, 4], 1],
  ['marina', '#e03748', [0, 3, -2, 2, -4, 3, 3, -3, 2, 0], 0],
  ['gallery', '#9acf73', [0, -4, 3, -2, 3, 0, -4, 2, -4, 3, -1], 1],
  ['lantern', '#ff533a', [0, -1, 0, 4, 1, -3, 3, -4, 0, 2], 0],
  ['lodge', '#e66032', [0, 4, -2, 1, -2, -3, 3, -4, 4, -1, 3, -3, 0], 1],
  ['marina', '#fbb257', [0, 1, 1, -3, -1, 4, 1, 0], 0],
  ['truss', '#4bd4ff', [0, 3, 0, -3, 4, -2, -2, 4, -3, 0], 0],
  ['arches', '#f09349', [0, -4, 1, -3, 4, 0, -2, 2, 4, -3, 4, 2], 0],
  ['temple', '#83e6b6', [0, -3, 4, -1, 4, -3, 0, 4, -4, 2, -3, 1], 1],
  ['castle', '#339fd3', [0, 1, -1, 0, 1, 3, 1, -4, 0], 0],
  ['castle', '#e9a558', [0, -4, 2, -4, 3, 0, 4, 0, -1, 2], 0],
  ['lodge', '#54efc1', [0, 1, 3, -4, 1, -2, 4, 1, -4, 3, -1, 4], 0],
  ['wind', '#ccd77a', [0, 3, -3, 2, -2, 4, -4, 3, -2, 3, -4, 0, 3], 1],
  ['neon', '#ae62fa', [0, 3, -4, 3, 0, 4, -2, 0, 2], 0],
  ['marina', '#f5d346', [0, 4, -4, 2, -3, 0, 3, -4, 1, 1, -2], -1],
  ['wind', '#64b8b1', [0, 1, -4, 2, 3, -3, 4, -3, 3, -4, 2, 3, -1, 3], -1],
  ['skyline', '#e45156', [0, 0, -3, 3, -1, -2, 2], 0],
  ['balloons', '#e88c3f', [0, -1, 4, -3, 3, 0, -3, 4, -4, 2, -1, 1], 1],
  ['skyline', '#ff612a', [0, -4, 3, 1, -2, 4, -3, 1, -4, 2, 0], 0],
  ['truss', '#44c8c3', [0, 3, -4, 1, -2, 4, 0, 2, -4, 4, -3, 4, -3], -1],
  ['balloons', '#e6cf91', [0, -3, -3, 0, 4, 1, -2, -4, 1, 1], 0],
  ['marina', '#3b9bd1', [0, 1, -2, 4, -3, 1, 2, -1], 0],
  ['gallery', '#84d7ff', [0, -3, 4, -4, 1, -3, 1, 4, -4, 3, -4, 3, 0], -1],
  ['skyline', '#4de5cf', [0, 1, -4, 2, -3, 4, -1, -3, 2, -4, 2, 0], 0],
]
function station(i, s) {
  const shape = routes[i][2]
  const t = clamp(s / tracks[i][2], 0, 1) * (shape.length - 1)
  const n = Math.min(shape.length - 2, Math.floor(t)),
    f = t - n
  return shape[n] + (shape[n + 1] - shape[n]) * f * f * f * (10 + f * (-15 + f * 6))
}
export function road(i, s) {
  const f =
    [1, 0.81, 1.12, 0.94, 0.86, 1.18, 0.7, 0.85, 1.21, 1, 0.97, 1.1, 0.94, 1.13, 1.04][i] ??
    0.79 + ((i * 13) % 42) / 100
  return (
    station(i, s) * 8.8 +
    tracks[i][7] *
      0.74 *
      (Math.sin((s / 139) * f) * 31 +
        Math.sin(s / 69 + i) * 9 +
        Math.cos(s / (230 + 7 * i) + i) * 44 +
        Math.sin(s / (41 + i) + i * 2) * 3)
  )
}
export function height(i, s) {
  return (
    tracks[i][6] *
    (0.85 * Math.sin(s / (99 + (i % 7) * 5) + i) +
      0.32 * Math.cos(s / 61) +
      routes[i][3] * (s / tracks[i][2] - 0.5) * 1.38)
  )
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
    wing: [0, 3, 6, 7, 10, 12, 18, 19, 21, 23, 27, 30, 31].includes(id),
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
    spin: 0,
    spinHold: 0,
    spinCooldown: 0,
    driftMeters: 0,
    top: 0,
    hit: 0,
    scrub: 0,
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
  if (opt.practice) {
    const race = initRace({ ...opt, traffic: false }, [me])
    race.list[0].x = 0
    return race
  }
  const used = new Set([me.paint])
  return initRace(opt, [
    me,
    ...['Niko', 'Sierra', 'Arka', 'Lucas', 'Enzo', 'Kira', 'Ryo'].map((name, i) => {
      const pool = cars.flatMap((car, id) =>
        car[1] >= [0, 0, 185, 220, 255, 285, 315, 330][opt.level] && id !== me.id ? [id] : [],
      )
      let id = pool[(i + opt.track + 1) % pool.length]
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
// Score racing lines at the driver's reaction interval. Penalise a lane
// blocked now or at the predicted point of overtaking, including cross traffic.
function plan(p, list, opt, time) {
  if (time < (p.rethink || 0)) return
  const skill = opt.level / 7
  p.rethink = time + 0.325 - 0.242 * skill + p.ai * 0.004
  const ahead = 10 + p.v * (0.32 + skill * 0.44)
  const bend = curve(opt.track, p.s + ahead),
    next = curve(opt.track, p.s + ahead * 1.7)
  const apex = clamp(bend * 710, -4.9, 4.9)
  const line = apex * skill + (1 - skill) * Math.sin(p.s / 167 + p.ai * 9) * 5
  const nearby = list.filter(
    (q) =>
      q !== p &&
      (!opt.ghost || q.traffic) &&
      !q.left &&
      !q.finish &&
      q.s - p.s >= -10 &&
      q.s - p.s < 20 + p.v * 1.3,
  )
  let best = Infinity
  for (const lane of [-6, -3, 0, 3, 6]) {
    let cost = Math.abs(lane - line) * 0.65 + Math.abs(lane - p.x) * 0.39 + (lane === p.lane ? -0.87 : 0)
    for (const q of nearby) {
      const gap = q.s - p.s,
        rate = p.v - q.v
      const eta = clamp(gap / Math.max(3, rate), 0, 1.15)
      if (gap > 12 + Math.max(0, rate) * (skill + 0.38)) continue
      if (gap < -5 && rate > 0) continue
      const clearance = Math.abs(lane - q.x - clamp(q.vx || 0, -4, 4) * eta * 0.48)
      if (clearance < 2.6) cost += (3 - clearance) * (3 + 13 * skill)
      if (gap < 6 && gap > -6 && (lane - q.x) * (p.x - q.x) < 0) cost += 25
    }
    if (cost < best) {
      best = cost
      p.lane = lane
    }
  }
  const turn = Math.max(Math.abs(bend), 0.72 * Math.abs(next))
  const pace = 40 + opt.level * 9.15 - p.ai * (1.07 - 0.59 * skill)
  p.target = Math.min(pace, Math.sqrt((13 + skill * 18) / Math.max(0.0001, turn)))
  for (const q of nearby) {
    const gap = q.s - p.s
    if (gap > 0 && gap < 6 + Math.max(0, p.v - q.v) * 0.41 && Math.abs(q.x - p.x) < 2.05 && p.v > q.v) {
      p.target = Math.min(p.target, q.v)
    }
  }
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
    const skill = opt.level / 7,
      target = p.target ?? 45
    gas = p.v < target ? 0.645 + 0.355 * skill : 0
    brake = p.v > target + 2 ? Math.min(1, (p.v - target) * 0.077) : 0
    const force = 6 + Math.min(6, p.v * 0.09)
    const anticipation = curve(opt.track, p.s + skill * p.v * 0.118)
    const aim = ((p.lane ?? p.x) - p.x) * (1.48 + skill * 1.14) - p.vx * 0.19
    steer = clamp((aim + anticipation * p.v * p.v * (0.28 + skill * 0.08)) / force, -1, 1)
  }
  p.v = clamp(
    p.v +
      dt *
        (gas * accel * (1 - 0.6 * (p.v / vmax) ** 3) - brake * 24 - grade * 8 - 1.36 - 0.00025 * p.v * p.v),
    0,
    vmax,
  )
  if (p.scrub > 0) {
    const loss = p.scrub * -Math.expm1(-dt * 3.1)
    p.v = Math.max(0, p.v - loss)
    p.scrub = p.scrub - loss < 0.01 ? 0 : p.scrub - loss
  }
  const grip = Math.min(1, p.v * 0.21)
  const sliding = input.drift && p.v > 11 && !p.ai
  // A sustained power slide winds up a full spin. Momentum carries the car
  // down the road but the tyres scrub speed and the driver loses lateral grip.
  p.spinCooldown = Math.max(0, p.spinCooldown - dt)
  const winding = sliding && gas && Math.abs(steer) > 0.76 && !p.spinCooldown && Math.abs(p.x) < 6.7
  p.spinHold = winding ? p.spinHold + dt : 0
  if (p.spinHold > 0.46) {
    p.spinDir = Math.sign(steer)
    p.spinCooldown = 2.6
    p.spinHold = 0
  }
  const progress = clamp((2.6 - p.spinCooldown) / 1.12, 0, 1)
  const spinning = p.spinCooldown > 1.48
  p.spin = spinning ? p.spinDir * 2 * Math.PI * progress * progress * (3 - 2 * progress) : 0
  if (spinning) p.v *= Math.exp(-dt * (0.26 + 0.37 * Math.abs(Math.sin(p.spin))))
  const yaw = sliding ? steer * clamp(p.v / 45, 0.34, 1) * 0.62 : 0
  p.slip += (yaw - p.slip) * (1 - Math.exp(-dt * (sliding ? 6 : 4.4)))
  if (Math.abs(p.slip) > 0.12) p.driftMeters += p.v * dt
  const lateral = spinning
    ? -p.x * 1.25 + Math.sin(p.spin) * 3
    : steer * (6 + Math.min(6, p.v * 0.09)) * grip - k * p.v * p.v * 0.36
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
      p.scrub = Math.min(8, (p.scrub || 0) + Math.abs(p.vx) * 0.36 + 0.55)
      p.hit = 0.38
    }
    p.x = Math.sign(p.x) * 7.3
    p.vx *= -0.5
  }
  p.top = Math.max(p.top, p.v)
}
export function tick(r, controls, dt) {
  if (r.end) return
  dt = Math.min(dt, (r.opt.limit ?? Infinity) - r.t)
  r.t += dt
  if (r.t < 0) return
  for (const p of r.list) {
    p.hit = Math.max(0, p.hit - dt)
    if (p.finish || p.left) continue
    if (p.traffic) {
      p.s += p.v * dt
      continue
    }
    if (p.ai) plan(p, r.list, r.opt, r.t)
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
        (r.opt.ghost && !a.traffic && !b.traffic) ||
        Math.abs(a.x - b.x) >= 2 ||
        Math.abs(a.s - b.s) >= 4.45
      )
        continue
      if (a.s > b.s) [a, b] = [b, a]
      if (a.traffic && b.v < a.v) continue
      if (b.s - a.s > 2.8) {
        if (a.v > b.v) {
          impact(a, b, false)
          // Deflect the trailing car toward the nearest open side, even on a dead-centre hit.
          // Do not teleport it backwards or repeatedly drain speed against a slower obstacle.
          const dir = Math.abs(b.x) > 5.25 ? -Math.sign(b.x) : a.x < b.x ? -1 : 1
          if (!a.traffic) {
            a.vx = dir * Math.max(6, Math.abs(a.vx))
            a.x = clamp(a.x + dir * Math.min(0.88, (a.v - b.v) * dt), -7.35, 7.35)
          }
        }
        if (!a.traffic && !b.traffic && Math.abs(a.x - b.x) < 1.7) a.s = Math.max(a.s - a.v * dt, b.s - 4.45)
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
        a.scrub = Math.min(8, a.scrub + a.v * 0.014)
      }
      if (!b.traffic && b.hit <= 0) {
        b.hit = 0.32
        b.scrub = Math.min(8, b.scrub + b.v * 0.014)
      }
    }
  const racers = r.list.filter((p) => !p.traffic)
  r.end = r.t >= r.opt.limit || racers.every((p) => p.finish || p.left || p.ai)
}
export const ranks = (r) =>
  r.list
    .filter((p) => !p.traffic)
    .sort(
      (a, b) =>
        Number(!!a.left) - Number(!!b.left) || (a.finish || Infinity) - (b.finish || Infinity) || b.s - a.s,
    )
