import test from 'node:test'
import assert from 'node:assert/strict'
import { isTaken } from './isTaken.js'

test('knows a taken id from other trouble', () => {
  assert.equal(isTaken({ code: 'P2002' }), true)
  assert.equal(isTaken({ code: 'P2025' }), false)
  assert.equal(isTaken(new Error('timeout')), false)
})
