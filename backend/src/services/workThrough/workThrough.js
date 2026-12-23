// Works through a queue with several workers at once. takeNext gets the next job, or null
// when there's nothing left. A worker who gets a job calls in another one, up to the limit,
// so one job needs one worker and a long queue gets them all. Done when the queue is empty.
export async function workThrough({ takeNext, work, limit }) {
  let workers = 0
  let problem = null

  async function worker() {
    workers++
    const others = []
    try {
      for (let job = await takeNext(); job; job = await takeNext()) {
        if (workers < limit) others.push(worker())
        await work(job)
      }
    } catch (error) {
      problem ??= error // Only stops this worker, the others finish what they're doing
    }
    workers--
    await Promise.all(others)
  }

  await worker()
  if (problem) throw problem
}
