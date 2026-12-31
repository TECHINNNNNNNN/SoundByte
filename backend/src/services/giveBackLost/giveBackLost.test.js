import test from 'node:test'
import assert from 'node:assert/strict'
import { giveBackLost } from './giveBackLost.js'

const now = new Date('2026-12-31T10:00:00Z')
const minutesAgo = minutes => new Date(now - minutes * 60 * 1000)
const periodStart = new Date('2026-12-30T00:00:00Z')

function setUp(ages) {
  let notes = ages.map((minutes, i) => ({ id: `p${i}`, userId: 'ann', person: null, periodStart, tokens: 30, createdAt: minutesAgo(minutes) }))
  const month = { used: 100 }
  const db = {
    openPayment: {
      findMany: async ({ where }) => notes.filter(note => note.createdAt < where.createdAt.lt),
      deleteMany: async ({ where }) => {
        const before = notes.length
        notes = notes.filter(({ id }) => id !== where.id)
        return { count: before - notes.length }
      }
    },
    usage: { updateMany: async ({ data }) => { month.used += data.tokens.increment } },
    $transaction: work => work(db)
  }
  return { db, month, left: () => notes.length }
}

test('gives back what a crashed server left behind, once', async () => {
  const { db, month, left } = setUp([56, 300])
  assert.equal(await giveBackLost(db, now), 2)
  assert.equal(await giveBackLost(db, now), 0)
  assert.equal(month.used, 40)
  assert.equal(left(), 0)
})

test('leaves alone what someone may still be working on', async () => {
  const { db, month, left } = setUp([0, 54])
  assert.equal(await giveBackLost(db, now), 0)
  assert.equal(month.used, 100)
  assert.equal(left(), 2)
})
