import jwt from 'jsonwebtoken'
import { unsubscribeSecret } from '../../utils/unsubscribeSecret/unsubscribeSecret.js'

// Switches a digest off from the link in its emails. Returns false if the link is fake.
export async function stopDigest(db, token, giveBackTokens) {
  let digestId
  try {
    digestId = jwt.verify(token, unsubscribeSecret()).digestId
  } catch {
    return false
  }

  const digest = await db.digest.findUnique({ where: { id: digestId } })
  if (!digest) return true // Deleted, so there's nothing left to stop

  // Only the click that switches it off gives tokens back, so a double click can't do it twice
  const { count } = await db.digest.updateMany({
    where: { id: digestId, isActive: true },
    data: { isActive: false }
  })
  if (count > 0) await giveBackTokens(digest)
  return true
}
