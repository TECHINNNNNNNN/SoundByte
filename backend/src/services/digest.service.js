import { prisma } from '../lib/db.js';
import { researchNews } from './research.service.js'
import { formatAsDialogue } from './format.service.js'
import { generateMultiSpeakerAudio } from './multiSpeakerTTS.service.js'
import { uploadAudio } from './s3.service.js'
import { sendDigestEmail } from './email.service.js'
import * as stripeService from './stripe.js';
import { getUsageStats } from './tokenUsage.js'
import { canAffordEpisode } from './canAffordEpisode/canAffordEpisode.js'
import { nextEpisodeAt } from './nextEpisodeAt/nextEpisodeAt.js'
import { isLate } from './isLate/isLate.js'
import { takeDueDigest } from './takeDueDigest/takeDueDigest.js'
import { workThrough } from './workThrough/workThrough.js'
import { skipFailedEpisode } from './skipFailedEpisode/skipFailedEpisode.js'
import { lastRunAt } from '../utils/lastRunAt/lastRunAt.js'

// basically: research -> format -> audio -> store
export async function generateDigest(digestId, { onSchedule = false } = {}) {
  const digest = await prisma.digest.findUnique({
    where: { id: digestId },
    include: { user: true }
  })
  
  if (!digest?.isActive) {
    throw new Error('Digest not found or inactive')
  }

  // An extra episode leaves the schedule alone, unless it takes the place of a late one
  const isScheduledOne = onSchedule || isLate(digest, new Date())

  // Checked before any AI runs, so an episode nobody can pay for costs nothing
  const tokenCost = stripeService.DIGEST_TOKEN_COST[digest.audioLength] || 8000;
  if (onSchedule) {
    const { allocated, remaining } = await getUsageStats(digest.userId)
    if (!canAffordEpisode(tokenCost, allocated, remaining)) {
      throw new Error('Out of tokens')
    }
  }

  const prompt = `${digest.searchQuery}. Provide latest news and key developments from the past ${
    digest.frequency === 'daily' ? 'day' : digest.frequency === 'weekly' ? 'week' : 'month'
  }.`
  const research = await researchNews(prompt)
  if (research.error) {
    throw new Error(`Research failed: ${research.error}`)
  }
  
  const dialogue = await formatAsDialogue(
    research.content,
    digest.title,
    digest.audioLength
  )
  
  const audio = await generateMultiSpeakerAudio(dialogue, [
    { name: 'HOST', voice: 'Kore' },
    { name: 'GUEST', voice: 'Puck' }
  ])
  
  const filename = `digest-${digestId}-${Date.now()}`
  const audioBuffer = Buffer.from(audio.audioContent, 'base64')
  const uploadResult = await uploadAudio(audioBuffer, filename, 'wav')
  const audioUrl = uploadResult.url || uploadResult // Handle both object and string returns
  
  const delivery = await prisma.digestDelivery.create({
    data: {
      digestId,
      audioUrl: typeof audioUrl === 'string' ? audioUrl : audioUrl.url,
      transcript: dialogue,
      searchResults: research
    }
  })
  
  try {
    const recipientEmail = digest.useDefaultEmail ? digest.user.email : digest.deliveryEmail
    // Making an episode takes a while, so someone may have stopped the digest meanwhile
    const latest = await prisma.digest.findUnique({ where: { id: digestId } })
    if (recipientEmail && latest?.isActive) {
      await sendDigestEmail(recipientEmail, {
        id: digestId,
        title: digest.title,
        transcript: dialogue
      }, audioUrl)
      
      await prisma.digestDelivery.update({
        where: { id: delivery.id },
        data: { 
          delivered: true,
          deliveredAt: new Date()
        }
      })
    }
  } catch (emailError) {
    console.error('Email delivery failed:', emailError.message)
    // email failed but whatever
  }
  
  await prisma.digest.update({
    where: { id: digestId },
    data: { 
      lastGeneratedAt: new Date(),
      ...(isScheduledOne && { nextGenerationAt: nextEpisodeAt(digest, new Date()) })
    }
  })
  
  // Track token usage for this generation
  await stripeService.trackEpisode(digest.userId, tokenCost, onSchedule);
  
  console.log(`📊 Digest generated - ${tokenCost} tokens tracked for user ${digest.userId}`);
  
  return delivery
}

// Google allows 10 voice clips a minute, and an episode takes about 40 seconds. So 5 at
// once is 7 or 8 a minute, which leaves some room for the chat and Generate Now.
const EPISODES_AT_ONCE = 5
const ONE_HOUR = 60 * 60 * 1000

export async function processPendingDigests() {
  const results = []
  const busyUsers = new Set()

  async function makeEpisode({ digest, startedAt, retryAt }) {
    try {
      const delivery = await generateDigest(digest.id, { onSchedule: true })
      results.push({ success: true, digestId: digest.id, deliveryId: delivery.id })
    } catch (error) {
      console.error(`Failed: ${digest.id}:`, error.message)
      const isRetry = startedAt - lastRunAt(digest, startedAt) >= ONE_HOUR
      results.push({ success: false, digestId: digest.id, error: error.message, isRetry })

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
    takeNext: () => takeDueDigest(prisma, busyUsers),
    work: makeEpisode,
    limit: EPISODES_AT_ONCE
  })
  return results
}