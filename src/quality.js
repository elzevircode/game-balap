// A fixed drawing buffer keeps Full HD independent of CSS pixels and browser zoom.
export function renderSize(width, height, scale, dpr, maxSide) {
  const w = Math.max(1, width),
    h = Math.max(1, height)
  const long = Math.max(w, h),
    short = Math.min(w, h)
  const ratio =
    scale === 1
      ? Math.max(1920 / long, 1080 / short)
      : scale > 1
        ? Math.min(3840 / long, 2160 / short)
        : Math.min(dpr * scale, 1920 / long)
  const bounded = Math.min(ratio, maxSide / long)
  return [Math.max(1, Math.round(w * bounded)), Math.max(1, Math.round(h * bounded))]
}

// Use a sustained sample window and asymmetric thresholds to avoid resizing
// framebuffer attachments repeatedly when close to the frame-time budget.
export function adaptiveScale(fps) {
  const target = 1000 / Math.min(60, fps)
  let frames = 0,
    late = 0,
    fast = 0,
    scale = 1,
    recover = 0
  return (dt) => {
    if (!dt || dt > 250) return scale
    frames++
    if (dt > target * 1.38) late++
    if (dt <= target * 1.09) fast++
    if (frames >= 40) {
      recover = fast >= 37 ? recover + 1 : 0
      if (late > 13) scale = Math.max(0.56, scale - 0.11)
      else if (recover >= 4) {
        scale = Math.min(1, scale + 0.055)
        recover = 0
      }
      frames = late = fast = 0
    }
    return scale
  }
}
