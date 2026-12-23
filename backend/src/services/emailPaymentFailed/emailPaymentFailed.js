import { tryAgain } from '../../utils/tryAgain/tryAgain.js'

// Same as for episodes: ten seconds for a hiccup, a minute for a short outage
const WAITS = [10 * 1000, 60 * 1000]

// Tells someone their Pro payment failed and where to fix it, with up to three tries.
// Never throws, because their profile page says the same thing.
export async function emailPaymentFailed(db, resend, { userId, planId, tokenLimit }, waits = WAITS) {
  try {
    await tryAgain(async () => {
      const { email } = await db.user.findUnique({ where: { id: userId }, select: { email: true } })

      const { error } = await resend.emails.send({
        from: process.env.RESEND_FROM,
        to: [email],
        subject: "Your SoundByte payment didn't go through",
        html: `
<div style="max-width:480px; margin:0 auto; padding:32px 24px; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:15px; line-height:1.6; color:#374151;">
  <h1 style="margin:0 0 16px; font-size:22px; color:#111827;">Your payment didn't go through</h1>
  <p>We couldn't charge your card for SoundByte Pro. Until that's fixed, you have the free plan's ${tokenLimit.toLocaleString('en-US')} tokens. Your digests stay on, but new episodes stop if those run out.</p>
  <p style="margin:24px 0;"><a href="${process.env.CLIENT_URL}/profile" style="display:inline-block; padding:12px 20px; border-radius:12px; background:#9333ea; color:#ffffff; font-weight:600; text-decoration:none;">Go to my profile</a></p>
  <p>Press "Update card" there. On the next page, open SoundByte Pro and choose "Update payment method". Pro comes back as soon as the payment goes through.</p>
</div>`
      }, { idempotencyKey: `payment-failed-${planId}` }) // Stops Resend from sending it twice

      if (error) throw new Error(error.message)
    }, waits)
  } catch (error) {
    console.error(`Gave up on telling ${userId} about a failed payment:`, error.message)
  }
}
