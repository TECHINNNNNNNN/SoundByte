import test from 'node:test'
import assert from 'node:assert/strict'
import { secretProblem } from './secretProblem.js'

test('wants 32 characters or more', () => {
  assert.equal(secretProblem('x'.repeat(32)), null)
  assert.match(secretProblem('x'.repeat(31)), /too short/)
  assert.match(secretProblem(undefined), /not set/)
  assert.match(secretProblem(''), /not set/)
})

test('never repeats the secret, because this ends up in the logs', () => {
  assert.doesNotMatch(secretProblem('hunter2'), /hunter2/)
})
