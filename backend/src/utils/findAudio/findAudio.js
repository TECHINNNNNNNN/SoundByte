// Finds the audio in an answer from Google, or null. It sits in steps[].content[].data, but
// searching for it means a small change in their layout doesn't break us.
export function findAudio(answer) {
  let found = null
  const visit = value => {
    if (!value || typeof value !== 'object') return
    if (Array.isArray(value)) return value.forEach(visit)
    if (value.type === 'audio' && typeof value.data === 'string') found = value.data
    Object.values(value).forEach(visit)
  }
  visit(answer)
  return found
}
