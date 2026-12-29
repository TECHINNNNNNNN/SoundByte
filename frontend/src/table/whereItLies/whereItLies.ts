/** Where a paper lies on the table, in px of the window: the middle of its top edge, its size, and how it's turned. */
export interface Spot {
  x: number
  y: number
  width: number
  height: number
  angle: number
}

const MARGIN = { side: 26, top: 19 } // px of the photo, around what's written on a bill
const MOST = 20 // degrees. The cover of the order book is written on sideways, and a paper shouldn't spin.

// Finds the paper on the table that opens this address. Null when it isn't a paper, like the teapot, or when it's gone.
export function whereItLies(table: Element, path: string): Spot | null {
  // The slip under the telephone can open the same paper, but the paper's own place comes later
  const link = [...table.querySelectorAll('a')].filter((a) => a.getAttribute('href') === path).at(-1)
  const sheet = link?.closest<HTMLElement>('[data-sheet]')
  if (!sheet) return null

  // The sheet is written twice as big and then laid flat on the table, so ask where its corners ended up
  const laid = new DOMMatrix(getComputedStyle(sheet).transform)
  const { left, top } = sheet.offsetParent!.getBoundingClientRect()
  const unit = 2 * parseFloat(getComputedStyle(table).getPropertyValue('--unit'))
  const on = (x: number, y: number) => {
    const point = laid.transformPoint(new DOMPoint(x, y))
    return { x: left + point.x / point.w, y: top + point.y / point.w }
  }
  const [side, edge] = [MARGIN.side * unit, MARGIN.top * unit]
  const from = on(-side, -edge)
  const to = on(sheet.offsetWidth + side, -edge)
  const bottom = on(sheet.offsetWidth / 2, sheet.offsetHeight + edge)

  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI
  if (Math.abs(angle) > MOST) return null
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
  return {
    x: (middle.x + bottom.x) / 2, // Some bills lie a bit slanted
    y: middle.y,
    width: Math.hypot(to.x - from.x, to.y - from.y),
    height: Math.hypot(bottom.x - middle.x, bottom.y - middle.y),
    angle,
  }
}
