import test from 'node:test'
import assert from 'node:assert/strict'
import { skipFailedEpisode } from './skipFailedEpisode.js'

const at = time => new Date(`2027-01-${time}:00Z`)
const daily = { frequency: 'daily', timezone: 'UTC', preferredHour: 8, nextGenerationAt: at('04T08:00') }

test('tries again after the first two failures', () => {
  assert.equal(skipFailedEpisode(daily, at('04T08:00')), null)
  assert.equal(skipFailedEpisode(daily, at('04T09:00')), null)
})

test('waits for the next episode after the third', () => {
  assert.deepEqual(skipFailedEpisode(daily, at('04T10:00')), at('05T08:00'))
  assert.deepEqual(skipFailedEpisode({ ...daily, frequency: 'weekly' }, at('04T10:00')), at('11T08:00'))
})

test('gives three tries when the timezone is half an hour off', () => {
  const india = { ...daily, timezone: 'Asia/Kolkata', nextGenerationAt: at('04T02:30') }
  assert.equal(skipFailedEpisode(india, at('04T03:00')), null)
  assert.equal(skipFailedEpisode(india, at('04T04:00')), null)
  assert.deepEqual(skipFailedEpisode(india, at('04T05:00')), at('05T02:30'))
})

test('does not lose a day when the tries go past midnight', () => {
  const late = { ...daily, preferredHour: 23, nextGenerationAt: at('04T23:00') }
  assert.deepEqual(skipFailedEpisode(late, at('05T01:00')), at('05T23:00'))
})

test('an episode stuck for weeks jumps to a date in the future', () => {
  assert.deepEqual(skipFailedEpisode(daily, at('25T10:00')), at('26T08:00'))
})
