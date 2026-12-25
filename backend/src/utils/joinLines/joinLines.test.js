import test from 'node:test'
import assert from 'node:assert/strict'
import { joinLines } from './joinLines.js'
import { RATE } from '../soundLevels/soundLevels.js'

const line = (speaker, volume, seconds = 2) => ({ speaker, sound: new Float32Array(seconds * RATE).fill(volume) })
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} should be about ${b}`)

test('keeps every line, in order, with a pause in between', () => {
  const whole = joinLines([line('HOST', 0.1), line('GUEST', 0.2), line('GUEST', 0.2)])
  near(whole.length / RATE, 2 + 0.3 + 2 + 0.4 + 2 + 0.8)
  near(whole[RATE], 0.1)
  near(whole[2.15 * RATE], 0)
  near(whole[3 * RATE], 0.2)
})

test("grows into a louder line instead of jumping, but only in the same person's voice", () => {
  const same = joinLines([line('HOST', 0.1), line('HOST', 0.2, 3)])
  assert.ok(same[2.4 * RATE] < 0.15)
  near(same[4.5 * RATE], 0.2)

  const other = joinLines([line('HOST', 0.1), line('GUEST', 0.2, 3)])
  near(other[Math.round(2.31 * RATE)], 0.2)
})

test('leaves a softer line alone', () => {
  near(joinLines([line('HOST', 0.2), line('HOST', 0.1)])[2.4 * RATE], 0.1)
})
