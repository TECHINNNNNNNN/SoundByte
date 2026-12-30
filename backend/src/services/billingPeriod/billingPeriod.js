import { findKeptMonth } from '../findKeptMonth/findKeptMonth.js'

// The month someone's tokens are counted in. With a paid plan that's the month Stripe bills
// for. Everyone else has 30 days, starting on the day they first use something.
// `tokens` is only there for someone who came back: what they had already used.
export async function billingPeriod(db, userId, now) {
  const plan = await db.subscription.findUnique({
    where: { userId },
    select: { status: true, currentPeriodStart: true, currentPeriodEnd: true }
  })
  if (plan?.status === 'active' && plan.currentPeriodStart) {
    return { periodStart: plan.currentPeriodStart, periodEnd: plan.currentPeriodEnd }
  }

  // The newest one, because a plan that ended early leaves its own month behind,
  // and that one can end later than the fresh month they got instead
  const saved = await db.usage.findFirst({
    where: { userId, periodEnd: { gt: now } },
    orderBy: { periodStart: 'desc' }
  })
  if (saved) return { periodStart: saved.periodStart, periodEnd: saved.periodEnd }

  // Deleting your account and coming back goes on with the same month
  const kept = await findKeptMonth(db, userId, now)
  if (kept) return kept

  // From midnight, so that ten first uses at the same moment don't each get a month of their own
  const periodStart = new Date(now)
  periodStart.setUTCHours(0, 0, 0, 0)
  const periodEnd = new Date(periodStart)
  periodEnd.setUTCDate(periodEnd.getUTCDate() + 30)
  return { periodStart, periodEnd }
}
