// Stripe's messages can arrive out of order. While someone's plan is active, skip news
// about another subscription that isn't, or about this one from before it was paid.
export function isLateMessage(saved, incoming) {
  if (saved?.status !== 'active' || incoming.status === 'active') return false
  return saved.stripeSubscriptionId !== incoming.id || incoming.status === 'incomplete'
}
