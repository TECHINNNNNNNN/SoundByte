import { prisma } from '../lib/db.js'
import { processPendingDigests } from './digest.service.js'
import { episodeAlarm } from './episodeAlarm/episodeAlarm.js'
import { failureAlert } from './failureAlert/failureAlert.js'
import { sendFailureEmail } from './sendFailureEmail/sendFailureEmail.js'
import { resend } from './email.service.js'

const tellOwner = failureAlert(failure => sendFailureEmail(resend, process.env.ALERT_EMAIL, failure))

async function findNext() {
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

export function startScheduler() {
  resetAlarm()
  console.log('📅 Scheduler started - waiting for the next episode')
}

/**
 * Manually trigger digest processing (for testing)
 */
export async function triggerDigests() {
  console.log('🚀 Manually triggering digest processing...')
  const results = await processPendingDigests()
  return results
}
