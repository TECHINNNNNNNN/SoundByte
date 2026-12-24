const ENDED = ['unpaid', 'canceled']

// Stripe can tell us about the same ended plan more than once. Only the first time counts.
export function planJustEnded(before, now) {
  return ENDED.includes(now) && !ENDED.includes(before)
}
