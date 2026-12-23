import jwt from 'jsonwebtoken'
import { unsubscribeSecret } from '../unsubscribeSecret/unsubscribeSecret.js'

// The link at the bottom of a digest's emails. It never expires, so old emails can still stop it.
// No timestamp, so an email that's sent again is exactly the same and Resend spots the copy.
export function unsubscribeLink(digestId) {
  const token = jwt.sign({ digestId }, unsubscribeSecret(), { noTimestamp: true })
  return `${process.env.CLIENT_URL}/unsubscribe#${token}`
}
