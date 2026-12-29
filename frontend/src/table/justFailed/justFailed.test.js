import test from 'node:test'
import assert from 'node:assert/strict'
import { justFailed } from './justFailed.ts'

const making = {
  isActive: true,
  nextGenerationAt: '2027-01-04T02:00:00.000Z',
  progress: { step: 2, secondsLeft: 40 },
  _count: { deliveries: 3 },
}
const done = { ...making, progress: null }

test('notices an episode that stopped halfway', () => {
  assert.equal(justFailed(making, done), true)
})

test('but not one that worked, is still being made, or never started', () => {
  assert.equal(justFailed(making, { ...done, _count: { deliveries: 4 } }), false)
  assert.equal(justFailed(making, making), false)
  assert.equal(justFailed(done, done), false)
})

test('and not when the table already says why', () => {
  assert.equal(justFailed(making, { ...done, isActive: false }), false)
  assert.equal(justFailed(making, { ...done, outOfTokensUntil: '2027-01-11T02:00:00.000Z' }), false)
})
