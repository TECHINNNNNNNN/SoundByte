import test from 'node:test'
import assert from 'node:assert/strict'
import { episodesInProgress } from './episodesInProgress.js'

test('refuses a second one until the first is finished', () => {
  const inProgress = episodesInProgress()
  assert.equal(inProgress.start('d1'), true)
  assert.equal(inProgress.start('d1'), false)
  assert.equal(inProgress.start('d2'), true)
  assert.deepEqual(inProgress.digestIds(), ['d1', 'd2'])

  inProgress.finish('d1')
  assert.equal(inProgress.progress('d1'), null)
  assert.equal(inProgress.start('d1'), true)
})

test('follows an episode through its steps and times them', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 })
  const inProgress = episodesInProgress()
  inProgress.start('d1')
  inProgress.setUsualTimes('d1', [10_000, 10_000, 20_000])

  t.mock.timers.setTime(4_000)
  assert.deepEqual(inProgress.progress('d1'), { step: 1, secondsLeft: 36, percent: 10 })

  t.mock.timers.setTime(8_000)
  assert.deepEqual(inProgress.stepDone('d1'), [8_000])
  assert.deepEqual(inProgress.progress('d1'), { step: 2, secondsLeft: 30, percent: 25 })

  t.mock.timers.setTime(20_000)
  inProgress.stepDone('d1')
  t.mock.timers.setTime(45_000)
  assert.deepEqual(inProgress.stepDone('d1'), [8_000, 12_000, 25_000])
  assert.equal(inProgress.progress('d1').step, 3)
})

test('shows the step without a time when there is nothing to go by', () => {
  const inProgress = episodesInProgress()
  inProgress.start('d1')
  assert.deepEqual(inProgress.progress('d1'), { step: 1, secondsLeft: null, percent: 0 })
})
