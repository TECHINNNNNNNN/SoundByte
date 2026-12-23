import jwt from 'jsonwebtoken'
import { confirmSecret } from '../../utils/confirmSecret/confirmSecret.js'

// Emails someone a link to confirm their address. It lasts a day. Nothing they typed goes
// in here, not even their name, because the address may belong to someone else.
export async function sendConfirmEmail(resend, user) {
  const token = jwt.sign({ userId: user.id }, confirmSecret(user), { expiresIn: '24h' })
  // After the # so the browser never sends it to a server, where it could end up in logs
  const link = `${process.env.CLIENT_URL}/confirm-email#${token}`

  const { error } = await resend.emails.send({
    from: process.env.RESEND_FROM,
    to: [user.email],
    subject: 'Confirm your email for SoundByte',
    html: `
<div style="max-width:480px; margin:0 auto; padding:32px 24px; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:15px; line-height:1.6; color:#374151;">
  <h1 style="margin:0 0 16px; font-size:22px; color:#111827;">Confirm your email</h1>
  <p>Click below and we'll start sending your episodes to this address.</p>
  <p style="margin:24px 0;"><a href="${link}" style="display:inline-block; padding:12px 20px; border-radius:12px; background:#9333ea; color:#ffffff; font-weight:600; text-decoration:none;">Confirm my email</a></p>
  <p>The link works for 24 hours.</p>
  <p>If you didn't sign up for SoundByte, ignore this email and we won't send you any episodes.</p>
</div>`
  })

  if (error) throw new Error(`Confirm email failed: ${error.message}`)
}
