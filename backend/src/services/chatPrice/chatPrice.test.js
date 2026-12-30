import test from 'node:test'
import assert from 'node:assert/strict'
import { MOST_SEARCHES, priceOf, priceUpFront } from './chatPrice.js'

const said = { question: 'a'.repeat(40), answer: 'a'.repeat(400), searches: 0, hasClip: false }

test('words are cheap, searches and clips are not', () => {
  assert.equal(priceOf(said), 160)
  assert.equal(priceOf({ ...said, searches: 2 }), 1360)
  assert.equal(priceOf({ ...said, hasClip: true }), 2660)
})

test('a usual answer never costs more than what was paid up front', () => {
  assert.ok(priceOf({ ...said, searches: MOST_SEARCHES }) <= priceUpFront(false))
  assert.ok(priceOf({ ...said, hasClip: true }) <= priceUpFront(true))
})
