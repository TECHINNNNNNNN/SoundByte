import test from 'node:test'
import assert from 'node:assert/strict'
import { takePayment } from './takePayment.js'

const periodStart = new Date('2026-12-30T00:00:00Z')

// One month of Ann's in the database, or none yet. `before` is what she used before she deleted her account.
function month(tokens, { tokenLimit = 100, allocatedTokens = 0, before = 0 } = {}) {
  const saved = tokens === null ? [] : [{ userId: 'ann', periodStart, tokens }]
  const usage = { id: saved[0] && 'saved', userId: 'ann', periodStart, tokens: tokens ?? before, tokenLimit, extraTokens: 0, allocatedTokens }
  const db = {
    usage: {
      createMany: async ({ data }) => { if (!saved.length) saved.push({ ...data[0] }) },
      updateMany: async ({ where, data }) => {
        const found = saved.filter(row => row.tokens <= (where.tokens?.lte ?? Infinity))
        found.forEach(row => { row.tokens += data.tokens.increment })
        return { count: found.length }
      }
    }
  }
  return { take: order => takePayment(db, { usage, ...order }), used: () => saved.map(row => row.tokens) }
}

test('takes the last tokens, but not more', async () => {
  const { take, used } = month(70)
  assert.equal(await take({ price: 30 }), true)
  assert.equal(await take({ price: 1 }), false)
  assert.deepEqual(used(), [100])
})

test('ten orders at once only get what is there, in one month', async () => {
  const { take, used } = month(null)
  const taken = await Promise.all(Array.from({ length: 10 }, () => take({ price: 30 })))
  assert.equal(taken.filter(Boolean).length, 3)
  assert.deepEqual(used(), [90])
})

test('someone who came back only gets what they had left', async () => {
  const { take, used } = month(null, { before: 70 })
  const taken = await Promise.all(Array.from({ length: 10 }, () => take({ price: 30 })))
  assert.equal(taken.filter(Boolean).length, 1)
  assert.deepEqual(used(), [100])
})

test("leaves what's kept for coming episodes alone, unless it's for this one", async () => {
  assert.equal(await month(0, { allocatedTokens: 80 }).take({ price: 30 }), false)
  assert.equal(await month(0, { allocatedTokens: 80 }).take({ price: 30, setAside: 40 }), true)
})

test('an episode we kept tokens for goes on after the limit went down', async () => {
  assert.equal(await month(300, { allocatedTokens: 80 }).take({ price: 30, setAside: 80 }), true)
})
