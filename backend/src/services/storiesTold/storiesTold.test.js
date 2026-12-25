import test from 'node:test'
import assert from 'node:assert/strict'
import { storiesTold } from './storiesTold.js'

const fakeDb = (contents, asked = {}) => ({
  digestDelivery: {
    findMany: async query => {
      Object.assign(asked, query)
      return contents.map(content => ({ searchResults: content === null ? null : { content } }))
    }
  }
})

test('finds the titles in the last 10 episodes of this digest', async () => {
  const asked = {}
  const news = ['STORY: An elephant ate the salt\nOn Tuesday...\n\nSTORY: A bank paid in soap\nOn Friday...', '**STORY: A fish that walks**\n\nIt was found...']
  assert.deepEqual(await storiesTold(fakeDb(news, asked), 'd1'), ['An elephant ate the salt', 'A bank paid in soap', 'A fish that walks'])
  assert.deepEqual(asked.where, { digestId: 'd1' })
  assert.deepEqual(asked.orderBy, { createdAt: 'desc' })
  assert.equal(asked.take, 10)
})

test('has nothing to say about plain news, or old episodes without saved news', async () => {
  assert.deepEqual(await storiesTold(fakeDb([null, undefined, '', 'Rates fell. A longer STORY: no.']), 'd1'), [])
  assert.deepEqual(await storiesTold(fakeDb([]), 'd1'), [])
})
