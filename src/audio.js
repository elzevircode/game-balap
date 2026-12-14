import stereo from './stereo.json' with { type: 'json' }
import { asset } from './assets.js'
import { clamp } from './game.js'
import { powertrain, voices, weights } from './powertrain.js'
import banks from './banks.json' with { type: 'json' }

let ctx, out, motor, fx, music, song, requested, session, previewFrame
let muted = localStorage.sound === 'off'
let mix = { engineVol: 88, effectsVol: 72, musicVol: 60 }
const buffers = new Map(),
  fetching = new Map()
const legacy = ['engine', 'impact', 'skid']
const effects = ['air', 'rubber', 'pop0', 'pop1', 'pop2', 'clunk', 'dump', 'spool', 'exh', ...legacy]
function gain(output, level = 1) {
  const node = ctx.createGain()
  node.gain.value = level
  node.connect(output)
  return node
}
function target(param, value, time = 0.035) {
  param.setTargetAtTime(value, ctx.currentTime, time)
}
export function soundMix(settings) {
  for (const key of Object.keys(mix))
    if (Number.isFinite(settings[key])) mix[key] = clamp(settings[key], 0, 100)
  if (!ctx) return
  target(motor.gain, mix.engineVol * 0.011)
  target(fx.gain, mix.effectsVol * 0.009)
  target(music.gain, mix.musicVol * 0.006)
}
function load(name) {
  if (buffers.has(name)) return Promise.resolve(buffers.get(name))
  if (fetching.has(name)) return fetching.get(name)
  const ext =
    ['paddock', 'victory', ...legacy].includes(name) || (!window.ApexLAN && stereo.includes(name))
      ? 'ogg'
      : 'flac'
  const job = fetch(asset('./audio/' + name + '.' + ext))
    .then((r) => {
      if (!r.ok) throw Error('HTTP ' + r.status)
      return r.arrayBuffer()
    })
    .then((data) => ctx.decodeAudioData(data))
    .then((data) => {
      // Only keep the active car, one recent car, exhaust and the small effects.
      buffers.set(name, data)
      const recent = [...buffers.keys()].filter((id) => voices.includes(id) && id !== session?.name)
      while (recent.length > 2) buffers.delete(recent.shift())
      return data
    })
    .catch((e) => console.warn('Audio ' + name, e.message))
    .finally(() => fetching.delete(name))
  fetching.set(name, job)
  return job
}
export function soundtrack(name) {
  if (!ctx || name === requested) return
  requested = name
  if (song) {
    target(song.volume.gain, 0, 0.045)
    song.source.stop(ctx.currentTime + 0.25)
    song = null
  }
  if (!name) return
  load(name).then((buffer) => {
    if (!buffer || requested !== name || song) return
    const source = ctx.createBufferSource()
    const volume = gain(music, 0)
    source.buffer = buffer
    source.loop = true
    source.connect(volume)
    target(volume.gain, name === 'victory' ? 1.35 : 0.92, 0.11)
    source.onended = () => {
      source.disconnect()
      volume.disconnect()
    }
    source.start()
    song = { volume, source }
  })
}
export function startAudio() {
  if (!ctx) {
    if (!window.AudioContext) return
    try {
      ctx = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' })
    } catch {
      try {
        ctx = new AudioContext()
      } catch {
        return
      }
    }
    out = gain(ctx.destination, muted ? 0 : 0.88)
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -9
    limiter.knee.value = 8
    limiter.ratio.value = 12
    limiter.attack.value = 0.003
    limiter.release.value = 0.145
    limiter.connect(out)
    motor = gain(limiter)
    fx = gain(limiter)
    music = gain(limiter)
    soundMix(mix)
    effects.forEach(load)
    soundtrack('paddock')
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ctx.suspend().catch(() => {})
      else ctx.resume().catch(() => {})
    })
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
}
export function toggle() {
  startAudio()
  muted = !muted
  localStorage.sound = muted ? 'off' : 'on'
  if (ctx) target(out.gain, muted ? 0 : 0.88, 0.015)
}
export const quiet = () => muted
export function tone(hz, len = 0.12, type = 'sine', level = 0.17, delay = 0, end = hz, output = fx) {
  if (!ctx) return
  const o = ctx.createOscillator(),
    g = gain(output, 0),
    t = ctx.currentTime + delay
  o.type = type
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(end, t + len)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(level, t + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g)
  o.start(t)
  o.stop(t + len)
}
export function sample(name, vol = 0.55, rate = 1, output = fx) {
  if (!buffers.has(name)) return
  const s = ctx.createBufferSource(),
    g = gain(output, vol)
  s.buffer = buffers.get(name)
  s.playbackRate.value = rate
  s.connect(g)
  s.start()
  if (name === 'skid') {
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
    s.stop(ctx.currentTime + 0.65)
  }
}
export function horn() {
  for (const f of [390, 493]) tone(f, 0.52, 'sawtooth', 0.17)
}
function filter(output, type, freq, q = 0.7) {
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  f.connect(output)
  return f
}
function pan(output, value) {
  const p = ctx.createStereoPanner()
  p.pan.value = value
  p.connect(output)
  return p
}
function loop(name, dest, index = 0) {
  const source = ctx.createBufferSource(),
    volume = gain(dest, 0)
  source.buffer = buffers.get(name)
  source.loop = true
  if (index) {
    const table = banks[name]
    source.loopStart = table[index - 1] / 48000
    source.loopEnd = table[index] / 48000
  }
  source.connect(volume)
  source.start(0, source.loopStart)
  return { source, volume }
}
function stop(voice) {
  target(voice.volume.gain, 0, 0.012)
  voice.source.stop(ctx.currentTime + 0.085)
}
function channel(dest) {
  const current = new Map()
  return {
    mix(name, rpm, level) {
      const bands = (banks[name]?.length || 1) - 1
      const active = new Set()
      if (buffers.has(name) && level > 0.0001) {
        for (const [n, weight] of bands ? weights(rpm, bands) : [[0, 1]]) {
          const key = name + n
          active.add(key)
          if (!current.has(key)) current.set(key, loop(name, dest, n))
          const v = current.get(key)
          target(v.source.playbackRate, clamp(rpm / (n ? n * 1000 : 1000), 0.42, 2.5), 0.036)
          target(v.volume.gain, level * weight, 0.026)
        }
      }
      for (const [k, v] of current)
        if (!active.has(k)) {
          stop(v)
          current.delete(k)
        }
    },
    close() {
      current.forEach(stop)
      current.clear()
    },
  }
}
export function raceAudio(active, id = 0) {
  cancelAnimationFrame(previewFrame)
  if (session) {
    for (const v of session.channels) v.close()
    const old = session
    // Close the feedback path even when the browser has suspended its audio clock.
    old.echo.disconnect()
    session = null
  }
  if (!active) return soundtrack('paddock')
  startAudio()
  soundtrack(null)
  if (!ctx) return
  const name = voices[id],
    limit = (banks[name].length - 1) * 1000
  load(name)
  const cabin = filter(motor, 'lowpass', 15400)
  const bass = filter(cabin, 'lowshelf', 153)
  bass.gain.value = 3.3
  const intake = filter(pan(cabin, -0.15), 'lowpass', 3400)
  const pipe = filter(pan(bass, 0.13), 'lowpass', 5500)
  const echo = ctx.createDelay(0.5)
  echo.delayTime.value = 0.095
  pipe.connect(echo)
  const walls = gain(cabin, 0)
  echo.connect(walls)
  const other = pan(fx, 0)
  const channels = [intake, pipe, pan(cabin, -0.24), fx, fx, other].map(channel)
  session = {
    channels,
    name,
    id,
    limit,
    gear: 1,
    rpm: 960,
    gas: 0,
    last: ctx.currentTime,
    cut: 0,
    flash: 0,
    lastPop: -1,
    seq: 0,
    echo,
    walls,
    cabin,
    intake,
    pipe,
    other,
  }
}
export function rev(
  v,
  gas,
  {
    staged = false,
    slip = 0,
    equal = false,
    cockpit = false,
    near = null,
    walls = false,
    preview = null,
  } = {},
) {
  const a = session
  if (!a) return { gear: 1, rpm: 0, load: 0, flash: 0 }
  const now = ctx.currentTime,
    dt = clamp(now - a.last, 0.001, 0.25)
  a.last = now
  const state = powertrain(a.id, v, a.gear, gas, staged, equal, slip)
  const up = state.gear > a.gear,
    release = a.gas && !gas
  if (state.gear !== a.gear) {
    sample('clunk', 0.48, up ? 1 : 0.83)
    a.cut = now + (up ? 0.113 : 0.055)
  }
  if (a.name !== 'ev' && (up || release) && a.rpm > a.limit * 0.56 && now - a.lastPop > 0.22) {
    sample('pop' + (a.seq++ % 3), 0.66, 0.92 + 0.08 * (a.seq % 3), motor)
    if (state.turbo) sample('dump', 0.43, 1.04, motor)
    a.lastPop = now
  }
  a.gear = state.gear
  a.gas = gas
  const goal = Math.max(950, (preview ?? state.load) * a.limit)
  a.rpm += (goal - a.rpm) * (1 - Math.exp(-dt * (up ? 26 : gas ? 14 : 8)))
  const load = a.rpm / a.limit,
    drive = now < a.cut ? 0.19 : gas ? 1 : 0.41
  const [engine, exhaust, spool, air, tyres, rival] = a.channels
  const speed = clamp(v / 106, 0, 1)
  target(a.cabin.frequency, cockpit ? 2350 : 16000)
  target(a.intake.frequency, 920 + drive * 7800 + load * 3400)
  target(a.pipe.frequency, 660 + drive * 4200 + load * 2800)
  target(a.walls.gain, walls ? 0.29 : 0.057, 0.12)
  if (buffers.has(a.name)) engine.mix(a.name, a.rpm, 0.37 + drive * 0.66)
  else engine.mix('engine', 550 + 1120 * load, 0.64)
  exhaust.mix('exh', Math.max(930, load * 8900), a.name === 'ev' ? 0 : 0.27 + 0.58 * drive + load * 0.18)
  spool.mix('spool', 650 + load * 810, state.turbo ? load * load * drive * 0.18 : 0)
  air.mix('air', 570 + speed * 740, speed * speed * 0.4)
  tyres.mix('rubber', 610 + speed * 1060, speed * 0.24 + Math.abs(slip) * 0.35)
  if (near) {
    target(a.other.pan, clamp(near.x * 0.28, -1, 1), 0.07)
    rival.mix(
      'exh',
      clamp((1650 + near.v * 57) * (1 - near.dv / 390), 970, 8800),
      0.47 * (1 - near.distance / 45) ** 2,
    )
  } else rival.mix('exh', 1000, 0)
  return { gear: a.gear, rpm: Math.round(a.rpm), load, flash: clamp(1 - (now - a.lastPop) / 0.128, 0, 1) }
}
export function audition(id, element) {
  raceAudio(true, id)
  if (!session) return
  const current = session,
    started = performance.now()
  function frame(t) {
    if (current !== session) return
    const sec = (t - started) / 1000
    if (sec > 4.4 || !element.isConnected) {
      raceAudio(false)
      element.textContent = 'Tes suara mesin'
      element.disabled = false
      return
    }
    const pulse = Math.max(0, Math.sin((sec - 0.45) * Math.PI * 1.08))
    const data = rev(0, +(pulse > 0.05), { preview: 0.11 + pulse * 0.85 })
    element.textContent = data.rpm + ' RPM'
    previewFrame = requestAnimationFrame(frame)
  }
  element.disabled = true
  previewFrame = requestAnimationFrame(frame)
}
export function fanfare() {
  soundtrack('victory')
  tone(165, 1.4, 'sine', 0.6, 0, 42)
  for (let j = 0; j < 4; j++) tone(110, 0.2, 'triangle', 0.42, j * 0.27, 52)
  for (const hz of [293.66, 440, 587, 740]) tone(hz, 2.1, 'triangle', 0.24, 0.94)
  ;[293.66, 369.99, 440, 587, 740, 880].forEach((f, i) => tone(f, 1, 'triangle', 0.45, i * 0.135))
}
