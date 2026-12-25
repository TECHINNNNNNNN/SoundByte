// Two-voice speech with Gemini 3.8 TTS, through the Interactions REST API.
// The 3.8 models read the text word for word, so the script is split into one
// turn per speaker and the "HOST:" / "GUEST:" labels are sent as metadata.
import { splitNote } from '../utils/splitNote/splitNote.js'
import { askForSpeech } from './askForSpeech/askForSpeech.js'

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
      const { note, text } = splitNote(match[2])
      turns.push({ speaker: speakerNames[index], text, ...(note && { style: note }) })
    } else if (turns.length > 0) {
      turns[turns.length - 1].text += ' ' + line
    }
  }

  return turns.filter(turn => turn.text.length > 0)
}

/**
 * @param text     dialogue with speaker labels
 * @param speakers [{ name: 'HOST', voice: 'Kore' }, { name: 'GUEST', voice: 'Puck' }]
 * @returns MP3 file as a Buffer. Google always makes it mono at 128 kbit/s, about 1 MB a minute.
 */
export async function synthesizeDialogue(text, speakers) {
  const turns = scriptToTurns(text, speakers.map(s => s.name))
  if (turns.length === 0) throw new Error('No speaker turns found in the script')

  return askForSpeech({
    content: turns.map(turn => ({
      type: 'text',
      text: turn.text,
      annotations: [{ type: 'speech_metadata', speaker: turn.speaker, ...(turn.style && { style: turn.style }) }]
    })),
    format: { mime_type: 'audio/mp3' },
    voices: { speakers: speakers.map(s => ({ speaker: s.name, voice: s.voice })) }
  })
}
