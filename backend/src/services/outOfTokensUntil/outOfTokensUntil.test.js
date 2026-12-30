import test from 'node:test'
import assert from 'node:assert/strict'
import { outOfTokensUntil } from './outOfTokensUntil.js'

const daily = {
  id: 'd1',
  isActive: true,
  frequency: 'daily',
  timezone: 'Asia/Bangkok',
  preferredHour: 9,
  nextGenerationAt: new Date('2026-12-24T02:00:00Z')
}
const broke = { used: 50000, limit: 50000, allocated: 0, setAside: {}, periodEnd: new Date('2027-01-15T04:46:00Z') }

test('waits for the next day when the tokens reset after that day\'s episode', () => {
  assert.deepEqual(outOfTokensUntil(daily, 5000, broke), new Date('2027-01-16T02:00:00Z'))
})

test('starts the same day when the tokens reset before the episode', () => {
  const evening = { ...daily, preferredHour: 20, nextGenerationAt: new Date('2026-12-23T13:00:00Z') }
  assert.deepEqual(outOfTokensUntil(evening, 5000, broke), new Date('2027-01-15T13:00:00Z'))
})

test('a weekly digest keeps its day of the week', () => {
  assert.deepEqual(outOfTokensUntil({ ...daily, frequency: 'weekly' }, 5000, broke), new Date('2027-01-21T02:00:00Z'))
})

test('says nothing when they have tokens or the digest is paused', () => {
  assert.equal(outOfTokensUntil(daily, 5000, { ...broke, used: 45000 }), null)
  assert.equal(outOfTokensUntil(daily, 5000, { ...broke, used: 45000, allocated: 5000, setAside: { d1: 5000 } }), null)
  assert.equal(outOfTokensUntil({ ...daily, isActive: false }, 5000, broke), null)
})

test("tokens set aside for another digest don't count", () => {
  assert.ok(outOfTokensUntil(daily, 5000, { ...broke, used: 45000, allocated: 5000, setAside: { d2: 5000 } }))
})

test('says so when other accounts on the same inbox used what we set aside', () => {
  assert.ok(outOfTokensUntil(daily, 5000, { ...broke, used: 55000, allocated: 5000, setAside: { d1: 5000 } }))
})

test('says nothing when the tokens refill before the next episode', () => {
  const after = { ...daily, nextGenerationAt: new Date('2027-01-20T02:00:00Z') }
  assert.equal(outOfTokensUntil(after, 5000, broke), null)
})
