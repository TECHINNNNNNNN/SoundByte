// ai stuff - uses tools when it wants

import { generateText, stepCountIs } from 'ai'
import { openai } from '@ai-sdk/openai'
import { prisma } from '../lib/db.js';
import { researchNews } from './research.service.js'
import * as multiSpeakerTTS from './multiSpeakerTTS.service.js'
import * as s3Service from './s3.service.js'
import { createAudioTool } from './createAudioTool/createAudioTool.js'
import { createNewsTool } from './createNewsTool/createNewsTool.js'
import { todayLine } from '../utils/todayLine/todayLine.js'
import {
  ENHANCED_SYSTEM_PROMPT,
  CONVERSATION_STATE_PROMPT
} from './prompts/enhanced-system-prompt.js'

// OpenAI retires model IDs, so the ID lives in one place and can be overridden
const CHAT_MODEL = process.env.CHAT_MODEL || 'gpt-6.2-sol'

const searchNewsTool = createNewsTool(researchNews)

// A failed reply would stay in the chat as an empty bubble. One that already has audio is kept.
const removeBlankReply = id => prisma.message.deleteMany({ where: { id, content: '', audioUrl: null } })

const saveAudio = async (messageId, content) => {
  console.log(`🎵 Generating audio for message ${messageId}`)

  const { audioContent, format } = await multiSpeakerTTS.generateMultiSpeakerAudio(content, [
    { name: 'Host', voice: 'Kore' },
    { name: 'Guest', voice: 'Puck' }
  ])

  const audioBuffer = Buffer.from(audioContent, 'base64')
  const { url } = await s3Service.uploadAudio(audioBuffer, messageId, format)

  await prisma.message.update({
    where: { id: messageId },
    data: { audioUrl: url }
  }).catch(async error => {
    // The chat was deleted meanwhile, and nothing else knows about this file
    await s3Service.removeAudio([url])
    throw error
  })

  console.log(`✅ Audio generated and saved: ${url}`)
}

export const processMessage = async (conversationId, userMessage, userId) => {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId },
    include: {
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 10
      }
    }
  })

  if (!conversation) {
    throw new Error('Conversation not found')
  }

  // The 10 most recent messages, oldest first, minus empty leftovers from failed replies
  const history = [...conversation.messages].reverse().filter(m => m.content)

  // The chat page saves the user's message before it calls this, so only save it
  // here when it isn't already the newest message. Otherwise it is stored twice.
  const newest = history[history.length - 1]
  const alreadySaved = newest?.role === 'user' && newest.content === userMessage.trim()

  if (!alreadySaved) {
    await prisma.message.create({
      data: {
        conversationId,
        content: userMessage,
        role: 'user'
      }
    })
  }

  const assistantMsg = await prisma.message.create({
    data: {
      conversationId,
      content: '',
      role: 'assistant'
    }
  })

  // not streaming cuz tools
  const result = await generateText({
    model: openai(CHAT_MODEL),
    system: `${ENHANCED_SYSTEM_PROMPT}${CONVERSATION_STATE_PROMPT}\n\n${todayLine(new Date())}`,
    messages: [
      ...history.map(m => ({
        role: m.role,
        content: m.content
      })),
      ...(alreadySaved ? [] : [{ role: 'user', content: userMessage }])
    ],
    tools: {
      searchNews: searchNewsTool,
      generateAudio: createAudioTool(assistantMsg.id, saveAudio)
    },
    toolChoice: 'auto',
    stopWhen: stepCountIs(5)  // prevent infinite loops
  }).catch(async error => {
    await removeBlankReply(assistantMsg.id)
    throw error
  })

  const { text, steps } = result

  console.log(`📊 Total steps: ${steps?.length || 0}`)
  console.log(`📝 Final text length: ${text?.length || 0}`)

  const allToolCalls = steps?.flatMap(step => step.toolCalls || []) || []
  const searchNewsUsed = allToolCalls.some(call => call.toolName === 'searchNews')
  const audioGenerated = allToolCalls.some(call => call.toolName === 'generateAudio')

  if (searchNewsUsed) {
    console.log('🔍 News search tool was used')
  }
  if (audioGenerated) {
    console.log('🎵 Audio was generated per user request')
  }

  // shouldn't happen but just in case
  let finalText = text || ''
  if (!finalText && steps?.length > 1) {
    console.log('⚠️ Empty text after tool usage - this should not happen with stopWhen')
    finalText = 'I completed the requested action. Please let me know if you need anything else!'
  }
  if (!finalText) {
    await removeBlankReply(assistantMsg.id)
    throw new Error('The chat model returned no text')
  }

  await prisma.message.update({
    where: { id: assistantMsg.id },
    data: { content: finalText }
  })

  const audioUrl = audioGenerated ?
    (await prisma.message.findUnique({ where: { id: assistantMsg.id } }))?.audioUrl :
    null

  return {
    text: finalText,
    messageId: assistantMsg.id,
    audioUrl,
    usedSearchTool: searchNewsUsed,
    audioGenerated
  }
}

