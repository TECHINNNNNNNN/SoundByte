import { hashToken } from '../../utils/hashToken/hashToken.js'
import { openSession } from '../openSession/openSession.js'

export const THIRTY_SECONDS = 30 * 1000

// Swaps a refresh token for two new tokens, or gives back null if it's no longer good.
// The old one keeps working for 30 seconds: if they reload the page right now, the new ones never reach the browser.
export async function renewSession(db, refreshToken) {
  if (typeof refreshToken !== 'string') return null

  const session = await db.session.findUnique({ where: { sessionToken: hashToken(refreshToken) } })
  const now = Date.now()
  if (!session || session.expires <= now) return null

  const { id, userId, expires } = session
  return openSession(db, userId, [
    // Never later than it was, or an old token could keep itself alive
    db.session.update({ where: { id }, data: { expires: new Date(Math.min(expires, now + THIRTY_SECONDS)) } }),
    db.session.deleteMany({ where: { userId, expires: { lt: new Date(now) } } })
  ])
}
