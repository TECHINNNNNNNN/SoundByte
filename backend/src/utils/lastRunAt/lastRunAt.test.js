import test from 'node:test'
import assert from 'node:assert/strict'
import { lastRunAt } from './lastRunAt.js'

const at = time => new Date(`${time}:00Z`)

test('today, once the hour has come', () => {
  assert.deepEqual(lastRunAt('UTC', 8, at('2027-01-04T08:00')), at('2027-01-04T08:00'))
  assert.deepEqual(lastRunAt('UTC', 8, at('2027-01-04T23:59')), at('2027-01-04T08:00'))
})

test('yesterday, if the hour is still to come', () => {
  assert.deepEqual(lastRunAt('UTC', 8, at('2027-01-04T07:59')), at('2027-01-03T08:00'))
  assert.deepEqual(lastRunAt('UTC', 23, at('2027-01-01T01:00')), at('2026-12-31T23:00'))
})

test("uses the person's own timezone", () => {
  // 9:00 in Bangkok is 2:00 in UTC
  assert.deepEqual(lastRunAt('Asia/Bangkok', 9, at('2027-01-04T02:00')), at('2027-01-04T02:00'))
  assert.deepEqual(lastRunAt('Asia/Bangkok', 9, at('2027-01-04T01:59')), at('2027-01-03T02:00'))
})

test('still right the day after the clocks change', () => {
  // New York skips an hour on 14 March 2027, so midnight moves from 5:00 to 4:00 in UTC
  assert.deepEqual(lastRunAt('America/New_York', 0, at('2027-03-15T04:30')), at('2027-03-15T04:00'))
  assert.deepEqual(lastRunAt('America/New_York', 0, at('2027-03-14T05:30')), at('2027-03-14T05:00'))
})
