import test from 'node:test'
import assert from 'node:assert/strict'
import { digestProblem } from './digestProblem.js'

const small = { frequency: 'weekly', audioLength: 5, isActive: true }
const free = { isPro: false, otherActive: 0 }
const pro = { isPro: true, otherActive: 3 }

test('allows a weekly 5-minute digest on the free plan', () => {
  assert.equal(digestProblem(small, free), null)
})

test('stops free users going past each limit', () => {
  assert.match(digestProblem(small, { ...free, otherActive: 1 }).error, /room for one show/)
  assert.match(digestProblem({ ...small, frequency: 'monthly' }, free).error, /Monthly/)
  assert.match(digestProblem({ ...small, audioLength: 10 }, free).error, /10-minute/)
})

test('tells someone whose card failed to update it, not to get Pro', () => {
  const failed = { ...free, paymentFailed: true }
  for (const digest of [{ ...small, frequency: 'monthly' }, { ...small, audioLength: 10 }]) {
    assert.match(digestProblem(digest, failed).error, /update your card/)
  }
  const { error } = digestProblem(small, { ...failed, otherActive: 1 })
  assert.match(error, /update your card/)
  assert.doesNotMatch(error, /get Pro/)
})

test('tells the app what the free plan has, and never a word about Pro or where to pay', () => {
  for (const paymentFailed of [false, true]) {
    const app = { ...free, isFromApp: true, paymentFailed }
    const errors = [
      digestProblem(small, { ...app, otherActive: 1 }),
      digestProblem({ ...small, frequency: 'monthly' }, app),
      digestProblem({ ...small, audioLength: 10 }, app)
    ].map(({ error }) => error)
    for (const error of errors) {
      assert.match(error, /^The free plan has/)
      assert.doesNotMatch(error, /\bPro\b|your card in your account/)
    }
  }
})

test('lets Pro users do all of that', () => {
  assert.equal(digestProblem({ ...small, frequency: 'monthly', audioLength: 10 }, pro), null)
})

test('lets free users keep a big digest while it is paused', () => {
  assert.equal(digestProblem({ ...small, audioLength: 10, isActive: false }, free), null)
})

test('refuses made-up values, even on Pro', () => {
  assert.equal(digestProblem({ ...small, frequency: 'hourly' }, pro).status, 400)
  assert.equal(digestProblem({ ...small, audioLength: 60 }, pro).status, 400)
  assert.equal(digestProblem({ ...small, isActive: 0 }, pro).status, 400)
})
