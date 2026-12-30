import test from 'node:test'
import assert from 'node:assert/strict'
import { startLogin } from './startLogin.js'

test('the browser and Google get the same ticket', () => {
  let kept, sent
  const passport = { authenticate: (provider, options) => () => { sent = { provider, ...options } } }
  const res = { cookie: (_name, value) => { kept = value } }

  startLogin(passport, 'google', ['email'])({}, res)

  assert.ok(kept)
  assert.deepEqual(sent, { provider: 'google', scope: ['email'], state: kept })
})
