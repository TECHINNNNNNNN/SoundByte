import test from 'node:test'
import assert from 'node:assert/strict'
import { setAsideForDigests } from './setAsideForDigests.js'

test('sets aside a month for every digest', () => {
  assert.equal(setAsideForDigests([], 50000), 0)
  assert.equal(setAsideForDigests([20000], 50000), 20000)
  assert.equal(setAsideForDigests([150000, 32000, 15000], 500000), 197000)
})

test('a digest that costs exactly the whole limit still fits', () => {
  assert.equal(setAsideForDigests([50000], 50000), 50000)
})

test("a digest that doesn't fit gets nothing, but smaller ones still do", () => {
  assert.equal(setAsideForDigests([150000], 50000), 0)
  assert.equal(setAsideForDigests([150000, 20000], 50000), 20000)
})
