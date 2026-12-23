import test from 'node:test'
import assert from 'node:assert/strict'
import { isLate } from './isLate.js'

const at = time => new Date(`2027-01-${time}Z`)
const digest = next => ({ timezone: 'UTC', preferredHour: 9, preferredMinute: 0, nextGenerationAt: next && at(next) })

test('not late while the next episode is still to come', () => {
  assert.equal(isLate(digest('11T09:00:00'), at('06T15:00:00')), false)
  assert.equal(isLate(digest('11T09:00:00'), at('11T08:59:00')), false)
})

test('late when it is due but not made yet', () => {
  assert.equal(isLate(digest('11T09:00:00'), at('11T09:02:00')), true)
})

test('late while a failed one waits for its next try', () => {
  assert.equal(isLate(digest('11T10:00:01'), at('11T09:20:00')), true)
  assert.equal(isLate(digest('11T11:00:02'), at('11T10:20:00')), true)
})

test('late when there is no next episode at all', () => {
  assert.equal(isLate(digest(null), at('11T09:00:00')), true)
})
