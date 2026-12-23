const ONE_DAY = 24 * 60 * 60 * 1000

// Tells the owner when episodes keep failing, at most once a day. A first try that fails
// is often just a hiccup, so only the tries after it count. Running out of tokens is
// normal and never counts. Returns tell(results), to call after every round of episodes.
export function failureAlert(sendEmail) {
  let lastSent = -Infinity

  return async function tell(results) {
    const failed = results.filter(r => r.isRetry && !r.success && r.error !== 'Out of tokens')
    if (failed.length === 0 || Date.now() - lastSent < ONE_DAY) return

    try {
      await sendEmail({ count: failed.length, reasons: [...new Set(failed.map(r => r.error))] })
      lastSent = Date.now()
    } catch (error) {
      console.error('Could not tell the owner about failed episodes:', error.message)
    }
  }
}
