import { nextEpisodeAt } from '../nextEpisodeAt/nextEpisodeAt.js'

// When the next episode is due for a digest that's switched back on. Episodes it missed
// while it was paused are skipped, so a Monday digest waits for the next Monday. One
// without a date is still waiting for a confirmed email.
export function nextAfterPause(digest, now) {
  let next = digest.nextGenerationAt
  while (next && next <= now) {
    next = nextEpisodeAt(digest, next)
  }
  return next
}
