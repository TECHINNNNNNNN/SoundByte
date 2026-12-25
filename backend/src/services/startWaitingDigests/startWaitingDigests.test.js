import test from 'node:test'
import assert from 'node:assert/strict'
import { startWaitingDigests } from './startWaitingDigests.js'

const confirmed = { emailVerified: true }

function fakeDb(rows) {
  const matching = ({ user = {}, ...where }) => rows.filter(row =>
    Object.entries(where).every(([key, value]) => row[key] === value) &&
    Object.entries(user).every(([key, value]) => row.user[key] === value))
  return {
    digest: {
      findMany: async ({ where }) => matching(where).map(row => ({ ...row })),
      updateMany: async ({ where, data }) => { matching(where).forEach(row => Object.assign(row, data)) }
    }
  }
}

const now = new Date('2026-12-23T07:35:00Z') // 14:35 in Bangkok
const later = new Date('2026-12-24T00:00:00Z')

test('starts the waiting ones now, and repeats at this time', async () => {
  const row = { id: 'a', user: confirmed, timezone: 'Asia/Bangkok', preferredHour: 3, nextGenerationAt: null }
  await startWaitingDigests(fakeDb([row]), now)

  assert.deepEqual(row.nextGenerationAt, now)
  assert.deepEqual([row.preferredDay, row.preferredHour, row.preferredMinute], [23, 14, 35])
})

test('leaves planned ones alone, and people who have not confirmed yet', async () => {
  const planned = { id: 'a', user: confirmed, timezone: 'UTC', nextGenerationAt: later }
  const unconfirmed = { id: 'b', user: { emailVerified: false }, timezone: 'UTC', nextGenerationAt: null }
  await startWaitingDigests(fakeDb([planned, unconfirmed]), now)

  assert.equal(planned.nextGenerationAt, later)
  assert.equal(unconfirmed.nextGenerationAt, null)
})
