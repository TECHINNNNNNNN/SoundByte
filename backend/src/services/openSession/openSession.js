import { randomBytes, randomUUID } from 'node:crypto'
import { hashToken } from '../../utils/hashToken/hashToken.js'
import { makeAccessToken } from '../../utils/accessToken/accessToken.js'

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000

// Starts a login, and gives back the two tokens for the browser.
// Changes in `alongside` happen in the same step: if one of them fails, there's no login either.
export async function openSession(db, userId, alongside = []) {
  const id = randomUUID()
  const refreshToken = randomBytes(32).toString('base64url') // Impossible to guess
  const session = db.session.create({
    data: {
      id,
      sessionToken: hashToken(refreshToken),
      userId,
      expires: new Date(Date.now() + SEVEN_DAYS)
    }
  })
  await db.$transaction([...alongside, session])
  return { accessToken: makeAccessToken(id), refreshToken }
}
