// Waits for something, but not longer than this many milliseconds
export function within(ms, promise) {
  let timer
  const tooLate = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`No answer after ${ms} ms`)), ms)
  })
  return Promise.race([promise, tooLate]).finally(() => clearTimeout(timer))
}
