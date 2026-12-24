import test from 'node:test'
import assert from 'node:assert/strict'
import { todayLine } from './todayLine.js'

test('says the day, date and year', () => {
  assert.match(todayLine(new Date('2026-12-24T05:00:00Z')), /^Today is Thursday,? 24 December 2026 \(UTC\)\.$/)
})

test('changes at midnight UTC, wherever the server is', () => {
  assert.match(todayLine(new Date('2026-12-31T23:59:59Z')), /31 December 2026/)
  assert.match(todayLine(new Date('2027-01-01T00:00:00Z')), /1 January 2027/)
})
