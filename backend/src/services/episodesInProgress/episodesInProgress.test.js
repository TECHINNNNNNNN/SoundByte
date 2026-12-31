import test from 'node:test'
import assert from 'node:assert/strict'
import { pretendRedis } from '../../lib/pretendRedis.js'
import { busyMarks } from '../busyMarks/busyMarks.js'
import { episodesInProgress } from './episodesInProgress.js'

// Two servers that share one Redis
function twoServers(redis = pretendRedis()) {
  return [1, 2].map(() => episodesInProgress(redis, busyMarks(redis)))
}
const progressOf = async (server, digestId) => (await server.among([digestId])).get(digestId)

test('refuses a second one until the first is finished, on every server', async () => {
  const [one, two] = twoServers()
  assert.equal(await one.start('d1'), true)
  assert.equal(await one.start('d1'), false)
  assert.equal(await two.start('d1'), false)
  assert.equal(await two.start('d2'), true)
  assert.deepEqual([...(await one.among(['d1', 'd2', 'd3'])).keys()], ['d1', 'd2'])

  await one.finish('d1')
  assert.equal(await progressOf(two, 'd1'), undefined)
  assert.equal(await two.start('d1'), true)
})

test('follows an episode through its steps and times them, also from the other server', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 })
  const [one, two] = twoServers()
  await one.start('d1')
  await one.setUsualTimes('d1', [10_000, 10_000, 20_000])

  t.mock.timers.setTime(4_000)
  for (const server of [one, two]) {
    assert.deepEqual(await progressOf(server, 'd1'), { step: 1, secondsLeft: 36, paidFor: null })
  }

  t.mock.timers.setTime(8_000)
  assert.deepEqual(await one.stepDone('d1'), [8_000])
  assert.deepEqual(await progressOf(two, 'd1'), { step: 2, secondsLeft: 30, paidFor: null })

  t.mock.timers.setTime(20_000)
  await one.stepDone('d1')
  t.mock.timers.setTime(45_000)
  assert.deepEqual(await one.stepDone('d1'), [8_000, 12_000, 25_000])
  assert.equal((await progressOf(two, 'd1')).step, 3)
})

test('shows the step without a time when there is nothing to go by', async () => {
  const [one] = twoServers()
  await one.start('d1')
  assert.deepEqual(await progressOf(one, 'd1'), { step: 1, secondsLeft: null, paidFor: null })
})

test('tells every server which planned episode is paid', async () => {
  const [one, two] = twoServers()
  await one.start('d1')
  await one.setPaid({ id: 'd1', nextGenerationAt: new Date('2027-01-01T02:00:00Z') })
  assert.equal((await progressOf(two, 'd1')).paidFor, '2027-01-01T02:00:00.000Z')
})

test('a server that stops leaves nothing behind', async () => {
  const [one, two] = twoServers()
  await one.start('d1')
  await two.start('d2')
  await one.finishAll()
  assert.equal(await two.start('d1'), true)
  assert.ok(await progressOf(one, 'd2'))
})

test('still makes episodes when Redis is gone, and knows its own', async () => {
  const [one] = twoServers(async () => { throw new Error('gone') })
  assert.equal(await one.start('d1'), true)
  assert.equal(await one.start('d1'), false)
  await one.stepDone('d1')
  assert.equal((await progressOf(one, 'd1')).step, 2)
  await one.finish('d1')
  assert.equal(await one.start('d1'), true)
})
