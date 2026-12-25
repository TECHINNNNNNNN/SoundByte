import { setImmediate } from 'node:timers/promises'
import { createMp3Encoder } from 'wasm-media-encoders'
import { RATE } from '../soundLevels/soundLevels.js'

const PIECE = 10 * RATE // Ten seconds at a time, so a long episode doesn't need much memory

// Turns a recording into an MP3, as big as the ones Google makes: about 1 MB a minute
export async function encodeMp3(sound) {
  const encoder = await createMp3Encoder()
  encoder.configure({ sampleRate: RATE, channels: 1, bitrate: 128 })

  // Copied, because the encoder uses the same memory again for the next piece
  const pieces = []
  for (let at = 0; at < sound.length; at += PIECE) {
    pieces.push(Buffer.from(encoder.encode([sound.subarray(at, at + PIECE)])))
    await setImmediate() // Lets the server answer other people in between
  }
  pieces.push(Buffer.from(encoder.finalize()))
  return Buffer.concat(pieces)
}
