import { dayThatFits } from './dayThatFits/dayThatFits.js'

// Works out when a digest should run next: the user's chosen time, in their timezone.

export function partsIn(utcMs, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric'
  }).formatToParts(new Date(utcMs))

  const p = {}
  for (const part of parts) {
    if (part.type !== 'literal') p[part.type] = Number(part.value)
  }
  return p
}

// How far the timezone is ahead of UTC at that moment, in milliseconds
function offsetMs(utcMs, timeZone) {
  const p = partsIn(utcMs, timeZone)
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return asUtc - Math.floor(utcMs / 1000) * 1000
}

export function validTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
    return timeZone
  } catch {
    return 'UTC'
  }
}

// Turns a time on someone's own clock into a real moment. It's first read as if it were
// UTC, then shifted by the timezone's offset. The second pass covers days when the clocks change.
export function toUtc(year, month, day, hour, minute, timeZone) {
  const wallClock = Date.UTC(year, month, day, hour, minute)
  const firstTry = wallClock - offsetMs(wallClock, timeZone)
  return new Date(wallClock - offsetMs(firstTry, timeZone))
}

export function nextRunAt({ frequency, timezone, preferredHour, preferredMinute = 0, preferredDay = 1 }, from = new Date()) {
  const tz = validTimeZone(timezone)
  const today = partsIn(from.getTime(), tz)

  let year = today.year
  let month = today.month - 1
  let day = today.day

  switch (frequency) {
    case 'daily':
      day += 1
      break
    case 'weekly':
      day += 7
      break
    case 'monthly':
      // This month's date if it's still to come, otherwise next month's
      day = dayThatFits(year, month, preferredDay)
      if (toUtc(year, month, day, preferredHour, preferredMinute, tz) <= from) {
        month += 1
        day = dayThatFits(year, month, preferredDay)
      }
      break
  }

  return toUtc(year, month, day, preferredHour, preferredMinute, tz)
}
