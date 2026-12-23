import test from 'node:test'
import assert from 'node:assert/strict'
import { unsubscribeSecret } from './unsubscribeSecret.js'
import { resetSecret } from '../resetSecret/resetSecret.js'

process.env.JWT_SECRET = 'test'

test('is not the key for logins or password resets', () => {
  assert.notEqual(unsubscribeSecret(), 'test')
  assert.notEqual(unsubscribeSecret(), resetSecret({ password: null }))
})
