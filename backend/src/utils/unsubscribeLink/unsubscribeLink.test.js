import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { unsubscribeLink } from './unsubscribeLink.js'
import { unsubscribeSecret } from '../unsubscribeSecret/unsubscribeSecret.js'

process.env.JWT_SECRET = 'test'
process.env.CLIENT_URL = 'https://site.test'

test('points at one digest and never expires', () => {
  const [page, token] = unsubscribeLink('d1').split('#')
  const { digestId, exp } = jwt.verify(token, unsubscribeSecret())

  assert.equal(page, 'https://site.test/unsubscribe')
  assert.equal(digestId, 'd1')
  assert.equal(exp, undefined)
})
