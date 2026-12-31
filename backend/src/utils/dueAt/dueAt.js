import { lastRunAt } from '../lastRunAt/lastRunAt.js'

// When the episode that's being made now has to arrive. That can still be ahead, because we make it early.
// After a long outage it's today's episode, and not the ones from before it.
export const dueAt = (digest, now) => lastRunAt(digest, new Date(Math.max(now, digest.nextGenerationAt)))
