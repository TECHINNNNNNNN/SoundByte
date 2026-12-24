import test from 'node:test'
import assert from 'node:assert/strict'
import { findPlanOwner } from './findPlanOwner.js'

const db = {
  user: {
    findUnique: async ({ where }) => (where.stripeCustomerId === 'cus_ann' ? { id: 'ann' } : null)
  }
}

test('a plan bought on our site says whose it is', async () => {
  assert.equal(await findPlanOwner(db, { customer: 'cus_bob', metadata: { userId: 'bob' } }), 'bob')
})

test('a plan made by hand in Stripe is found by its customer', async () => {
  assert.equal(await findPlanOwner(db, { customer: 'cus_ann', metadata: {} }), 'ann')
  assert.equal(await findPlanOwner(db, { customer: 'cus_ann', metadata: null }), 'ann')
})

test("a customer we don't know has no owner", async () => {
  assert.equal(await findPlanOwner(db, { customer: 'cus_stranger', metadata: {} }), null)
})
