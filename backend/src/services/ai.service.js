import { randomUUID } from 'node:crypto'
import { openai } from '@ai-sdk/openai'
import { prisma } from '../lib/db.js'
import * as multiSpeakerTTS from './multiSpeakerTTS.service.js'
import * as s3Service from './s3.service.js'
import { hasPro } from './stripe.js'
import { pay } from './tokenUsage.js'
import { CHAT_MODEL } from './chatModel/chatModel.js'
import { priceOf, priceUpFront } from './chatPrice/chatPrice.js'
import { createAudioTool } from './createAudioTool/createAudioTool.js'
import { ThrownAway } from './payFirst/payFirst.js'
import { writeAnswer } from './writeAnswer/writeAnswer.js'
import { isGone } from '../utils/isGone/isGone.js'

const recordPodcast = async (script, messageId) => {
  const { audioContent, format } = await multiSpeakerTTS.generateMultiSpeakerAudio(script, [
    { name: 'Host', voice: 'Kore' },
    { name: 'Guest', voice: 'Puck' }
  ])
  const { url } = await s3Service.uploadAudio(Buffer.from(audioContent, 'base64'), messageId, format)
  return url
}

const saveQuestion = (conversationId, content) => prisma.conversation.update({
  where: { id: conversationId },
  data: { updatedAt: new Date(), messages: { create: { role: 'user', content } } }
})

// The shows on someone's table, the newest first, like the page shows them. The model reads all of them for every
// answer, so there's a limit.
const showsOf = userId => prisma.digest.findMany({
  where: { userId },
  include: { _count: { select: { deliveries: true } } },
  orderBy: { createdAt: 'desc' },
  take: 30
})

// Answers a question and saves both. `send` gets each piece as soon as it's there: first the answer's id, then its
// words. It never looks at whether anyone is still listening, so a lost connection doesn't lose the answer.
// `wantsPodcast` means they pressed the button for it. The model can't decide that by itself.
export const answer = async ({ conversationId, userId, question, wantsPodcast, isFromApp, send }) => {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId },
    include: { messages: { where: { content: { not: '' } }, orderBy: { createdAt: 'desc' }, take: 10 } }
  })
  if (!conversation) throw new ThrownAway()

  return pay({ userId, price: priceUpFront(wantsPodcast) }, () =>
    answerPaid(conversation, { question, wantsPodcast, isFromApp, send }))
}

async function answerPaid(
  { id: conversationId, userId, messages: newestFirst }, { question, wantsPodcast, isFromApp, send }
) {
  const [shows, isPro] = await Promise.all([showsOf(userId), hasPro(userId)])
  const messages = newestFirst.reverse()
  const newest = messages.at(-1)
  // It's already there when they ask again after something went wrong
  if (newest?.role !== 'user' || newest.content !== question) {
    await saveQuestion(conversationId, question)
    messages.push({ role: 'user', content: question })
  }

  const id = randomUUID()
  send({ id })

  let audioUrl = null
  const saveAudio = async script => { audioUrl = await recordPodcast(script, id) }
  try {
    const { content, draft, searches } = await writeAnswer({
      model: openai(CHAT_MODEL),
      messages,
      shows,
      isPro,
      isFromApp,
      makePodcast: wantsPodcast ? createAudioTool(saveAudio) : undefined,
      onWords: words => send({ words }),
      onPodcast: () => send({ isMakingPodcast: true }),
      onDraft: draft => send({ draft })
    })
    await prisma.message.create({
      data: { id, conversationId, role: 'assistant', content, audioUrl, ...(draft && { metadata: { draft } }) }
    })
    return { audioUrl, price: priceOf({ question, answer: content, searches, hasClip: audioUrl !== null }) }
  } catch (error) {
    if (audioUrl) await s3Service.removeAudio([audioUrl]) // Nothing else knows about this file
    throw isGone(error) ? new ThrownAway() : error
  }
}
