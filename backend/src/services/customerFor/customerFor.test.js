import test from 'node:test'
import assert from 'node:assert/strict'
import { customerFor } from './customerFor.js'

const ann = { userId: 'ann', email: 'ann@example.com' }

// Ann in our database, and a Stripe that knows these customers
function setUp({ saved = null, atStripe = {} } = {}) {
  const user = { stripeCustomerId: saved }
  const customers = { ...atStripe }
  let made = 0
  const db = {
    user: {
      findUnique: async () => (user.isGone ? null : { ...user }),
      updateMany: async ({ where, data }) => {
        if (user.isGone || user.stripeCustomerId !== where.stripeCustomerId) return { count: 0 }
        Object.assign(user, data)
        return { count: 1 }
      }
    }
  }
  const stripe = {
    customers: {
      retrieve: async id => customers[id] ?? Promise.reject(Object.assign(new Error('Unknown'), { code: 'resource_missing' })),
      create: async details => {
        const id = `new_${++made}`
        customers[id] = { id, ...details }
        return customers[id]
      },
      del: async id => { customers[id] = { id, deleted: true } }
    }
  }
  const alive = () => Object.values(customers).filter(({ deleted }) => !deleted).map(({ id }) => id)
  return { user, stripe, alive, find: () => customerFor(db, stripe, ann) }
}

test('makes a customer once, and uses that one from then on', async () => {
  const { find, user, alive } = setUp()
  assert.equal(await find(), 'new_1')
  assert.equal(await find(), 'new_1')
  assert.equal(user.stripeCustomerId, 'new_1')
  assert.deepEqual(alive(), ['new_1'])
})

test('five tabs at the same moment all get the same one, and nothing extra stays at Stripe', async () => {
  const { find, user, alive } = setUp()
  const found = await Promise.all([find(), find(), find(), find(), find()])
  assert.deepEqual([...new Set(found)], [user.stripeCustomerId])
  assert.deepEqual(alive(), [user.stripeCustomerId])
})

test("makes a new one when Stripe deleted theirs, or doesn't know it", async () => {
  for (const atStripe of [{ old: { id: 'old', deleted: true } }, {}]) {
    const { find, alive } = setUp({ saved: 'old', atStripe })
    assert.deepEqual(await Promise.all([find(), find()]), [alive()[0], alive()[0]])
    assert.equal(alive().length, 1)
  }
})

test("doesn't take Stripe being down for a missing customer", async () => {
  const { find, stripe, user } = setUp({ saved: 'old' })
  stripe.customers.retrieve = async () => { throw new Error('Stripe is down') }
  await assert.rejects(find(), /Stripe is down/)
  assert.equal(user.stripeCustomerId, 'old')
})

test('leaves nothing at Stripe for someone who deletes their account meanwhile', async () => {
  const { find, stripe, user, alive } = setUp()
  const { create } = stripe.customers
  stripe.customers.create = async details => {
    user.isGone = true
    return create(details)
  }
  await assert.rejects(find(), /deleted their account/)
  assert.deepEqual(alive(), [])
})
