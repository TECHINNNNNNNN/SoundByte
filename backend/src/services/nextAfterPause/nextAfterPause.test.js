import test from 'node:test'
import assert from 'node:assert/strict'
import { nextAfterPause } from './nextAfterPause.js'

// 9:00 in Bangkok is 02:00 UTC. 4 January 2027 is a Monday.
const daily = { frequency: 'daily', timezone: 'Asia/Bangkok', preferredHour: 9, nextGenerationAt: new Date('2027-01-04T02:00:00Z') }
const next = (digest, now) => nextAfterPause(digest, new Date(now))?.toISOString()

test('switched on in the afternoon, it waits for tomorrow at 9:00', () => {
  assert.equal(next(daily, '2027-01-07T08:00:00Z'), '2027-01-08T02:00:00.000Z')
})

test("switched on before 9:00, it still makes today's", () => {
  assert.equal(next(daily, '2027-01-07T01:00:00Z'), '2027-01-07T02:00:00.000Z')
})

test('a weekly one stays on Mondays', () => {
  assert.equal(next({ ...daily, frequency: 'weekly' }, '2027-01-20T08:00:00Z'), '2027-01-25T02:00:00.000Z')
})

test('a monthly one stays on its day, also after a shorter month', () => {
  const monthly = { ...daily, frequency: 'monthly', preferredDay: 31, nextGenerationAt: new Date('2027-01-31T02:00:00Z') }
  assert.equal(next(monthly, '2027-02-10T08:00:00Z'), '2027-02-28T02:00:00.000Z')
  assert.equal(next(monthly, '2027-03-10T08:00:00Z'), '2027-03-31T02:00:00.000Z')
})

test('one paused between two tries goes back to 9:00', () => {
  const retrying = { ...daily, nextGenerationAt: new Date('2027-01-04T03:00:07Z') }
  assert.equal(next(retrying, '2027-01-07T08:00:00Z'), '2027-01-08T02:00:00.000Z')
})

test("doesn't touch a date that's still to come, or a missing one", () => {
  assert.equal(next(daily, '2027-01-03T08:00:00Z'), '2027-01-04T02:00:00.000Z')
  assert.equal(nextAfterPause({ ...daily, nextGenerationAt: null }, new Date()), null)
})
