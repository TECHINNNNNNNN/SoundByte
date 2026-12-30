import test from 'node:test'
import assert from 'node:assert/strict'
import { closeCheckouts } from './closeCheckouts.js'

function stripeWith(sessions, justPaid) {
  const closed = []
  const list = async ({ customer, status }) => ({
    data: sessions.filter(session => session.customer === customer && session.status === status)
  })
  const expire = async id => {
    if (id === justPaid) throw new Error('Only open sessions can be expired')
    closed.push(id)
  }
  const retrieve = async id => ({ id, status: id === justPaid ? 'complete' : 'expired' })
  return { closed, checkout: { sessions: { list, expire, retrieve } } }
}

const sessions = [
  { id: 'a1', customer: 'cus_ann', status: 'open' },
  { id: 'a2', customer: 'cus_ann', status: 'open' },
  { id: 'a3', customer: 'cus_ann', status: 'complete' },
  { id: 'b1', customer: 'cus_bob', status: 'open' }
]

test("closes all of this customer's open pages and nothing else", async () => {
  const stripe = stripeWith(sessions)
  await closeCheckouts(stripe, 'cus_ann')
  assert.deepEqual(stripe.closed, ['a1', 'a2'])
})

test('passes the error on when a page was just paid', async () => {
  await assert.rejects(closeCheckouts(stripeWith(sessions, 'a2'), 'cus_ann'), /Only open sessions/)
})
