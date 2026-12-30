import test from 'node:test'
import assert from 'node:assert/strict'
import { episodePicture } from './episodePicture.js'

const show = { id: 'd1', title: 'Space 🚀', mood: 'news', language: 'english', audioLength: 5, timezone: 'UTC', isActive: true }
const episode = { id: 'e1', audioUrl: 'https://audio.test/1.mp3', hook: 'A moon that hums' }

async function picture(t, { digest = show, delivery = episode, latest = show, isDeleted = false, draw } = {}) {
  t.mock.method(console, 'error', () => {})
  const seen = { drawn: [], uploaded: [], removed: [] }
  const db = {
    digest: { findUnique: async () => latest },
    digestDelivery: { findUnique: async () => (isDeleted ? null : { id: delivery.id }) }
  }
  const link = await episodePicture(db, {
    nextDate: async () => new Date('2027-01-04T09:00:00Z'),
    draw: draw ?? (async bill => { seen.drawn.push(bill); return 'jpg' }),
    upload: async (...file) => { seen.uploaded.push(file); return 'https://audio.test/1.jpg' },
    remove: async urls => { seen.removed.push(...urls) }
  }, digest, delivery)
  return { link, ...seen }
}

test('draws the bill and puts it next to the audio', async t => {
  const { link, drawn, uploaded } = await picture(t)
  assert.equal(link, 'https://audio.test/1.jpg')
  assert.deepEqual(drawn, [{
    name: 'Space',
    hook: 'A moon that hums',
    facts: ['News, English, 5 min', 'Next: Mon 4 Jan, 09:00']
  }])
  assert.deepEqual(uploaded, [['jpg', 'https://audio.test/1.mp3']])
})

test('draws nothing without a hook, or in letters we have no handwriting for', async t => {
  for (const changed of [
    { delivery: { ...episode, hook: null } },
    { digest: { ...show, title: '今週のセリエA' } },
    { digest: { ...show, title: '🚀🚀' } },
    { delivery: { ...episode, hook: 'セリエA' } }
  ]) {
    const { link, drawn } = await picture(t, changed)
    assert.equal(link, null)
    assert.equal(drawn.length, 0)
  }
})

test('draws nothing for a show that was stopped or deleted', async t => {
  for (const latest of [null, { ...show, isActive: false }]) {
    assert.deepEqual((await picture(t, { latest })).drawn, [])
  }
})

test('goes on without one when drawing fails', async t => {
  assert.equal((await picture(t, { draw: async () => { throw new Error('no paint') } })).link, null)
})

test('takes it away again when the episode was deleted meanwhile', async t => {
  const { link, removed } = await picture(t, { isDeleted: true })
  assert.equal(link, null)
  assert.deepEqual(removed, ['https://audio.test/1.mp3'])
})
