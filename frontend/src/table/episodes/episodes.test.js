import test from 'node:test'
import assert from 'node:assert/strict'
import { newestOf } from './episodes.ts'

const show = (id, title, episode, createdAt) => ({
  id,
  title,
  deliveries: episode ? [{ id: episode, audioUrl: `${episode}.mp3`, createdAt }] : [],
})

test('finds the newest episode of all shows', () => {
  const shows = [
    show('1', 'Serie A', 'old', '2026-12-28T09:00:00.000Z'),
    show('2', 'World news', 'new', '2026-12-29T07:00:00.000Z'),
    show('3', 'Just ordered'),
  ]
  assert.deepEqual(newestOf(shows), { id: 'new', from: '2', name: 'World news', src: 'new.mp3' })
})

test('there may be nothing to hear yet', () => {
  assert.equal(newestOf([]), null)
  assert.equal(newestOf([show('1', 'Just ordered'), { id: '2', title: 'No list' }]), null)
})
