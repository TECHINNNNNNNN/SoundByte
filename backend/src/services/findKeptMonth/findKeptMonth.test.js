import test from 'node:test'
import assert from 'node:assert/strict'
import { findKeptMonth } from './findKeptMonth.js'
import { inboxCode } from '../../utils/inboxCode/inboxCode.js'

process.env.JWT_SECRET = 'test'

const now = new Date('2026-12-26T00:00:00Z')
const kept = { person: inboxCode('ann@gmail.com'), periodEnd: new Date('2027-01-09T00:00:00Z'), tokens: 30_000 }

const find = (user, at = now) => findKeptMonth({
  user: { findUnique: async () => user },
  keptMonth: {
    findFirst: async ({ where }) => where.person === kept.person && kept.periodEnd > where.periodEnd.gt ? kept : null
  }
}, 'ann', at)

test('finds the month of someone who came back, however they spell their email', async () => {
  assert.equal(await find({ email: 'ann@gmail.com', emailVerified: true }), kept)
  assert.equal(await find({ email: 'A.nn+new@gmail.com', emailVerified: true }), kept)
})

test('nothing for someone else, or when the month is over', async () => {
  assert.equal(await find({ email: 'bob@gmail.com', emailVerified: true }), null)
  assert.equal(await find({ email: 'ann@gmail.com', emailVerified: true }, kept.periodEnd), null)
})

test('says nothing before the email is confirmed, or when the account is gone', async () => {
  assert.equal(await find({ email: 'ann@gmail.com', emailVerified: false }), null)
  assert.equal(await find(null), null)
})
