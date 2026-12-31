import { randomUUID } from 'node:crypto'

// Longer than anything we make takes. If a mark is still there after that, its server crashed.
const TEN_MINUTES = 10 * 60 * 1000

const keyFor = name => `busy:${name}`

// Marks someone or something as busy, for all servers at once: a lock in Redis
export function busyMarks(redis) {
  const ours = new Set()

  // Only takes away our own mark. After ten minutes it may be someone else's.
  async function remove(mark) {
    if (!ours.delete(mark)) return
    await redis('DELEX', keyFor(mark.name), 'IFEQ', mark.id).catch(() => {}) // Then it ends by itself
  }

  return {
    // Gives back a function to call when it's done, or null if it's busy already. Throws if Redis is gone.
    async take(name) {
      const mark = { name, id: randomUUID() }
      ours.add(mark)
      try {
        const isOurs = await redis('SET', keyFor(name), mark.id, 'NX', 'PX', TEN_MINUTES)
        if (isOurs) return () => remove(mark)
        ours.delete(mark)
        return null
      } catch (error) {
        remove(mark) // Redis may have written it down and answered too late
        throw error
      }
    },

    // For when the server is told to stop
    removeAll: () => Promise.all([...ours].map(remove))
  }
}
