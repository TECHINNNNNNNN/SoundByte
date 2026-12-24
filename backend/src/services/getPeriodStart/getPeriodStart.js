// Months have 28 to 31 days, so use Stripe's own date instead of counting back from the end.
export function getPeriodStart(subscription) {
  const seconds = subscription.items?.data?.[0]?.current_period_start
  if (!seconds) throw new Error(`Subscription ${subscription.id} has no start date`)
  return new Date(seconds * 1000)
}
