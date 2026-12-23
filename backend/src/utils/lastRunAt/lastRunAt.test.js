import test from 'node:test'
import assert from 'node:assert/strict'
import { lastRunAt } from './lastRunAt.js'

const at = time => new Date(`${time}:00Z`)
const halfPastTwo = { timezone: 'UTC', preferredHour: 14, preferredMinute: 30 }

test('today, once the time has come', () => {
  assert.deepEqual(lastRunAt(halfPastTwo, at('2027-01-04T14:30')), at('2027-01-04T14:30'))
  assert.deepEqual(lastRunAt(halfPastTwo, at('2027-01-04T23:59')), at('2027-01-04T14:30'))
})

test('yesterday, if the time is still to come', () => {
  assert.deepEqual(lastRunAt(halfPastTwo, at('2027-01-04T14:29')), at('2027-01-03T14:30'))
  assert.deepEqual(lastRunAt(halfPastTwo, at('2027-01-01T01:00')), at('2026-12-31T14:30'))
})

test("uses the person's own timezone", () => {
  // 9:00 in Bangkok is 2:00 in UTC
  const bangkok = { timezone: 'Asia/Bangkok', preferredHour: 9 }
  assert.deepEqual(lastRunAt(bangkok, at('2027-01-04T02:00')), at('2027-01-04T02:00'))
  assert.deepEqual(lastRunAt(bangkok, at('2027-01-04T01:59')), at('2027-01-03T02:00'))
})

test('still right the day after the clocks change', () => {
  // New York skips an hour on 14 March 2027, so midnight moves from 5:00 to 4:00 in UTC
  const newYork = { timezone: 'America/New_York', preferredHour: 0 }
  assert.deepEqual(lastRunAt(newYork, at('2027-03-15T04:30')), at('2027-03-15T04:00'))
  assert.deepEqual(lastRunAt(newYork, at('2027-03-14T05:30')), at('2027-03-14T05:00'))
})
