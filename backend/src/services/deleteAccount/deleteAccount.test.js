import test from 'node:test'
import assert from 'node:assert/strict'
import { deleteAccount } from './deleteAccount.js'

process.env.JWT_SECRET = 'test'

// Writes down what happens, in order. A step named in failing throws instead.
// The database refuses the first few times when they spend something at that very moment.
function setUp({ stripeCustomerId = 'cus_ann', numberLater = stripeCustomerId, failing, refusals = 0 } = {}) {
  const done = []
  const step = name => async what => {
    if (name === failing) throw new Error(`${name} failed`)
    done.push(`${name} ${what}`)
  }
  const month = { tokens: 30_000, periodStart: new Date(), periodEnd: new Date() }
  const tx = {
    user: {
      findUnique: async () => ({ email: 'ann@work.co', emailVerified: true, subscription: null, usages: [month] }),
      deleteMany: async ({ where }) => {
        if (where.stripeCustomerId !== numberLater) return { count: 0 }
        await step('account')(where.id)
        return { count: 1 }
      }
    },
    keptMonth: { createMany: ({ data }) => step('month')(data[0].tokens), updateMany: async () => {} },
    authCode: { deleteMany: ({ where }) => step('codes')(where.userId) }
  }
  const db = {
    user: { findUnique: async () => ({ stripeCustomerId }) },
    digestDelivery: { findMany: async ({ where }) => { assert.equal(where.digest.userId, 'ann'); return [{ audioUrl: 'episode' }] } },
    message: { findMany: async ({ where }) => { assert.equal(where.conversation.userId, 'ann'); return [{ audioUrl: 'chat' }] } },
    $transaction: async (work, { isolationLevel }) => {
      assert.equal(isolationLevel, 'RepeatableRead')
      if (refusals-- > 0) throw new Error('could not serialize access')
      return work(tx)
    }
  }
  const run = () => deleteAccount(db, { deleteCustomer: step('payments'), deleteAudio: step('audio') }, 'ann')
  return { done, run }
}

test('ends payments, then erases the audio, then the account, and keeps what they used', async () => {
  const { done, run } = setUp()
  await run()
  assert.deepEqual(done, ['payments cus_ann', 'audio episode,chat', 'month 30000', 'codes ann', 'account ann'])
})

test('skips Stripe for someone who never went there', async () => {
  const { done, run } = setUp({ stripeCustomerId: null })
  await run()
  assert.equal(done.some(line => line.startsWith('payments')), false)
  assert.equal(done.at(-1), 'account ann')
})

test('tries again when they spend something at that very moment', async () => {
  const { done, run } = setUp({ refusals: 1 })
  await run()
  assert.deepEqual(done.slice(-3), ['month 30000', 'codes ann', 'account ann'])
})

test('keeps the account when another tab opened the payment page meanwhile', async () => {
  const { done, run } = setUp({ stripeCustomerId: null, numberLater: 'cus_new' })
  await assert.rejects(run(), /opened the payment page/)
  assert.equal(done.includes('account ann'), false)
})

test('keeps the account when an earlier step fails', async () => {
  for (const failing of ['payments', 'audio']) {
    const { done, run } = setUp({ failing })
    await assert.rejects(run(), new RegExp(`${failing} failed`))
    assert.equal(done.some(line => line.startsWith('account')), false)
  }
})
