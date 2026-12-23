import jwt from 'jsonwebtoken'
import { resetSecret } from '../../utils/resetSecret/resetSecret.js'
import { hashPassword } from '../../utils/password.js'
import { claimAccount } from '../claimAccount/claimAccount.js'

// Sets a new password from an emailed link and logs the account out everywhere.
// Returns false if the link is expired, already used or fake.
export async function resetPassword(db, token, newPassword) {
  // Read who it's for first, because each person's link is signed with their own key
  const userId = jwt.decode(token)?.userId
  const user = typeof userId === 'string' ? await db.user.findUnique({ where: { id: userId } }) : null
  if (!user) return false

  try {
    jwt.verify(token, resetSecret(user))
  } catch {
    return false
  }

  // Opening the link proved the email is theirs
  await claimAccount(db, user)

  const where = { userId: user.id }
  const password = await hashPassword(newPassword)
  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { password } }),
    db.session.deleteMany({ where }),
    db.authCode.deleteMany({ where })
  ])
  return true
}
