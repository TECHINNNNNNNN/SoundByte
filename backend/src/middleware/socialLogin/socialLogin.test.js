import test from 'node:test'
import assert from 'node:assert/strict'
import { socialLogin } from './socialLogin.js'

const ANNS = { cookies: { loginTicket: 'ann' }, query: { state: 'ann' } }

// Runs a login that ends the given way, and says where the person ends up
function finish(t, error, user, { cookies, query } = ANNS) {
  t.mock.method(console, 'error', () => {})
  t.mock.method(console, 'warn', () => {})
  let asked = false
  const passport = { authenticate: (_provider, _options, done) => () => { asked = true; done(error, user) } }
  const req = { cookies, query }
  let place
  socialLogin(passport, 'google', 'https://site')(req, { redirect: url => { place = url } }, () => { place = 'logged in' })
  return { place, user: req.user, asked }
}

test('lets someone in when it worked', t => {
  assert.deepEqual(finish(t, null, { id: 'ann' }), { place: 'logged in', user: { id: 'ann' }, asked: true })
})

test('brings them back when they cancel', t => {
  assert.equal(finish(t, null, false).place, 'https://site/auth/callback?error=canceled')
})

test('brings them back when it fails, without the technical reason', t => {
  assert.equal(finish(t, new Error('bad secret 123')).place, 'https://site/auth/callback?error=failed')
  assert.equal(finish(t, new Error('Email not found'), null).place, 'https://site/auth/callback?error=no-email')
})

test('someone from the app comes back to the app', t => {
  const app = { cookies: { loginTicket: 'ann.challenge' }, query: { state: 'ann.challenge' } }
  assert.equal(finish(t, null, { id: 'ann' }, app).place, 'logged in')
  assert.equal(finish(t, null, false, app).place, 'app.patongko:/login?error=canceled')
  assert.deepEqual(
    finish(t, null, { id: 'bob' }, { ...app, query: { state: 'bob.challenge' } }),
    { place: 'app.patongko:/login?error=failed', user: undefined, asked: false },
  )
})

test("a link with a stranger's login goes nowhere, and Google isn't even asked", t => {
  const strangers = {
    'no ticket in this browser': { cookies: {}, query: { state: 'bob' } },
    'another ticket': { cookies: { loginTicket: 'ann' }, query: { state: 'bob' } },
    'no ticket in the link': { cookies: { loginTicket: 'ann' }, query: {} },
    'no ticket anywhere': { cookies: {}, query: {} },
    'empty tickets': { cookies: { loginTicket: '' }, query: { state: '' } },
    'the ticket twice': { cookies: { loginTicket: 'ann' }, query: { state: ['ann', 'ann'] } },
  }
  for (const [name, browser] of Object.entries(strangers)) {
    assert.deepEqual(
      finish(t, null, { id: 'bob' }, browser),
      { place: 'https://site/auth/callback?error=failed', user: undefined, asked: false },
      name,
    )
  }
})
