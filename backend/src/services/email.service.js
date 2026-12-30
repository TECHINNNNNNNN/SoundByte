import { Resend } from 'resend'
import dotenv from 'dotenv'
import { episodeEmail } from './episodeEmail/episodeEmail.js'
import { ownThread } from '../utils/ownThread/ownThread.js'
import { unsubscribeHeaders } from '../utils/unsubscribeHeaders/unsubscribeHeaders.js'

dotenv.config()

// Resend client (HTTP API - no SMTP ports)
export const resend = new Resend(process.env.RESEND_API_KEY)

// Emails an episode. With the same key, Resend sends it only once, however often we ask
// within 24 hours.
export async function sendDigestEmail(email, episode, idempotencyKey) {
  const { data, error } = await resend.emails.send({
    from: process.env.RESEND_FROM,
    to: [email],
    ...episodeEmail(episode),
    headers: { ...unsubscribeHeaders(episode.digest.id), ...ownThread(idempotencyKey) }
  }, { idempotencyKey })

  if (error) throw new Error(`${error.name}: ${error.message}`)
  console.log(`📧 Email sent: ${data.id}`)
}
