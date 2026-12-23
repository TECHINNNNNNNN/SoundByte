import jwt from 'jsonwebtoken'
import { resetSecret } from '../../utils/resetSecret/resetSecret.js'

// Emails someone a link to set a new password. It lasts an hour.
export async function sendResetEmail(resend, user) {
  const token = jwt.sign({ userId: user.id }, resetSecret(user), { expiresIn: '1h' })
  // After the # so the browser never sends it to a server, where it could end up in logs
  const link = `${process.env.CLIENT_URL}/reset-password#${token}`

  const { error } = await resend.emails.send({
    from: process.env.RESEND_FROM,
    to: [user.email],
    subject: 'Reset your SoundByte password',
    html: `
<div style="max-width:480px; margin:0 auto; padding:32px 24px; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size:15px; line-height:1.6; color:#374151;">
  <h1 style="margin:0 0 16px; font-size:22px; color:#111827;">Reset your password</h1>
  <p>Someone asked to reset the password for your SoundByte account. If it was you, choose a new one here:</p>
  <p style="margin:24px 0;"><a href="${link}" style="display:inline-block; padding:12px 20px; border-radius:12px; background:#9333ea; color:#ffffff; font-weight:600; text-decoration:none;">Choose a new password</a></p>
  <p>The link works once and expires in 1 hour.</p>
  <p>If it wasn't you, ignore this email. Your password stays the same.</p>
</div>`
  })

  if (error) throw new Error(`Reset email failed: ${error.message}`)
}
