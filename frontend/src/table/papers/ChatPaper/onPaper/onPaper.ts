import type { Digest, Draft, ShowChange } from '../../../../services/digest.service'
import { toClock } from '../../../deliveryTime/deliveryTime.ts'

export type Written = Partial<Draft> & { isActive?: boolean }

interface OnPaper {
  now: Written
  /** How it was before. What's different is crossed out. */
  was?: Written
  /** The show on the table that this changes. A new one doesn't have it yet. */
  show?: Digest
}

const dayOf = ({ nextGenerationAt, timezone }: Digest) =>
  nextGenerationAt &&
  new Date(nextGenerationAt).toLocaleDateString('en-US', { weekday: 'long', timeZone: timezone }).toLowerCase()

// A show that's on the table, in the same words as one the chat writes down
const asWritten = (show: Digest): Written => ({
  title: show.title,
  searchQuery: show.searchQuery,
  mood: show.mood,
  language: show.language,
  hosts: show.hosts,
  frequency: show.frequency,
  weekday: show.frequency === 'weekly' ? (dayOf(show) as Draft['weekday']) : null,
  time: show.nextGenerationAt ? toClock(show) : null,
  audioLength: show.audioLength,
  isActive: show.isActive,
})

// What the paper says, and what it said before. A change lies next to the show as it is on the table now,
// so once it's saved there's nothing left to cross out. Null when that show isn't there.
export function onPaper(draft: Partial<Draft> | ShowChange, before: Draft | undefined, shows: Digest[]): OnPaper | null {
  if (!('showId' in draft)) return { now: draft, was: before }

  const { showId, ...change } = draft
  const show = shows.find(({ id }) => id === showId)
  if (!show) return null
  const was = asWritten(show)
  return { now: { ...was, ...change }, was, show }
}
