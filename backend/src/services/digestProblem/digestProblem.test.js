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
  assert.match(digestProblem(small, { ...free, otherActive: 1 }).error, /only 1 active digest/)
  assert.match(digestProblem({ ...small, frequency: 'monthly' }, free).error, /Monthly/)
  assert.match(digestProblem({ ...small, audioLength: 10 }, free).error, /10-minute/)
})

test('tells someone whose card failed to update it, not to upgrade', () => {
  const failed = { ...free, paymentFailed: true }
  for (const digest of [{ ...small, frequency: 'monthly' }, { ...small, audioLength: 10 }]) {
    assert.match(digestProblem(digest, failed).error, /update your card/)
  }
  const { error } = digestProblem(small, { ...failed, otherActive: 1 })
  assert.match(error, /update your card/)
  assert.doesNotMatch(error, /upgrade/i)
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
