import { hashToken } from '../../utils/hashToken/hashToken.js'

// Ends the login this refresh token belongs to. Someone who has none is logged out already.
export async function cancelSession(db, refreshToken) {
  if (typeof refreshToken !== 'string') return

  const session = await db.session.findUnique({ where: { sessionToken: hashToken(refreshToken) } })
  if (!session) return

  // The token it was swapped for may still work, so that one goes too. The database deletes what came from them.
  // First this one and then the old one, like renewSession does. In another order the two could block each other.
  const { id, replacesId } = session
  const ids = replacesId ? [id, replacesId] : [id]
  await db.$transaction(ids.map(id => db.session.deleteMany({ where: { id } })))
}
