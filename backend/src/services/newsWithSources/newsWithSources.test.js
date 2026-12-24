import test from 'node:test'
import assert from 'node:assert/strict'
import { newsWithSources } from './newsWithSources.js'

const none = { content: 'made up?', sources: [] }
const good = { content: 'news', sources: [{ url: 'https://a.test' }] }

// Gives these answers one after another, and counts how often it was asked
const answers = (...list) => {
  const ask = async () => list[ask.count++]
  ask.count = 0
  return ask
}

test('asks once when the first answer has sources', async () => {
  const ask = answers(good, none)
  assert.equal(await newsWithSources(ask), good)
  assert.equal(ask.count, 1)
})

test('asks again when there are none', async () => {
  const ask = answers(none, none, good)
  assert.equal(await newsWithSources(ask), good)
})

test('gives up after three tries', async () => {
  const ask = answers(none, none, none, good)
  await assert.rejects(newsWithSources(ask), /No sources/)
  assert.equal(ask.count, 3)
})

test('passes on an error from the model', async () => {
  await assert.rejects(newsWithSources(async () => { throw new Error('402') }), /402/)
})
