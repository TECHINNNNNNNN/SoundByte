import test from 'node:test'
import assert from 'node:assert/strict'
import { socialLogin } from './socialLogin.js'

// Runs a login that ends the given way, and says where the person ends up
function finish(t, error, user) {
  t.mock.method(console, 'error', () => {})
  const passport = { authenticate: (_provider, _options, done) => () => done(error, user) }
  const req = {}
  let place
  socialLogin(passport, 'google', 'https://site')(req, { redirect: url => { place = url } }, () => { place = 'logged in' })
  return { place, user: req.user }
}

test('lets someone in when it worked', t => {
  assert.deepEqual(finish(t, null, { id: 'ann' }), { place: 'logged in', user: { id: 'ann' } })
})

test('brings them back when they cancel', t => {
  assert.equal(finish(t, null, false).place, 'https://site/auth/callback?error=canceled')
})

test('brings them back when it fails, without the technical reason', t => {
  assert.equal(finish(t, new Error('bad secret 123')).place, 'https://site/auth/callback?error=failed')
  assert.equal(finish(t, new Error('Email not found'), null).place, 'https://site/auth/callback?error=no-email')
})
