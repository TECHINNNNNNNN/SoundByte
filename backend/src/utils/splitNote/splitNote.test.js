import test from 'node:test'
import assert from 'node:assert/strict'
import { splitNote } from './splitNote.js'

test('takes the note off the front', () => {
  assert.deepEqual(splitNote('(slow, quiet and flat) เพื่อไปเข้าเวร'), { note: 'slow, quiet and flat', text: 'เพื่อไปเข้าเวร' })
})

test('leaves brackets inside a sentence alone', () => {
  for (const line of ['Rates (in 2026) went up', 'Nothing special', 'A (b)', '(only this)']) {
    assert.deepEqual(splitNote(line), { note: '', text: line })
  }
})

test('leaves a long aside at the start alone, because that is no acting note', () => {
  const line = `(${'and this goes on and on '.repeat(5)}) so anyway`
  assert.deepEqual(splitNote(line), { note: '', text: line })
})
