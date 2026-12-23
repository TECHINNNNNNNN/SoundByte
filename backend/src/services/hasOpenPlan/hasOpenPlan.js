// A plan Stripe can still charge for. After a failed payment it's past_due while Stripe retries the card.
const OPEN = ['active', 'trialing', 'past_due', 'unpaid', 'paused']

// Asks Stripe, not our database, because its messages can reach us late
export async function hasOpenPlan(stripe, customerId) {
  const { data } = await stripe.subscriptions.list({ customer: customerId, limit: 100 })
  return data.some(({ status }) => OPEN.includes(status))
}
