import { hashPassword } from '../../utils/password.js'

// Makes an account for someone signing up with a password. It only saves these three, so
// anything else they send, like role: 'admin', is dropped.
export async function createAccount(db, { name, email, password }) {
  return db.user.create({
    data: { name, email, password: await hashPassword(password) }
  })
}
