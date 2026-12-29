import { PHOTOS, type SceneName } from '../places/places.ts'

const LOW = 500 // Pixels. In a lower window, like a phone on its side, you scroll instead.

export interface Scene {
  name: SceneName
  /** How many pixels of the screen one unit of the photo is. */
  scale: number
  left: number
  top: number
  /** How tall the page is. Taller than the window means you scroll. */
  height: number
}

// Which photo suits a window, and how it lies in it. It fills the window, unless that would cut off something you need.
export function fit(across: number, high: number): Scene {
  const name = across / high < 0.8 ? 'tall' : 'wide'
  const { w, h, end, keep } = PHOTOS[name]
  const scrolls = name === 'tall' || high < LOW

  const scale = Math.min(
    Math.max(across / w, high / h),
    across / (keep.right - keep.left),
    scrolls ? Infinity : high / (keep.bottom - keep.top),
  )

  const besides = across - w * scale // Below zero when the photo is wider than the window
  const middle = across / 2 - ((keep.left + keep.right) / 2) * scale
  const left = besides > 0 ? besides / 2 : Math.min(0, Math.max(besides, middle))

  // Too tall: the empty marble goes first, then the wall, and last the lower edge of the order book.
  // Too low: it lies at the bottom.
  const above = high - h * scale
  const marble = (h - end) * scale
  const top = above > 0 ? above : scrolls ? 0 : Math.max(-keep.top * scale, Math.min(0, above + marble))

  return { name, scale, left, top, height: scrolls ? Math.max(high, h * scale) : high }
}
