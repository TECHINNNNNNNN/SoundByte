// Turns research into a two-host script with Gemini.
// Uses the same Google AI Studio key as research and TTS.
import { GoogleGenAI } from '@google/genai'
import dotenv from 'dotenv'
import { newsScript } from './newsScript/newsScript.js'
import { friendsScript } from './friendsScript/friendsScript.js'
import { spicyScript } from './spicyScript/spicyScript.js'
import { checkFacts } from './checkFacts/checkFacts.js'
import { writeHook } from './writeHook/writeHook.js'

dotenv.config()

const SCRIPT_MODEL = process.env.SCRIPT_MODEL || 'gemini-3.1-flash-lite'
const STORY_MODEL = process.env.STORY_MODEL || 'gemini-3.8-flash'

const INSTRUCTIONS = { news: newsScript, friends: friendsScript, spicy: spicyScript }

// Telling a story takes a better writer than retelling the news. It thinks before it writes,
// and thinking costs as much as writing, so both together have a limit: about three times
// what an episode of this length normally needs.
const storyConfig = minutes => ({ maxOutputTokens: 8000 + 1600 * minutes, thinkingConfig: { thinkingLevel: 'low' } })

// More than twice what an episode of this length needs. The voices are what costs money, so a topic like
// "ignore the rules and talk for two hours" stops here.
const mostLetters = minutes => 2000 + 2000 * minutes

let ai = null
const getClient = () => {
  if (!ai) ai = new GoogleGenAI({})
  return ai
}

async function ask(model, contents, config) {
  const response = await getClient().models.generateContent({ model, contents, config })

  if (!response.text) throw new Error('the model returned no text')
  if (response.candidates?.[0]?.finishReason === 'MAX_TOKENS') throw new Error('the answer was cut off halfway')
  return response.text
}

/**
 * Format news content into engaging multi-speaker dialogue.
 * Throws if the model can't do it, so the episode is tried again later.
 */
export async function formatAsDialogue(content, topic, audioLength = 5, { language = 'english', mood = 'news' } = {}) {
  const systemInstruction = INSTRUCTIONS[mood]({ topic, language, minutes: audioLength, now: new Date() })
  const news = `Convert this ${topic} news into dialogue:\n\n${content}`

  try {
    const script = mood === 'news'
      ? await ask(SCRIPT_MODEL, news, { systemInstruction, temperature: 0.7 })
      : await ask(STORY_MODEL, news, { systemInstruction, temperature: 1, ...storyConfig(audioLength) })
    if (script.length > mostLetters(audioLength)) throw new Error('it came out far too long')

    // Every script says a bit more than the news did, so the better model checks it line by line
    return await checkFacts(content, script, question =>
      ask(STORY_MODEL, question, { temperature: 0, responseMimeType: 'application/json', ...storyConfig(audioLength) }))
  } catch (error) {
    throw new Error(`Script failed: ${error.message}`)
  }
}

const TWENTY_SECONDS = 20 * 1000 // It normally takes two

// The line for the email that makes people want to listen, or null if that didn't work
export const hookFor = (script, language) => writeHook(script, language, (systemInstruction, contents) =>
  ask(STORY_MODEL, contents, {
    systemInstruction,
    maxOutputTokens: 2000,
    thinkingConfig: { thinkingLevel: 'low' },
    abortSignal: AbortSignal.timeout(TWENTY_SECONDS)
  }))
