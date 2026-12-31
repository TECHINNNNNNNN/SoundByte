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
const late = Date.parse('2027-01-04T02:01:00.000Z')

test('notices an episode that stopped halfway', () => {
  assert.equal(justFailed(making, done, late), true)
})

test('but not one that worked, is still being made, or never started', () => {
  assert.equal(justFailed(making, { ...done, _count: { deliveries: 4 } }, late), false)
  assert.equal(justFailed(making, making, late), false)
  assert.equal(justFailed(done, done, late), false)
})

test('and not when the table already says why', () => {
  assert.equal(justFailed(making, { ...done, isActive: false }, late), false)
  assert.equal(justFailed(making, { ...done, outOfTokensUntil: '2027-01-11T02:00:00.000Z' }, late), false)
})

test('keeps quiet while another try can still bring it on time', () => {
  const early = Date.parse('2027-01-04T01:32:00.000Z')
  assert.equal(justFailed(making, done, early), false)
  assert.equal(justFailed(making, { ...done, nextTryAt: '2027-01-04T02:47:00.000Z' }, early), true)
})

test('an extra episode that failed is never early', () => {
  assert.equal(justFailed(making, done, Date.parse('2027-01-03T12:00:00.000Z')), true)
})
