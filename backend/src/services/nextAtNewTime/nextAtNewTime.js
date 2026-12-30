import { nextRunAt, partsIn, toUtc, validTimeZone } from '../../utils/schedule.js'
import { lastRunAt } from '../../utils/lastRunAt/lastRunAt.js'

// When the next episode is due after its show got a new time: the same day as before, at the
// new time. If that has passed, it's the next day, week or month. Needs a digest with a date.
export function nextAtNewTime(digest, newTime, { isBeingMade, now }) {
  const edited = { ...digest, ...newTime }
  const tz = validTimeZone(digest.timezone)

  // A retry moves nextGenerationAt, so go back to when it was due
  const due = lastRunAt(digest, digest.nextGenerationAt)
  const { year, month, day } = partsIn(due.getTime(), tz)
  let next = toUtc(year, month - 1, day, newTime.preferredHour, newTime.preferredMinute, tz)

  if (due <= now) {
    // This one is on its way, so a later time today would bring a second one
    if (isBeingMade) next = nextRunAt(edited, next)
    // This one is late and still has to come, so don't skip it
    else if (next <= now) return digest.nextGenerationAt
  }

  while (next <= now) next = nextRunAt(edited, next)
  return next
}
