import test from 'node:test'
import assert from 'node:assert/strict'
import { toChange } from './toChange.ts'

test('sends the time in the way the server knows it', () => {
  assert.deepEqual(toChange({ audioLength: 2, weekday: 'friday', time: '08:30' }), {
    audioLength: 2, weekday: 'friday', preferredHour: 8, preferredMinute: 30,
  })
})

test('leaves the time alone when that stays', () => {
  assert.deepEqual(toChange({ isActive: false }), { isActive: false })
})
