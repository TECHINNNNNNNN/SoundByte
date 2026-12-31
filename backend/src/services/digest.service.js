import { randomUUID } from 'node:crypto'
import { prisma } from '../lib/db.js';
import { researchNews, researchStory } from './research.service.js'
import { storiesTold } from './storiesTold/storiesTold.js'
import { formatAsDialogue, hookFor } from './format.service.js'
import { generateMultiSpeakerAudio } from './multiSpeakerTTS.service.js'
import { uploadAudio, uploadPicture, removeAudio } from './s3.service.js'
import { sendDigestEmail } from './email.service.js'
import { emailEpisode } from './emailEpisode/emailEpisode.js'
import { episodePicture } from './episodePicture/episodePicture.js'
import { drawBill } from './drawBill/drawBill.js'
import { outOfTokensUntil } from './outOfTokensUntil/outOfTokensUntil.js'
import { episodesInProgress } from './episodesInProgress/episodesInProgress.js'
import { usualStepTimes } from './usualStepTimes/usualStepTimes.js'
import * as stripeService from './stripe.js';
import { getUsageStats, pay } from './tokenUsage.js'
import { ThrownAway } from './payFirst/payFirst.js'
import { paidEpisodes } from './paidEpisodes/paidEpisodes.js'
import { planNextEpisode } from './planNextEpisode/planNextEpisode.js'
import { isDue } from './isDue/isDue.js'
import { isRetry } from './isRetry/isRetry.js'
import { takeDueDigest } from './takeDueDigest/takeDueDigest.js'
import { workThrough } from './workThrough/workThrough.js'
import { episodeHandover } from './episodeHandover/episodeHandover.js'
import { afterFailure } from './afterFailure/afterFailure.js'
import { HOSTS } from './showStyles/showStyles.js'
import { dueAt } from '../utils/dueAt/dueAt.js'
import { isGone } from '../utils/isGone/isGone.js'
import { plainTranscript } from '../utils/plainTranscript/plainTranscript.js'

export const inProgress = episodesInProgress()

const handover = episodeHandover(prisma)
export const handBackEpisodes = handover.stop

const costOf = digest => stripeService.DIGEST_TOKEN_COST[digest.audioLength] || 8000

const makePicture = (digest, delivery) => episodePicture(prisma, {
  nextDate: async show => outOfTokensUntil(show, costOf(show), await getUsageStats(show.userId)) ?? show.nextGenerationAt,
  draw: drawBill,
  upload: uploadPicture,
  remove: removeAudio
}, digest, delivery)

// Draws the bill for a finished episode and emails it to its owner
export const sendEpisode = (digest, delivery) =>
  emailEpisode(prisma, { makePicture, sendEmail: sendDigestEmail }, digest, delivery)

// "Make one now": makes an episode and emails it right away
export async function generateDigest(digestId) {
  const { digest, delivery } = await makeEpisode(digestId)

  // Last, because it can take over a minute. If the server restarts while it's trying,
  // the episode is already saved and doesn't get made twice.
  const emailError = await sendEpisode(digest, delivery)
  return { delivery, emailError }
}

async function makeEpisode(digestId, options) {
  if (!inProgress.start(digestId)) throw new Error('Already being made')
  try {
    return await makeAndSave(digestId, options)
  } finally {
    inProgress.finish(digestId)
  }
}

// basically: pay -> research -> format -> audio -> store
async function makeAndSave(digestId, { onSchedule = false, beforeSaving } = {}) {
  const digest = await prisma.digest.findUnique({
    where: { id: digestId },
    include: { user: true }
  })

  if (!digest?.isActive) {
    throw new Error('Digest not found or inactive')
  }

  // An extra episode leaves the schedule alone, unless it takes the place of the planned one
  const isScheduledOne = onSchedule || isDue(digest, new Date())
  const order = { userId: digest.userId, price: costOf(digest), digestId: isScheduledOne ? digestId : undefined }

  return pay(order, async () => {
    if (isScheduledOne) paidEpisodes.add(digest)
    try {
      return await makePaidOne(digest, { onSchedule, isScheduledOne, beforeSaving })
    } finally {
      paidEpisodes.delete(digest)
    }
  })
}

async function makePaidOne(digest, { onSchedule, isScheduledOne, beforeSaving }) {
  const digestId = digest.id
  inProgress.setUsualTimes(digestId, await usualStepTimes(prisma, digest))

  const period = digest.frequency === 'daily' ? 'day' : digest.frequency === 'weekly' ? 'week' : 'month'
  const research = digest.mood === 'news'
    ? await researchNews(`${digest.searchQuery}. Provide latest news and key developments from the past ${period}.`, digest.audioLength)
    : await researchStory(digest.searchQuery, period, digest.audioLength, await storiesTold(prisma, digestId))
  if (research.error) {
    throw new Error(`Research failed: ${research.error}`)
  }
  inProgress.stepDone(digestId)

  const dialogue = await formatAsDialogue(research.content, digest.title, digest.audioLength, digest)
  inProgress.stepDone(digestId)

  // The hook is for the email. It's written while the voices are recorded, so nobody waits for it.
  const transcript = plainTranscript(dialogue)
  const { speakers, ownVoices } = HOSTS[digest.hosts]
  const [audio, hook] = await Promise.all([
    generateMultiSpeakerAudio(dialogue, speakers, { ownVoices }),
    hookFor(transcript, digest.language)
  ])

  await beforeSaving?.()
  const filename = `digest-${randomUUID()}` // Anyone with the link can listen, so nobody may guess the next one
  const audioBuffer = Buffer.from(audio.audioContent, 'base64')
  const uploadResult = await uploadAudio(audioBuffer, filename, audio.format)
  const audioUrl = uploadResult.url || uploadResult // Handle both object and string returns
  const [researchMs, scriptMs, voiceMs] = inProgress.stepDone(digestId)

  // Both or neither, or a restart in between would make the same episode twice
  const now = new Date()
  const [delivery] = await prisma.$transaction([
    prisma.digestDelivery.create({
      data: {
        digestId,
        audioUrl: typeof audioUrl === 'string' ? audioUrl : audioUrl.url,
        transcript,
        hook,
        searchResults: research,
        researchMs,
        scriptMs,
        voiceMs,
        emailAt: onSchedule ? dueAt(digest, now) : null // A time that has passed means as soon as possible
      }
    }),
    prisma.digest.update({
      where: { id: digestId },
      data: { lastGeneratedAt: now, ...(isScheduledOne && { waitUntil: null }) }
    }),
    ...(isScheduledOne ? [planNextEpisode(prisma, digest, now)] : [])
  ]).catch(async error => {
    await removeAudio([audioUrl]) // Nothing else knows about this file
    throw isGone(error) ? new ThrownAway() : error
  })

  return { digest, delivery }
}

// Google allows 10 recordings a minute, and an episode takes about 40 seconds. So 5 at once
// is 7 or 8 a minute, which leaves some room for the chat and "Make one now". The street
// hosts need about 5 for one episode, and askForSpeech waits when that's too many.
const EPISODES_AT_ONCE = 5

// Makes every planned episode that may be made now. Their emails go out later, when they're due.
export async function processPendingDigests({ whenSaved }) {
  const results = []
  const busyUsers = new Set()

  async function makePlannedOne(job) {
    const { digest, waitUntil } = job
    try {
      await makeEpisode(digest.id, { onSchedule: true, beforeSaving: () => handover.startLastStep(job) })
      results.push({ success: true, userId: digest.userId })
      whenSaved()
    } catch (error) {
      console.error(`Failed: ${digest.id}:`, error.message)
      results.push({ success: false, userId: digest.userId, error: error.message, isRetry: isRetry(digest) })

      const changes = afterFailure(digest, new Date())
      // Only if nothing changed meanwhile, because they may have edited or deleted it
      await prisma.digest.updateMany({
        where: { id: digest.id, nextGenerationAt: digest.nextGenerationAt, waitUntil },
        data: changes
      })
      if (changes.nextGenerationAt) {
        console.error(`Gave up on ${digest.id}, next episode at ${changes.nextGenerationAt.toISOString()}`)
      }
    } finally {
      busyUsers.delete(digest.userId)
    }
  }

  await workThrough({
    takeNext: () => handover.take(() => takeDueDigest(prisma, busyUsers, inProgress.digestIds())),
    work: job => handover.make(job, makePlannedOne),
    limit: EPISODES_AT_ONCE
  })
  return results
}