import test from 'node:test'
import assert from 'node:assert/strict'
import { firstWord } from './firstWord.js'

test('takes the first word with what follows it', () => {
  assert.equal(firstWord('Gold fell'), 'Gold ')
  assert.equal(firstWord('\n\n- Gold, they say'), '\n\n- Gold, ')
})

test('finds the words in Thai', () => {
  assert.equal(firstWord('ราคาทองขึ้น'), 'ราคา')
})

test('waits while the word could still get longer', () => {
  for (const text of ['', ' ', 'Go', 'Gold ']) assert.equal(firstWord(text), null)
})
