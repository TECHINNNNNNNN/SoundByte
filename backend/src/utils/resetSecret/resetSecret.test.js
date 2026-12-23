import test from 'node:test'
import assert from 'node:assert/strict'
import { resetSecret } from './resetSecret.js'

process.env.JWT_SECRET = 'test'

test('changes when the password changes', () => {
  assert.notEqual(resetSecret({ password: 'old' }), resetSecret({ password: 'new' }))
})

test('is never the key that signs logins, even with no password', () => {
  assert.notEqual(resetSecret({ password: null }), 'test')
})
