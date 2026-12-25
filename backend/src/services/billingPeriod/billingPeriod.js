// The month someone's tokens are counted in. With a paid plan that's the month Stripe bills
// for. Everyone else has 30 days, starting when they first use something.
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

  const periodEnd = new Date(now)
  periodEnd.setDate(periodEnd.getDate() + 30)
  return { periodStart: now, periodEnd }
}
