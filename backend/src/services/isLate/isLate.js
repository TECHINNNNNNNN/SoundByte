import { lastRunAt } from '../../utils/lastRunAt/lastRunAt.js'

// Whether the scheduled episode should have come already, but is still waiting for its
// turn or for another try. A retry moves nextGenerationAt, so go back to when it was due.
export function isLate(digest, now) {
  if (!digest.nextGenerationAt) return true
  return lastRunAt(digest, digest.nextGenerationAt) <= now
}
