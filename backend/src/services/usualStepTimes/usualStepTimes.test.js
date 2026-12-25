import test from 'node:test'
import assert from 'node:assert/strict'
import { usualStepTimes } from './usualStepTimes.js'

const fakeDb = (_avg, asked = {}) => ({
  digestDelivery: { aggregate: async query => { Object.assign(asked, query); return { _avg } } }
})

test('gives the three averages in order', async () => {
  const db = fakeDb({ voiceMs: 25_000, researchMs: 9_500, scriptMs: 4_000 })
  assert.deepEqual(await usualStepTimes(db, { audioLength: 2, mood: 'news', hosts: 'classic' }), [9_500, 4_000, 25_000])
})

test('only looks at the last 10 timed episodes of the same kind', async () => {
  const asked = {}
  const digest = { id: 'd1', title: 'Space', audioLength: 5, mood: 'spicy', hosts: 'street' }
  await usualStepTimes(fakeDb({ voiceMs: 1, researchMs: 1, scriptMs: 1 }, asked), digest)
  assert.equal(asked.take, 10)
  assert.deepEqual(asked.orderBy, { createdAt: 'desc' })
  assert.deepEqual(asked.where, { voiceMs: { not: null }, digest: { audioLength: 5, mood: 'spicy', hosts: 'street' } })
})

test('gives nothing when no episode was timed yet', async () => {
  assert.equal(await usualStepTimes(fakeDb({ voiceMs: null, researchMs: null, scriptMs: null }), { audioLength: 2 }), null)
})
