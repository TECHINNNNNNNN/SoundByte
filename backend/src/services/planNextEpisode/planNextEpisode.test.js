import test from 'node:test'
import assert from 'node:assert/strict'
import { planNextEpisode } from './planNextEpisode.js'

const due = new Date('2027-01-04T09:00:00Z')
const early = new Date('2027-01-04T08:31:00Z')
const weekly = { id: 'd1', frequency: 'weekly', timezone: 'UTC', preferredHour: 9, preferredMinute: 0, nextGenerationAt: due }

// `saved` is the date the database holds by the time the episode is finished
async function plannedFrom(saved, { now = early, digest = weekly } = {}) {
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

test('plans the next one, whether this one was early or late', async () => {
  for (const now of [early, new Date('2027-01-04T09:46:00Z')]) {
    assert.deepEqual(await plannedFrom(due, { now }), new Date('2027-01-11T09:00:00Z'))
  }
})

test('never plans the one that was just made early again', async () => {
  const monthly = { ...weekly, frequency: 'monthly', preferredDay: 4 }
  assert.deepEqual(await plannedFrom(due, { digest: monthly }), new Date('2027-02-04T09:00:00Z'))

  const midnight = new Date('2027-01-05T00:10:00Z')
  const daily = { ...weekly, frequency: 'daily', preferredHour: 0, preferredMinute: 10, nextGenerationAt: midnight }
  const now = new Date('2027-01-04T23:41:00Z')
  assert.deepEqual(await plannedFrom(midnight, { digest: daily, now }), new Date('2027-01-06T00:10:00Z'))
})

test('keeps the new date when the schedule was changed meanwhile', async () => {
  const tomorrow = new Date('2027-01-05T09:00:00Z')
  assert.deepEqual(await plannedFrom(tomorrow), tomorrow)
})
