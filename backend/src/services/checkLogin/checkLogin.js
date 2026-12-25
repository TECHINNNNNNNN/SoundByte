import { randomUUID } from 'node:crypto'
import { comparePassword, hashPassword } from '../../utils/password.js'

const nobodysPassword = hashPassword(randomUUID())

// Returns the person this email and password belong to, or null. Without an account, or with
// one that only uses Google or GitHub, it still compares a password. Otherwise the answer
// would come faster, and that would tell a stranger who has an account.
export async function checkLogin(db, email, password) {
  const user = await db.user.findUnique({ where: { email } })
  const isRight = await comparePassword(password, user?.password ?? await nobodysPassword)
  return isRight && user?.password ? user : null
}
