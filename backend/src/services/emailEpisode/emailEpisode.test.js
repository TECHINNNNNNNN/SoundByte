import test from 'node:test'
import assert from 'node:assert/strict'
import { emailEpisode } from './emailEpisode.js'

const digest = { id: 'd1', title: 'Space', user: { email: 'ann@x.co' } }
const delivery = { id: 'e1', audioUrl: 'https://audio.test/1.wav', transcript: 'HOST: Hi' }

// The mail service fails this many times first. The digest can be stopped after a failure.
function setUp(t, { failures = 0, stopAfterFailure = false } = {}) {
  t.mock.method(console, 'error', () => {})
  const state = { sent: [], tries: 0, pictures: 0, isActive: true, delivered: false }
  const db = {
    digest: { findUnique: async () => ({ isActive: state.isActive }) },
    digestDelivery: { update: async ({ data }) => { state.delivered = data.delivered } }
  }
  const sendEmail = async (...email) => {
    state.tries++
    if (state.tries <= failures) {
      if (stopAfterFailure) state.isActive = false
      throw new Error('service is down')
    }
    state.sent.push(email)
  }
  const makePicture = async () => `picture ${++state.pictures}`
  return { state, send: () => emailEpisode(db, { makePicture, sendEmail }, digest, delivery, [1, 1]) }
}

test('sends it once and marks it as delivered', async t => {
  const { state, send } = setUp(t)
  assert.equal(await send(), null)
  assert.deepEqual(state.sent, [['ann@x.co', { digest, delivery, picture: 'picture 1' }, 'episode-e1']])
  assert.equal(state.delivered, true)
})

test('still gets through when the first two tries fail, with the same picture', async t => {
  const { state, send } = setUp(t, { failures: 2 })
  assert.equal(await send(), null)
  assert.equal(state.sent.length, 1)
  assert.equal(state.pictures, 1)
  assert.equal(state.delivered, true)
})

test('says why after three failed tries', async t => {
  const { state, send } = setUp(t, { failures: 9 })
  assert.equal(await send(), 'Email failed: service is down')
  assert.equal(state.tries, 3)
  assert.equal(state.delivered, false)
})

test('stops trying once the digest is stopped', async t => {
  const { state, send } = setUp(t, { failures: 1, stopAfterFailure: true })
  assert.equal(await send(), null)
  assert.equal(state.tries, 1)
  assert.equal(state.delivered, false)
})
