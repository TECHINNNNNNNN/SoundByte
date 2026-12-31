import test from 'node:test'
import assert from 'node:assert/strict'
import { isWaiting } from './isWaiting.js'

const now = new Date('2027-01-05T09:00:00Z')
const due = { isActive: true, nextGenerationAt: now }
const confirmed = { emailVerified: true }

test('waiting once it is due', () => {
  assert.equal(isWaiting(due, confirmed, now), true)
  assert.equal(isWaiting({ ...due, nextGenerationAt: new Date('2027-01-05T09:00:01Z') }, confirmed, now), false)
})

test('not waiting while the last try failed and the next one is later', () => {
  assert.equal(isWaiting({ ...due, waitUntil: new Date('2027-01-05T09:46:00Z') }, confirmed, now), false)
  assert.equal(isWaiting({ ...due, waitUntil: new Date('2027-01-05T08:46:00Z') }, confirmed, now), true)
})

test('not waiting when nothing is going to be made', () => {
  assert.equal(isWaiting({ ...due, isActive: false }, confirmed, now), false)
  assert.equal(isWaiting({ ...due, nextGenerationAt: null }, confirmed, now), false)
  assert.equal(isWaiting(due, { emailVerified: false }, now), false)
})
