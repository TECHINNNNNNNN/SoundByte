import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loudnessAt, listSeconds } from './loudness.ts'

test('the list is as long as the demo', () => {
  const demo = readFileSync(new URL('../show.mp3', import.meta.url))
  const seconds = (demo.length * 8) / 192_000 // the file uses 192,000 bits a second
  assert.ok(Math.abs(seconds - listSeconds) < 0.2, `demo ${seconds}, list ${listSeconds}`)
})

test('it stays between 0 and 1, and is quiet after the end', () => {
  for (let s = 0; s < listSeconds; s += 0.04) assert.ok(loudnessAt(s) >= 0 && loudnessAt(s) <= 1)
  assert.equal(loudnessAt(listSeconds + 1), 0)
})
