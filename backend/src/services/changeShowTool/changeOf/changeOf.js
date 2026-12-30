import { asWritten } from '../../asWritten/asWritten.js'

// Turns what the model wrote into a change we can use: the show's real id, and only what's different from the table.
// `last` is the message with what's on their paper now. If that's about the same show, "and at 8" adds to it, but not
// if the show has changed since, because then it's saved or out of date.
//
// Null when there's nothing to put on paper: no show with that number, or nothing different about it.
export function changeOf({ show: number, startOver, ...fields }, shows, last) {
  const show = shows[number - 1]
  if (!show) return null

  const written = last?.metadata.draft
  const isOnPaper = written?.showId === show.id && last.createdAt > show.updatedAt
  const filledIn = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== null))
  const now = asWritten(show)
  const { showId, ...wanted } = { ...now, ...(isOnPaper && !startOver && written), ...filledIn }
  if (wanted.frequency !== 'weekly') delete wanted.weekday

  const change = Object.fromEntries(Object.entries(wanted).filter(([name, value]) => value !== now[name]))
  // On a paper that said something else, nothing different is still news: they took it back
  if (Object.keys(change).length === 0 && !isOnPaper) return null
  return { showId: show.id, ...change }
}
