import { nextRunAt } from '../../utils/schedule.js'
import { lastRunAt } from '../../utils/lastRunAt/lastRunAt.js'

const THREE_HOURS = 3 * 60 * 60 * 1000

// When the next episode is due, now that this one is made. Counts from when this one was
// due, because an 11:59 PM episode is only finished the day after. Three hours covers all
// three tries. One that's even later, say after the server was down, counts from now.
export function nextEpisodeAt(digest, now) {
  const due = lastRunAt(digest, now)
  return nextRunAt(digest, now - due < THREE_HOURS ? due : now)
}
