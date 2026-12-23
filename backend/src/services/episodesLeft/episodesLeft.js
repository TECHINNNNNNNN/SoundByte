import { nextEpisodeAt } from '../nextEpisodeAt/nextEpisodeAt.js'

// How many episodes a digest still has before the tokens refill, going by its own schedule.
// One that's due or being made right now counts too. A digest without a date is waiting
// for a confirmed email and starts right after that, so count from now.
export function episodesLeft(digest, refill, now) {
  if (!digest.isActive) return 0

  let next = digest.nextGenerationAt
  if (!next || next < now) next = now

  let count = 0
  while (next < refill) {
    count++
    next = nextEpisodeAt(digest, next)
  }
  return count
}
