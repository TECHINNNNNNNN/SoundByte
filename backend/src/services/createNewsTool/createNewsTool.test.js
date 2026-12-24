import test from 'node:test'
import assert from 'node:assert/strict'
import { createNewsTool } from './createNewsTool.js'

test('asks for news from the right period', async () => {
  const asked = []
  const newsTool = createNewsTool(async query => {
    asked.push(query)
    return { content: 'the news' }
  })

  for (const timeframe of ['today', 'week', 'month']) {
    assert.equal(await newsTool.execute({ query: 'space', timeframe }), 'the news')
  }
  assert.deepEqual(asked, [
    'space. Only use news from the past day.',
    'space. Only use news from the past week.',
    'space. Only use news from the past month.'
  ])
})

test('means the past week when the chat does not say', () => {
  const { inputSchema } = createNewsTool(async () => ({ content: '' }))
  assert.equal(inputSchema.parse({ query: 'space' }).timeframe, 'week')
})
