import test from 'node:test'
import assert from 'node:assert/strict'
import { hashToken } from './hashToken.js'

test('the same token always gives the same hash, another token never does', () => {
  assert.equal(hashToken('ann'), hashToken('ann'))
  assert.notEqual(hashToken('ann'), hashToken('bob'))
})

test('the token is nowhere in it', () => {
  assert.match(hashToken('ann'), /^[0-9a-f]{64}$/)
  assert.ok(!hashToken('ann').includes('ann'))
})
