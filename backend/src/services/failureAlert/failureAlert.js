const ONE_DAY = 24 * 60 * 60 * 1000

// Tells the owner when episodes don't go out, at most once a day. A first try that fails
// is often just a hiccup, so only the tries after it count. An email that couldn't be sent
// always counts, because it was already tried three times. Running out of tokens is
// normal and never counts. Returns tell(results), to call after every round of episodes.
export function failureAlert(sendEmail) {
  let lastSent = -Infinity
  let untold = [] // Kept for the next round when our own email couldn't be sent either

  function problem({ success, isRetry, error, emailError }) {
    if (success) return emailError
    return isRetry && error !== 'Out of tokens' ? error : null
  }

  return async function tell(results) {
    const problems = [...untold, ...results.map(problem).filter(Boolean)]
    if (problems.length === 0 || Date.now() - lastSent < ONE_DAY) return

    try {
      await sendEmail({ count: problems.length, reasons: [...new Set(problems)] })
      lastSent = Date.now()
      untold = []
    } catch (error) {
      untold = problems
      console.error('Could not tell the owner about failed episodes:', error.message)
    }
  }
}
