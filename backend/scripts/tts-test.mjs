// One-off check that the new Gemini voice model works with your key.
// Run from the backend folder:  node scripts/tts-test.mjs
// It reads the Google key from backend/.env, makes a 10-second clip and
// saves it as scripts/tts-test.wav. Nothing is printed except the last 4
// characters of the key.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { scriptToTurns, synthesizeDialogue } from '../src/services/geminiSpeech.js'

const here = path.dirname(fileURLToPath(import.meta.url))

function readKey() {
  if (process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY) {
    return process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY
  }
  const env = fs.readFileSync(path.join(here, '..', '.env'), 'utf8')
  const match = env.match(/^\s*(?:GOOGLE_API_KEY|GEMINI_API_KEY)\s*=\s*["']?([^"'\r\n]+)["']?\s*$/m)
  return match ? match[1].trim() : null
}

const script = `Two analysts in a studio.

HOST: Welcome to the test episode. Can you hear both of us?
GUEST: Loud and clear. If you can hear two different voices, the new model works.
HOST: Great. That's all we needed to know.`

const speakers = [
  { name: 'HOST', voice: 'Kore' },
  { name: 'GUEST', voice: 'Puck' }
]

const apiKey = readKey()
if (!apiKey) {
  console.log('No GOOGLE_API_KEY or GEMINI_API_KEY found in backend/.env')
  process.exit(1)
}
console.log('Key ends with:', apiKey.slice(-4))
console.log('Turns:', scriptToTurns(script, ['HOST', 'GUEST']).length)

for (const model of ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']) {
  try {
    const started = Date.now()
    const wav = await synthesizeDialogue(script, speakers, { apiKey, model })
    const seconds = ((wav.length - 44) / (24000 * 2)).toFixed(1)
    const out = path.join(here, `tts-test-${model}.wav`)
    fs.writeFileSync(out, wav)
    console.log(`OK   ${model}: ${wav.length} bytes, about ${seconds}s of audio, header ${wav.subarray(0, 4).toString()}, took ${Date.now() - started} ms`)
    console.log(`     saved ${out}`)
  } catch (error) {
    console.log(`FAIL ${model}: ${error.message}`)
  }
}
