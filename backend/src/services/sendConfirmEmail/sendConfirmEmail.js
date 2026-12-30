import jwt from 'jsonwebtoken'
import { confirmSecret } from '../../utils/confirmSecret/confirmSecret.js'
import { emailPage } from '../../utils/emailPage/emailPage.js'
import { ownThread } from '../../utils/ownThread/ownThread.js'

const PAPER = '#dac1ac'

// Emails someone a link to confirm their address: a page in the cat's account book that asks
// if it's theirs. It lasts a day. Nothing they typed goes in here, not even their name,
// because the address may belong to someone else.
export async function sendConfirmEmail(resend, user) {
  const site = process.env.CLIENT_URL
  const token = jwt.sign({ userId: user.id }, confirmSecret(user), { expiresIn: '24h' })
  // After the # so the browser never sends it to a server, where it could end up in logs
  const link = `${site}/confirm-email#${token}`

  const { error } = await resend.emails.send({
    from: process.env.RESEND_FROM,
    to: [user.email],
    subject: 'Confirm your email for SoundByte',
    headers: ownThread(),
    html: emailPage({
      title: 'Is this your email?',
      background: PAPER,
      pictures: [{
        src: `${site}/email/confirm.jpg`,
        alt: "Is this your email? Yes, it's me. Works for 24 hours. Not you? Just ignore this.",
        link
      }]
    }),
    text: `Is this your email?\n\nYes, it's me: ${link}\n\nWorks for 24 hours. Not you? Just ignore this.`
  })

  if (error) throw new Error(`Confirm email failed: ${error.message}`)
}
