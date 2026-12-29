export const COLUMNS = 28

const CURL = 1.5 // radians between the spine and the free edge
const LEAD = 0.05 // how much earlier the bottom corner lifts than the middle

export interface Slice {
  /** To the right of the spine, for a page that is 1 wide. */
  x: number
  /** Out of the book, towards you. */
  z: number
  /** 0 lies flat on the right, half a circle lies flat on the left. */
  angle: number
}

const ease = (t: number) => t * t * (3 - 2 * t)

// The turning page seen from above, from the spine to its free edge. The edge goes first, and trails behind on the way down.
// `row` is 0 at the top of the page and 1 at the bottom.
export function bend(progress: number, swing: number, row = 0.5): Slice[] {
  const now = progress + LEAD * (row - 0.5) * 2 * Math.sin(Math.PI * progress)
  const turned = swing * ease(now)
  const curl = CURL * Math.sin(2 * Math.PI * now)

  let x = 0
  let z = 0
  return Array.from({ length: COLUMNS + 1 }, (_, i) => {
    // it can't go into the pages below it
    const angle = Math.min(swing, Math.max(0, turned + curl * (i / COLUMNS - 0.5)))
    const slice = { x, z, angle }
    x += Math.cos(angle) / COLUMNS
    z += Math.sin(angle) / COLUMNS
    return slice
  })
}
