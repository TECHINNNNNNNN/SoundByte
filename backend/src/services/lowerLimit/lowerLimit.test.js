import test from 'node:test'
import assert from 'node:assert/strict'
import { lowerLimit } from './lowerLimit.js'

const now = new Date('2027-01-24')
const thisMonth = new Date('2027-02-23')
const lastMonth = new Date('2027-01-23')

// Follows the same rules as the real query
function dbWith(rows) {
  return {
    usage: {
      updateMany: async ({ where, data }) => rows
        .filter(row => row.userId === where.userId && row.periodEnd > where.periodEnd.gt && row.tokenLimit > where.tokenLimit.gt)
        .forEach(row => Object.assign(row, data))
    }
  }
}

test("lowers this month's limit and keeps what was used", async () => {
  const rows = [{ userId: 'ann', periodEnd: thisMonth, tokenLimit: 500000, tokens: 40000 }]
  await lowerLimit(dbWith(rows), 'ann', 50000, now)
  assert.deepEqual(rows, [{ userId: 'ann', periodEnd: thisMonth, tokenLimit: 50000, tokens: 40000 }])
})

test("leaves past months, other people and smaller limits alone", async () => {
  const rows = [
    { userId: 'ann', periodEnd: lastMonth, tokenLimit: 500000 },
    { userId: 'bob', periodEnd: thisMonth, tokenLimit: 500000 },
    { userId: 'ann', periodEnd: thisMonth, tokenLimit: 10000 }
  ]
  await lowerLimit(dbWith(rows), 'ann', 50000, now)
  assert.deepEqual(rows.map(row => row.tokenLimit), [500000, 500000, 10000])
})
