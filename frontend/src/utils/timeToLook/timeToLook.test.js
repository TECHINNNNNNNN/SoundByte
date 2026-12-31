import test from 'node:test'
import assert from 'node:assert/strict'
import { timeToLook } from './timeToLook.ts'

const at = time => Date.parse(`2027-01-04T${time}Z`)
const nine = { isActive: true, nextGenerationAt: '2027-01-04T09:00:00.000Z', progress: null }

test('waits until the episode is due', () => {
  assert.equal(timeToLook([nine], at('08:00:00'), at('08:59:59')), false)
  assert.equal(timeToLook([nine], at('08:00:00'), at('09:00:02')), true)
})

test('still notices after the computer slept through it', () => {
  assert.equal(timeToLook([nine], at('08:00:00'), at('11:30:00')), true)
})

test('keeps asking for 30 seconds, then leaves the server alone', () => {
  assert.equal(timeToLook([nine], at('09:00:25'), at('09:00:30')), true)
  assert.equal(timeToLook([nine], at('09:00:30'), at('09:00:35')), false)
  assert.equal(timeToLook([nine], at('09:00:30'), at('15:00:00')), false)
})

test('asks all the time while an episode is being made', () => {
  const making = { ...nine, isActive: false, progress: { step: 1, secondsLeft: null, percent: 0 } }
  assert.equal(timeToLook([making], at('08:00:00'), at('08:00:05')), true)
})

test('looks again when a late one has its next try', () => {
  const late = { ...nine, nextTryAt: '2027-01-04T09:47:00.000Z' }
  assert.equal(timeToLook([late], at('09:10:00'), at('09:46:00')), false)
  assert.equal(timeToLook([late], at('09:10:00'), at('09:47:02')), true)
})

test('one that is due is enough', () => {
  const later = { ...nine, nextGenerationAt: '2027-01-05T09:00:00.000Z' }
  assert.equal(timeToLook([later, nine], at('08:00:00'), at('09:00:05')), true)
})

test('never for paused digests, ones without a date, or an empty dashboard', () => {
  const digests = [{ ...nine, isActive: false }, { ...nine, nextGenerationAt: null }]
  assert.equal(timeToLook(digests, at('08:00:00'), at('09:00:05')), false)
  assert.equal(timeToLook([], at('08:00:00'), at('09:00:05')), false)
})
