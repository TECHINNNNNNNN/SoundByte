import { nextRunAt } from '../../utils/schedule.js'
import { dueAt } from '../../utils/dueAt/dueAt.js'
import { isRetry } from '../isRetry/isRetry.js'

const FIFTEEN_MINUTES = 15 * 60 * 1000
const ONE_HOUR = 60 * 60 * 1000
const TWO_HOURS = 2 * ONE_HOUR

// What changes about a show when its episode failed. The second try comes after 15 minutes, which is usually
// before the episode is even due. Later ones come an hour apart. When the next try would be more than
// two hours late, it waits for the next episode.
export function afterFailure(digest, now) {
  const waitUntil = new Date(now.getTime() + (isRetry(digest) ? ONE_HOUR : FIFTEEN_MINUTES))
  const due = dueAt(digest, now)
  if (waitUntil - due <= TWO_HOURS) return { waitUntil }

  // Count from when it was due, or a late-night digest would lose an extra day
  return { waitUntil: null, nextGenerationAt: nextRunAt(digest, due) }
}
