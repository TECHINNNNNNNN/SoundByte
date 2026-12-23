import test from 'node:test'
import assert from 'node:assert/strict'
import { confirmSecret } from './confirmSecret.js'

process.env.JWT_SECRET = 'test'

test('is different for every address, and never the login key', () => {
  assert.notEqual(confirmSecret({ email: 'a@x.co' }), confirmSecret({ email: 'b@x.co' }))
  assert.notEqual(confirmSecret({ email: '' }), 'test')
})
