import { ceiling } from '../ceiling/ceiling.js'
import { nextRunAt } from '../../utils/schedule.js'

// When a digest's episodes start again after its owner ran out of tokens: the first one
// scheduled after the tokens reset. Null if they haven't run out.
export function outOfTokensUntil(digest, cost, usage) {
  const { used, setAside, periodEnd } = usage
  if (!digest.isActive || !digest.nextGenerationAt) return null
  if (digest.nextGenerationAt >= periodEnd) return null // The tokens refill before the next one
  if (used <= ceiling(usage, cost, setAside[digest.id])) return null

  let next = digest.nextGenerationAt
  while (next < periodEnd) {
    next = nextRunAt(digest, next)
  }
  return next
}
