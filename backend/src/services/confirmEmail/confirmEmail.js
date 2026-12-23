import jwt from 'jsonwebtoken'
import { confirmSecret } from '../../utils/confirmSecret/confirmSecret.js'
import { startWaitingDigests } from '../startWaitingDigests/startWaitingDigests.js'

// Confirms the email of the person who's logged in, using the link we sent them. The link
// isn't enough on its own: if someone signs up with your address, your click shouldn't
// confirm it for them. Returns false if the link is expired, fake or for another account.
export async function confirmEmail(db, user, token) {
  if (jwt.decode(token)?.userId !== user.id) return false
  // An old link of their own is fine once it has done its job
  if (user.emailVerified) return true

  try {
    jwt.verify(token, confirmSecret(user))
  } catch {
    return false
  }

  await startWaitingDigests(db, user.id, new Date())
  await db.user.update({ where: { id: user.id }, data: { emailVerified: true } })
  return true
}
