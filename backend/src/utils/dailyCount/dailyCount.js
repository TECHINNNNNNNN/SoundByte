const ONE_DAY = 24 * 60 * 60 * 1000

// Counts something per person, and starts over a day after the first one
export function dailyCount(limit) {
  const counts = new Map() // The oldest first

  function forgetOldOnes() {
    for (const [who, { until }] of counts) {
      if (until > Date.now()) return
      counts.delete(who)
    }
  }

  return {
    isFull(who) {
      forgetOldOnes()
      return (counts.get(who)?.count ?? 0) >= limit
    },
    add(who) {
      forgetOldOnes()
      const one = counts.get(who) ?? { count: 0, until: Date.now() + ONE_DAY }
      one.count++
      counts.set(who, one)
    }
  }
}
