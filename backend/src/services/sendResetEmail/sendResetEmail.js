import jwt from 'jsonwebtoken'
import { emailPage } from '../../utils/emailPage/emailPage.js'
import { ownThread } from '../../utils/ownThread/ownThread.js'
import { resetSecret } from '../../utils/resetSecret/resetSecret.js'

const PAPER = '#dac1ac'

// Emails someone a link to set a new password, on a page of the cat's account book.
// It lasts an hour.
export async function sendResetEmail(resend, user) {
  const site = process.env.CLIENT_URL
  const token = jwt.sign({ userId: user.id }, resetSecret(user), { expiresIn: '1h' })
  // After the # so the browser never sends it to a server, where it could end up in logs
  const link = `${site}/reset-password#${token}`

  const { error } = await resend.emails.send({
    from: process.env.RESEND_FROM,
    to: [user.email],
    subject: 'Reset your SoundByte password',
    headers: ownThread(),
    html: emailPage({
      title: 'Forgot it again?',
      background: PAPER,
      pictures: [{
        src: `${site}/email/reset.jpg`,
        alt: 'Forgot it again? New password. Works once, for 1 hour. Not you? Nothing changes.',
        link
      }]
    }),
    text: `Forgot it again?\n\nNew password: ${link}\n\nWorks once, for 1 hour. Not you? Nothing changes.`
  })

  if (error) throw new Error(`Reset email failed: ${error.message}`)
}
