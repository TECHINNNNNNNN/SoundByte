// Tells the chat what day it is. Without it, it guesses and looks up news from the wrong month.
export function todayLine(now) {
  const today = now.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  })
  return `Today is ${today} (UTC).`
}
