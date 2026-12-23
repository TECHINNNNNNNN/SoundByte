// The day of the month to use, or the month's last day if it's too short.
// Months count from 0, like in Date, and 12 means January of the next year.
export function dayThatFits(year, month, day) {
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return Math.min(day, lastDay)
}
