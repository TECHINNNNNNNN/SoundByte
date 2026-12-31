import type { Digest } from '../../services/digest.service'

type Show = Pick<Digest, 'progress' | 'isActive' | 'nextGenerationAt' | 'nextTryAt' | 'outOfTokensUntil' | '_count'>

const HALF_HOUR = 30 * 60 * 1000 // How early the server starts making an episode

// Whether an episode was being made the last time we looked, and stopped without anything new to hear.
// Not when the show was paused meanwhile or there's nothing left this month: the table already says so.
// And not when another try can still bring it on time.
export function justFailed(before: Show, now: Show, clock = Date.now()) {
  const stopped = Boolean(before.progress) && !now.progress
  const nothingNew = (now._count?.deliveries ?? 0) <= (before._count?.deliveries ?? 0)
  if (!stopped || !nothingNew || !now.isActive || !now.nextGenerationAt || now.outOfTokensUntil) return false

  const untilDue = new Date(now.nextGenerationAt).getTime() - clock
  const canBeOnTime = !now.nextTryAt && untilDue > 0 && untilDue <= HALF_HOUR
  return !canBeOnTime
}
