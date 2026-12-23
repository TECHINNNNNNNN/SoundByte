import test from 'node:test'
import assert from 'node:assert/strict'
import { deleteCustomer } from './deleteCustomer.js'

// A small Stripe that writes down what it's asked to do, in order
function stripeWith({ customer = {}, plans = [], pages = [] }) {
  const done = []
  const stripe = {
    customers: {
      retrieve: async () => { if (customer instanceof Error) throw customer; return customer },
      del: async id => done.push(`delete ${id}`)
    },
    subscriptions: {
      list: async () => ({ data: plans }),
      cancel: async id => done.push(`end ${id}`)
    },
    checkout: {
      sessions: {
        list: async () => ({ data: pages }),
        expire: async id => done.push(`close ${id}`)
      }
    }
  }
  return { done, stripe }
}

test('closes payment pages and ends every plan before removing the customer', async () => {
  const { done, stripe } = stripeWith({
    pages: [{ id: 'page' }],
    plans: [
      { id: 'paid', status: 'active' },
      { id: 'unpaid', status: 'past_due' },
      { id: 'never_paid', status: 'incomplete_expired' }
    ]
  })
  await deleteCustomer(stripe, 'cus_1')
  assert.deepEqual(done, ['close page', 'end paid', 'end unpaid', 'delete cus_1'])
})

test('has nothing to do when Stripe no longer knows them', async () => {
  const missing = Object.assign(new Error('No such customer'), { code: 'resource_missing' })
  for (const customer of [missing, { deleted: true }]) {
    const { done, stripe } = stripeWith({ customer, plans: [{ id: 'paid', status: 'active' }] })
    await deleteCustomer(stripe, 'cus_1')
    assert.deepEqual(done, [])
  }
})

test('fails loudly when Stripe is down', async () => {
  const { stripe } = stripeWith({ customer: new Error('Stripe is down') })
  await assert.rejects(deleteCustomer(stripe, 'cus_1'), /Stripe is down/)
})
