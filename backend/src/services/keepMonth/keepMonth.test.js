import test from 'node:test'
import assert from 'node:assert/strict'
import { keepMonth } from './keepMonth.js'
import { inboxCode } from '../../utils/inboxCode/inboxCode.js'

process.env.JWT_SECRET = 'test'

const day = date => new Date(`${date}T00:00:00Z`)
const now = day('2026-12-26')
const month = (tokens, start = '2026-12-10', end = '2027-01-09') => ({ tokens, periodStart: day(start), periodEnd: day(end) })
const person = inboxCode('ann@work.co')

// What's kept after someone with this month deletes their account
async function keptAfter(used, { before, emailVerified = true, status } = {}) {
  let kept = before && { person, ...before }
  const db = {
    user: {
      findUnique: async () => ({
        email: 'ann@work.co', emailVerified, subscription: status ? { status } : null, usages: used ? [used] : []
      })
    },
    keptMonth: {
      createMany: async ({ data: [row] }) => { kept ??= row },
      updateMany: async ({ where: { OR: [less, over] }, data }) => {
        if (kept.tokens < less.tokens.lt || kept.periodEnd <= over.periodEnd.lte) kept = { ...kept, ...data }
      }
    }
  }
  await keepMonth(db, 'ann', now)
  return kept
}

test('keeps what they used, under a code', async () => {
  assert.deepEqual(await keptAfter(month(30_000)), { person, ...month(30_000) })
})

test('keeps nothing when they used nothing', async () => {
  assert.equal(await keptAfter(undefined), undefined)
  assert.equal(await keptAfter(month(0)), undefined)
})

test('a second account with the same inbox only counts when it used more', async () => {
  const before = month(30_000)
  assert.equal((await keptAfter(month(100), { before })).tokens, 30_000)
  assert.equal((await keptAfter(month(45_000), { before })).tokens, 45_000)
})

test('a month that is over makes way for the new one', async () => {
  const before = month(50_000, '2026-11-20', '2026-12-20')
  assert.deepEqual(await keptAfter(month(100), { before }), { person, ...month(100) })
})

test("doesn't keep a paid month, but does when the card failed", async () => {
  assert.equal(await keptAfter(month(200_000), { status: 'active' }), undefined)
  assert.equal((await keptAfter(month(40_000), { status: 'past_due' })).tokens, 40_000)
})

test("doesn't hold it against an email nobody confirmed", async () => {
  assert.equal(await keptAfter(month(30_000), { emailVerified: false }), undefined)
})
