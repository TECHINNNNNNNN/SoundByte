import test from 'node:test'
import assert from 'node:assert/strict'
import { thirtyDays } from './thirtyDays.js'

test('is the same month all day long', () => {
  const month = { periodStart: new Date('2026-12-26T00:00:00Z'), periodEnd: new Date('2027-01-25T00:00:00Z') }
  assert.deepEqual(thirtyDays(new Date('2026-12-26T00:00:00Z')), month)
  assert.deepEqual(thirtyDays(new Date('2026-12-26T15:30:00.123Z')), month)
})
