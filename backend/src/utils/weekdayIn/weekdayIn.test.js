import test from 'node:test'
import assert from 'node:assert/strict'
import { weekdayIn } from './weekdayIn.js'

test('is the day where they live, not on the server', () => {
  const lateOnSunday = new Date('2027-01-03T20:00:00Z')
  assert.equal(weekdayIn(lateOnSunday, 'UTC'), 'sunday')
  assert.equal(weekdayIn(lateOnSunday, 'Asia/Bangkok'), 'monday')
})
