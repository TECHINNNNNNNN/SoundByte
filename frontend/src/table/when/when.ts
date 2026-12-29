const DAY = 24 * 60 * 60 * 1000

const time = (date: Date) => date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

// "Mon 4 Jan". The year only comes with it when it's more than half a year away.
export function day(date: Date, now = new Date()) {
  const far = Math.abs(date.getTime() - now.getTime()) > 183 * DAY
  const parts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }
  return date.toLocaleDateString('en-GB', far ? { ...parts, year: 'numeric' } : parts).replace(',', '')
}

// "tomorrow, 07:00" or "Mon 4 Jan, 09:00"
export function dayAndTime(date: Date, now = new Date()) {
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)

  const isOn = (other: Date) => date.toDateString() === other.toDateString()
  return `${isOn(now) ? 'today' : isOn(tomorrow) ? 'tomorrow' : day(date, now)}, ${time(date)}`
}

// The day of each one, and the time too where there are more on one day
export function days(dates: Date[], now = new Date()) {
  const names = dates.map((date) => day(date, now))
  return names.map((name, i) => (names.filter((other) => other === name).length > 1 ? `${name}, ${time(dates[i])}` : name))
}
