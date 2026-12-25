import test from 'node:test'
import assert from 'node:assert/strict'
import { recordOwnVoices } from './recordOwnVoices.js'
import { audioFormat } from '../../utils/audioFormat/audioFormat.js'
import { RATE } from '../../utils/soundLevels/soundLevels.js'

const speakers = [{ name: 'HOST', voice: 'her' }, { name: 'GUEST', voice: 'him' }]
const turn = (speaker, letters) => ({ speaker, text: 'ก'.repeat(letters) })
const minutes = file => file.length / 16000 / 60 // 128 kbit/s

// Talks for a second per 9 letters, and pauses for `pause` seconds between lines
function pretendVoice(pause = 1.2) {
  const asked = []
  const speak = async (voice, lines) => {
    asked.push({ voice, lines: lines.length, letters: lines.reduce((sum, { text }) => sum + text.length, 0) })
    const parts = lines.flatMap(({ text }) => [text.length / 9, pause]).slice(0, -1)
    const sound = new Float32Array(Math.round(parts.reduce((a, b) => a + b) * RATE))
    let at = 0
    parts.forEach((long, i) => {
      if (i % 2 === 0) for (let k = 0; k < long * RATE; k++) sound[at + k] = 0.2 * Math.sin(k / 20)
      at += Math.round(long * RATE)
    })
    return sound
  }
  return { asked, speak }
}

test('records each person alone, and puts the whole conversation in one MP3', async () => {
  const turns = [turn('GUEST', 45), turn('HOST', 90), turn('HOST', 180), turn('GUEST', 27), turn('HOST', 90)]
  const { asked, speak } = pretendVoice()
  const file = await recordOwnVoices(turns, speakers, speak)

  assert.deepEqual(asked, [{ voice: 'her', lines: 3, letters: 360 }, { voice: 'him', lines: 2, letters: 72 }])
  assert.equal(audioFormat(file), 'mp3')
  assert.ok(Math.abs(minutes(file) * 60 - (432 / 9 + 3 * 0.3 + 0.4 + 0.8)) < 1, `${minutes(file) * 60} s`)
})

test('keeps a five-minute episode to a handful of recordings, never too long', async () => {
  const turns = Array.from({ length: 10 }, () => [turn('HOST', 150), turn('HOST', 140), turn('GUEST', 90)]).flat()
  const { asked, speak } = pretendVoice()
  await recordOwnVoices(turns, speakers, speak)
  assert.ok(asked.length <= 6, `${asked.length} recordings`)
  assert.ok(asked.every(({ letters }) => letters <= 900))
})

test('records a very long line by itself', async () => {
  const { asked, speak } = pretendVoice()
  await recordOwnVoices([turn('HOST', 90), turn('HOST', 1200), turn('HOST', 90)], speakers, speak)
  assert.deepEqual(asked.map(({ lines }) => lines), [1, 1, 1])
})

test("tries again with fewer lines when it can't tell them apart", async t => {
  t.mock.method(console, 'error', () => {})
  const turns = [90, 90, 90, 90].map(letters => turn('HOST', letters))
  const { asked, speak } = pretendVoice(0) // No pauses at all
  const file = await recordOwnVoices(turns, speakers, speak)
  assert.deepEqual(asked.map(({ lines }) => lines), [4, 2, 1, 1, 2, 1, 1])
  assert.ok(minutes(file) * 60 > 40)
})

test('fails when nobody speaks, when Google does, or when a line comes back silent', async () => {
  await assert.rejects(recordOwnVoices([], speakers), /No speaker turns/)
  await assert.rejects(recordOwnVoices([turn('HOST', 90)], speakers, async () => { throw new Error('limit') }), /limit/)
  await assert.rejects(recordOwnVoices([turn('HOST', 90)], speakers, async () => new Float32Array(RATE)), /silent/)
})
