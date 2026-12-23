import test from 'node:test'
import assert from 'node:assert/strict'
import { digestsThatFit } from './digestsThatFit.js'

const fitting = (months, limit) => digestsThatFit(months.map(month => ({ month })), limit).map(d => d.month)

test('takes every digest while there is room', () => {
  assert.deepEqual(fitting([], 50000), [])
  assert.deepEqual(fitting([150000, 40000, 15000], 500000), [150000, 40000, 15000])
})

test('one that costs exactly the whole limit still fits', () => {
  assert.deepEqual(fitting([50000], 50000), [50000])
})

test("skips one that doesn't fit, but smaller ones still do", () => {
  assert.deepEqual(fitting([150000, 25000], 50000), [25000])
})

test('one that is too big for the plan stays out, however little is left of it', () => {
  assert.deepEqual(digestsThatFit([{ month: 150000, left: 5000 }], 50000), [])
})
