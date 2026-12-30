import { asWritten } from '../../src/services/asWritten/asWritten.js'

// How the table would look if they pressed the button under what the chat wrote down. That's what we grade,
// because it's what really happens to someone, however the chat got there.
export function tableAfter(shows, draft) {
  const after = Object.fromEntries(shows.map(show => [show.id, asWritten(show)]))
  if (!draft) return after

  const { showId, ...fields } = draft
  if (!showId) return { ...after, new: { ...fields, isActive: true } }

  const changed = { ...after[showId], ...fields }
  if (changed.frequency !== 'weekly') changed.weekday = null
  return { ...after, [showId]: changed }
}
