import jwt from 'jsonwebtoken'
import { unsubscribeSecret } from '../unsubscribeSecret/unsubscribeSecret.js'

// The link at the bottom of a digest's emails. It never expires, so old emails can still stop it.
export function unsubscribeLink(digestId) {
  return `${process.env.CLIENT_URL}/unsubscribe#${jwt.sign({ digestId }, unsubscribeSecret())}`
}
