import { isAdmin } from '../isAdmin/isAdmin.js'
import { thirtyDays } from '../../utils/thirtyDays/thirtyDays.js'

// With a paid plan it's the month Stripe bills for. Admins don't pay, so they have 30 days,
// starting on the day they first use something.
async function findDates(db, userId, now) {
  const plan = await db.subscription.findUnique({
    where: { userId },
    select: { status: true, currentPeriodStart: true, currentPeriodEnd: true }
  })
  if (plan?.status === 'active' && plan.currentPeriodStart) {
    return { periodStart: plan.currentPeriodStart, periodEnd: plan.currentPeriodEnd }
  }
  if (!(await isAdmin(db, userId))) return null

  const latest = await db.usage.findFirst({
    where: { userId, periodEnd: { gt: now } },
    orderBy: { periodStart: 'desc' }
  })
  return latest ?? thirtyDays(now)
}

// This month of someone who has Pro, or null if they don't
export async function proMonth(db, userId, now) {
  const dates = await findDates(db, userId, now)
  if (!dates) return null

  const { periodStart, periodEnd } = dates
  const key = { userId, periodStart }
  const saved = await db.usage.findUnique({ where: { userId_periodStart: key } })
  return { table: 'usage', key, periodStart, periodEnd, tokens: saved?.tokens ?? 0 }
}
