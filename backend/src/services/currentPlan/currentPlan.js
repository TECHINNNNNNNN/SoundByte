// How the plan is in Stripe right now. Someone can have two, say a gift on top of
// the one they pay for, so when one stops the other still counts.
export async function currentPlan(stripe, planId) {
  const plan = await stripe.subscriptions.retrieve(planId)
  if (plan.status === 'active') return plan
  const { data } = await stripe.subscriptions.list({ customer: plan.customer, status: 'active', limit: 1 })
  return data[0] ?? plan
}
