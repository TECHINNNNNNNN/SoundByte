import test from 'node:test'
import assert from 'node:assert/strict'
import { isGone } from './isGone.js'

test('knows a deleted show or chat from a database that is down', () => {
  assert.equal(isGone({ code: 'P2003' }), true)
  assert.equal(isGone({ code: 'P2025' }), true)
  assert.equal(isGone({ code: 'P1001' }), false)
  assert.equal(isGone(new Error('timeout')), false)
})
