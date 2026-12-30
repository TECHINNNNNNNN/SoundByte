import { nextRunAt } from '../../utils/schedule.js'
import { lastRunAt } from '../../utils/lastRunAt/lastRunAt.js'
import { weekdayIn } from '../../utils/weekdayIn/weekdayIn.js'

// The next time the clock hits a show's time: today if it's still to come, otherwise tomorrow.
// With a day of the week, it's the first of those days.
export function nextOnDay({ timezone, preferredHour, preferredMinute, weekday }, now) {
  const everyDay = { frequency: 'daily', timezone, preferredHour, preferredMinute }
  let next = nextRunAt(everyDay, lastRunAt(everyDay, now))
  while (weekday && weekdayIn(next, timezone) !== weekday) next = nextRunAt(everyDay, next)
  return next
}
