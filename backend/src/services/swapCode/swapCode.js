import { hashToken } from '../../utils/hashToken/hashToken.js'
import { isGone } from '../../utils/isGone/isGone.js'
import { challengeFor } from '../../utils/loginChallenge/loginChallenge.js'
import { openSession } from '../openSession/openSession.js'

// Swaps the app's code and its secret for a login, or gives back null if they're no good
export async function swapCode(db, code, secret) {
  if (typeof code !== 'string' || typeof secret !== 'string') return null

  const where = { token: hashToken(`${code}.${challengeFor(secret)}`) }
  const found = await db.verificationToken.findUnique({ where })
  if (!found || found.expires <= new Date()) return null

  try {
    // The code goes in the same step. If it comes twice at once, the second time there's nothing left to delete.
    return await openSession(db, found.identifier, { alongside: [db.verificationToken.delete({ where })] })
  } catch (error) {
    if (isGone(error)) return null
    throw error
  }
}
