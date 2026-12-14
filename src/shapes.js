// Approximate proportions in metres. Axle spacing, cabin stations (base of A
// pillar, roof leading edge, trailing edge, deck), profile, lighting and wheels.
// Stations run from the front bumper (0) to the rear bumper (1).
export const shapes = [
  [4.58, 1.95, 1.19, 2.67, 0.23, 0.41, 0.57, 0.78, 'mid', 'arc', 10], // P1
  [4.54, 2.04, 1.21, 2.71, 0.24, 0.43, 0.57, 0.8, 'mid', 'bar', 8], // Chiron
  [4.61, 1.98, 1.21, 2.65, 0.27, 0.44, 0.58, 0.76, 'mid', 'circle', 5],
  [4.57, 1.85, 1.28, 2.46, 0.32, 0.46, 0.59, 0.91, 'fast', 'bar', 10],
  [4.78, 2.03, 1.14, 2.7, 0.2, 0.42, 0.56, 0.82, 'wedge', 'arrow', 5],
  [4.4, 1.73, 1.67, 2.75, 0.22, 0.39, 0.91, 0.989, 'van', 'rise', 7],
  [4.61, 2.03, 1.21, 2.7, 0.23, 0.42, 0.55, 0.73, 'wedge', 'hook', 9],
  [4.71, 1.9, 1.37, 2.78, 0.32, 0.46, 0.65, 0.86, 'coupe', 'four', 6],
  [4.61, 2.04, 1.17, 2.8, 0.26, 0.42, 0.54, 0.74, 'mid', 'trio', 7],
  [4.55, 1.94, 1.29, 2.63, 0.414, 0.55, 0.68, 0.91, 'long', 'oval', 10],
  [4.51, 1.97, 1.07, 2.77, 0.21, 0.395, 0.54, 0.74, 'pod', 'hook', 6],
  [4.38, 1.85, 1.29, 2.47, 0.35, 0.5, 0.61, 0.86, 'fast', 'arc', 5],
  [4.63, 1.93, 1.23, 2.72, 0.25, 0.42, 0.575, 0.805, 'wedge', 'split', 5],
  [4.79, 1.92, 1.38, 2.72, 0.356, 0.49, 0.635, 0.88, 'muscle', 'claw', 10],
  [4.43, 1.94, 1.24, 2.65, 0.261, 0.432, 0.61, 0.83, 'mid', 'split', 5],
  [4.79, 1.89, 1.39, 2.86, 0.336, 0.455, 0.66, 0.87, 'coupe', 'hook', 8],
  [5.03, 1.92, 1.46, 2.95, 0.334, 0.46, 0.67, 0.84, 'muscle', 'oval', 5],
  [5.11, 2.02, 1.64, 3, 0.265, 0.41, 0.731, 0.955, 'suv', 'arrow', 9],
  [4.49, 1.94, 1.215, 2.63, 0.232, 0.426, 0.58, 0.815, 'wedge', 'arc', 10],
  [4.29, 1.76, 1.23, 2.425, 0.357, 0.506, 0.641, 0.92, 'fast', 'four', 5],
  [4.265, 1.775, 1.31, 2.575, 0.33, 0.483, 0.66, 0.86, 'coupe', 'arc', 10],
  [4.36, 1.97, 1.124, 2.45, 0.256, 0.431, 0.61, 0.88, 'wedge', 'four', 5],
  [4.45, 1.66, 1.22, 2.44, 0.467, 0.55, 0.69, 0.956, 'long', 'oval', 24],
  [4.76, 2, 1.11, 2.71, 0.245, 0.427, 0.53, 0.815, 'pod', 'circle', 10],
  [4.46, 2, 1.12, 2.68, 0.234, 0.39, 0.562, 0.79, 'pod', 'loop', 5],
  [3.64, 1.645, 1.72, 2.25, 0.327, 0.405, 0.95, 0.993, 'box', 'low', 5],
  [4.95, 2.04, 1.82, 3, 0.279, 0.414, 0.864, 0.984, 'suv', 'bar', 12],
  [4.6, 1.785, 1.36, 2.665, 0.34, 0.456, 0.67, 0.813, 'notch', 'four', 6],
  [3.96, 1.73, 1.22, 2.29, 0.468, 0.536, 0.543, 0.55, 'open', 'circle', 5],
  [3.915, 1.735, 1.23, 2.31, 0.403, 0.527, 0.54, 0.55, 'open', 'circle', 8],
  [4.345, 1.68, 1.37, 2.56, 0.342, 0.434, 0.666, 0.79, 'notch', 'split', 15],
  [4.495, 1.81, 1.48, 2.65, 0.301, 0.44, 0.708, 0.85, 'notch', 'arc', 12],
]
export function profile(id) {
  const [length, width, h, axles, a, b, c, d, form, lights, spokes] = shapes[id]
  const upright = ['van', 'suv', 'box'].includes(form)
  const angular = ['notch', 'muscle', 'box', 'van'].includes(form)
  const exotic = ['mid', 'wedge', 'pod'].includes(form)
  const vintage = [22, 28, 30].includes(id)
  const radius = upright ? 0.374 : vintage ? 0.315 : Math.min(0.367, width * 0.181)
  const end = length / 2
  const tailHeight = h * (upright ? 0.595 : angular ? 0.664 : form === 'open' ? 0.627 : 0.695)
  const tailWidth = width * 0.5 * (angular ? 0.92 : form === 'long' ? 0.719 : 0.843)
  return {
    id,
    length,
    width,
    h,
    axles,
    a,
    b,
    c,
    d,
    form,
    lights,
    spokes,
    angular,
    exotic,
    upright,
    vintage,
    radius,
    end,
    tailHeight,
    tailWidth,
    right: [5, 7, 11, 18, 19, 20, 25, 27, 29, 31].includes(id),
  }
}
const lerp = (a, b, f) => a + (b - a) * Math.min(1, Math.max(0, f))
export function section(p, u) {
  const {
    width,
    h,
    length,
    axles,
    end,
    radius,
    form,
    angular,
    upright,
    exotic,
    a,
    b,
    c,
    d,
    tailHeight,
    tailWidth,
  } = p
  const z = u * length - end
  const axleDist = Math.abs(Math.abs(z) - axles / 2)
  const arch = radius + 0.038
  const gap = Math.sqrt(Math.max(0, arch * arch - axleDist * axleDist))
  const sill = upright ? 0.22 : 0.125
  const bottom = lerp(sill, radius + gap, (arch + 0.015 - axleDist) / 0.022)
  const fender = Math.exp(-Math.pow(axleDist / 0.55, 2))
  const nose = angular ? 0.91 : form === 'wedge' ? 0.77 : form === 'long' ? 0.59 : 0.74
  const indent = form === 'pod' ? 0.22 : exotic ? 0.108 : angular ? 0.014 : 0.051
  const w =
    width *
    0.5 *
    (1 - indent * (1 - fender)) *
    lerp(nose / (1 - indent), 1, Math.sin((Math.min(1, u / 0.184) * Math.PI) / 2)) *
    lerp(tailWidth / (width * 0.5 * (1 - indent)), 1, Math.sin((Math.min(1, (1 - u) / 0.158) * Math.PI) / 2))
  const bonnet = lerp(
    h * (upright ? 0.564 : angular ? 0.54 : form === 'wedge' ? 0.359 : 0.406),
    h * (upright ? 0.63 : 0.634),
    Math.pow(u / a, 0.72),
  )
  const belt = lerp(bonnet, tailHeight, (u - a) / (1 - a))
  const top = belt + fender * (upright ? 0.015 : exotic ? 0.03 : 0.018)
  const shoulder = Math.max(top - 0.054 + fender * (exotic ? 0.166 : angular ? 0.038 : 0.108), bottom + 0.055)
  const linear = Math.max(0, Math.min((u - a) / (b - a), (d - u) / (d - c), 1))
  // A curved fastback and a raked windscreen join the roof with a soft tangent.
  const archFactor = angular ? 0.28 : form === 'fast' ? 0.95 : exotic ? 0.82 : 0.71
  const rise = lerp(linear, Math.sin((linear * Math.PI) / 2), archFactor)
  const mid = lerp(top, h, rise)
  const archRoof = Math.sin(Math.PI * Math.min(1, Math.max(0, (u - a) / (d - a))))
  const roof = mid - (upright ? 0.022 : 0.105) * (1 - archRoof) * rise
  const taper = form === 'pod' ? 0.625 : exotic ? 0.753 : upright ? 0.968 : 0.889
  const side = w * taper
  const narrow = lerp(side * 0.982, side * (upright ? 0.876 : angular ? 0.838 : 0.763), rise)
  return { w, z, bottom, shoulder, top, roof, side, narrow }
}
// Cross sections are shared by the detailed and reduced meshes so the profile
// and stance don't pop when using a cheaper opponent model.
export function bodyPoints(p, steps) {
  const rows = []
  for (let j = 0; j <= steps; j++) {
    const { w, z, bottom, shoulder: y, top: t } = section(p, j / steps)
    const side = [
      [0.89 * w, bottom],
      [0.97 * w, bottom + 0.012],
      [w, bottom + (y - bottom) * 0.35],
      [1.002 * w, bottom + (y - bottom) * 0.76],
      [0.988 * w, y - 0.017],
      [0.961 * w, y + 0.011],
      [0.893 * w, y + 0.03],
      [0.79 * w, y + 0.021],
      [0.688 * w, 0.52 * y + 0.48 * t],
      [0.58 * w, t - 0.009],
      [0.32 * w, t + 0.003],
    ]
    rows.push(
      [...side, [0, t + 0.01], ...[...side].reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y, z]),
    )
  }
  return rows
}
