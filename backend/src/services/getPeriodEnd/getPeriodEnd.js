// Stripe keeps this date on the subscription's items, not on the subscription itself.
export function getPeriodEnd(subscription) {
  const seconds = subscription.items?.data?.[0]?.current_period_end
  if (!seconds) throw new Error(`Subscription ${subscription.id} has no end date`)
  return new Date(seconds * 1000)
}
