import test from 'node:test'
import assert from 'node:assert/strict'
import { proMonth } from './proMonth.js'

const day = date => new Date(`${date}T00:00:00Z`)
const now = day('2026-12-26')
const month = (start, end, tokens) => ({ periodStart: day(start), periodEnd: day(end), tokens })
const paid = { status: 'active', currentPeriodStart: day('2026-12-20'), currentPeriodEnd: day('2027-01-20') }

async function find({ plan = null, role = 'user', months = [] }) {
  const found = await proMonth({
    subscription: { findUnique: async () => plan },
    user: { findUnique: async () => ({ role }) },
    usage: {
      findFirst: async ({ where }) => months
        .filter(({ periodEnd }) => periodEnd > where.periodEnd.gt)
        .sort((a, b) => b.periodStart - a.periodStart)[0] ?? null,
      findUnique: async ({ where }) => months
        .find(({ periodStart }) => +periodStart === +where.userId_periodStart.periodStart) ?? null
    }
  }, 'ann', now)
  return found && month(found.periodStart.toISOString().slice(0, 10), found.periodEnd.toISOString().slice(0, 10), found.tokens)
}

test("uses Stripe's month while the plan is paid", async () => {
  assert.deepEqual(await find({ plan: paid }), month('2026-12-20', '2027-01-20', 0))
  const months = [month('2026-12-20', '2027-01-20', 700), month('2026-12-25', '2027-01-24', 9)]
  assert.deepEqual(await find({ plan: paid, months }), month('2026-12-20', '2027-01-20', 700))
})

test("is null without a plan, or when it isn't paid", async () => {
  const months = [month('2026-12-20', '2027-01-20', 700)]
  assert.equal(await find({ months }), null)
  for (const status of ['past_due', 'unpaid', 'canceled']) {
    assert.equal(await find({ plan: { ...paid, status }, months }), null)
  }
})

test('admins have 30 days at a time, without paying', async () => {
  const last = month('2026-11-20', '2026-12-20', 900)
  assert.deepEqual(await find({ role: 'admin', months: [last] }), month('2026-12-26', '2027-01-25', 0))
  const open = month('2026-12-16', '2027-01-15', 80)
  assert.deepEqual(await find({ role: 'admin', months: [last, open] }), open)
})
