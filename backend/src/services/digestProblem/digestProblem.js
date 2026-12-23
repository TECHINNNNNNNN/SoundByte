const upgrade = error => ({ status: 403, error, upgradeRequired: true })

// Says why a digest isn't allowed, or null if it's fine.
export function digestProblem({ frequency, audioLength, isActive }, { isPro, otherActive }) {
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

  if (otherActive >= 1) {
    return upgrade('Free tier allows only 1 active digest. Upgrade to Pro for unlimited digests!')
  }
  if (frequency === 'monthly') {
    return upgrade('Monthly digests require Pro subscription. Free tier supports daily or weekly only.')
  }
  if (audioLength > 5) {
    return upgrade('10-minute digests require Pro subscription. Free tier maximum is 5 minutes.')
  }
  return null
}
