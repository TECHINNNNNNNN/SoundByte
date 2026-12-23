const add = times => times.reduce((sum, ms) => sum + ms, 0)

// Estimates how far an episode is, from how long each step usually takes. A step that runs
// late counts as almost done, and the bar stops at 95% until the episode is really there.
// Without usual times there's no estimate, so the bar only counts the finished steps.
export function timeLeft(usual, step, msInStep) {
  if (!usual) return { secondsLeft: null, percent: Math.round((step - 1) / 3 * 100) }

  const total = add(usual)
  const done = add(usual.slice(0, step - 1)) + Math.min(msInStep, usual[step - 1])
  return {
    secondsLeft: Math.round((total - done) / 1000),
    percent: Math.min(95, Math.round(done / total * 100))
  }
}
