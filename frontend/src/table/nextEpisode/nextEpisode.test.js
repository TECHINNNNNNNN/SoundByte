import test from 'node:test'
import assert from 'node:assert/strict'
import { nextEpisode } from './nextEpisode.ts'

const now = new Date(2026, 11, 29, 16, 0)
const show = { isActive: true, nextGenerationAt: new Date(2027, 0, 4, 9, 0).toISOString(), progress: null }

test('says when the next episode comes', () => {
  assert.equal(nextEpisode(show, true, now), 'Next: Mon 4 Jan, 09:00')
  assert.equal(nextEpisode({ ...show, nextGenerationAt: null }, true, now), 'No day set yet')
})

test('counts from the new month when nothing is left', () => {
  const outOfTokensUntil = new Date(2027, 0, 11, 9, 0).toISOString()
  assert.equal(nextEpisode({ ...show, outOfTokensUntil }, true, now), 'Next: Mon 11 Jan, 09:00')
})

test('says when a late one is tried again', () => {
  const nextTryAt = new Date(2027, 0, 4, 9, 47).toISOString()
  assert.equal(nextEpisode({ ...show, nextTryAt }, true, now), 'Next: Mon 4 Jan, 09:47')
})

test('or why there is no day', () => {
  assert.equal(nextEpisode({ ...show, isActive: false }, true, now), 'Paused')
  assert.equal(nextEpisode(show, false, now), 'Next: after your email')
})

test('an episode that is being made comes first, also when the show was just paused', () => {
  const progress = { step: 2, secondsLeft: 60 }
  assert.equal(nextEpisode({ ...show, isActive: false, progress }, true, now), 'Being made now')
  assert.equal(nextEpisode({ ...show, progress: { ...progress, step: 0 } }, true, now), 'About to be made')
})
