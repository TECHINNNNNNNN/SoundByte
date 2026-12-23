import test from 'node:test'
import assert from 'node:assert/strict'
import { nextEpisodeAt } from './nextEpisodeAt.js'

const at = time => new Date(`2027-01-${time}:00Z`)
const daily = { frequency: 'daily', timezone: 'UTC', preferredHour: 14, preferredMinute: 30 }
const lateNight = { ...daily, preferredHour: 23, preferredMinute: 59 }

test('same time on the next day, week or month', () => {
  assert.deepEqual(nextEpisodeAt(daily, at('04T14:33')), at('05T14:30'))
  assert.deepEqual(nextEpisodeAt({ ...daily, frequency: 'weekly' }, at('04T14:33')), at('11T14:30'))
  assert.deepEqual(nextEpisodeAt({ ...daily, frequency: 'monthly' }, at('04T14:33')), new Date('2027-02-01T14:30:00Z'))
})

test('monthly keeps its date, and comes back to the 31st after a short month', () => {
  const monthly = { ...daily, frequency: 'monthly', preferredDay: 31 }
  assert.deepEqual(nextEpisodeAt(monthly, at('31T14:33')), new Date('2027-02-28T14:30:00Z'))
  assert.deepEqual(nextEpisodeAt(monthly, new Date('2027-02-28T14:33:00Z')), new Date('2027-03-31T14:30:00Z'))
})

test('an extra monthly episode does not skip the one still to come', () => {
  assert.deepEqual(nextEpisodeAt({ ...daily, frequency: 'monthly', preferredDay: 23 }, at('10T08:00')), at('23T14:30'))
})

test('a late-night episode finished after midnight does not slip by a day', () => {
  assert.deepEqual(nextEpisodeAt(lateNight, at('05T00:02')), at('05T23:59'))
  assert.deepEqual(nextEpisodeAt({ ...lateNight, frequency: 'weekly' }, at('05T00:02')), at('11T23:59'))
})

test('not even when it only worked on the third try', () => {
  assert.deepEqual(nextEpisodeAt(lateNight, at('05T02:05')), at('05T23:59'))
})

test('an extra episode earlier in the day counts from today', () => {
  assert.deepEqual(nextEpisodeAt(daily, at('04T08:00')), at('05T14:30'))
})
