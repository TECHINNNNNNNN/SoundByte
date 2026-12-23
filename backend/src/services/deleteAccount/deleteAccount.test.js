import test from 'node:test'
import assert from 'node:assert/strict'
import { deleteAccount } from './deleteAccount.js'

// Writes down what happens, in order. A step named in failing throws instead.
function setUp({ stripeCustomerId = 'cus_ann', failing } = {}) {
  const done = []
  const step = name => async what => {
    if (name === failing) throw new Error(`${name} failed`)
    done.push(`${name} ${what}`)
  }
  const db = {
    user: {
      findUnique: async () => ({ stripeCustomerId }),
      delete: ({ where }) => step('account')(where.id)
    },
    digestDelivery: { findMany: async ({ where }) => { assert.equal(where.digest.userId, 'ann'); return [{ audioUrl: 'episode' }] } },
    message: { findMany: async ({ where }) => { assert.equal(where.conversation.userId, 'ann'); return [{ audioUrl: 'chat' }] } },
    authCode: { deleteMany: ({ where }) => step('codes')(where.userId) },
    $transaction: steps => Promise.all(steps)
  }
  const run = () => deleteAccount(db, { deleteCustomer: step('payments'), deleteAudio: step('audio') }, 'ann')
  return { done, run }
}

test('ends payments, then erases the audio, then the account', async () => {
  const { done, run } = setUp()
  await run()
  assert.deepEqual(done, ['payments cus_ann', 'audio episode,chat', 'codes ann', 'account ann'])
})

test('skips Stripe for someone who never went there', async () => {
  const { done, run } = setUp({ stripeCustomerId: null })
  await run()
  assert.deepEqual(done, ['audio episode,chat', 'codes ann', 'account ann'])
})

test('keeps the account when an earlier step fails', async () => {
  for (const failing of ['payments', 'audio']) {
    const { done, run } = setUp({ failing })
    await assert.rejects(run(), new RegExp(`${failing} failed`))
    assert.equal(done.some(line => line.startsWith('account')), false)
  }
})
