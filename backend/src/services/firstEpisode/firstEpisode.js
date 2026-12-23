import { nextRunAt, partsIn, validTimeZone } from '../../utils/schedule.js'
import { lastRunAt } from '../../utils/lastRunAt/lastRunAt.js'

// When a new digest's first episode is due, and the time and date later ones repeat.
// Right away means now, and later episodes come at this same time. With a chosen time,
// it's the next time the clock hits it: today if it's still to come, otherwise tomorrow.
export function firstEpisode({ rightAway, timezone, preferredHour, preferredMinute }, now) {
  const everyDay = { frequency: 'daily', timezone, preferredHour, preferredMinute }
  const nextGenerationAt = rightAway ? now : nextRunAt(everyDay, lastRunAt(everyDay, now))

  const { day, hour, minute } = partsIn(nextGenerationAt.getTime(), validTimeZone(timezone))
  return {
    preferredDay: day,
    preferredHour: rightAway ? hour : preferredHour,
    preferredMinute: rightAway ? minute : preferredMinute,
    nextGenerationAt
  }
}
