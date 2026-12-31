import test from 'node:test'
import assert from 'node:assert/strict'
import { pretendRedis } from '../../lib/pretendRedis.js'
import { busyMarks } from './busyMarks.js'

const MINUTE = 60 * 1000

test('one at a time for each person, whichever server they ask', async () => {
  const redis = pretendRedis()
  const [one, two] = [busyMarks(redis), busyMarks(redis)]

  const done = await one.take('ann')
  assert.ok(done)
  assert.equal(await one.take('ann'), null)
  assert.equal(await two.take('ann'), null)
  assert.ok(await two.take('bob'))

  await done()
  assert.ok(await two.take('ann'))
})

test('only one of many at the same moment gets it', async () => {
  const redis = pretendRedis()
  const servers = [busyMarks(redis), busyMarks(redis)]
  const taken = await Promise.all(Array.from({ length: 20 }, (_, i) => servers[i % 2].take('ann')))
  assert.equal(taken.filter(Boolean).length, 1)
})

test('a crashed server keeps nobody out for longer than ten minutes', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 })
  const redis = pretendRedis()
  await busyMarks(redis).take('ann')

  const other = busyMarks(redis)
  t.mock.timers.setTime(9 * MINUTE)
  assert.equal(await other.take('ann'), null)
  t.mock.timers.setTime(10 * MINUTE)
  assert.ok(await other.take('ann'))
})

test("a server that's very late doesn't take away someone else's mark", async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 })
  const redis = pretendRedis()
  const lateDone = await busyMarks(redis).take('ann')
  t.mock.timers.setTime(11 * MINUTE)
  const other = busyMarks(redis)
  await other.take('ann')

  await lateDone()
  assert.equal(await other.take('ann'), null)
})

test('a server that stops takes its marks away, and only its own', async () => {
  const redis = pretendRedis()
  const [one, two] = [busyMarks(redis), busyMarks(redis)]
  await one.take('ann')
  await two.take('bob')

  await one.removeAll()
  assert.ok(await two.take('ann'))
  assert.equal(await one.take('bob'), null)
})

test('says so when Redis is gone, and cleans up a mark that was written too late', async () => {
  const redis = pretendRedis()
  const slow = async (...command) => {
    const answer = await redis(...command)
    if (command[0] === 'SET') throw new Error('No answer')
    return answer
  }
  await assert.rejects(busyMarks(slow).take('ann'), /No answer/)
  await new Promise(setImmediate)
  assert.ok(await busyMarks(redis).take('ann'))
})
