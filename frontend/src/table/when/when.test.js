import test from 'node:test'
import assert from 'node:assert/strict'
import { day, dayAndTime, days } from './when.ts'

const now = new Date(2026, 11, 29, 16, 0)

test('names the day, and the year only when it is far away', () => {
  assert.equal(day(new Date(2027, 0, 4), now), 'Mon 4 Jan')
  assert.equal(day(new Date(2026, 11, 28), now), 'Mon 28 Dec')
  assert.equal(day(new Date(2025, 11, 1), now), 'Mon 1 Dec 2025')
})

test('tells two on the same day apart by their time', () => {
  const dates = [new Date(2026, 11, 28, 18, 30), new Date(2026, 11, 28, 9, 0), new Date(2026, 11, 21, 9, 0)]
  assert.deepEqual(days(dates, now), ['Mon 28 Dec, 18:30', 'Mon 28 Dec, 09:00', 'Mon 21 Dec'])
})

test('says today and tomorrow, also around midnight and New Year', () => {
  assert.equal(dayAndTime(new Date(2026, 11, 29, 23, 59), now), 'today, 23:59')
  assert.equal(dayAndTime(new Date(2026, 11, 30, 0, 0), now), 'tomorrow, 00:00')
  assert.equal(dayAndTime(new Date(2027, 0, 1, 7, 5), new Date(2026, 11, 31, 23, 0)), 'tomorrow, 07:05')
  assert.equal(dayAndTime(new Date(2027, 0, 4, 9, 0), now), 'Mon 4 Jan, 09:00')
})
