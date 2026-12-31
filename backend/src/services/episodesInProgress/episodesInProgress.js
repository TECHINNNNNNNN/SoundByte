import { timeLeft } from '../timeLeft/timeLeft.js'
import { plannedFor } from '../plannedFor/plannedFor.js'

const TEN_MINUTES = 10 * 60 * 1000 // A note that's still there after this is from a server that crashed

const keyFor = digestId => `episode:${digestId}`

// Remembers the episodes being made right now, so the dashboard can show how far they are and nobody gets the
// same one twice. The server that makes one writes a note in Redis at every step, and all servers can read it.
// Making an episode never fails because of that note.
export function episodesInProgress(redis, busyMarks) {
  const ours = new Map()

  async function writeNote(digestId) {
    const { done, ...note } = ours.get(digestId)
    await redis('SET', keyFor(digestId), JSON.stringify(note), 'PX', TEN_MINUTES).catch(() => {})
  }

  async function finish(digestId) {
    const episode = ours.get(digestId)
    if (!episode) return
    ours.delete(digestId)
    await redis('DEL', keyFor(digestId)).catch(() => {})
    await episode.done?.()
  }

  return {
    // False if any server is making this digest's episode already
    async start(digestId) {
      if (ours.has(digestId)) return false
      const episode = { took: [], stepStartedAt: Date.now(), usual: null, paidFor: null }
      ours.set(digestId, episode)

      // Planned episodes go on without Redis, because claimEpisode keeps two servers off the same one
      const done = await busyMarks.take(`show ${digestId}`).catch(() => () => {})
      if (!done) {
        ours.delete(digestId)
        return false
      }
      episode.done = done
      await writeNote(digestId)
      return true
    },

    async setUsualTimes(digestId, usual) {
      ours.get(digestId).usual = usual
      await writeNote(digestId)
    },

    // A planned episode that's paid. From now on nothing has to be kept for it anymore.
    async setPaid(digest) {
      ours.get(digest.id).paidFor = plannedFor(digest)
      await writeNote(digest.id)
    },

    // Moves on to the next step. Returns how long each finished one took, in milliseconds.
    async stepDone(digestId) {
      const episode = ours.get(digestId)
      const now = Date.now()
      episode.took.push(now - episode.stepStartedAt)
      episode.stepStartedAt = now
      await writeNote(digestId)
      return episode.took
    },

    finish,

    // For when the server is told to stop
    finishAll: () => Promise.all([...ours.keys()].map(finish)),

    // Which of these are being made, by any server: digest id → { step, secondsLeft, paidFor }.
    // Without Redis we still know our own.
    async among(digestIds) {
      if (digestIds.length === 0) return new Map()
      const notes = await redis('MGET', ...digestIds.map(keyFor)).catch(() => [])

      const found = new Map()
      digestIds.forEach((digestId, i) => {
        const episode = ours.get(digestId) ?? JSON.parse(notes[i] ?? null)
        if (!episode) return
        const { took, stepStartedAt, usual, paidFor } = episode
        const step = Math.min(took.length + 1, 3) // Still 3 while it's being saved
        found.set(digestId, { step, secondsLeft: timeLeft(usual, step, Date.now() - stepStartedAt), paidFor })
      })
      return found
    }
  }
}
