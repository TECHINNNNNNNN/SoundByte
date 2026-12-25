import { findAudio } from '../../utils/findAudio/findAudio.js'

const SPEECH_MODEL = process.env.SPEECH_MODEL || 'gemini-3.8-flash-tts'
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions'
const MOST_TRIES = 5

const wait = seconds => new Promise(resolve => setTimeout(resolve, seconds * 1000))

// Sends lines to Google's voices and returns the audio. Google allows 10 recordings a minute, so
// it waits when told to. When the limit for the whole day is reached, it fails right away.
export async function askForSpeech({ content, format, voices }, sleep = wait) {
  const request = {
    method: 'POST',
    headers: { 'x-goog-api-key': process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: SPEECH_MODEL,
      input: [{ type: 'user_input', content }],
      response_format: { type: 'audio', ...format },
      generation_config: { speech_config: voices }
    })
  }

  for (let tries = 1; ; tries++) {
    const response = await fetch(ENDPOINT, request)
    if (response.ok) {
      const audio = findAudio(await response.json())
      if (!audio) throw new Error('Speech response had no audio')
      return Buffer.from(audio, 'base64')
    }

    const detail = await response.text()
    const [, seconds] = detail.match(/retry in (\d+)s/) ?? []
    if (response.status !== 429 || !seconds || tries === MOST_TRIES) {
      throw new Error(`Speech request failed (${response.status}): ${detail.slice(0, 300)}`)
    }
    await sleep(Number(seconds) + 1)
  }
}
