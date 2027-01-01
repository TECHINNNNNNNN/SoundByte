// Says why a digest isn't allowed, or null if it's fine.
// isFromApp: then it only says what the free plan has, because Apple doesn't let an app point to a plan to buy.
export function digestProblem(
  { frequency, audioLength, isActive }, { isPro, otherActive, paymentFailed, isFromApp = false }
) {
  if (![2, 5, 10].includes(audioLength)) {
    return { status: 400, error: 'Audio length must be 2, 5, or 10 minutes' }
  }
  if (!['daily', 'weekly', 'monthly'].includes(frequency)) {
    return { status: 400, error: 'Invalid frequency' }
  }
  if (typeof isActive !== 'boolean') {
    return { status: 400, error: 'isActive must be true or false' }
  }

  // The rest are free plan limits, and a paused digest costs nothing
  if (isPro || !isActive) return null

  // Someone whose card failed already has a plan, so they can't get a second one
  const card = isFromApp
    ? "Your last payment failed. We've sent you an email about it."
    : 'Your last payment failed, so update your card in your account.'
  const refuse = (limit, hint) => ({ status: 403, error: `${limit} ${paymentFailed ? card : hint}` })

  if (otherActive >= 1) {
    return refuse(
      'The free plan has room for one show.',
      isFromApp ? 'Pause the other one first.' : 'Pause the other one, or get Pro for more.'
    )
  }
  if (frequency === 'monthly') {
    return isFromApp
      ? refuse('The free plan has no monthly shows.', 'It has one episode a week.')
      : refuse('Monthly shows need Pro.', 'The free plan has one episode a week.')
  }
  if (audioLength > 5) {
    return isFromApp
      ? refuse('The free plan has no 10-minute episodes.', 'It goes up to 5 minutes.')
      : refuse('10-minute episodes need Pro.', 'The free plan goes up to 5 minutes.')
  }
  return null
}
