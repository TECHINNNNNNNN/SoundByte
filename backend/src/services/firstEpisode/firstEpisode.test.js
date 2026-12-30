import test from 'node:test'
import assert from 'node:assert/strict'
import { firstEpisode } from './firstEpisode.js'
import { nextEpisodeAt } from '../nextEpisodeAt/nextEpisodeAt.js'

// 14:20 on 4 January in Bangkok
const now = new Date('2027-01-04T07:20:35Z')
const chosen = { timezone: 'Asia/Bangkok', preferredHour: 14, preferredMinute: 30 }

test('right away is now, and keeps this time and date', () => {
  assert.deepEqual(firstEpisode({ ...chosen, rightAway: true }, now), {
    preferredDay: 4,
    preferredHour: 14,
    preferredMinute: 20,
    nextGenerationAt: now
  })
})

test('after right away, the next one is a day, 7 days or a month later to the minute', () => {
  const digest = { timezone: 'Asia/Bangkok', ...firstEpisode({ ...chosen, rightAway: true }, now) }
  const finished = new Date('2027-01-04T07:23:00Z')
  const next = frequency => nextEpisodeAt({ ...digest, frequency }, finished)
  assert.deepEqual(next('daily'), new Date('2027-01-05T07:20:00Z'))
  assert.deepEqual(next('weekly'), new Date('2027-01-11T07:20:00Z'))
  assert.deepEqual(next('monthly'), new Date('2027-02-04T07:20:00Z'))
})

test('a chosen time is today if it is still to come', () => {
  assert.deepEqual(firstEpisode(chosen, now), {
    preferredDay: 4,
    preferredHour: 14,
    preferredMinute: 30,
    nextGenerationAt: new Date('2027-01-04T07:30:00Z')
  })
})

test('a chosen time is tomorrow if it has passed today, and so is the date', () => {
  const { nextGenerationAt, preferredDay } = firstEpisode({ ...chosen, preferredHour: 7, preferredMinute: 0 }, now)
  assert.deepEqual(nextGenerationAt, new Date('2027-01-05T00:00:00Z'))
  assert.equal(preferredDay, 5)
})

test('a weekly show on Friday starts on Friday and stays there', () => {
  const show = { ...chosen, weekday: 'friday' }
  const { nextGenerationAt } = firstEpisode(show, now)
  assert.deepEqual(nextGenerationAt, new Date('2027-01-08T07:30:00Z'))

  const finished = new Date('2027-01-08T07:34:00Z')
  assert.deepEqual(nextEpisodeAt({ ...show, frequency: 'weekly' }, finished), new Date('2027-01-15T07:30:00Z'))
})
