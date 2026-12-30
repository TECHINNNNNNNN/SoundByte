import { hills } from '../hills/hills.js'

const sideways = hills(4)
const upAndDown = hills(5)

// Makes clean letters look written by hand: every stroke bends a little, and the pen decides
// how strong the ink is at each spot. Takes the pixels of a canvas and returns new ones.
export function wear({ data, width, height }, { color, by, bend, strength }) {
  const out = new Uint8ClampedArray(data.length)
  const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16))
  const reach = Math.ceil(by / 2) + 1

  const inkAt = (x, y) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : data[(y * width + x) * 4 + 3] / 255)
  const isEmpty = (x, y) => !(
    inkAt(x, y) || inkAt(x - reach, y) || inkAt(x + reach, y) || inkAt(x, y - reach) || inkAt(x, y + reach)
  )

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (isEmpty(x, y)) continue

      // Where this bit of ink would have been without the bend, mixed from the four pixels around it
      const fromX = x + (sideways(x * bend, y * bend) - 0.5) * by
      const fromY = y + (upAndDown(x * bend, y * bend) - 0.5) * by
      const left = Math.floor(fromX), top = Math.floor(fromY)
      const u = fromX - left, v = fromY - top
      const ink =
        (inkAt(left, top) * (1 - u) + inkAt(left + 1, top) * u) * (1 - v) +
        (inkAt(left, top + 1) * (1 - u) + inkAt(left + 1, top + 1) * u) * v

      out.set([...rgb, 255 * strength(ink, x, y)], (y * width + x) * 4)
    }
  }
  return out
}
