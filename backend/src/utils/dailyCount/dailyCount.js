const ONE_DAY = 24 * 60 * 60 // In seconds

// Counts something per person, for all servers together, and starts over a day after the first one.
// Every count needs its own name. Without Redis nobody is stopped, like with our other limits.
export function dailyCount(redis, name, limit) {
  const keyFor = who => `day:${name}:${who}`

  return {
    isFull: async who => Number(await redis('GET', keyFor(who)).catch(() => 0)) >= limit,

    // Tells whether this one still fits. Adding and looking is one step, so two servers can't both take the last one.
    async add(who) {
      try {
        const count = await redis('INCR', keyFor(who))
        await redis('EXPIRE', keyFor(who), ONE_DAY, 'NX') // NX: only the first one starts the day
        return count <= limit
      } catch {
        return true
      }
    }
  }
}
