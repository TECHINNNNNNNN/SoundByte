import test from 'node:test'
import assert from 'node:assert/strict'
import { cutAtPauses } from './cutAtPauses.js'
import { RATE } from '../soundLevels/soundLevels.js'

// Pretend speech: [seconds of talking, seconds of pause, ...]
function speech(...parts) {
  const sound = new Float32Array(Math.round(parts.reduce((a, b) => a + b, 0) * RATE))
  let at = 0
  parts.forEach((long, i) => {
    const end = at + Math.round(long * RATE)
    if (i % 2 === 0) for (let k = at; k < end; k++) sound[k] = 0.2 * Math.sin(k / 20)
    at = end
  })
  return sound
}
const thai = letters => ({ text: 'ก'.repeat(letters) })
const lengths = parts => parts.map(part => Math.round(part.length / RATE))

test('cuts between the lines, not at a short breath inside one', () => {
  // 3 s, then a line of 2 + 2 s with a breath in it, then 5 s
  const parts = cutAtPauses(speech(3, 1.2, 2, 0.4, 2, 1.2, 5), [thai(22), thai(33), thai(40)])
  assert.deepEqual(lengths(parts), [4, 6, 6])
})

test('uses the length of the words when a line has a long pause in the middle', () => {
  const lines = [thai(9), { text: `${'ก'.repeat(27)} <long pause> ${'ก'.repeat(9)}` }, thai(9)]
  const parts = cutAtPauses(speech(1.5, 1.2, 3, 1.2, 1.5, 1.2, 1.5), lines)
  assert.deepEqual(lengths(parts), [2, 7, 2])
})

test('gives back a single line whole', () => {
  assert.deepEqual(lengths(cutAtPauses(speech(2, 1, 2), [thai(36)])), [5])
})

test("says so when there aren't enough pauses, or a line is far too short or long", () => {
  assert.throws(() => cutAtPauses(speech(6), [thai(20), thai(20)]), /apart/)
  assert.throws(() => cutAtPauses(speech(0.3, 1.2, 12), [thai(40), thai(40)]), /apart/)
  assert.throws(() => cutAtPauses(new Float32Array(RATE), [thai(20), thai(20)]), /apart/)
})
