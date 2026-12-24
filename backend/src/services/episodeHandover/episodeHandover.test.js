import test from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { episodeHandover } from './episodeHandover.js'

const due = new Date('2027-01-04T08:00:00Z')
const inAnHour = new Date('2027-01-04T09:00:00Z')
const nextWeek = new Date('2027-01-11T08:00:00Z')

// One digest whose episode was just claimed, so its time is an hour ahead
function setUp(longestWait) {
  const row = { id: 'd1', nextGenerationAt: inAnHour }
  const db = {
    digest: {
      updateMany: async ({ where, data }) => {
        if (db.down) throw new Error('database is down')
        if (where.id !== row.id || +where.nextGenerationAt !== +row.nextGenerationAt) return { count: 0 }
        Object.assign(row, data)
        return { count: 1 }
      }
    }
  }
  const job = { digest: { id: 'd1', nextGenerationAt: due }, retryAt: inAnHour }
  return { db, row, job, handover: episodeHandover(db, longestWait) }
}

const forever = () => new Promise(() => {})

test('gives an unfinished episode back, due right away', async () => {
  const { row, job, handover } = setUp()
  handover.make(job, forever)
  assert.equal(await handover.stop(), 1)
  assert.deepEqual(row.nextGenerationAt, due)
})

test('leaves finished and failed episodes alone', async () => {
  const { row, job, handover } = setUp()
  await handover.make(job, async () => {})
  assert.equal(await handover.stop(), 0)
  assert.deepEqual(row.nextGenerationAt, inAnHour)
})

test('waits for an episode in its last step, and keeps its new time', async () => {
  const { row, job, handover } = setUp()
  const seen = []
  handover.make(job, async () => {
    await handover.startLastStep(job)
    row.nextGenerationAt = nextWeek
    await wait(20)
    seen.push('emailed')
  })
  assert.equal(await handover.stop(), 0)
  assert.deepEqual(seen, ['emailed'])
  assert.deepEqual(row.nextGenerationAt, nextWeek)
})

test('saves nothing new once it is stopping', async () => {
  const { row, job, handover } = setUp()
  let saved = false
  handover.make(job, async () => {
    await wait(10)
    await handover.startLastStep(job)
    saved = true
  })
  assert.equal(await handover.stop(), 1)
  await wait(20)
  assert.equal(saved, false)
  assert.deepEqual(row.nextGenerationAt, due)
})

test("doesn't wait forever for the last step", async () => {
  const { job, handover } = setUp(10)
  handover.make(job, async () => {
    await handover.startLastStep(job)
    await forever()
  })
  assert.equal(await handover.stop(), 1)
})

test('takes nothing new once it is stopping', async () => {
  const { job, handover } = setUp()
  assert.equal(await handover.take(async () => job), job)
  await handover.stop()
  assert.equal(await handover.take(async () => job), null)
})

test('gives back an episode it was just taking', async () => {
  const { row, job, handover } = setUp()
  let answer
  const taking = handover.take(() => new Promise(resolve => { answer = resolve }))
  const stopping = handover.stop()
  answer(job)
  assert.equal(await taking, null)
  assert.equal(await stopping, 1)
  assert.deepEqual(row.nextGenerationAt, due)
})

test('still stops when the database is down', async t => {
  t.mock.method(console, 'error', () => {})
  const { db, job, handover } = setUp()
  db.down = true
  handover.make(job, forever)
  assert.equal(await handover.stop(), 0)
})
