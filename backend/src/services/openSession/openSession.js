import { generateToken } from '../../utils/jwt.js'
import { hashToken } from '../../utils/hashToken/hashToken.js'

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000

// Starts a login, and gives back the two tokens for the browser.
// Changes in `alongside` happen in the same step: if one of them fails, there's no login either.
export async function openSession(db, userId, alongside = []) {
  const tokens = generateToken(userId)
  const session = db.session.create({
    data: {
      sessionToken: hashToken(tokens.refreshToken),
      userId,
      expires: new Date(Date.now() + SEVEN_DAYS)
    }
  })
  await db.$transaction([...alongside, session])
  return tokens
}
