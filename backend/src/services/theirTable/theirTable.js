import { validTimeZone } from '../../utils/schedule.js'
import { asWritten } from '../asWritten/asWritten.js'

const nextOne = ({ isActive, nextGenerationAt, timezone }) => {
  if (!isActive) return 'paused'
  if (!nextGenerationAt) return 'waits until they confirm their email'
  return nextGenerationAt.toLocaleString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: validTimeZone(timezone)
  })
}

// What the chat knows about the person it's talking to: the shows on their table and what their plan allows.
// Only theirs, and no ids, emails or payments.
export function theirTable(shows, isPro) {
  const lines = shows.map((show, i) => JSON.stringify({
    show: i + 1, ...asWritten(show), next: nextOne(show), episodesSoFar: show._count.deliveries
  }))
  const plan = isPro
    ? 'They have Pro.'
    : 'They have the free plan: one show that isn\'t paused, every day or week, up to 5 minutes. More needs Pro.'
  return `${lines.length ? `The shows on their table:\n${lines.join('\n')}` : 'There are no shows on their table yet.'}\n${plan}`
}
