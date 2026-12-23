const GMAIL = ['gmail.com', 'googlemail.com']

// The same key for every spelling of an address that reaches the same inbox. Capitals and
// anything after a + don't matter, and Gmail ignores dots too. Only for counting emails:
// an account keeps the address exactly as it was typed.
export function inboxKey(email) {
  const address = email.trim().toLowerCase()
  const at = address.lastIndexOf('@')
  if (at === -1) return address

  const name = address.slice(0, at).split('+')[0]
  const domain = address.slice(at + 1)
  return GMAIL.includes(domain) ? `${name.replaceAll('.', '')}@gmail.com` : `${name}@${domain}`
}
