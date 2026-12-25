import test from 'node:test'
import assert from 'node:assert/strict'
import { planNextEpisode } from './planNextEpisode.js'

const now = new Date('2027-01-04T09:01:00Z')
const retryAt = new Date('2027-01-04T10:00:00Z')
const digest = { id: 'd1', frequency: 'weekly', timezone: 'UTC', preferredHour: 9, preferredMinute: 0, nextGenerationAt: retryAt }

// The date the database holds by the time the episode is finished
async function plannedFrom(saved) {
  const row = { id: 'd1', nextGenerationAt: saved }
  await planNextEpisode({
    digest: {
      updateMany: async ({ where, data }) => {
        if (row.id === where.id && +row.nextGenerationAt === +where.nextGenerationAt) Object.assign(row, data)
      }
    }
  }, digest, now)
  return row.nextGenerationAt
}

test('plans the next one', async () => {
  assert.deepEqual(await plannedFrom(retryAt), new Date('2027-01-11T09:00:00Z'))
})

test('keeps the new date when the schedule was changed meanwhile', async () => {
  const tomorrow = new Date('2027-01-05T09:00:00Z')
  assert.deepEqual(await plannedFrom(tomorrow), tomorrow)
})
