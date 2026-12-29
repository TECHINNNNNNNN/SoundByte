const DAY = 24 * 60 * 60 * 1000

// What someone without enough tokens can do about it. People never see the word "token".
// tooBig: a whole month of it doesn't fit the plan, so waiting doesn't help.
export function moreTokens({ hasPro, paymentFailed, periodEnd, tooBig = false }, now) {
  if (paymentFailed && !hasPro) {
    return 'Your last payment failed. Update your card in your account to get Pro back.'
  }

  const days = Math.ceil((periodEnd - now) / DAY)
  const without = tooBig
    ? 'Try fewer or shorter episodes'
    : `A new month starts ${days > 1 ? `in ${days} days` : 'within a day'}`
  return hasPro ? `${without}.` : `${without}, or get Pro for more.`
}
