import { unsubscribeLink } from '../unsubscribeLink/unsubscribeLink.js'

// With these, Gmail and others can show their own Unsubscribe button above an email.
// Pressing it sends a POST to this address, without a login (RFC 8058).
export function unsubscribeHeaders(digestId) {
  const token = unsubscribeLink(digestId).split('#')[1]
  return {
    'List-Unsubscribe': `<${process.env.BACKEND_URL}/api/digests/unsubscribe/${token}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
  }
}
