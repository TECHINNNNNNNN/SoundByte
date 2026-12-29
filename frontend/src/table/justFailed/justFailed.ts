import type { Digest } from '../../services/digest.service'

type Show = Pick<Digest, 'progress' | 'isActive' | 'nextGenerationAt' | 'outOfTokensUntil' | '_count'>

// Whether an episode was being made the last time we looked, and stopped without anything new to hear.
// Not when the show was paused meanwhile or there's nothing left this month: the table already says so.
export function justFailed(before: Show, now: Show) {
  const stopped = Boolean(before.progress) && !now.progress
  const nothingNew = (now._count?.deliveries ?? 0) <= (before._count?.deliveries ?? 0)
  return stopped && nothingNew && now.isActive && Boolean(now.nextGenerationAt) && !now.outOfTokensUntil
}
