import test from 'node:test'
import assert from 'node:assert/strict'
import { tidySound } from './tidySound.js'
import { soundLevels, RATE } from '../soundLevels/soundLevels.js'

// Silence, a steady tone, silence (in seconds)
const tone = (before, long, after, volume = 0.1) => {
  const sound = new Float32Array((before + long + after) * RATE)
  for (let i = before * RATE; i < (before + long) * RATE; i++) sound[i] = volume * Math.sin(i / 20)
  return sound
}
const middle = sound => soundLevels(sound)[25]

test('cuts the silence off both ends', () => {
  const line = tidySound(tone(1, 2, 1.5), -16)
  assert.ok(Math.abs(line.length / RATE - 2) < 0.1, `${line.length / RATE} s`)
})

test('keeps the pause in the middle', () => {
  const sound = new Float32Array(3 * RATE)
  sound.set(tone(0, 1, 0)), sound.set(tone(0, 1, 0), 2 * RATE)
  assert.ok(tidySound(sound, -16).length / RATE > 2.9)
})

test('cuts off a breath before or after the words, but keeps a quieter word', () => {
  const pair = (first, second) => {
    const sound = new Float32Array(3 * RATE)
    sound.set(tone(0, 1, 0, first)), sound.set(tone(0, 1, 0, second), 2 * RATE)
    return tidySound(sound, -16).length / RATE
  }
  assert.ok(pair(0.3, 0.02) < 1.1)
  assert.ok(pair(0.02, 0.3) < 1.1)
  assert.ok(pair(0.3, 0.08) > 2.9)
})

test('makes a quiet and a loud line the same loudness', () => {
  for (const volume of [0.01, 0.1, 0.9]) {
    assert.ok(Math.abs(middle(tidySound(tone(0.5, 2, 0.5, volume), -16)) + 16) < 0.5)
  }
})

test('never goes past the loudest a file can hold', () => {
  const sound = tone(0, 1, 0, 0.05)
  for (let i = 5000; i < 5050; i++) sound[i] = 0.9
  assert.ok(Math.max(...tidySound(sound, -10).map(Math.abs)) < 1)
})

test('refuses silence, so an empty line never goes out', () => {
  assert.throws(() => tidySound(new Float32Array(RATE), -16), /silent/)
  assert.throws(() => tidySound(new Float32Array(0), -16), /silent/)
})
