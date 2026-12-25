// Turns research into a two-host script with Gemini.
// Uses the same Google AI Studio key as research and TTS.
import { GoogleGenAI } from '@google/genai'
import dotenv from 'dotenv'
import { newsScript } from './newsScript/newsScript.js'
import { friendsScript } from './friendsScript/friendsScript.js'
import { spicyScript } from './spicyScript/spicyScript.js'
import { checkFacts } from './checkFacts/checkFacts.js'

dotenv.config()

const SCRIPT_MODEL = process.env.SCRIPT_MODEL || 'gemini-3.1-flash-lite'
const STORY_MODEL = process.env.STORY_MODEL || 'gemini-3.8-flash'

const INSTRUCTIONS = { news: newsScript, friends: friendsScript, spicy: spicyScript }

// Telling a story takes a better writer than retelling the news. It thinks before it writes,
// and thinking costs as much as writing, so both together have a limit: about three times
// what an episode of this length normally needs.
const storyConfig = minutes => ({ maxOutputTokens: 8000 + 1600 * minutes, thinkingConfig: { thinkingLevel: 'low' } })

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
    if (mood === 'news') return await ask(SCRIPT_MODEL, news, { systemInstruction, temperature: 0.7 })

    // A story leaves more room for making things up, so it's checked against the news
    const story = await ask(STORY_MODEL, news, { systemInstruction, temperature: 1, ...storyConfig(audioLength) })
    return await checkFacts(content, story, question =>
      ask(STORY_MODEL, question, { temperature: 0, responseMimeType: 'application/json', ...storyConfig(audioLength) }))
  } catch (error) {
    throw new Error(`Script failed: ${error.message}`)
  }
}
