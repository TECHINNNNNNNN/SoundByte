import test from 'node:test'
import assert from 'node:assert/strict'
import { moreTokens } from './moreTokens.js'

const now = new Date('2026-12-24T03:00:00Z')
const inDays = days => new Date(now.getTime() + days * 24 * 60 * 60 * 1000)
const free = { hasPro: false, paymentFailed: false, periodEnd: inDays(12) }

test('free: wait or get Pro', () => {
  assert.equal(moreTokens(free, now), 'A new month starts in 12 days, or get Pro for more.')
})

test('Pro: only wait', () => {
  assert.equal(moreTokens({ ...free, hasPro: true }, now), 'A new month starts in 12 days.')
})

test('too big for the plan: waiting is no help', () => {
  const big = { ...free, tooBig: true }
  assert.equal(moreTokens(big, now), 'Try fewer or shorter episodes, or get Pro for more.')
  assert.equal(moreTokens({ ...big, hasPro: true }, now), 'Try fewer or shorter episodes.')
})

test('a failed card: update it, because a second plan is refused', () => {
  const text = 'Your last payment failed. Update your card in your account to get Pro back.'
  assert.equal(moreTokens({ ...free, paymentFailed: true }, now), text)
  assert.equal(moreTokens({ ...free, paymentFailed: true, tooBig: true }, now), text)
})

test('an admin keeps Pro even if a payment failed', () => {
  assert.equal(moreTokens({ ...free, hasPro: true, paymentFailed: true }, now), 'A new month starts in 12 days.')
})

test('the app: never a word about getting Pro or where to pay', () => {
  const app = { ...free, isFromApp: true }
  assert.equal(moreTokens(app, now), 'A new month starts in 12 days.')
  assert.equal(moreTokens({ ...app, tooBig: true }, now), 'Try fewer or shorter episodes.')
  assert.equal(
    moreTokens({ ...app, paymentFailed: true }, now), "Your last payment failed. We've sent you an email about it."
  )
})

test('part of a day counts as a day', () => {
  const text = days => moreTokens({ ...free, hasPro: true, periodEnd: inDays(days) }, now)
  assert.equal(text(1.2), 'A new month starts in 2 days.')
  assert.equal(text(1), 'A new month starts within a day.')
  assert.equal(text(0.1), 'A new month starts within a day.')
})
