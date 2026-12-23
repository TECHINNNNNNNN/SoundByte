import test from 'node:test'
import assert from 'node:assert/strict'
import { episodesLeft } from './episodesLeft.js'

const at = time => new Date(`2027-01-${time}:00Z`)
const weekly = {
  isActive: true, frequency: 'weekly', timezone: 'UTC', preferredHour: 9, preferredMinute: 0,
  nextGenerationAt: at('04T09:00')
}
const refill = at('31T00:00')

test('counts by the digest\'s own schedule', () => {
  const now = at('03T12:00')
  assert.equal(episodesLeft(weekly, refill, now), 4) // 4, 11, 18 and 25 January
  assert.equal(episodesLeft({ ...weekly, frequency: 'daily' }, refill, now), 27)
  assert.equal(episodesLeft({ ...weekly, frequency: 'monthly', preferredDay: 4 }, refill, now), 1)
})

test('goes down as episodes are made', () => {
  assert.equal(episodesLeft({ ...weekly, nextGenerationAt: at('25T09:00') }, refill, at('18T09:01')), 1)
  assert.equal(episodesLeft({ ...weekly, nextGenerationAt: new Date('2027-02-01T09:00:00Z') }, refill, at('25T09:01')), 0)
})

test('a weekly digest that starts with a fresh month has five', () => {
  const start = at('01T09:00')
  assert.equal(episodesLeft({ ...weekly, nextGenerationAt: start }, at('31T09:00'), start), 5)
})

test('one that is being made, or waits for its next try, still counts once', () => {
  const now = at('18T09:00')
  assert.equal(episodesLeft({ ...weekly, nextGenerationAt: at('18T10:00') }, refill, now), 2)
  assert.equal(episodesLeft({ ...weekly, nextGenerationAt: at('18T08:59') }, refill, now), 2)
})

test('a late-night retry after midnight does not shift the rest', () => {
  const lateNight = { ...weekly, preferredHour: 23, preferredMinute: 30, nextGenerationAt: at('05T00:30') }
  assert.equal(episodesLeft(lateNight, at('25T23:45'), at('04T23:31')), 4) // 4, 11, 18 and 25 January
})

test('switched on again after its date passed, it starts now', () => {
  assert.equal(episodesLeft({ ...weekly, nextGenerationAt: at('04T09:00') }, refill, at('20T12:00')), 2)
})

test('without a date yet it counts from now, and paused it has none', () => {
  assert.equal(episodesLeft({ ...weekly, nextGenerationAt: null }, refill, at('18T09:00')), 2)
  assert.equal(episodesLeft({ ...weekly, isActive: false }, refill, at('03T12:00')), 0)
})
