import { prisma } from '../lib/db.js'
import { processPendingDigests } from './digest.service.js'
import { episodeAlarm } from './episodeAlarm/episodeAlarm.js'
import { failureAlert } from './failureAlert/failureAlert.js'
import { sendFailureEmail } from './sendFailureEmail/sendFailureEmail.js'
import { startWaitingDigests } from './startWaitingDigests/startWaitingDigests.js'
import { emailEpisode } from './emailEpisode/emailEpisode.js'
import { emailUnsent } from './emailUnsent/emailUnsent.js'
import { resend, sendDigestEmail } from './email.service.js'

const tellOwner = failureAlert(failure => sendFailureEmail(resend, process.env.ALERT_EMAIL, failure))

async function findNext() {
  // Confirming an email and creating a digest both reset the alarm. Whichever comes last
  // sees the other, so no digest is left waiting.
  await startWaitingDigests(prisma, new Date())

  const digest = await prisma.digest.findFirst({
    where: { isActive: true, nextGenerationAt: { not: null }, user: { emailVerified: true } },
    orderBy: { nextGenerationAt: 'asc' }
  })
  return digest?.nextGenerationAt
}

async function makeDue() {
  const results = await processPendingDigests()
  if (results.length === 0) return

  const successful = results.filter(r => r.success).length
  console.log(`📊 Processed ${results.length} digests: ${successful} made, ${results.length - successful} failed`)
  await tellOwner(results)
}

// Call this whenever a digest is added or its next episode may have moved forward
export const resetAlarm = episodeAlarm({ findNext, makeDue })

const ONE_MINUTE = 60 * 1000

// In an update, the old server stops a few seconds after this one started. By now it has
// handed back its unfinished episodes, and may have left finished ones without their email.
async function takeOver() {
  resetAlarm()
  try {
    const sendEpisode = (digest, delivery) => emailEpisode(prisma, sendDigestEmail, digest, delivery)
    await tellOwner(await emailUnsent(prisma, sendEpisode, new Date()))
  } catch (error) {
    console.error('Could not look for unsent emails:', error.message)
  }
}

export function startScheduler() {
  resetAlarm()
  setTimeout(takeOver, ONE_MINUTE)
  console.log('📅 Scheduler started - waiting for the next episode')
}
