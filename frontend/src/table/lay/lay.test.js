import test from 'node:test'
import assert from 'node:assert/strict'
import { BILLS } from '../places/places.ts'
import { lay } from './lay.ts'

// where a point of the flat sheet ends up
const move = (css, x, y) => {
  const m = css.slice(9, -1).split(',').map(Number)
  const depth = m[3] * x + m[7] * y + m[15]
  return [(m[0] * x + m[4] * y + m[12]) / depth, (m[1] * x + m[5] * y + m[13]) / depth]
}

const near = (point, x, y) => assert.ok(Math.hypot(point[0] - x, point[1] - y) < 1e-6, `${point} is not ${x},${y}`)

test('every corner of the sheet lands on its corner in the photo', () => {
  for (const { w, h, at } of BILLS) {
    const css = lay(w, h, at)
    near(move(css, 0, 0), at[0], at[1])
    near(move(css, w, 0), at[2], at[3])
    near(move(css, w, h), at[4], at[5])
    near(move(css, 0, h), at[6], at[7])
  }
})

test('a sheet that lies straight only moves', () => {
  near(move(lay(10, 20, [5, 5, 15, 5, 15, 25, 5, 25]), 5, 10), 10, 15)
})
