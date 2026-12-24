import test from 'node:test'
import assert from 'node:assert/strict'
import { moreTokens } from './moreTokens.js'

const now = new Date('2026-12-24T03:00:00Z')
const inDays = days => new Date(now.getTime() + days * 24 * 60 * 60 * 1000)
const free = { hasPro: false, paymentFailed: false, periodEnd: inDays(12) }

test('free: wait or upgrade', () => {
  assert.equal(moreTokens(free, now), 'Your tokens refill in 12 days, or you can upgrade to Pro for more.')
})

test('Pro: only wait, never "upgrade"', () => {
  assert.equal(moreTokens({ ...free, hasPro: true }, now), 'Your tokens refill in 12 days.')
})

test('a failed card: update it, because upgrading is refused', () => {
  const text = moreTokens({ ...free, paymentFailed: true }, now)
  assert.match(text, /Update your card/)
  assert.doesNotMatch(text, /upgrade/i)
})

test('an admin keeps Pro even if a payment failed', () => {
  assert.equal(moreTokens({ ...free, hasPro: true, paymentFailed: true }, now), 'Your tokens refill in 12 days.')
})

test('part of a day counts as a day', () => {
  const text = days => moreTokens({ ...free, hasPro: true, periodEnd: inDays(days) }, now)
  assert.equal(text(1.2), 'Your tokens refill in 2 days.')
  assert.equal(text(1), 'Your tokens refill within a day.')
  assert.equal(text(0.1), 'Your tokens refill within a day.')
})
