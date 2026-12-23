// Runs a task. If it fails, runs it again after each of these waits (in milliseconds).
// If the last try fails too, so does this.
export async function tryAgain(task, waits) {
  for (const wait of waits) {
    try {
      return await task()
    } catch (error) {
      console.error(`Trying again in ${wait / 1000} s:`, error.message)
      await new Promise(resolve => setTimeout(resolve, wait))
    }
  }
  return task()
}
