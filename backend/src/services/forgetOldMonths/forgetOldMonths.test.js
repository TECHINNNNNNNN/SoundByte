import test from 'node:test'
import assert from 'node:assert/strict'
import { forgetOldMonths } from './forgetOldMonths.js'

test('only forgets months that are over', async () => {
  const day = number => new Date(Date.UTC(2027, 0, number))
  let months = [day(8), day(9), day(10)]
  const db = {
    freeMonth: { deleteMany: async ({ where }) => { months = months.filter(end => !(end <= where.periodEnd.lte)) } }
  }
  await forgetOldMonths(db, day(9))
  assert.deepEqual(months, [day(10)])
})
