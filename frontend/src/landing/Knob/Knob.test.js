import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('./Knob.module.css', import.meta.url)).toString()
const FINGERTIP = 44

// the button's width in photo pixels, inside one of the media rules
const widthIn = (rule) => Number(css.split(`@media (${rule})`)[1].match(/--w: (\d+);/)[1])

test('a fingertip fits on small phones held upright', () => {
  const width = widthIn('max-aspect-ratio: 5/6')
  for (const [w, h] of [[320, 568], [375, 553], [390, 664]]) {
    const pixel = Math.max(w / 2440, h / 3660, Math.min(w / 1600, h / 2960))
    assert.ok(width * pixel >= FINGERTIP, `${w}x${h}: ${width * pixel}`)
  }
})

test('and held sideways', () => {
  const width = widthIn('max-height: 500px')
  for (const [w, h] of [[667, 320], [844, 340]]) {
    const pixel = Math.min(w, h * 2.085) / 3840
    assert.ok(width * pixel >= FINGERTIP, `${w}x${h}: ${width * pixel}`)
  }
})
