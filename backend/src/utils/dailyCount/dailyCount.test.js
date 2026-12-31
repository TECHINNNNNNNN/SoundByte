import test from 'node:test'
import assert from 'node:assert/strict'
import { pretendRedis } from '../../lib/pretendRedis.js'
import { dailyCount } from './dailyCount.js'

const HOUR = 60 * 60 * 1000

test('is full after the limit, for that person only', async () => {
  const tries = dailyCount(pretendRedis(), 'tries', 2)
  assert.equal(await tries.add('ann'), true)
  assert.equal(await tries.isFull('ann'), false)
  assert.equal(await tries.add('ann'), true)
  assert.equal(await tries.isFull('ann'), true)
  assert.equal(await tries.add('ann'), false)
  assert.equal(await tries.isFull('bob'), false)
})

test('servers count together, and two different counts stay apart', async () => {
  const redis = pretendRedis()
  await dailyCount(redis, 'tries', 2).add('ann')
  await dailyCount(redis, 'tries', 2).add('ann')
  assert.equal(await dailyCount(redis, 'tries', 2).isFull('ann'), true)
  assert.equal(await dailyCount(redis, 'emails', 2).isFull('ann'), false)
})

test('starts over a day after the first one', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 })
  const tries = dailyCount(pretendRedis(), 'tries', 2)
  await tries.add('ann')
  t.mock.timers.setTime(23 * HOUR)
  await tries.add('ann')
  assert.equal(await tries.isFull('ann'), true)
  t.mock.timers.setTime(24 * HOUR)
  assert.equal(await tries.isFull('ann'), false)
})

test('stops nobody when Redis is gone', async () => {
  const tries = dailyCount(async () => { throw new Error('gone') }, 'tries', 0)
  assert.equal(await tries.add('ann'), true)
  assert.equal(await tries.isFull('bob'), true) // A limit of 0 is always full
  assert.equal(await dailyCount(async () => { throw new Error('gone') }, 'tries', 1).isFull('ann'), false)
})
