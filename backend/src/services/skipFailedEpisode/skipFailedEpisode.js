import { nextRunAt } from '../../utils/schedule.js'

const TWO_HOURS = 2 * 60 * 60 * 1000

// The scheduler checks every hour, so an episode gets three tries: on time, one hour
// late and two hours late. After that, returns when the next one is due. Before that, null.
export function skipFailedEpisode({ frequency, timezone, preferredHour, nextGenerationAt }, now) {
  if (now - nextGenerationAt < TWO_HOURS) return null

  // Count from when it was due, or a late-night digest would lose an extra day
  const next = nextRunAt(frequency, timezone, preferredHour, nextGenerationAt)
  return next > now ? next : nextRunAt(frequency, timezone, preferredHour, now)
}
