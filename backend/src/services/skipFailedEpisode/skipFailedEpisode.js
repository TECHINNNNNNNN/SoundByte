import { nextRunAt } from '../../utils/schedule.js'
import { lastRunAt } from '../../utils/lastRunAt/lastRunAt.js'

const TWO_HOURS = 2 * 60 * 60 * 1000

// A failed episode is tried again every hour, so it gets three tries: on time, one hour
// late and two hours late. After that, returns when the next one is due. Before that, null.
export function skipFailedEpisode({ frequency, timezone, preferredHour }, now) {
  const due = lastRunAt(timezone, preferredHour, now)
  if (now - due < TWO_HOURS) return null

  // Count from when it was due, or a late-night digest would lose an extra day
  return nextRunAt(frequency, timezone, preferredHour, due)
}
