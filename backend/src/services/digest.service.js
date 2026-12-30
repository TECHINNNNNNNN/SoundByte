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
import { isLate } from './isLate/isLate.js'
import { takeDueDigest } from './takeDueDigest/takeDueDigest.js'
import { workThrough } from './workThrough/workThrough.js'
import { episodeHandover } from './episodeHandover/episodeHandover.js'
import { skipFailedEpisode } from './skipFailedEpisode/skipFailedEpisode.js'
import { HOSTS } from './showStyles/showStyles.js'
import { isGone } from '../utils/isGone/isGone.js'
import { lastRunAt } from '../utils/lastRunAt/lastRunAt.js'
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

// Makes an episode and emails it
export async function generateDigest(digestId, options) {
  if (!inProgress.start(digestId)) throw new Error('Already being made')

  let episode
  try {
    episode = await makeAndSave(digestId, options)
  } finally {
    inProgress.finish(digestId)
  }

  // Last, because it can take over a minute. If the server restarts while it's trying,
  // the episode is already saved and doesn't get made twice.
  const { digest, delivery } = episode
  const emailError = await sendEpisode(digest, delivery)
  return { delivery, emailError }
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

  // An extra episode leaves the schedule alone, unless it takes the place of a late one
  const isScheduledOne = onSchedule || isLate(digest, new Date())
  const order = { userId: digest.userId, price: costOf(digest), digestId: isScheduledOne ? digestId : undefined }

  return pay(order, async () => {
    if (isScheduledOne) paidEpisodes.add(digest)
    try {
      return await makePaidOne(digest, { isScheduledOne, beforeSaving })
    } finally {
      paidEpisodes.delete(digest)
    }
  })
}

async function makePaidOne(digest, { isScheduledOne, beforeSaving }) {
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
        voiceMs
      }
    }),
    prisma.digest.update({
      where: { id: digestId },
      data: { lastGeneratedAt: new Date() }
    }),
    ...(isScheduledOne ? [planNextEpisode(prisma, digest, new Date())] : [])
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
const ONE_HOUR = 60 * 60 * 1000

export async function processPendingDigests() {
  const results = []
  const busyUsers = new Set()

  async function makeEpisode(job) {
    const { digest, startedAt, retryAt } = job
    try {
      const { delivery, emailError } = await generateDigest(digest.id, {
        onSchedule: true,
        beforeSaving: () => handover.startLastStep(job)
      })
      results.push({ success: true, userId: digest.userId, deliveryId: delivery.id, emailError })
    } catch (error) {
      console.error(`Failed: ${digest.id}:`, error.message)
      const isRetry = startedAt - lastRunAt(digest, startedAt) >= ONE_HOUR
      results.push({ success: false, userId: digest.userId, error: error.message, isRetry })

      const nextGenerationAt = skipFailedEpisode(digest, startedAt)
      if (nextGenerationAt) {
        // Only if the retry is still planned, in case the user edited or deleted it meanwhile
        await prisma.digest.updateMany({
          where: { id: digest.id, nextGenerationAt: retryAt },
          data: { nextGenerationAt }
        })
        console.error(`Gave up on ${digest.id}, next episode at ${nextGenerationAt.toISOString()}`)
      }
    } finally {
      busyUsers.delete(digest.userId)
    }
  }

  await workThrough({
    takeNext: () => handover.take(() => takeDueDigest(prisma, busyUsers, inProgress.digestIds())),
    work: job => handover.make(job, makeEpisode),
    limit: EPISODES_AT_ONCE
  })
  return results
}