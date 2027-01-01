import { randomBytes } from 'node:crypto'
import { hashToken } from '../../utils/hashToken/hashToken.js'

const ONE_MINUTE = 60 * 1000

// A code the app can swap for a login, once, within a minute. It travels in an address, so it's no good alone:
// the database only finds it together with the challenge, and for that you need the secret on the phone.
export async function giveCode(db, userId, challenge) {
  const code = randomBytes(32).toString('base64url') // Impossible to guess
  const now = Date.now()
  await db.verificationToken.create({
    data: { identifier: userId, token: hashToken(`${code}.${challenge}`), expires: new Date(now + ONE_MINUTE) }
  })
  // Codes nobody came back for
  await db.verificationToken.deleteMany({ where: { expires: { lt: new Date(now) } } })
  return code
}
