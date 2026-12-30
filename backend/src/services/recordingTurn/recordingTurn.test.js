import test from 'node:test'
import assert from 'node:assert/strict'
import { recordingTurn } from './recordingTurn.js'

test('one at a time for each person, and others can go ahead', () => {
  const done = recordingTurn('ann')
  assert.ok(done)
  assert.equal(recordingTurn('ann'), null)
  assert.ok(recordingTurn('bob'))

  done()
  assert.ok(recordingTurn('ann'))
})
