import test from 'node:test'
import assert from 'node:assert/strict'
import { timeLeft } from './timeLeft.js'

const usual = [10_000, 5_000, 25_000]

test('counts the finished steps and the time in this one', () => {
  assert.deepEqual(timeLeft(usual, 1, 0), { secondsLeft: 40, percent: 0 })
  assert.deepEqual(timeLeft(usual, 2, 1_000), { secondsLeft: 29, percent: 28 })
  assert.deepEqual(timeLeft(usual, 3, 5_000), { secondsLeft: 20, percent: 50 })
})

test('a late step waits at its end instead of eating into the next one', () => {
  assert.deepEqual(timeLeft(usual, 1, 60_000), { secondsLeft: 30, percent: 25 })
})

test('never says it is done', () => {
  assert.deepEqual(timeLeft(usual, 3, 60_000), { secondsLeft: 0, percent: 95 })
})

test('gives no time when there is nothing to go by', () => {
  assert.deepEqual(timeLeft(null, 1, 9_000), { secondsLeft: null, percent: 0 })
  assert.deepEqual(timeLeft(null, 3, 9_000), { secondsLeft: null, percent: 67 })
})
