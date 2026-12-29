import { smoothStream, stepCountIs, streamText } from 'ai'
import { openai } from '@ai-sdk/openai'
import { chatRules } from '../chatRules/chatRules.js'
import { firstWord } from './firstWord/firstWord.js'

const MOST_SEARCHES = 2 // Per answer. Almost all of what an answer costs is searching.

// Writes the answer to the last message and passes on the words as they come.
// Gives back the whole answer, or throws if it broke off halfway.
export async function writeAnswer({ model, messages, makePodcast, onWords, onPodcast }) {
  const { fullStream } = streamText({
    model,
    system: chatRules(new Date()),
    messages,
    tools: { web_search: openai.tools.webSearch({ searchContextSize: 'low' }), makePodcast },
    providerOptions: { openai: { reasoningEffort: 'low', textVerbosity: 'low', maxToolCalls: MOST_SEARCHES } },
    // It searches and answers in one step. Only a podcast takes a second one, to say that it's ready.
    stopWhen: stepCountIs(2),
    prepareStep: ({ stepNumber }) => (stepNumber > 0 ? { toolChoice: 'none' } : {}),
    // The model sends a few words at a time. This hands them out one by one.
    experimental_transform: smoothStream({ delayInMs: 10, chunking: firstWord }),
    onError: () => {} // Errors also come along in the stream
  })

  let answer = ''
  let isNewStep = false
  let ending
  for await (const part of fullStream) {
    if (part.type === 'error') throw part.error
    if (part.type === 'start-step') isNewStep = true
    if (part.type === 'tool-input-start' && part.toolName === 'makePodcast') onPodcast()
    if (part.type === 'finish') ending = part.finishReason
    if (part.type === 'text-delta' && part.text) {
      const words = isNewStep && answer ? `\n\n${part.text}` : part.text
      isNewStep = false
      answer += words
      onWords(words)
    }
  }

  if (!answer || ending !== 'stop') throw new Error(`The answer broke off (${ending})`)
  return answer
}
