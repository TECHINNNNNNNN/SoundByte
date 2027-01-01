import { hashToken } from '../../utils/hashToken/hashToken.js'
import { openSession } from '../openSession/openSession.js'

// Swaps a refresh token for two new tokens, or gives back null if it's no longer good.
// Our answer can get lost, in a tunnel for example. So the old token keeps working until the new one
// comes back here, because that proves it arrived.
export async function renewSession(db, refreshToken) {
  if (typeof refreshToken !== 'string') return null

  const session = await db.session.findUnique({ where: { sessionToken: hashToken(refreshToken) } })
  const now = new Date()
  if (!session || session.expires <= now) return null

  const { id, userId, replacesId } = session
  const alongside = [
    // It arrived, so it no longer hangs on the old one. This fails if they logged out just now.
    db.session.update({ where: { id }, data: { replacesId: null } }),
    // Deleting a login takes everything swapped from it along, so one with a newer login has to wait
    db.session.deleteMany({ where: { userId, expires: { lt: now }, replacedBy: { none: {} } } })
  ]
  // The old one goes, with any other token swapped from it: those got lost, or were stolen
  if (replacesId) alongside.push(db.session.deleteMany({ where: { id: replacesId } }))

  return openSession(db, userId, { replacesId: id, alongside })
}
