import { validTimeZone } from '../../utils/schedule.js'
import { asWritten } from '../asWritten/asWritten.js'
import { nextTryAt } from '../nextTryAt/nextTryAt.js'

const nextOne = show => {
  if (!show.isActive) return 'paused'
  if (!show.nextGenerationAt) return 'waits until they confirm their email'
  return (nextTryAt(show) ?? show.nextGenerationAt).toLocaleString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: validTimeZone(show.timezone)
  })
}

// What the chat knows about the person it's talking to: the shows on their table and what their plan allows.
// Only theirs, and no ids, emails or payments. In the app it doesn't hear that there's more to buy, so it can't say it.
export function theirTable(shows, { isPro, isFromApp = false }) {
  const lines = shows.map((show, i) => JSON.stringify({
    show: i + 1, ...asWritten(show), next: nextOne(show), episodesSoFar: show._count.deliveries
  }))
  const more = isFromApp ? 'More isn\'t possible.' : 'More needs Pro.'
  const plan = isPro
    ? 'They have Pro.'
    : `They have the free plan: one show that isn't paused, every day or week, up to 5 minutes. ${more}`
  return `${lines.length ? `The shows on their table:\n${lines.join('\n')}` : 'There are no shows on their table yet.'}\n${plan}`
}
