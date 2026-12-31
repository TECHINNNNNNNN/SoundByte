import test from 'node:test'
import assert from 'node:assert/strict'
import { bearerToken } from './bearerToken.js'

const sent = authorization => bearerToken({ headers: { authorization } })

test('finds the token', () => {
  assert.equal(sent('Bearer abc.def-123'), 'abc.def-123')
  assert.equal(sent('bearer abc'), 'abc')
})

test('anything else is no token', () => {
  for (const header of [undefined, '', 'Bearer', 'Bearer ', 'Basic abc', 'abc', 'Bearer abc def']) {
    assert.equal(sent(header), undefined)
  }
})
