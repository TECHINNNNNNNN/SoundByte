import test from 'node:test'
import assert from 'node:assert/strict'
import { nextOnDay } from './nextOnDay.js'
import { WEEKDAYS } from '../../utils/weekdayIn/weekdayIn.js'

// Monday 4 January, 14:20 in Bangkok
const now = new Date('2027-01-04T07:20:35Z')
const at = (preferredHour, weekday) =>
  nextOnDay({ timezone: 'Asia/Bangkok', preferredHour, preferredMinute: 0, weekday }, now).toISOString()

test('without a day, it is today or tomorrow', () => {
  assert.equal(at(15), '2027-01-04T08:00:00.000Z')
  assert.equal(at(7), '2027-01-05T00:00:00.000Z')
})

test('with today, it is today if the time is still to come, otherwise in a week', () => {
  assert.equal(at(15, 'monday'), '2027-01-04T08:00:00.000Z')
  assert.equal(at(7, 'monday'), '2027-01-11T00:00:00.000Z')
})

test('goes by the day where they live: early on Sunday there is still Saturday in UTC', () => {
  assert.equal(at(6, 'sunday'), '2027-01-09T23:00:00.000Z')
})

test('finds every day of the week within a week', () => {
  const found = WEEKDAYS.map(day => at(9, day))
  assert.equal(new Set(found).size, 7)
  assert.ok(found.every(time => new Date(time) - now <= 7 * 24 * 60 * 60 * 1000))
})

test('keeps the time on the clock when the clocks change on the way', () => {
  const berlin = { timezone: 'Europe/Berlin', preferredHour: 7, preferredMinute: 0, weekday: 'monday' }
  assert.equal(nextOnDay(berlin, new Date('2027-03-26T12:00:00Z')).toISOString(), '2027-03-29T05:00:00.000Z')
})
