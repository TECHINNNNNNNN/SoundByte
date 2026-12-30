import test from 'node:test'
import assert from 'node:assert/strict'
import { dailyCount } from './dailyCount.js'

test('is full after the limit, for that person only', () => {
  const tries = dailyCount(2)
  tries.add('ann')
  assert.equal(tries.isFull('ann'), false)
  tries.add('ann')
  assert.equal(tries.isFull('ann'), true)
  assert.equal(tries.isFull('bob'), false)
})

test('starts over after a day', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 })
  const tries = dailyCount(1)
  tries.add('ann')
  t.mock.timers.tick(23 * 60 * 60 * 1000)
  assert.equal(tries.isFull('ann'), true)
  t.mock.timers.tick(60 * 60 * 1000)
  assert.equal(tries.isFull('ann'), false)
})
