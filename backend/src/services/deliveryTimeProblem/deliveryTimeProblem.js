const isWhole = (value, max) => Number.isInteger(value) && value >= 0 && value <= max

// Says what's wrong with the time a show arrives, or null if it's a real one
export function deliveryTimeProblem({ preferredHour, preferredMinute }) {
  if (isWhole(preferredHour, 23) && isWhole(preferredMinute, 59)) return null
  return 'Delivery time must be between 00:00 and 23:59'
}
