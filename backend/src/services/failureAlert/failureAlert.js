// Tells the owner when episodes don't go out. A first try that fails is often just a hiccup,
// so only the tries after it count. An email that couldn't be sent always counts, because it
// was already tried three times. Running out of tokens is normal and never counts.
// We write about the same person once a day at most. Otherwise someone with a show that always
// fails would use up the alarm, and nobody would hear about a real problem that hits everyone.
// `aboutThem` and `emails` are dailyCounts. Returns tell(results), to call after every round of episodes.
export function failureAlert(sendEmail, { aboutThem, emails }) {
  let untold = [] // Kept for the next round when our own email couldn't be sent either

  function whatWentWrong({ success, isRetry, error, emailError }) {
    if (success) return emailError
    return isRetry && error !== 'Out of tokens' ? error : null
  }

  return async function tell(results) {
    const all = [
      ...untold,
      ...results.map(result => ({ userId: result.userId, reason: whatWentWrong(result) })).filter(({ reason }) => reason)
    ]
    const known = await Promise.all(all.map(({ userId }) => aboutThem.isFull(userId)))
    const problems = all.filter((_, i) => !known[i])
    if (problems.length === 0 || await emails.isFull('owner')) return

    const people = new Set(problems.map(({ userId }) => userId))
    const reasons = new Set(problems.map(({ reason }) => reason))
    try {
      await sendEmail({ count: problems.length, people: people.size, reasons: [...reasons] })
      untold = []
    } catch (error) {
      untold = problems
      console.error('Could not tell the owner about failed episodes:', error.message)
      return
    }
    await Promise.all([emails.add('owner'), ...[...people].map(aboutThem.add)])
  }
}
