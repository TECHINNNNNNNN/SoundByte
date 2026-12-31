import test from 'node:test'
import assert from 'node:assert/strict'
import { closePayment } from './closePayment.js'

const periodStart = new Date('2026-12-30T00:00:00Z')
const proPayment = { id: 'p1', userId: 'ann', person: null, periodStart, tokens: 30 }
const freePayment = { id: 'p2', userId: null, person: 'bob-code', periodStart, tokens: 30 }

// Ann has Pro and Bob a free month. Both have used 100, and 30 of that isn't finished yet.
function setUp() {
  const used = { ann: 100, 'bob-code': 100 }
  const notes = new Set(['p1', 'p2'])
  const month = column => ({
    updateMany: async ({ where, data }) => {
      assert.equal(where.periodStart, periodStart)
      used[where[column]] += data.tokens.increment
    }
  })
  const tables = {
    openPayment: { deleteMany: async ({ where }) => ({ count: Number(notes.delete(where.id)) }) },
    usage: month('userId'),
    freeMonth: month('person')
  }
  return { db: { $transaction: work => work(tables) }, notes, used }
}

test('erases the note and leaves the tokens alone when the price was right', async () => {
  const { db, notes, used } = setUp()
  await closePayment(db, proPayment, 30)
  assert.deepEqual([...notes], ['p2'])
  assert.equal(used.ann, 100)
})

test('gives back what it did not cost, to the right month', async () => {
  const { db, used } = setUp()
  await closePayment(db, proPayment, 12)
  await closePayment(db, freePayment, 0)
  assert.deepEqual(used, { ann: 82, 'bob-code': 70 })
})

test('takes more when it cost more', async () => {
  const { db, used } = setUp()
  await closePayment(db, proPayment, 35)
  assert.equal(used.ann, 105)
})

test('nobody gets it back twice, also when two servers try at once', async () => {
  const { db, used } = setUp()
  await Promise.all([closePayment(db, proPayment, 0), closePayment(db, proPayment, 0)])
  await closePayment(db, proPayment, 0)
  assert.equal(used.ann, 70)
})
