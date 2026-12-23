import { partsIn, toUtc, validTimeZone } from '../schedule.js'

// When a digest was last due: today if its hour has already come, otherwise yesterday.
export function lastRunAt(timezone, preferredHour, now) {
  const tz = validTimeZone(timezone)
  const { year, month, day } = partsIn(now.getTime(), tz)

  const today = toUtc(year, month - 1, day, preferredHour, tz)
  return today <= now ? today : toUtc(year, month - 1, day - 1, preferredHour, tz)
}
