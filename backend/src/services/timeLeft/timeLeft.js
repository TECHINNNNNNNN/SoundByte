const add = times => times.reduce((sum, ms) => sum + ms, 0)

// Estimates how many seconds an episode still needs, from how long each step usually takes.
// A step that runs late counts as almost done. Without usual times there's no estimate.
export function timeLeft(usual, step, msInStep) {
  if (!usual) return null

  const done = add(usual.slice(0, step - 1)) + Math.min(msInStep, usual[step - 1])
  return Math.round((add(usual) - done) / 1000)
}
