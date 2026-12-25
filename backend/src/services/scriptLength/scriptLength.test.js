import test from 'node:test'
import assert from 'node:assert/strict'
import { scriptLength } from './scriptLength.js'

test('counts English in words', () => {
  assert.deepEqual(scriptLength('english', 10), { total: '1750 words', turns: 39, eachTurn: '40 to 50 words' })
})

test('counts Thai in letters', () => {
  assert.deepEqual(scriptLength('thai', 5), { total: '3800 Thai letters', turns: 20, eachTurn: '170 to 210 Thai letters' })
})

test('gives a longer episode more to say', () => {
  for (const language of ['english', 'thai']) {
    const turns = [2, 5, 10].map(minutes => scriptLength(language, minutes).turns)
    assert.deepEqual(turns, [...turns].sort((a, b) => a - b))
  }
})
