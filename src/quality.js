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
    if (!dt || dt > 1500) return scale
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

// Exact critically damped spring. The angle and velocity both remain continuous
// on release, including when a drag is reversed midway through a return.
export function swivel() {
  let angle = 0,
    velocity = 0
  return (target, dt) => {
    const omega = target ? 24 : 11
    const error = angle - target
    const c = velocity + omega * error
    const decay = Math.exp(-omega * dt)
    angle = target + (error + c * dt) * decay
    velocity = (velocity - omega * c * dt) * decay
    if (Math.abs(angle - target) < 0.0002 && Math.abs(velocity) < 0.002) {
      velocity = 0
      angle = target
    }
    return angle
  }
}

// Avoid a skipped refresh every few frames on displays running just below
// the configured frame rate (59.94 Hz, 89.9 Hz, etc.).
export function frameClock(fps) {
  const period = 1000 / fps
  let due
  return (now) => {
    if (due === undefined || now - due >= period) due = now
    if (now < due - 0.8) return false
    due = Math.abs(now - due) < 0.8 ? now + period : due + period
    return true
  }
}
