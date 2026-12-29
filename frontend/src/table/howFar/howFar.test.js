import test from 'node:test'
import assert from 'node:assert/strict'
import { howFar } from './howFar.ts'

test('names the step, and the time when there is something to base it on', () => {
  assert.equal(howFar({ step: 0, secondsLeft: null }), 'About to start')
  assert.equal(howFar({ step: 1, secondsLeft: null }), 'Finding the news')
  assert.equal(howFar({ step: 3, secondsLeft: 118 }), 'Recording the voices, 2 minutes left')
})

test('rounds the time', () => {
  assert.equal(howFar({ step: 2, secondsLeft: 70 }), 'Writing the script, about a minute left')
  assert.equal(howFar({ step: 3, secondsLeft: 41 }), 'Recording the voices, 45 seconds left')
  assert.equal(howFar({ step: 3, secondsLeft: 2 }), 'Recording the voices, almost there')
})
