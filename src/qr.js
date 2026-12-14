import jsQR from 'jsqr'
import { readLink } from './online.js'

export function invitation(raw) {
  if (typeof raw !== 'string' || raw.length > 2048) return null
  const value = raw.trim()
  const code = /^[A-Z2-9]{6}$/i
  if (code.test(value)) return { room: value.toUpperCase(), server: '' }
  try {
    const url = new URL(value)
    if (url.protocol === 'apexrush:') {
      const link = readLink(value)
      return link?.room ? link : null
    }
    const room = url.searchParams.get('room')?.trim()
    if (
      !['https:', 'http:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      !room ||
      !code.test(room)
    )
      return null
    return { room: room.toUpperCase(), server: url.origin }
  } catch {
    return null
  }
}

// Prefer the hardware decoder when available. jsQR also handles screenshots,
// small codes within a full-size phone photo, and browsers without Shape Detection.
export function scanner() {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  let native
  try {
    native = new BarcodeDetector({ formats: ['qr_code'] })
  } catch {}
  return async (el, live = false) => {
    const w = el.videoWidth || el.naturalWidth,
      h = el.videoHeight || el.naturalHeight
    if (!w || !h) return
    if (native) {
      try {
        const results = await native.detect(el)
        if (results.length) return results[0].rawValue
      } catch {
        native = null
      }
    }
    // Keep square pixels and add a clean margin even around tightly cropped codes.
    const short = Math.min(w, h)
    const passes = live
      ? [
          [short, short, 680],
          [w, h, 900],
        ]
      : [
          [w, h, 1280],
          [short * 0.65, short * 0.65, 1024],
          [w, h, 2100],
        ]
    for (const [cw, ch, size] of passes) {
      const scale = Math.min(3, size / Math.max(cw, ch))
      const width = Math.round(cw * scale),
        height = Math.round(ch * scale)
      canvas.width = width + 64
      canvas.height = height + 64
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.imageSmoothingEnabled = scale < 1
      ctx.drawImage(el, (w - cw) / 2, (h - ch) / 2, cw, ch, 32, 32, width, height)
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const result = jsQR(pixels.data, pixels.width, pixels.height, {
        inversionAttempts: live ? 'dontInvert' : 'attemptBoth',
      })
      if (result) return result.data
    }
  }
}
