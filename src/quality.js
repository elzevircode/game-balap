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
