import test from 'node:test'
import assert from 'node:assert/strict'
import { freeMonth } from './freeMonth.js'
import { inboxCode } from '../../utils/inboxCode/inboxCode.js'

process.env.JWT_SECRET = 'test'

const now = new Date('2026-12-30T12:00:00Z')
const anns = {
  person: inboxCode('ann@gmail.com'),
  periodStart: new Date('2026-12-20T00:00:00Z'),
  periodEnd: new Date('2027-01-19T00:00:00Z'),
  tokens: 30_000
}

const find = (user, date = now) => freeMonth({
  user: { findUnique: async () => user },
  freeMonth: { findUnique: async ({ where }) => (where.person === anns.person ? anns : null) }
}, 'someone', date)

test('every account on the same inbox has the same month', async () => {
  for (const email of ['ann@gmail.com', 'ann+1@gmail.com', 'A.n.n+new@googlemail.com']) {
    const month = await find({ email, emailVerified: true })
    assert.equal(month.tokens, 30_000)
    assert.deepEqual(month.key, { person: anns.person, periodStart: anns.periodStart })
    assert.deepEqual(month.periodEnd, anns.periodEnd)
  }
})

test('someone else starts a month of their own', async () => {
  const month = await find({ email: 'bob@gmail.com', emailVerified: true })
  assert.equal(month.tokens, 0)
  assert.deepEqual(month.key, { person: inboxCode('bob@gmail.com'), periodStart: new Date('2026-12-30T00:00:00Z') })
})

test('a new month starts the moment the old one is over', async () => {
  const month = await find({ email: 'ann@gmail.com', emailVerified: true }, anns.periodEnd)
  assert.equal(month.tokens, 0)
  assert.deepEqual(month.key.periodStart, anns.periodEnd)
})

test("says nothing about the inbox, and can't be spent, before the email is confirmed", async () => {
  const month = await find({ email: 'ann@gmail.com', emailVerified: false })
  assert.equal(month.tokens, 0)
  assert.equal(month.key, undefined)
})
