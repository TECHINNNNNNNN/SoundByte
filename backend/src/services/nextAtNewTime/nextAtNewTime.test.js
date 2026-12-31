import test from 'node:test'
import assert from 'node:assert/strict'
import { nextAtNewTime } from './nextAtNewTime.js'
import { nextAfterPause } from '../nextAfterPause/nextAfterPause.js'

// Every time here is on a clock in Bangkok. 4 January 2027 is a Monday.
const at = (day, time) => new Date(`2027-01-${String(day).padStart(2, '0')}T${time}:00+07:00`)
const show = (nextGenerationAt, more) => ({
  frequency: 'daily', timezone: 'Asia/Bangkok', preferredHour: 9, preferredMinute: 0, preferredDay: 4, nextGenerationAt, ...more
})
const move = (digest, time, now, isBeingMade = false) => {
  const [preferredHour, preferredMinute] = time.split(':').map(Number)
  return nextAtNewTime(digest, { preferredHour, preferredMinute }, { now, isBeingMade })
}

test('keeps the day and changes the time', () => {
  assert.deepEqual(move(show(at(5, '09:00')), '07:30', at(4, '12:00')), at(5, '07:30'))
  assert.deepEqual(move(show(at(11, '09:00'), { frequency: 'weekly' }), '18:00', at(5, '12:00')), at(11, '18:00'))
})

test("moves today's while it is still to come", () => {
  assert.deepEqual(move(show(at(4, '09:00')), '11:00', at(4, '08:00')), at(4, '11:00'))
  assert.deepEqual(move(show(at(4, '09:00')), '08:30', at(4, '08:00')), at(4, '08:30'))
})

test("doesn't bring a second one on a day that already had one", () => {
  assert.deepEqual(move(show(at(5, '09:00')), '18:00', at(4, '10:00')), at(5, '18:00'))
})

test('a time that has passed today waits for the next day, week or month', () => {
  const next = frequency => move(show(at(4, '09:00'), { frequency }), '07:00', at(4, '08:00'))
  assert.deepEqual(next('daily'), at(5, '07:00'))
  assert.deepEqual(next('weekly'), at(11, '07:00'))
  assert.deepEqual(next('monthly'), new Date('2027-02-04T07:00:00+07:00'))
})

test('while one is being made, the new time starts with the one after it', () => {
  const next = (frequency, time, now) => move(show(at(4, '09:00'), { frequency }), time, at(4, now), true)
  for (const now of ['08:31', '09:01']) {
    for (const time of ['11:00', '07:00']) {
      assert.deepEqual(next('daily', time, now), at(5, time))
      assert.deepEqual(next('weekly', time, now), at(11, time))
      assert.deepEqual(next('monthly', time, now), new Date(`2027-02-04T${time}:00+07:00`))
    }
  }
})

test('an extra one being made leaves the planned one alone', () => {
  assert.deepEqual(move(show(at(5, '09:00')), '18:00', at(4, '10:00'), true), at(5, '18:00'))
  assert.deepEqual(move(show(at(4, '09:00')), '18:00', at(4, '08:00'), true), at(4, '18:00'))
})

test('a late one comes at the new time, or stays late if that has passed', () => {
  const late = show(at(4, '09:00'))
  assert.deepEqual(move(late, '11:00', at(4, '09:20')), at(4, '11:00'))
  assert.deepEqual(move(late, '07:00', at(4, '09:20')), at(4, '09:00'))
})

test('a late-night one keeps its own day', () => {
  const lateNight = { preferredHour: 23, preferredMinute: 30 }
  assert.deepEqual(move(show(at(4, '23:30'), lateNight), '00:30', at(5, '01:31'), true), at(6, '00:30'))
  assert.deepEqual(move(show(at(4, '23:30'), lateNight), '08:00', at(4, '23:31'), true), at(5, '08:00'))
})

test('a paused one comes at the new time when it is started again', () => {
  const now = at(20, '12:00')
  const weekly = show(at(4, '09:00'), { frequency: 'weekly' })
  for (const time of ['07:00', '18:00']) {
    const [preferredHour, preferredMinute] = time.split(':').map(Number)
    const changed = { ...weekly, preferredHour, preferredMinute, nextGenerationAt: move(weekly, time, now) }
    assert.deepEqual(nextAfterPause(changed, now), at(25, time))
  }
})

test("a time that the clocks skip comes an hour later, and only that day", () => {
  // In New York they go from 2:00 to 3:00 on 14 March
  const digest = show(new Date('2027-03-14T09:00:00-04:00'), { timezone: 'America/New_York' })
  const now = new Date('2027-03-13T12:00:00-05:00')
  assert.deepEqual(move(digest, '02:30', now), new Date('2027-03-14T03:30:00-04:00'))
})
