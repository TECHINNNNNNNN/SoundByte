import test from 'node:test'
import assert from 'node:assert/strict'
import { timeLeft } from './timeLeft.js'

const usual = [10_000, 5_000, 25_000]

test('counts the finished steps and the time in this one', () => {
  assert.equal(timeLeft(usual, 1, 0), 40)
  assert.equal(timeLeft(usual, 2, 1_000), 29)
  assert.equal(timeLeft(usual, 3, 5_000), 20)
})

test('a late step waits at its end instead of eating into the next one', () => {
  assert.equal(timeLeft(usual, 1, 60_000), 30)
  assert.equal(timeLeft(usual, 3, 60_000), 0)
})

test('gives no time when there is nothing to go by', () => {
  assert.equal(timeLeft(null, 1, 9_000), null)
})
