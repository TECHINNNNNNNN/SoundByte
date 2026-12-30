import test from 'node:test'
import assert from 'node:assert/strict'
import { fromClock, toClock } from './deliveryTime.ts'

test('writes a time with two digits, like a time box needs', () => {
  assert.equal(toClock({ preferredHour: 7, preferredMinute: 5 }), '07:05')
  assert.equal(toClock({ preferredHour: 0, preferredMinute: 0 }), '00:00')
  assert.equal(toClock({ preferredHour: 23, preferredMinute: 59 }), '23:59')
})

test('reads it back, also with the seconds that some browsers add', () => {
  assert.deepEqual(fromClock('07:05'), { preferredHour: 7, preferredMinute: 5 })
  assert.deepEqual(fromClock('23:59:00'), { preferredHour: 23, preferredMinute: 59 })
})
