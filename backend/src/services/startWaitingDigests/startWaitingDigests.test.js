import test from 'node:test'
import assert from 'node:assert/strict'
import { startWaitingDigests } from './startWaitingDigests.js'

function fakeDb(rows) {
  const matching = where => rows.filter(row => Object.entries(where).every(([key, value]) => row[key] === value))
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
  const row = { id: 'a', userId: 'ann', timezone: 'Asia/Bangkok', preferredHour: 3, nextGenerationAt: null }
  await startWaitingDigests(fakeDb([row]), 'ann', now)

  assert.deepEqual(row.nextGenerationAt, now)
  assert.deepEqual([row.preferredDay, row.preferredHour, row.preferredMinute], [23, 14, 35])
})

test("leaves planned ones and other people's alone", async () => {
  const planned = { id: 'a', userId: 'ann', timezone: 'UTC', nextGenerationAt: later }
  const someoneElse = { id: 'b', userId: 'bob', timezone: 'UTC', nextGenerationAt: null }
  await startWaitingDigests(fakeDb([planned, someoneElse]), 'ann', now)

  assert.equal(planned.nextGenerationAt, later)
  assert.equal(someoneElse.nextGenerationAt, null)
})
