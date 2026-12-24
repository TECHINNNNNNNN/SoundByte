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

  // Someone whose card failed already has a plan, so they can't upgrade
  const needsPro = (limit, hint) => ({
    status: 403,
    error: `${limit} ${paymentFailed ? 'Your last payment failed, so update your card on your profile page.' : hint}`,
    upgradeRequired: true
  })

  if (otherActive >= 1) {
    return needsPro('Free tier allows only 1 active digest.', 'Upgrade to Pro for more!')
  }
  if (frequency === 'monthly') {
    return needsPro('Monthly digests require Pro subscription.', 'Free tier supports daily or weekly only.')
  }
  if (audioLength > 5) {
    return needsPro('10-minute digests require Pro subscription.', 'Free tier maximum is 5 minutes.')
  }
  return null
}
