import { takeDueEmail } from '../takeDueEmail/takeDueEmail.js'
import { workThrough } from '../workThrough/workThrough.js'

// Drawing the picture for an email takes about 240 MB for a moment, so not too many at once
const EMAILS_AT_ONCE = 2

// Emails every finished episode whose time has come. Returns a result for each, in the form failureAlert reads.
export async function emailDue(db, sendEpisode) {
  const results = []

  async function send({ digest, delivery, takenUntil }) {
    const emailError = await sendEpisode(digest, delivery)
    results.push({ success: true, userId: digest.userId, emailError })
    await db.digestDelivery.updateMany({ where: { id: delivery.id, emailAt: takenUntil }, data: { emailAt: null } })
  }

  await workThrough({ takeNext: () => takeDueEmail(db), work: send, limit: EMAILS_AT_ONCE })
  return results
}
