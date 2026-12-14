import { asset } from './assets.js'
let ctx,
  out,
  engine,
  volume,
  beat = 0,
  racing = false,
  muted = localStorage.sound === 'off'
const buffers = {}
export function startAudio() {
  if (!ctx) {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.connect(ctx.destination)
    out.gain.value = muted ? 0 : 0.55
    for (const name of ['engine', 'impact', 'skid'])
      fetch(asset('./audio/' + name + '.ogg'))
        .then((r) => r.arrayBuffer())
        .then((b) => ctx.decodeAudioData(b))
        .then((b) => {
          buffers[name] = b
          if (name === 'engine' && racing) raceAudio(true)
        })
        .catch(() => {})
    setInterval(() => {
      if (muted || racing || ctx.state !== 'running') return
      const note = [55, 55, 82.4, 65.4, 49, 49, 73.4, 41.2][Math.floor(beat / 4) % 8]
      if (beat % 4 === 0) {
        tone(note, 0.82, 'triangle', 0.29)
        tone(note * 3, 1.35, 'sine', 0.055)
      }
      if (beat % 2 === 0) tone(86, 0.16, 'sine', 0.2, 0, 39)
      tone(note * [8, 6, 9, 12, 6, 8, 12, 9][beat % 8], 0.33, 'sine', 0.064)
      beat++
    }, 260)
  }
  if (ctx.state === 'suspended') ctx.resume()
}
export function toggle() {
  startAudio()
  muted = !muted
  localStorage.sound = muted ? 'off' : 'on'
  out.gain.value = muted ? 0 : 0.55
}
export const quiet = () => muted
export function tone(hz, len = 0.12, type = 'sine', gain = 0.17, delay = 0, end = hz) {
  if (!ctx) return
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + delay
  o.type = type
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(end, t + len)
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + len)
  o.connect(g).connect(out)
  o.start(t)
  o.stop(t + len)
}
export function sample(name, vol = 0.55, rate = 1) {
  if (!buffers[name]) return
  const s = ctx.createBufferSource(),
    g = ctx.createGain()
  s.buffer = buffers[name]
  s.playbackRate.value = rate
  g.gain.value = vol
  s.connect(g).connect(out)
  s.start()
  if (name === 'skid') {
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
    s.stop(ctx.currentTime + 0.65)
  }
}
export function horn() {
  for (const f of [390, 493]) tone(f, 0.52, 'sawtooth', 0.17)
}
export function raceAudio(active) {
  racing = active
  if (engine) {
    engine.stop()
    engine = null
  }
  if (!active || !buffers.engine) return
  engine = ctx.createBufferSource()
  engine.buffer = buffers.engine
  engine.loop = true
  volume = ctx.createGain()
  volume.gain.value = 0.16
  engine.playbackRate.value = 0.53
  engine.connect(volume).connect(out)
  engine.start()
}
export function rev(v, gas) {
  if (!engine) return
  const gear = Math.min(6, Math.floor(v / 15))
  engine.playbackRate.setTargetAtTime(
    0.56 + Math.min(1.6, (v - gear * 15) / 19 + gear * 0.14) + (gas ? 0.32 : 0),
    ctx.currentTime,
    0.09,
  )
  volume.gain.setTargetAtTime(gas ? 0.8 : 0.29, ctx.currentTime, 0.08)
}
export function fanfare() {
  tone(165, 1.4, 'sine', 0.6, 0, 42)
  for (let j = 0; j < 4; j++) tone(110, 0.2, 'triangle', 0.42, j * 0.27, 52)
  for (const hz of [293.66, 440, 587, 740]) tone(hz, 2.1, 'triangle', 0.24, 0.94)
  ;[293.66, 369.99, 440, 587, 740, 880].forEach((f, i) => tone(f, 1, 'triangle', 0.45, i * 0.135))
}
