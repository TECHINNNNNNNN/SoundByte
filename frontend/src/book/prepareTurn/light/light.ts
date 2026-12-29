import type { Slice } from '../bend/bend'

const THROUGH = 0.22 // the part of the light that shines through old paper
const BOUNCED = 0.35 // light that reaches a spot in the shadow anyway
const FLASH = (3 / 5) * Math.PI // on the camera, a little to the left

// Light comes from everywhere in front of the book, but most of it from the flash.
const RAYS = Array.from({ length: 72 }, (_, i) => {
  const angle = ((i + 0.5) / 72) * Math.PI
  return {
    x: Math.cos(angle),
    z: Math.sin(angle),
    strength: 0.5 * Math.sin(angle) + Math.exp(-(((angle - FLASH) / 0.45) ** 2)),
  }
})

const falling = (nx: number, nz: number) =>
  RAYS.reduce((sum, { x, z, strength }) => sum + strength * Math.max(0, nx * x + nz * z), 0)
const FLAT = falling(0, 1)

// How bright the turning page is where it stands at this angle. 1 is as bright as when it lies flat.
export function lightOnPage(angle: number, side: 'front' | 'back') {
  const sign = side === 'front' ? 1 : -1
  const nx = -Math.sin(angle) * sign
  const nz = Math.cos(angle) * sign
  return (falling(nx, nz) * (1 - THROUGH) + falling(-nx, -nz) * THROUGH) / (FLAT * (1 - THROUGH))
}

// How bright the paper below is at x, in the shadow of the turning page.
export function lightBelow(x: number, page: Slice[]) {
  const reaching = RAYS.reduce((sum, ray) => {
    const blocked = page.some((from, i) => {
      const to = page[i + 1]
      if (!to) return false
      // which side of the ray the two ends of this slice are on
      const a = (from.x - x) * ray.z - from.z * ray.x
      const b = (to.x - x) * ray.z - to.z * ray.x
      if (a > 0 === b > 0) return false
      return from.z + ((to.z - from.z) * a) / (a - b) > 0.002
    })
    return blocked ? sum : sum + ray.strength * ray.z
  }, 0)
  return BOUNCED + (1 - BOUNCED) * (reaching / FLAT)
}
