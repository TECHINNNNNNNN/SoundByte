import test from 'node:test'
import assert from 'node:assert/strict'
import { billingPeriod } from './billingPeriod.js'

process.env.JWT_SECRET = 'test'

const day = date => new Date(`${date}T00:00:00Z`)
const now = day('2026-12-26')
const month = (start, end) => ({ periodStart: day(start), periodEnd: day(end) })

function fakeDb({ plan = null, months = [], kept = null }) {
  return {
    user: { findUnique: async () => ({ email: 'ann@work.co', emailVerified: true }) },
    keptMonth: { findFirst: async () => kept },
    subscription: { findUnique: async () => plan },
    usage: {
      findFirst: async ({ where, orderBy }) => {
        const [[field]] = Object.entries(orderBy)
        return months.filter(m => m.periodEnd > where.periodEnd.gt).sort((a, b) => b[field] - a[field])[0] ?? null
      }
    }
  }
}

test("uses Stripe's month while the plan is paid", async () => {
  const plan = { status: 'active', currentPeriodStart: day('2026-12-20'), currentPeriodEnd: day('2027-01-20') }
  const db = fakeDb({ plan, months: [month('2026-12-25', '2027-01-24')] })
  assert.deepEqual(await billingPeriod(db, 'ann', now), month('2026-12-20', '2027-01-20'))
})

test('a plan that ended early makes way for the fresh month', async () => {
  const plan = { status: 'canceled', currentPeriodStart: day('2026-12-25'), currentPeriodEnd: day('2027-01-25') }
  const db = fakeDb({ plan, months: [month('2026-12-25', '2027-01-25'), month('2026-12-26', '2027-01-24')] })
  assert.deepEqual(await billingPeriod(db, 'ann', now), month('2026-12-26', '2027-01-24'))
})

test('starts 30 new days when the last month is over', async () => {
  const db = fakeDb({ months: [month('2026-11-20', '2026-12-20')] })
  assert.deepEqual(await billingPeriod(db, 'ann', now), month('2026-12-26', '2027-01-25'))
})

test('someone who deleted their account and came back goes on with the same month', async () => {
  const kept = { ...month('2026-12-10', '2027-01-09'), tokens: 30_000 }
  assert.deepEqual(await billingPeriod(fakeDb({ kept }), 'ann', now), kept)
})

test('that only counts until they have a month of their own, or pay for one', async () => {
  const kept = { ...month('2026-12-10', '2027-01-09'), tokens: 30_000 }
  const plan = { status: 'active', currentPeriodStart: day('2026-12-20'), currentPeriodEnd: day('2027-01-20') }
  const own = month('2026-12-25', '2027-01-24')
  assert.deepEqual(await billingPeriod(fakeDb({ kept, months: [own] }), 'ann', now), own)
  assert.deepEqual(await billingPeriod(fakeDb({ kept, plan }), 'ann', now), month('2026-12-20', '2027-01-20'))
})

test('a new month starts at midnight, so two first uses at once get the same one', async () => {
  const later = new Date('2026-12-26T15:30:00.123Z')
  assert.deepEqual(await billingPeriod(fakeDb({}), 'ann', later), month('2026-12-26', '2027-01-25'))
})
