import test from 'node:test'
import assert from 'node:assert/strict'
import { currentPlan } from './currentPlan.js'

const stripeWith = (...plans) => ({
  subscriptions: {
    retrieve: async id => plans.find(p => p.id === id),
    list: async ({ customer, status }) => ({
      data: plans.filter(p => p.customer === customer && p.status === status)
    })
  }
})
const paid = { id: 'sub_paid', customer: 'cus_ann', status: 'active' }

test('an active plan is the one we use', async () => {
  assert.equal(await currentPlan(stripeWith(paid), 'sub_paid'), paid)
})

test('a plan that stopped, with nothing else', async () => {
  for (const status of ['canceled', 'past_due', 'unpaid', 'incomplete']) {
    const plan = { ...paid, status }
    assert.equal(await currentPlan(stripeWith(plan), 'sub_paid'), plan, status)
  }
})

test('a gift ends but they still pay for their own', async () => {
  const gift = { id: 'sub_gift', customer: 'cus_ann', status: 'canceled' }
  assert.equal(await currentPlan(stripeWith(gift, paid), 'sub_gift'), paid)
})

test("someone else's plan doesn't count", async () => {
  const gift = { id: 'sub_gift', customer: 'cus_bob', status: 'canceled' }
  assert.equal(await currentPlan(stripeWith(gift, paid), 'sub_gift'), gift)
})
