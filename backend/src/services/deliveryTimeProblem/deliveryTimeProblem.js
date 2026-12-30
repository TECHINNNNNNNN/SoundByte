import { WEEKDAYS } from '../../utils/weekdayIn/weekdayIn.js'

const isWhole = (value, max) => Number.isInteger(value) && value >= 0 && value <= max

// Says what's wrong with the time and day a show arrives, or null if they're real ones. The day can be left out.
export function deliveryTimeProblem({ preferredHour, preferredMinute, weekday }) {
  if (!isWhole(preferredHour, 23) || !isWhole(preferredMinute, 59)) {
    return 'Delivery time must be between 00:00 and 23:59'
  }
  if (weekday != null && !WEEKDAYS.includes(weekday)) return 'Delivery day must be a day of the week'
  return null
}
