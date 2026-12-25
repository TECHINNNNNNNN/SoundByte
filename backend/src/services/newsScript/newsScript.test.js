import test from 'node:test'
import assert from 'node:assert/strict'
import { newsScript } from './newsScript.js'

test('asks for the right length in each language', () => {
  assert.match(newsScript({ topic: 'space', language: 'english', minutes: 10 }), /Write 1750 words in total: about 39 turns of 40 to 50 words/)
  assert.match(newsScript({ topic: 'space', language: 'thai', minutes: 5 }), /Write 3800 Thai letters in total: about 20 turns/)
})

test('only asks for Thai in a Thai show', () => {
  assert.match(newsScript({ topic: 'space', language: 'thai', minutes: 2 }), /natural spoken Thai/)
  assert.doesNotMatch(newsScript({ topic: 'space', language: 'english', minutes: 2 }), /Thai/)
})
