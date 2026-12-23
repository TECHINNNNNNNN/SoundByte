import test from 'node:test'
import assert from 'node:assert/strict'
import { canAffordEpisode } from './canAffordEpisode.js'

test('says no when the tokens have run out', () => {
  assert.equal(canAffordEpisode(5000, 0, 0), false)
  assert.equal(canAffordEpisode(5000, 0, 4999), false)
})

test('says yes when there is just enough left', () => {
  assert.equal(canAffordEpisode(5000, 0, 5000), true)
})

test('an episode that was set aside is fine even with nothing else left', () => {
  assert.equal(canAffordEpisode(5000, 20000, 0), true)
})

test('when only part was set aside, the rest has to fit', () => {
  assert.equal(canAffordEpisode(5000, 2000, 3000), true)
  assert.equal(canAffordEpisode(5000, 2000, 2999), false)
})
