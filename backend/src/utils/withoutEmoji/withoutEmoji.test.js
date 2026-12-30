import test from 'node:test'
import assert from 'node:assert/strict'
import { withoutEmoji } from './withoutEmoji.js'

test('takes out emoji and the space they leave behind', () => {
  assert.equal(withoutEmoji('Football ⚽ today'), 'Football today')
  assert.equal(withoutEmoji('ข่าวไทย 🇹🇭👨‍👩‍👧👍🏽'), 'ข่าวไทย')
})

test('leaves words and numbers alone', () => {
  assert.equal(withoutEmoji('Top 10: AI #1 & 5*'), 'Top 10: AI #1 & 5*')
})
