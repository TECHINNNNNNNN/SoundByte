const between = (a, b, how) => a + how * (b - a)
const smooth = t => t * t * t * (t * (t * 6 - 15) + 10)

// Smooth random hills between 0 and 1 (Perlin noise), the same every time for the same seed.
// Used wherever something should look uneven but not messy. More rounds add smaller hills on top.
export function hills(seed) {
  const order = Array.from({ length: 256 }, (_, i) => i)
  let state = seed * 7919 + 1
  for (let i = 255; i > 0; i--) {
    state = (state * 9301 + 49297) % 233280
    const j = Math.floor((state / 233280) * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const slopes = order.map(n => [Math.cos((n / 256) * Math.PI * 2), Math.sin((n / 256) * Math.PI * 2)])

  const height = (x, y) => {
    const left = Math.floor(x), top = Math.floor(y)
    const u = x - left, v = y - top
    const corner = (i, j) => {
      const [dx, dy] = slopes[order[(order[(left + i) & 255] + top + j) & 255]]
      return dx * (u - i) + dy * (v - j)
    }
    return between(
      between(corner(0, 0), corner(1, 0), smooth(u)),
      between(corner(0, 1), corner(1, 1), smooth(u)),
      smooth(v)
    )
  }

  return (x, y, rounds = 1) => {
    let sum = 0
    for (let i = 0; i < rounds; i++) sum += height(x * 2 ** i, y * 2 ** i) / 2 ** i
    return sum / 2 + 0.5
  }
}
