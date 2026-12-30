import { partsIn, validTimeZone } from '../schedule.js'

export const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

// The day of the week on someone's own calendar
export function weekdayIn(date, timezone) {
  const { year, month, day } = partsIn(date.getTime(), validTimeZone(timezone))
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]
}
