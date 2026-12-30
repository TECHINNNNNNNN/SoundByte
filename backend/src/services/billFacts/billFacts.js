const name = word => word[0].toUpperCase() + word.slice(1)

// The two lines at the bottom of a bill, like "Friends, Thai, 5 min" and "Next: Mon 4 Jan, 09:00".
// Never "tomorrow", because an email can be read days later.
export function billFacts({ mood, language, audioLength, timezone }, next) {
  const style = `${name(mood)}, ${name(language)}, ${audioLength} min`
  if (!next) return [style]

  const day = next.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: timezone })
  const time = next.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: timezone })
  return [style, `Next: ${day.replace(',', '')}, ${time}`]
}
