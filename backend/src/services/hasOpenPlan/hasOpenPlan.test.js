import test from 'node:test'
import assert from 'node:assert/strict'
import { hasOpenPlan } from './hasOpenPlan.js'

const stripeWith = (...statuses) => ({
  subscriptions: {
    list: async ({ customer }) => ({ data: customer === 'cus_ann' ? statuses.map(status => ({ status })) : [] })
  }
})

test('a paid plan and one with a failed payment both count', async () => {
  for (const status of ['active', 'trialing', 'past_due', 'unpaid', 'paused']) {
    assert.equal(await hasOpenPlan(stripeWith(status), 'cus_ann'), true, status)
  }
})

test("a plan that ended or never started doesn't count", async () => {
  assert.equal(await hasOpenPlan(stripeWith(), 'cus_ann'), false)
  assert.equal(await hasOpenPlan(stripeWith('canceled', 'incomplete', 'incomplete_expired'), 'cus_ann'), false)
})

test('finds the open one among old ones, and only for this customer', async () => {
  const stripe = stripeWith('incomplete_expired', 'past_due')
  assert.equal(await hasOpenPlan(stripe, 'cus_ann'), true)
  assert.equal(await hasOpenPlan(stripe, 'cus_bob'), false)
})
