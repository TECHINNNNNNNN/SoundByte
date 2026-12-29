import { timeLeft } from '../timeLeft/timeLeft.js'

// Remembers the episodes being made right now, so the dashboard can show how far they are
// and nobody gets the same one twice. It's only in this server's memory, so with more than
// one server this has to move to the database.
export function episodesInProgress() {
  const episodes = new Map()

  return {
    // False if this digest's episode is already being made
    start(digestId) {
      if (episodes.has(digestId)) return false
      episodes.set(digestId, { took: [], stepStartedAt: Date.now(), usual: null })
      return true
    },

    setUsualTimes(digestId, usual) {
      episodes.get(digestId).usual = usual
    },

    // Moves on to the next step. Returns how long each finished one took, in milliseconds.
    stepDone(digestId) {
      const episode = episodes.get(digestId)
      const now = Date.now()
      episode.took.push(now - episode.stepStartedAt)
      episode.stepStartedAt = now
      return episode.took
    },

    finish(digestId) {
      episodes.delete(digestId)
    },

    // What the dashboard shows, or null if nothing is being made
    progress(digestId) {
      const episode = episodes.get(digestId)
      if (!episode) return null
      const step = Math.min(episode.took.length + 1, 3) // Still 3 while it's being saved
      return { step, secondsLeft: timeLeft(episode.usual, step, Date.now() - episode.stepStartedAt) }
    },

    digestIds: () => [...episodes.keys()]
  }
}
