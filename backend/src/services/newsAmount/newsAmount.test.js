import test from 'node:test'
import assert from 'node:assert/strict'
import { newsAmount } from './newsAmount.js'

test('a short episode gets a short answer', () => {
  assert.match(newsAmount(2), /200 to 400 words/)
})

test('longer episodes ask for more news', () => {
  assert.match(newsAmount(5), /about 600 words/)
  assert.match(newsAmount(10), /about 1200 words/)
})

test('a quiet week may come out shorter', () => {
  assert.match(newsAmount(10), /isn't enough real news, write less/)
})
