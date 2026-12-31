import type { Digest } from '../../services/digest.service'

const START = 2_000 // Gives the server a moment to start the episode
const CLOCK_ERROR = 30_000 // Keep asking this long, in case this computer's clock is ahead

// Whether the dashboard should ask the server for news: while an episode is being made, and
// when one has come due since the last time it asked.
export function timeToLook(
  digests: Pick<Digest, 'isActive' | 'nextGenerationAt' | 'nextTryAt' | 'progress'>[],
  lastLook: number,
  now: number
): boolean {
  return digests.some(({ isActive, nextGenerationAt, nextTryAt, progress }) => {
    if (progress) return true
    if (!isActive || !nextGenerationAt) return false

    const due = new Date(nextTryAt ?? nextGenerationAt).getTime()
    return now >= due + START && lastLook < due + CLOCK_ERROR
  })
}
