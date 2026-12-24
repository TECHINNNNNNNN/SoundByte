import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { unsubscribeHeaders } from './unsubscribeHeaders.js'
import { unsubscribeSecret } from '../unsubscribeSecret/unsubscribeSecret.js'

process.env.JWT_SECRET = 'test'
process.env.CLIENT_URL = 'https://site.test'
process.env.BACKEND_URL = 'https://api.test'

test('points the button at one digest on our server', () => {
  const headers = unsubscribeHeaders('d1')
  const [, token] = headers['List-Unsubscribe'].match(/^<https:\/\/api\.test\/api\/digests\/unsubscribe\/([\w.-]+)>$/)

  assert.equal(jwt.verify(token, unsubscribeSecret()).digestId, 'd1')
  assert.equal(headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click')
})
