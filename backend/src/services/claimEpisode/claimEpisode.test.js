import test from 'node:test'
import assert from 'node:assert/strict'
import { claimEpisode } from './claimEpisode.js'

const now = new Date('2027-01-04T08:30:00Z')
const due = new Date('2027-01-04T09:00:00Z')
const inAnHour = new Date('2027-01-04T09:30:00Z')

// One digest that only changes when every condition matches, like a real database
function fakeDb(row) {
  return {
    row,
    digest: {
      updateMany: async ({ where, data }) => {
        const matches = Object.entries(where).every(([key, value]) => +row[key] === +value || row[key] === value)
        if (matches) Object.assign(row, data)
        return { count: matches ? 1 : 0 }
      }
    }
  }
}

test('keeps others away for an hour, and leaves the date alone', async () => {
  const db = fakeDb({ id: 'd1', isActive: true, nextGenerationAt: due, waitUntil: null })
  assert.deepEqual(await claimEpisode(db, { ...db.row }, now), inAnHour)
  assert.deepEqual(db.row.waitUntil, inAnHour)
  assert.deepEqual(db.row.nextGenerationAt, due)
})

test('only one of two checks gets the episode', async () => {
  const db = fakeDb({ id: 'd1', isActive: true, nextGenerationAt: due, waitUntil: null })
  const seen = { ...db.row }
  const claims = await Promise.all([claimEpisode(db, seen, now), claimEpisode(db, seen, now)])
  assert.deepEqual(claims, [inAnHour, null])
})

test('leaves a digest alone if it was paused meanwhile', async () => {
  const db = fakeDb({ id: 'd1', isActive: false, nextGenerationAt: due, waitUntil: null })
  assert.equal(await claimEpisode(db, { ...db.row, isActive: true }, now), null)
  assert.equal(db.row.waitUntil, null)
})
