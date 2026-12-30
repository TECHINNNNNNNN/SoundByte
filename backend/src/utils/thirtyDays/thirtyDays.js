// A month for someone without a Stripe plan: 30 days from today. From midnight, so that ten first
// uses at the same moment all mean the same month.
export function thirtyDays(now) {
  const periodStart = new Date(now)
  periodStart.setUTCHours(0, 0, 0, 0)
  const periodEnd = new Date(periodStart)
  periodEnd.setUTCDate(periodEnd.getUTCDate() + 30)
  return { periodStart, periodEnd }
}
