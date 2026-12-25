// News research with Gemini + Google Search grounding.
// Uses the same Google AI Studio key as the TTS service.
import { GoogleGenAI } from '@google/genai'
import dotenv from 'dotenv'
import { newsAmount } from './newsAmount/newsAmount.js'
import { newsWithSources } from './newsWithSources/newsWithSources.js'
import { storySearch } from './storySearch/storySearch.js'
import { nowLine } from '../utils/nowLine/nowLine.js'
import { newsAfterTimeline } from '../utils/newsAfterTimeline/newsAfterTimeline.js'

dotenv.config()

// 3.1 Flash-Lite often leaves out the list of sources, 3.5 doesn't
const RESEARCH_MODEL = process.env.RESEARCH_MODEL || 'gemini-3.5-flash-lite'

const SYSTEM_PROMPT = `You are a news research assistant.
Provide factual, up-to-date information about current events.
Focus on the most recent developments.`

// Without the timeline, it often writes about planned events as if they had already happened.
// It writes about what's on the timeline, so longer episodes need more events there.
const twoParts = minutes => `Write two parts.
First a line "TIMELINE", then one line for each event: its start in UTC, what it is, then OLD, DONE or PLANNED. OLD means it's from before the period asked for. DONE means it started in that period and before now. Search until you have at least ${minutes + 2} DONE or PLANNED events from separate stories, or fewer if there isn't enough real news.
Then a line "NEWS", then the news itself, about every DONE and PLANNED event. Never mention the OLD ones. It must agree with the timeline, so use the future tense for everything PLANNED. The length below is for this part only.`

let ai = null
const getClient = () => {
  if (!ai) ai = new GoogleGenAI({})
  return ai
}

const search = async contents => {
  const response = await getClient().models.generateContent({
    model: RESEARCH_MODEL,
    contents,
    config: {
      systemInstruction: SYSTEM_PROMPT,
      temperature: 0.2,
      tools: [{ googleSearch: {} }]
    }
  })

  const text = newsAfterTimeline(response.text ?? '')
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
}

/**
 * Research news with a Google Search grounded Gemini call.
 * Returns { content, sources, timestamp }, plus error when the call fails.
 */
export const researchNews = (query, minutes = 2) =>
  research(`${query}\n\n${nowLine(new Date())}\n${twoParts(minutes)}\n${newsAmount(minutes)}`)

// The same for a show that tells one story, or two in a long episode
export const researchStory = (topic, period, minutes, told) =>
  research(storySearch({ topic, period, minutes, told, now: new Date() }))

async function research(question) {
  try {
    return await newsWithSources(() => search(question))
  } catch (error) {
    console.error('Research error:', error)
    return {
      content: `Unable to fetch current news. Please try again.`,
      sources: [],
      error: error.message
    }
  }
}
