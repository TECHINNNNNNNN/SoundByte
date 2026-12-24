// News research with Gemini + Google Search grounding.
// Uses the same Google AI Studio key as the TTS service.
import { GoogleGenAI } from '@google/genai'
import dotenv from 'dotenv'
import { newsAmount } from './newsAmount/newsAmount.js'

dotenv.config()

// 3.1 Flash-Lite often leaves out the list of sources, 3.5 doesn't
const RESEARCH_MODEL = process.env.RESEARCH_MODEL || 'gemini-3.5-flash-lite'

const SYSTEM_PROMPT = `You are a news research assistant.
Provide factual, up-to-date information about current events.
Focus on the most recent developments.`

let ai = null
const getClient = () => {
  if (!ai) ai = new GoogleGenAI({})
  return ai
}

/**
 * Research news with a Google Search grounded Gemini call.
 * Returns { content, sources, timestamp }, plus error when the call fails.
 */
export const researchNews = async (query, timeframe = 'week', minutes = 2) => {
  try {
    const response = await getClient().models.generateContent({
      model: RESEARCH_MODEL,
      contents: query,
      config: {
        systemInstruction: `${SYSTEM_PROMPT}\n${newsAmount(minutes)}`,
        temperature: 0.2,
        tools: [{ googleSearch: {} }]
      }
    })

    const text = response.text
    if (!text) throw new Error('Empty research response')

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
    const sources = chunks
      .filter((chunk) => chunk.web?.uri)
      .map((chunk) => ({ title: chunk.web.title || '', url: chunk.web.uri }))

    return {
      content: text,
      sources,
      timestamp: new Date().toISOString()
    }
  } catch (error) {
    console.error('Research error:', error)
    return {
      content: `Unable to fetch current news. Please try again.`,
      sources: [],
      error: error.message
    }
  }
}
