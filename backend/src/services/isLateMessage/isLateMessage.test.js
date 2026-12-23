import test from 'node:test'
import assert from 'node:assert/strict'
import { isLateMessage } from './isLateMessage.js'

const saved = (id, status) => ({ stripeSubscriptionId: id, status })
const incoming = (id, status) => ({ id, status })

test('keeps the first message we ever get', () => {
  assert.equal(isLateMessage(null, incoming('sub_1', 'incomplete')), false)
})

test('keeps a new subscription after the old one was cancelled', () => {
  assert.equal(isLateMessage(saved('sub_1', 'canceled'), incoming('sub_2', 'active')), false)
})

test('keeps a real cancellation', () => {
  assert.equal(isLateMessage(saved('sub_2', 'active'), incoming('sub_2', 'canceled')), false)
})

test('skips an old cancellation when a newer plan is active', () => {
  assert.equal(isLateMessage(saved('sub_2', 'active'), incoming('sub_1', 'canceled')), true)
})

test('skips a "not paid yet" message that arrives after the payment', () => {
  assert.equal(isLateMessage(saved('sub_1', 'active'), incoming('sub_1', 'incomplete')), true)
})
