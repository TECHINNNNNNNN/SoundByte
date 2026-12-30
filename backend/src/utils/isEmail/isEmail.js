const LONGEST = 254 // The most an address can have
const ODD = /[\s,;:<>()[\]"\\]/

// Whether it's one plain address, like ann@example.com. Not "Ann <ann@example.com>" or two with a comma:
// an email would still arrive, but we'd count it as someone else's inbox.
export function isEmail(text) {
  if (typeof text !== 'string' || text.length > LONGEST || ODD.test(text)) return false
  return /^[^@]+@[^@]+\.[^@.]+$/.test(text)
}
