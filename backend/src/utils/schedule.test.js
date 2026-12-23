import test from 'node:test'
import assert from 'node:assert/strict'
import { nextRunAt, toUtc } from './schedule.js'

test("reads a time on the person's own clock", () => {
  assert.deepEqual(toUtc(2027, 0, 4, 9, 0, 'Asia/Bangkok'), new Date('2027-01-04T02:00:00Z'))
  assert.deepEqual(toUtc(2027, 6, 4, 9, 0, 'America/New_York'), new Date('2027-07-04T13:00:00Z'))
})

test('a time the clocks skip comes right after the jump', () => {
  // New York goes from 2:00 straight to 3:00 on 14 March 2027, so 2:30 becomes 3:30
  assert.deepEqual(toUtc(2027, 2, 14, 2, 30, 'America/New_York'), new Date('2027-03-14T07:30:00Z'))
  // Santiago skips midnight on 5 September 2027, so 0:00 becomes 1:00
  assert.deepEqual(toUtc(2027, 8, 5, 0, 0, 'America/Santiago'), new Date('2027-09-05T04:00:00Z'))
})

test('the next episode is always later, also where the clocks skip midnight', () => {
  for (const timezone of ['America/Santiago', 'America/Havana', 'Atlantic/Azores', 'Africa/Cairo', 'Asia/Beirut']) {
    const digest = { frequency: 'daily', timezone, preferredHour: 0, preferredMinute: 30 }
    let last = new Date('2027-01-01T12:00:00Z')
    for (let day = 0; day < 365; day++) {
      const next = nextRunAt(digest, last)
      assert.ok(next > last, `${timezone} is stuck at ${last.toISOString()}`)
      last = next
    }
    // And none is skipped: 365 episodes take a year
    assert.equal(last.toLocaleDateString('en-CA', { timeZone: timezone }), '2028-01-01')
  }
})
