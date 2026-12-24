const DAY = 24 * 60 * 60 * 1000

// What someone without enough tokens can do about it
export function moreTokens({ hasPro, paymentFailed, periodEnd }, now) {
  if (paymentFailed && !hasPro) {
    return 'Your last payment failed. Update your card on your profile page to get your Pro tokens back.'
  }

  const days = Math.ceil((periodEnd - now) / DAY)
  const refill = `Your tokens refill ${days > 1 ? `in ${days} days` : 'within a day'}`
  return hasPro ? `${refill}.` : `${refill}, or you can upgrade to Pro for more.`
}
