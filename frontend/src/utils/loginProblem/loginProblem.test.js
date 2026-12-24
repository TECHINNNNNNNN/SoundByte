import test from 'node:test'
import assert from 'node:assert/strict'
import { loginProblem } from './loginProblem.ts'

test('has its own words for canceling and for a missing email', () => {
  assert.match(loginProblem('canceled'), /canceled/)
  assert.match(loginProblem('no-email'), /confirmed email/)
})

test('never repeats an unknown reason from the link', () => {
  assert.equal(loginProblem('call this number'), loginProblem('failed'))
})
