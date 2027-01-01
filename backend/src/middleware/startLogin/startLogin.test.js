import test from 'node:test'
import assert from 'node:assert/strict'
import { startLogin } from './startLogin.js'

const CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'

// Starts a login, and says what the browser kept and what Google got
function start(query) {
  const seen = {}
  const passport = { authenticate: (provider, options) => () => { seen.sent = { provider, ...options } } }
  const res = {
    cookie: (_name, value) => { seen.kept = value },
    status: code => { seen.status = code; return res },
    json: () => {}
  }
  startLogin(passport, 'google', ['email'])({ query }, res)
  return seen
}

test('the browser and Google get the same ticket', () => {
  const { kept, sent } = start({})
  assert.ok(kept)
  assert.deepEqual(sent, { provider: 'google', scope: ['email'], state: kept })
})

test("the app's challenge goes along in the ticket", () => {
  const { kept, sent } = start({ challenge: CHALLENGE })
  assert.ok(kept.endsWith(`.${CHALLENGE}`))
  assert.equal(sent.state, kept)
})

test("a broken challenge doesn't even get to Google", () => {
  for (const challenge of ['', 'short', `${CHALLENGE}.x`, [CHALLENGE, CHALLENGE]]) {
    assert.deepEqual(start({ challenge }), { status: 400 })
  }
})
