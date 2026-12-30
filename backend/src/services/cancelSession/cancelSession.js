import { hashToken } from '../../utils/hashToken/hashToken.js'

// Ends the login this refresh token belongs to. Someone who has none is logged out already.
export async function cancelSession(db, refreshToken) {
  if (typeof refreshToken !== 'string') return
  await db.session.deleteMany({ where: { sessionToken: hashToken(refreshToken) } })
}
