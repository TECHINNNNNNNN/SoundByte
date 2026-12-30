import test from 'node:test'
import assert from 'node:assert/strict'
import { emailPaymentFailed } from './emailPaymentFailed.js'

process.env.CLIENT_URL = 'https://site.test'

const people = { ann: { email: 'ann@x.co' } }
const db = { user: { findUnique: async ({ where }) => people[where.id] } }
const missed = { userId: 'ann', planId: 'sub_1' }

// The mail service refuses this many times first
function setUp(t, failures = 0) {
  t.mock.method(console, 'error', () => {})
  const state = { tries: 0, sent: [] }
  const send = async (email, options) => {
    if (++state.tries <= failures) return { error: { message: 'service is down' } }
    state.sent.push({ ...email, ...options })
    return {}
  }
  return { state, tell: () => emailPaymentFailed(db, { emails: { send } }, missed, [1, 1]) }
}

test('tells them that Pro is off and where to fix it', async t => {
  const { state, tell } = setUp(t)
  await tell()
  const [email] = state.sent
  assert.deepEqual(email.to, ['ann@x.co'])
  assert.match(email.html, /Pro is off for now/)
  assert.match(email.html, /href="https:\/\/site\.test\/profile"/)
  assert.match(email.text, /https:\/\/site\.test\/profile\n/)
  assert.equal(email.idempotencyKey, 'payment-failed-sub_1')
})

test('still gets through when the first two tries fail', async t => {
  const { state, tell } = setUp(t, 2)
  await tell()
  assert.equal(state.sent.length, 1)
})

test('gives up quietly after three failed tries', async t => {
  const { state, tell } = setUp(t, 9)
  await tell()
  assert.equal(state.tries, 3)
  assert.equal(state.sent.length, 0)
})
