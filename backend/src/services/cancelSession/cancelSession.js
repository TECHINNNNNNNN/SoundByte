import { hashToken } from '../../utils/hashToken/hashToken.js'
import { THIRTY_SECONDS } from '../renewSession/renewSession.js'

// Ends the login this refresh token belongs to. Someone who has none is logged out already.
export async function cancelSession(db, refreshToken) {
  if (typeof refreshToken !== 'string') return

  const session = await db.session.findUnique({ where: { sessionToken: hashToken(refreshToken) } })
  if (!session) return

  // A token that was just swapped still has its last 30 seconds, so those go too
  const { id, userId } = session
  const soon = new Date(Date.now() + THIRTY_SECONDS)
  await db.session.deleteMany({ where: { userId, OR: [{ id }, { expires: { lte: soon } }] } })
}
