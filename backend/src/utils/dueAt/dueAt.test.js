import test from 'node:test'
import assert from 'node:assert/strict'
import { dueAt } from './dueAt.js'

const at = time => new Date(`2027-01-${time}:00Z`)
const digest = { timezone: 'UTC', preferredHour: 9, preferredMinute: 0, nextGenerationAt: at('04T09:00') }

test('still ahead when it is made early', () => {
  assert.deepEqual(dueAt(digest, at('04T08:31')), at('04T09:00'))
})

test('in the past when it is late', () => {
  assert.deepEqual(dueAt(digest, at('04T09:46')), at('04T09:00'))
})

test("today's after days without a server", () => {
  assert.deepEqual(dueAt(digest, at('07T10:00')), at('07T09:00'))
})

test('just after midnight, made the day before', () => {
  const midnight = { ...digest, preferredHour: 0, preferredMinute: 10, nextGenerationAt: at('05T00:10') }
  assert.deepEqual(dueAt(midnight, at('04T23:41')), at('05T00:10'))
})
