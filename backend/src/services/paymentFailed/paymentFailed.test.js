import test from 'node:test'
import assert from 'node:assert/strict'
import { paymentFailed } from './paymentFailed.js'

const plans = { ann: 'past_due', bob: 'unpaid', cat: 'active', dan: 'canceled' }
const db = {
  subscription: {
    findUnique: async ({ where }) => plans[where.userId] ? { status: plans[where.userId] } : null
  }
}

test('true while Stripe waits for the money', async () => {
  assert.equal(await paymentFailed(db, 'ann'), true)
  assert.equal(await paymentFailed(db, 'bob'), true)
})

test('false for a paid plan, an ended one, or none', async () => {
  for (const person of ['cat', 'dan', 'eve']) assert.equal(await paymentFailed(db, person), false, person)
})
