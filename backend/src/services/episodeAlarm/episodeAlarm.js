const ONE_SECOND = 1000
const ONE_MINUTE = 60 * ONE_SECOND
const SIX_HOURS = 360 * ONE_MINUTE

// An alarm clock for episodes. The database costs money for every hour it's awake, so
// this asks it once when the next episode is due and leaves it alone until then.
// findNext says when that is, or null. makeDue makes every episode that's due.
// Returns reset(): call it to start, and again whenever a digest is added or changed.
export function episodeAlarm({ findNext, makeDue }) {
  let timer
  let lastReset = 0
  let ringing = false

  async function setTimer(shortestWait) {
    const thisReset = ++lastReset
    let wait
    try {
      const next = await findNext()
      // One extra second, so it's surely due by then. Looks every six hours anyway,
      // in case another server added a digest.
      wait = next ? Math.min(next - Date.now() + ONE_SECOND, SIX_HOURS) : SIX_HOURS
    } catch (error) {
      console.error('Could not set the episode alarm, trying again in a minute:', error.message)
      wait = ONE_MINUTE
    }

    // Leave it to a newer reset, or to ring(), which sets the timer again when it's done
    if (thisReset !== lastReset || ringing) return
    clearTimeout(timer)
    timer = setTimeout(ring, Math.max(wait, shortestWait))
  }

  async function ring() {
    ringing = true
    const resetsBefore = lastReset
    try {
      await makeDue()
    } catch (error) {
      console.error('Scheduler error:', error.message)
    }
    ringing = false
    // A digest added meanwhile may be due already. Otherwise ring at least a minute apart,
    // so a broken episode can't make it ring non-stop.
    await setTimer(lastReset === resetsBefore ? ONE_MINUTE : 0)
  }

  return () => setTimer(0)
}
