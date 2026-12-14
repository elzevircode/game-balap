import stereo from './stereo.json' with { type: 'json' }
import { cars, clamp } from './game.js'

// Ordered by garage ID, in sync with the frame tables in banks.json.
export const voices = [
  'b-v8',
  'su-low',
  'v8f',
  'su-mid',
  'v12d',
  'su-oe',
  'tsp',
  'su-sz',
  'tsu',
  'gv8',
  'ct-v8',
  'b-i6r',
  ...stereo,
]
const limits = [0.235, 0.37, 0.51, 0.65, 0.78, 0.895, 1]
export function powertrain(id, v, previous, gas, staged, equal = false, slip = 0) {
  const speed = (v * 3.6) / (equal ? 350 : cars[id][1])
  let gear = previous || 1
  while (gear < limits.length && speed > limits[gear - 1] * 0.985) gear++
  while (gear > 1 && speed < limits[gear - 2] * 0.87) gear--
  const load = staged
    ? 0.12 + gas * 0.61
    : Math.max(0.115 + gas * 0.105, speed / limits[gear - 1]) + Math.abs(slip) * 0.155
  return {
    gear,
    load: clamp(load, 0, 1),
    turbo: [0, 1, 2, 6, 7, 8, 9, 11, 15, 16, 17, 18, 19, 21, 23, 26, 27, 31].includes(id),
  }
}
// Adjacent recordings are pitch-matched, then mixed on an equal-power curve.
export function weights(rpm, bands) {
  const k = clamp(rpm / 1000, 1, bands),
    i = Math.floor(k)
  const t = (k - i) * Math.PI * 0.5
  const list = [[i, Math.cos(t)]]
  if (k > i) list.push([i + 1, Math.sin(t)])
  return list
}
