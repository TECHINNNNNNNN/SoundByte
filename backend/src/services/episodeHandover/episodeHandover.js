import { setTimeout as wait } from 'node:timers/promises'

const FIVE_SECONDS = 5 * 1000

// Lets a server that's told to stop hand its unfinished episodes to the next one. Otherwise
// they'd wait out the hour that claimEpisode set. take and make wrap the usual work, so this
// knows what's unfinished.
export function episodeHandover(db, longestWait = FIVE_SECONDS) {
  const beingTaken = new Set()
  const beingMade = new Map()
  const lastStep = new Set()
  let stopping = false

  // Puts back the time it was due. A saved episode already has a new time, so it's left alone.
  async function giveBack({ digest, retryAt }) {
    const { count } = await db.digest.updateMany({
      where: { id: digest.id, nextGenerationAt: retryAt },
      data: { nextGenerationAt: digest.nextGenerationAt }
    })
    return count
  }

  return {
    // Gets the next job from takeNext, or null once the server is stopping
    async take(takeNext) {
      if (stopping) return null
      const taking = takeNext().then(job => {
        if (!job || !stopping) return job
        beingMade.set(job, null) // Told to stop while taking it, so stop() gives it back
        return null
      })
      beingTaken.add(taking)
      try {
        return await taking
      } finally {
        beingTaken.delete(taking)
      }
    },

    async make(job, makeEpisode) {
      const making = makeEpisode(job)
      beingMade.set(job, making)
      try {
        await making
      } finally {
        beingMade.delete(job)
        lastStep.delete(job)
      }
    },

    // Call this when only saving and emailing are left, because stop() waits for those.
    // It never answers once the server is stopping: the next server makes that episode.
    async startLastStep(job) {
      if (stopping) await new Promise(() => {})
      lastStep.add(job)
    },

    // Returns how many episodes it gave back. Exit right after it.
    async stop() {
      stopping = true
      await Promise.allSettled(beingTaken)

      if (lastStep.size) {
        const almostDone = [...lastStep].map(job => beingMade.get(job))
        await Promise.race([Promise.allSettled(almostDone), wait(longestWait)])
      }

      const results = await Promise.allSettled([...beingMade.keys()].map(giveBack))
      for (const { reason } of results) {
        if (reason) console.error('Could not hand back an episode, it waits out the hour:', reason.message)
      }
      return results.reduce((total, { value = 0 }) => total + value, 0)
    }
  }
}
