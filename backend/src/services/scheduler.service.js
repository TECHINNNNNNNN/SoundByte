import { prisma } from '../lib/db.js'
import { processPendingDigests, sendEpisode } from './digest.service.js'
import { episodeAlarm } from './episodeAlarm/episodeAlarm.js'
import { failureAlert } from './failureAlert/failureAlert.js'
import { sendFailureEmail } from './sendFailureEmail/sendFailureEmail.js'
import { startWaitingDigests } from './startWaitingDigests/startWaitingDigests.js'
import { emailUnsent } from './emailUnsent/emailUnsent.js'
import { forgetOldMonths } from './forgetOldMonths/forgetOldMonths.js'
import { giveBackLost } from './giveBackLost/giveBackLost.js'
import { resend } from './email.service.js'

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

async function refundLost() {
  try {
    const count = await giveBackLost(prisma, new Date())
    if (count) console.log(`Gave back ${count} payments that a crashed server left unfinished`)
  } catch (error) {
    console.error('Could not give back lost payments:', error.message)
  }
}

// The alarm rings at least every six hours, so this is a good moment to clean up too
async function ring() {
  await refundLost() // First, so they can pay for the episode that's tried again now
  await makeDue()
  await forgetOldMonths(prisma, new Date())
}

// Call this whenever a digest is added or its next episode may have moved forward
export const resetAlarm = episodeAlarm({ findNext, makeDue: ring })

const ONE_MINUTE = 60 * 1000
const ONE_HOUR = 60 * ONE_MINUTE

// In an update, the old server stops a few seconds after this one started. By now it has
// handed back its unfinished episodes, and may have left finished ones without their email.
async function takeOver() {
  resetAlarm()
  try {
    await tellOwner(await emailUnsent(prisma, sendEpisode, new Date()))
  } catch (error) {
    console.error('Could not look for unsent emails:', error.message)
  }
}

export function startScheduler() {
  resetAlarm()
  setTimeout(takeOver, ONE_MINUTE)
  setTimeout(refundLost, ONE_HOUR) // If the last server crashed, what it left behind is old enough by then
  console.log('📅 Scheduler started - waiting for the next episode')
}
