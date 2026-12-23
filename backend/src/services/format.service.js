// Turns research into a two-host script with Gemini.
// Uses the same Google AI Studio key as research and TTS.
import { GoogleGenAI } from '@google/genai'
import dotenv from 'dotenv'

dotenv.config()

const SCRIPT_MODEL = process.env.SCRIPT_MODEL || 'gemini-3.1-flash-lite'

let ai = null
const getClient = () => {
  if (!ai) ai = new GoogleGenAI({})
  return ai
}

/**
 * Format news content into engaging multi-speaker dialogue.
 * Throws if the model can't do it, so the episode is tried again later.
 */
export async function formatAsDialogue(content, topic, audioLength = 5) {
  const wordCount = audioLength * 150 // ~150 words/minute
  
  const systemPrompt = `You are a dialogue formatter for audio podcasts.
Convert news content into natural HOST/GUEST conversation.

Format rules:
1. Start with context line (e.g., "Two tech experts discussing in a modern studio")
2. Use "HOST:" and "GUEST:" labels
3. Keep dialogue natural and engaging
4. Target ${wordCount} words total
5. Host asks questions, Guest provides insights
6. End with a brief wrap-up

Example:
Two tech experts discussing AI breakthroughs in a modern studio.
HOST: Welcome to today's tech digest. What's the latest in ${topic}?
GUEST: Thanks for having me! There have been some fascinating developments...
HOST: Can you elaborate on that?
GUEST: Absolutely! [detailed explanation]
HOST: That's incredible. What should our listeners watch for next?
GUEST: I'd say keep an eye on...
HOST: Great insights. Thanks for joining us today.`

  try {
    const response = await getClient().models.generateContent({
      model: SCRIPT_MODEL,
      contents: `Convert this ${topic} news into dialogue:\n\n${content}`,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7
      }
    })

    const dialogue = response.text
    if (!dialogue) {
      throw new Error('the model returned no text')
    }

    return dialogue
  } catch (error) {
    throw new Error(`Script failed: ${error.message}`)
  }
}