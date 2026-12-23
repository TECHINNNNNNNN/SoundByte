import jwt from 'jsonwebtoken'
import { unsubscribeSecret } from '../../utils/unsubscribeSecret/unsubscribeSecret.js'

// Switches a digest off from the link in its emails. Returns false if the link is fake.
export async function stopDigest(db, token) {
  let digestId
  try {
    digestId = jwt.verify(token, unsubscribeSecret()).digestId
  } catch {
    return false
  }

  // Not update, because that fails when the digest was already deleted
  await db.digest.updateMany({
    where: { id: digestId, isActive: true },
    data: { isActive: false }
  })
  return true
}
