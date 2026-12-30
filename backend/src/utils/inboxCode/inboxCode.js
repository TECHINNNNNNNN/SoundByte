import { createHmac } from 'node:crypto'
import { inboxKey } from '../inboxKey/inboxKey.js'

// A code for someone's inbox, for when we need to recognize an email without keeping it. It's always the same
// for the same inbox, and without our secret nobody can find out which email it belongs to.
export function inboxCode(email) {
  return createHmac('sha256', `${process.env.JWT_SECRET}:inbox`).update(inboxKey(email)).digest('hex')
}
