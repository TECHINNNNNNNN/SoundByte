import { sessionOf } from '../../utils/accessToken/accessToken.js'

// Whose login an access token belongs to, or null if there's no such login (anymore).
// We need the person for every request anyway. Finding them through their login costs nothing extra,
// and it means that logging out or a new password counts right away, not after 15 minutes.
export async function findLogin(db, accessToken) {
  const id = sessionOf(accessToken)
  if (!id) return null

  return db.user.findFirst({
    where: { sessions: { some: { id, expires: { gt: new Date() } } } },
    select: { id: true, email: true, name: true, avatar: true, emailVerified: true }
  })
}
