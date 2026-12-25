import test from 'node:test'
import assert from 'node:assert/strict'
import { spicyScript } from './spicyScript.js'

const now = new Date('2026-12-25T06:00:00Z')

test('asks for the right language and length', () => {
  const thai = spicyScript({ language: 'thai', minutes: 5, now })
  assert.match(thai, /3800 Thai letters in total/)
  assert.match(thai, /About 20 turns/)
  assert.doesNotMatch(spicyScript({ language: 'english', minutes: 2, now }), /Thai|temple/)
})

test('keeps the limits on who gets teased, in both languages', () => {
  for (const language of ['english', 'thai']) {
    const text = spicyScript({ language, minutes: 5, now })
    assert.match(text, /never a real person, a company or a group of people/)
    assert.match(text, /nothing at all about any royal family/)
  }
})
