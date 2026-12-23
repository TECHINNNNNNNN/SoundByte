import test from 'node:test'
import assert from 'node:assert/strict'
import { tokensShort } from './tokensShort.js'

const off = { month: 0, left: 0 }
const free = { before: off, others: [], used: 0, limit: 50000 }

test('switching a digest back on only needs the episodes still to come', () => {
  // Three of its episodes are made, and one is left this month
  assert.equal(tokensShort({ ...free, used: 24000, after: { month: 40000, left: 8000 } }), null)
})

test('says how much is missing when the rest of this month does not fit', () => {
  assert.deepEqual(
    tokensShort({ ...free, used: 45000, after: { month: 40000, left: 8000 } }),
    { wholeMonth: false, needed: 8000, available: 5000 }
  )
})

test('refuses one that is too big for the plan, even late in the month', () => {
  assert.deepEqual(
    tokensShort({ ...free, after: { month: 150000, left: 10000 } }),
    { wholeMonth: true, needed: 150000, available: 50000 }
  )
})

test('leaves the tokens of other digests alone', () => {
  const pro = { before: off, others: [{ month: 450000, left: 30000 }], used: 420000, limit: 500000 }
  assert.equal(tokensShort({ ...pro, after: { month: 50000, left: 50000 } }), null)
  assert.equal(tokensShort({ ...pro, after: { month: 50001, left: 10000 } }).wholeMonth, true)
  assert.deepEqual(
    tokensShort({ ...pro, after: { month: 50000, left: 50001 } }),
    { wholeMonth: false, needed: 50001, available: 50000 }
  )
})

test('a cheaper digest is always fine, even over the limit', () => {
  const before = { month: 150000, left: 100000 }
  assert.equal(tokensShort({ ...free, used: 60000, before, after: { month: 75000, left: 40000 } }), null)
})
