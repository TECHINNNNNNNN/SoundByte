import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('./Menu.module.css', import.meta.url)).toString()
const FINGERTIP = 44

// the heights of the links on the stool, in photo pixels, inside one of the media rules
const heightsIn = (rule) => {
  const [block] = css.split(`@media (${rule})`)[1].split('@media')
  return [...block.matchAll(/--h: (\d+);/g)].map(([, height]) => Number(height))
}

test('a fingertip fits on small phones held upright', () => {
  const heights = heightsIn('max-aspect-ratio: 5/6')
  assert.equal(heights.length, 2)
  for (const [w, h] of [[320, 568], [375, 553], [390, 664]]) {
    const pixel = Math.max(w / 2440, h / 3660, Math.min(w / 1600, h / 2960))
    for (const height of heights) assert.ok(height * pixel >= FINGERTIP, `${w}x${h}: ${height * pixel}`)
  }
})

test('and held sideways', () => {
  const heights = heightsIn('max-height: 500px')
  assert.equal(heights.length, 2)
  for (const [w, h] of [[667, 320], [844, 340]]) {
    const pixel = Math.min(w, h * 2.085) / 3840
    for (const height of heights) assert.ok(height * pixel >= FINGERTIP, `${w}x${h}: ${height * pixel}`)
  }
})
