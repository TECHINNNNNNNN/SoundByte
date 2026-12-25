import test from 'node:test'
import assert from 'node:assert/strict'
import { encodeMp3 } from './encodeMp3.js'
import { audioFormat } from '../audioFormat/audioFormat.js'
import { RATE } from '../soundLevels/soundLevels.js'

const tone = seconds => new Float32Array(seconds * RATE).map((_, i) => 0.3 * Math.sin(i / 20))

test('makes a real MP3 of the right length', async () => {
  for (const seconds of [1, 25]) {
    const file = await encodeMp3(tone(seconds))
    assert.equal(audioFormat(file), 'mp3')
    assert.ok(Math.abs(file.length / 16000 - seconds) < 0.2, `${file.length / 16000} s`) // 128 kbit/s
  }
})

test("two at once don't mix", async () => {
  const [alone, long] = [await encodeMp3(tone(2)), await encodeMp3(tone(12))]
  const [again, longAgain] = await Promise.all([encodeMp3(tone(2)), encodeMp3(tone(12))])
  assert.ok(alone.equals(again))
  assert.ok(long.equals(longAgain))
})
