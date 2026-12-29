// Says why a digest isn't allowed, or null if it's fine.
export function digestProblem({ frequency, audioLength, isActive }, { isPro, otherActive, paymentFailed }) {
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
  const needsPro = (limit, hint) => ({
    status: 403,
    error: `${limit} ${paymentFailed ? 'Your last payment failed, so update your card in your account.' : hint}`
  })

  if (otherActive >= 1) {
    return needsPro('The free plan has room for one show.', 'Pause the other one, or get Pro for more.')
  }
  if (frequency === 'monthly') {
    return needsPro('Monthly shows need Pro.', 'The free plan has one episode a week.')
  }
  if (audioLength > 5) {
    return needsPro('10-minute episodes need Pro.', 'The free plan goes up to 5 minutes.')
  }
  return null
}
