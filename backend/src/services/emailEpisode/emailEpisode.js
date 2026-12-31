import { tryAgain } from '../../utils/tryAgain/tryAgain.js'

// Ten seconds is enough for a hiccup, a minute for a short outage
const WAITS = [10 * 1000, 60 * 1000]

// Emails a finished episode to its owner, with up to three tries. Returns null when that
// worked, or why it didn't. The episode is on the dashboard either way.
export async function emailEpisode(db, { makePicture, sendEmail }, digest, delivery, waits = WAITS) {
  try {
    // Only once, so every try sends the same email. Resend refuses a different one with the same key.
    const picture = await makePicture(digest, delivery)

    await tryAgain(async () => {
      // It's made half an hour early, so someone may have stopped the digest meanwhile
      const latest = await db.digest.findUnique({ where: { id: digest.id } })
      if (!latest?.isActive) return

      // Only ever to the account's own address, because that's the one they confirmed.
      // The key stops Resend from sending it twice, if it was sent but we never heard back.
      await sendEmail(digest.user.email, { digest, delivery, picture }, `episode-${delivery.id}`)

      await db.digestDelivery.update({
        where: { id: delivery.id },
        data: { delivered: true, deliveredAt: new Date(), emailAt: null }
      })
    }, waits)
    return null
  } catch (error) {
    console.error(`Gave up on emailing episode ${delivery.id}:`, error.message)
    return `Email failed: ${error.message}`
  }
}
