// Two-voice speech with Gemini 3.8 TTS, through the Interactions REST API.
// The 3.8 models read the text word for word, so the script is split into one
// turn per speaker and the "HOST:" / "GUEST:" labels are sent as metadata.

const SPEECH_MODEL = process.env.SPEECH_MODEL || 'gemini-3.8-flash-tts'
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions'

/**
 * Split "HOST: ..." / "GUEST: ..." text into turns.
 * Lines before the first label (the scene-setting line) are dropped.
 */
export function scriptToTurns(text, speakerNames) {
  const names = speakerNames.map(n => n.toLowerCase())
  const turns = []

  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    if (!line) continue

    // Allow markdown bold around the label: **HOST:** hello
    const match = line.match(/^\**\s*([A-Za-z]+)\s*\**\s*:\s*\**\s*(.*)$/)
    const index = match ? names.indexOf(match[1].toLowerCase()) : -1

    if (index !== -1) {
      turns.push({ speaker: speakerNames[index], text: match[2].trim() })
    } else if (turns.length > 0) {
      turns[turns.length - 1].text += ' ' + line
    }
  }

  return turns.filter(turn => turn.text.length > 0)
}

// The audio sits in steps[].content[].data; search for it so a small change
// in the response layout doesn't break us.
function findAudio(node) {
  let found = null
  const visit = value => {
    if (!value || typeof value !== 'object') return
    if (Array.isArray(value)) return value.forEach(visit)
    if (value.type === 'audio' && typeof value.data === 'string') found = value.data
    Object.values(value).forEach(visit)
  }
  visit(node)
  return found
}

/**
 * @param text     dialogue with speaker labels
 * @param speakers [{ name: 'HOST', voice: 'Kore' }, { name: 'GUEST', voice: 'Puck' }]
 * @returns MP3 file as a Buffer. Google always makes it mono at 128 kbit/s, about 1 MB a minute.
 */
export async function synthesizeDialogue(text, speakers, options = {}) {
  const apiKey = options.apiKey || process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error('No Google API key set')

  const turns = scriptToTurns(text, speakers.map(s => s.name))
  if (turns.length === 0) throw new Error('No speaker turns found in the script')

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'x-goog-api-key': apiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: options.model || SPEECH_MODEL,
      input: [{
        type: 'user_input',
        content: turns.map(turn => ({
          type: 'text',
          text: turn.text,
          annotations: [{ type: 'speech_metadata', speaker: turn.speaker }]
        }))
      }],
      response_format: { type: 'audio', mime_type: 'audio/mp3' },
      generation_config: {
        speech_config: {
          speakers: speakers.map(s => ({ speaker: s.name, voice: s.voice }))
        }
      }
    })
  })

  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`Speech request failed (${response.status}): ${detail.slice(0, 300)}`)
  }

  const audio = findAudio(await response.json())
  if (!audio) throw new Error('Speech response had no audio')

  return Buffer.from(audio, 'base64')
}
