import test from 'node:test'
import assert from 'node:assert/strict'
import { usage } from './usage.ts'

const month = (tokensUsed, tokensAllocated = 0) => usage({ tokensUsed, tokensAllocated, tokenLimit: 50000 })

test('tells what is used and what is kept for coming episodes', () => {
  assert.deepEqual(month(0), { used: 0, kept: 0 })
  assert.deepEqual(month(24000, 8000), { used: 48, kept: 16 })
  assert.deepEqual(month(10), { used: 1, kept: 0 })
})

test('never gets over 100 together', () => {
  assert.deepEqual(month(45000, 8000), { used: 90, kept: 10 })
  assert.deepEqual(month(61000, 8000), { used: 100, kept: 0 })
})
