const EVERY = 2_000
const GIVE_UP = 30_000

// Stripe sends people back to us a moment before it tells our server that they paid.
// So keep asking until Pro is on. False if it takes too long or they left the page.
export async function waitForPro(
  hasPro: () => Promise<boolean>,
  pause: (ms: number) => Promise<void>,
  signal: AbortSignal
): Promise<boolean> {
  for (let waited = 0; waited <= GIVE_UP; waited += EVERY) {
    if (waited > 0) await pause(EVERY)
    if (signal.aborted) return false
    if (await hasPro().catch(() => false)) return true
  }
  return false
}
