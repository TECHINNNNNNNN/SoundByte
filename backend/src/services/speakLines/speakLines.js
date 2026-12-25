import { askForSpeech } from '../askForSpeech/askForSpeech.js'
import { RATE } from '../../utils/soundLevels/soundLevels.js'

// Records lines in one voice, with a long pause after each so they can be cut apart,
// and returns the sound as numbers from -1 to 1
export async function speakLines(voice, lines) {
  const bytes = await askForSpeech({
    content: lines.map(({ text, style }, i) => ({
      type: 'text',
      text: i < lines.length - 1 ? `${text} <long pause>` : text,
      ...(style && { annotations: [{ type: 'speech_metadata', style }] })
    })),
    format: { mime_type: 'audio/l16', sample_rate: RATE },
    voices: [{ voice }]
  })
  return Float32Array.from({ length: bytes.length >> 1 }, (_, i) => bytes.readInt16LE(i * 2) / 32768)
}
