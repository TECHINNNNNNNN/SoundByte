const ONE_SECOND = 1000
const ONE_MINUTE = 60 * ONE_SECOND
const SIX_HOURS = 360 * ONE_MINUTE

// An alarm clock, for making episodes and for emailing them. The database costs money for every
// hour it's awake, so this asks it once when there's something to do and leaves it alone until then.
// findNext says when that is, or null. doDue does everything that's due.
// Returns reset(): call it to start, and again whenever there may be something sooner.
export function alarm({ findNext, doDue }) {
  let timer
  let lastReset = 0
  let ringing = false

  async function setTimer(shortestWait) {
    const thisReset = ++lastReset
    let wait
    try {
      const next = await findNext()
      // One extra second, so it's surely due by then. Looks every six hours anyway,
      // in case another server added something.
      wait = next ? Math.min(next - Date.now() + ONE_SECOND, SIX_HOURS) : SIX_HOURS
    } catch (error) {
      console.error('Could not set the alarm, trying again in a minute:', error.message)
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
      await doDue()
    } catch (error) {
      console.error('Scheduler error:', error.message)
    }
    ringing = false
    // Something added meanwhile may be due already. Otherwise ring at least a minute apart,
    // so one that's broken can't make it ring non-stop.
    await setTimer(lastReset === resetsBefore ? ONE_MINUTE : 0)
  }

  return () => setTimer(0)
}
