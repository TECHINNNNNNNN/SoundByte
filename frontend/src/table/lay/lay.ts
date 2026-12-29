import type { Place } from '../places/places.ts'

// The CSS that lays a flat sheet of `w` by `h` pixels onto four corners, so it lies on the table like the paper under it.
export function lay(w: number, h: number, corners: Place['at']) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = corners
  const [dx1, dx2, sx] = [x1 - x2, x3 - x2, x0 - x1 + x2 - x3]
  const [dy1, dy2, sy] = [y1 - y2, y3 - y2, y0 - y1 + y2 - y3]

  // How much it gets smaller towards the back, across and down
  const d = dx1 * dy2 - dx2 * dy1
  const g = (sx * dy2 - dx2 * sy) / d
  const k = (dx1 * sy - sx * dy1) / d

  const across = [x1 - x0 + g * x1, y1 - y0 + g * y1, 0, g].map((n) => n / w)
  const down = [x3 - x0 + k * x3, y3 - y0 + k * y3, 0, k].map((n) => n / h)
  return `matrix3d(${[...across, ...down, 0, 0, 1, 0, x0, y0, 0, 1].join()})`
}
