const MOST = 255 // the form's limit too

// Says what's wrong with a digest's title or topic, or null if both are fine
export function digestTextProblem({ title, searchQuery }) {
  for (const [name, text] of [['Title', title], ['Topic', searchQuery]]) {
    if (typeof text !== 'string' || !text.trim()) return `${name} is required`
    if (text.length > MOST) return `${name} can't be longer than ${MOST} characters`
  }
  return null
}
