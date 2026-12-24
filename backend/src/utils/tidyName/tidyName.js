// A name without extra spaces, or null if it's empty, over 50 characters or not text
export function tidyName(name) {
  if (typeof name !== 'string') return null

  const tidy = name.trim().replace(/\s+/g, ' ')
  return tidy && tidy.length <= 50 ? tidy : null
}
