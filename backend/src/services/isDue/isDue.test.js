import test from 'node:test'
import assert from 'node:assert/strict'
import { isDue } from './isDue.js'

const at = time => new Date(`2027-01-11T${time}:00Z`)
const digest = { nextGenerationAt: at('09:00') }

test('not yet, more than half an hour before', () => {
  assert.equal(isDue(digest, at('08:29')), false)
})

test('from half an hour before, and as long as it is not made', () => {
  assert.equal(isDue(digest, at('08:30')), true)
  assert.equal(isDue(digest, at('10:20')), true)
})

test('when there is no next episode at all', () => {
  assert.equal(isDue({ nextGenerationAt: null }, at('09:00')), true)
})
