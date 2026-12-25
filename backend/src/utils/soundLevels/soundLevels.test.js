import test from 'node:test'
import assert from 'node:assert/strict'
import { soundLevels, RATE, STEP } from './soundLevels.js'

test('measures every 20 milliseconds', () => {
  assert.equal(soundLevels(new Float32Array(RATE)).length, 50)
  assert.equal(soundLevels(new Float32Array(STEP - 1)).length, 0)
})

test('half as loud is 6 decibels less, and silence is far below both', () => {
  const [loud, half, silent] = [1, 0.5, 0].map(level => soundLevels(new Float32Array(STEP).fill(level))[0])
  assert.equal(loud, 0)
  assert.ok(Math.abs(half + 6.02) < 0.01)
  assert.equal(silent, -90)
})
