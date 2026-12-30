const PAUSES = [1_000, 2_000, 3_000, 4_000, 5_000]

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

// While the server is being updated it can be gone for a few seconds, so one failed request says nothing.
// This asks again for up to 15 seconds, as long as `isWorthIt`, and then passes the error on.
export async function askAgain<T>(ask: () => Promise<T>, isWorthIt: () => boolean, pause = wait): Promise<T> {
  for (const ms of PAUSES) {
    try {
      return await ask()
    } catch (error) {
      if (!isWorthIt()) throw error
      await pause(ms)
    }
  }
  return ask()
}
