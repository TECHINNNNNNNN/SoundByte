import type { Digest } from '../../services/digest.service'
import { dayAndTime } from '../when/when.ts'

type Show = Pick<Digest, 'progress' | 'isActive' | 'nextGenerationAt' | 'nextTryAt' | 'outOfTokensUntil'>

// The line on a bill that says when the next episode comes
export function nextEpisode(show: Show, emailConfirmed: boolean, now = new Date()) {
  if (show.progress) return show.progress.step ? 'Being made now' : 'About to be made'
  if (!show.isActive) return 'Paused'
  if (!emailConfirmed) return 'Next: after your email'

  const next = show.outOfTokensUntil ?? show.nextTryAt ?? show.nextGenerationAt
  return next ? `Next: ${dayAndTime(new Date(next), now)}` : 'No day set yet'
}
