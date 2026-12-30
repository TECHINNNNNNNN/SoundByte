import test from 'node:test'
import assert from 'node:assert/strict'
import { billFacts } from './billFacts.js'

const show = { mood: 'friends', language: 'thai', audioLength: 5, timezone: 'Asia/Bangkok' }

test("says what kind of show it is, and when the next one comes on the owner's clock", () => {
  const next = new Date('2027-01-04T02:00:00Z')
  assert.deepEqual(billFacts(show, next), ['Friends, Thai, 5 min', 'Next: Mon 4 Jan, 09:00'])
  assert.deepEqual(billFacts({ ...show, timezone: 'America/New_York' }, next)[1], 'Next: Sun 3 Jan, 21:00')
})

test('says nothing about the next one when there is none', () => {
  assert.deepEqual(billFacts(show, null), ['Friends, Thai, 5 min'])
})
