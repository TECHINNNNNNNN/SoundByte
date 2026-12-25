import test from 'node:test'
import assert from 'node:assert/strict'
import { friendsScript } from './friendsScript.js'

const now = new Date('2026-12-25T06:00:00Z')

test('asks for the right language, length and day', () => {
  const thai = friendsScript({ language: 'thai', minutes: 5, now })
  assert.match(thai, /natural spoken Thai/)
  assert.match(thai, /3800 Thai letters in total/)
  assert.match(thai, /Friday,? 25 December 2026/)

  const english = friendsScript({ language: 'english', minutes: 2, now })
  assert.match(english, /350 words in total/)
  assert.doesNotMatch(english, /Thai/)
})

test('tells a second story only in a 10-minute episode', () => {
  assert.match(friendsScript({ language: 'thai', minutes: 5, now }), /the facts of one true story/)
  assert.match(friendsScript({ language: 'thai', minutes: 10, now }), /the facts of two true stories/)
})
