import { partsIn, validTimeZone } from '../../utils/schedule.js'
import { nextOnDay } from '../nextOnDay/nextOnDay.js'

// When a new digest's first episode is due, and the time and date later ones repeat.
// Right away means now, and later episodes come at this same time. With a chosen time,
// it's the next time the clock hits it, on the day of the week they picked if they did.
export function firstEpisode({ rightAway, timezone, preferredHour, preferredMinute, weekday }, now) {
  const nextGenerationAt = rightAway ? now : nextOnDay({ timezone, preferredHour, preferredMinute, weekday }, now)

  const { day, hour, minute } = partsIn(nextGenerationAt.getTime(), validTimeZone(timezone))
  return {
    preferredDay: day,
    preferredHour: rightAway ? hour : preferredHour,
    preferredMinute: rightAway ? minute : preferredMinute,
    nextGenerationAt
  }
}
