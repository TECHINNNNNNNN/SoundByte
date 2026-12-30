import { emailPage } from '../../utils/emailPage/emailPage.js'
import { tryAgain } from '../../utils/tryAgain/tryAgain.js'

// Same as for episodes: ten seconds for a hiccup, a minute for a short outage
const WAITS = [10 * 1000, 60 * 1000]
const PAPER = '#dac1ac'

// Tells someone their card was declined and where to fix it, on a page of the cat's account
// book. Up to three tries. Never throws, because a note on their table says the same thing.
export async function emailPaymentFailed(db, resend, { userId, planId }, waits = WAITS) {
  try {
    await tryAgain(async () => {
      const { email } = await db.user.findUnique({ where: { id: userId }, select: { email: true } })
      const site = process.env.CLIENT_URL
      const account = `${site}/profile`

      const { error } = await resend.emails.send({
        from: process.env.RESEND_FROM,
        to: [email],
        subject: "Your SoundByte payment didn't go through",
        html: emailPage({
          title: 'Your card said no.',
          background: PAPER,
          pictures: [{
            src: `${site}/email/card.jpg`,
            alt: 'Your card said no. Update card. Pro is off for now. Fix the card and it comes back.',
            link: account
          }]
        }),
        text: `Your card said no.\n\nUpdate card: ${account}\n\nPro is off for now. Fix the card and it comes back.`
      }, { idempotencyKey: `payment-failed-${planId}` }) // Stops Resend from sending it twice

      if (error) throw new Error(error.message)
    }, waits)
  } catch (error) {
    console.error(`Gave up on telling ${userId} about a failed payment:`, error.message)
  }
}
