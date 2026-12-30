import test from 'node:test'
import assert from 'node:assert/strict'
import { takePayment } from './takePayment.js'

const now = new Date('2026-12-30T12:00:00Z')
const thisMonth = { periodStart: new Date('2026-12-30T00:00:00Z'), periodEnd: new Date('2027-01-29T00:00:00Z') }
const lastMonth = { periodStart: new Date('2026-11-01T00:00:00Z'), periodEnd: new Date('2026-12-01T00:00:00Z') }

// Follows the same rules as the real table, which has room for one month per inbox
function setUp({ saved = [], limit = 100, allocated = 0 } = {}) {
  let rows = saved.map(row => ({ person: 'ann', ...row }))
  const table = {
    deleteMany: async ({ where }) => { rows = rows.filter(row => row.periodEnd > where.periodEnd.lte) },
    createMany: async ({ data: [row] }) => { if (!rows.some(({ person }) => person === row.person)) rows.push({ ...row }) },
    updateMany: async ({ where, data }) => {
      const found = rows.filter(row => row.person === where.person && +row.periodStart === +where.periodStart && row.tokens <= where.tokens.lte)
      found.forEach(row => { row.tokens += data.tokens.increment })
      return { count: found.length }
    }
  }
  const usage = {
    table: 'freeMonth',
    key: { person: 'ann', periodStart: thisMonth.periodStart },
    periodEnd: thisMonth.periodEnd,
    tokens: rows.find(row => row.periodEnd > now)?.tokens ?? 0,
    limit,
    allocated
  }
  const take = (order, more) => takePayment({ freeMonth: table }, { usage: { ...usage, ...more }, ...order }, now)
  return { take, used: () => rows.map(row => row.tokens) }
}

test('takes the last tokens, but not more', async () => {
  const { take, used } = setUp({ saved: [{ ...thisMonth, tokens: 70 }] })
  assert.equal(await take({ price: 30 }), true)
  assert.equal(await take({ price: 1 }), false)
  assert.deepEqual(used(), [100])
})

test('ten orders at once only get what is there, in one month', async () => {
  const { take, used } = setUp()
  const taken = await Promise.all(Array.from({ length: 10 }, () => take({ price: 30 })))
  assert.equal(taken.filter(Boolean).length, 3)
  assert.deepEqual(used(), [90])
})

test('a new month takes the place of the old one', async () => {
  const { take, used } = setUp({ saved: [{ ...lastMonth, tokens: 100 }] })
  assert.equal(await take({ price: 30 }), true)
  assert.deepEqual(used(), [30])
})

test("leaves what's kept for coming episodes alone, unless it's for this one", async () => {
  assert.equal(await setUp({ allocated: 80 }).take({ price: 30 }), false)
  assert.equal(await setUp({ allocated: 80 }).take({ price: 30, setAside: 40 }), true)
})

test('takes nothing before the email is confirmed', async () => {
  const { take, used } = setUp()
  assert.equal(await take({ price: 30 }, { key: undefined }), false)
  assert.deepEqual(used(), [])
})
