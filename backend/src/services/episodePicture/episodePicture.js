import { billFacts } from '../billFacts/billFacts.js'
import { canWrite } from '../../utils/canWrite/canWrite.js'
import { withoutEmoji } from '../../utils/withoutEmoji/withoutEmoji.js'

// Draws the bill for an episode's email, puts it next to the audio and returns its link.
// Null when there's no hook, when our handwriting lacks a letter, or when something goes
// wrong. The email then gets the standard photo.
export async function episodePicture(db, { nextDate, draw, upload, remove }, digest, delivery) {
  const name = withoutEmoji(digest.title)
  const hook = withoutEmoji(delivery.hook ?? '')
  if (!canWrite(name) || !canWrite(hook)) return null

  try {
    // The next date was only planned after this episode was made
    const latest = await db.digest.findUnique({ where: { id: digest.id } })
    if (!latest?.isActive) return null

    const facts = billFacts(latest, await nextDate(latest))
    const link = await upload(await draw({ name, hook, facts }), delivery.audioUrl)

    // Deleted meanwhile? Then nothing else knows about this picture.
    if (await db.digestDelivery.findUnique({ where: { id: delivery.id }, select: { id: true } })) return link
    await remove([delivery.audioUrl])
  } catch (error) {
    console.error(`No picture for episode ${delivery.id}:`, error.message)
  }
  return null
}
