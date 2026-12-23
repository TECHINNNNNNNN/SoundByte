import test from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { workThrough } from './workThrough.js'

// A queue of jobs that each take 10 ms, and a count of how many ran at once
function setUp(jobs) {
  const seen = { done: [], atOnce: 0, most: 0 }
  return {
    seen,
    jobs,
    takeNext: async () => jobs.shift() ?? null,
    work: async job => {
      seen.most = Math.max(seen.most, ++seen.atOnce)
      await wait(10)
      seen.atOnce--
      seen.done.push(job)
    }
  }
}

test('does every job once, never more than the limit at a time', async () => {
  const { seen, takeNext, work } = setUp([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  await workThrough({ takeNext, work, limit: 5 })
  assert.deepEqual(seen.done.sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  assert.equal(seen.most, 5)
})

test('does nothing when the queue is empty', async () => {
  const { seen, takeNext, work } = setUp([])
  await workThrough({ takeNext, work, limit: 5 })
  assert.deepEqual(seen.done, [])
})

test('jobs added while the last one runs get several workers again', async () => {
  const { seen, jobs, takeNext, work } = setUp([1])
  const running = workThrough({ takeNext, work, limit: 5 })
  await wait(5)
  jobs.push(2, 3, 4)
  await running
  assert.equal(seen.done.length, 4)
  assert.equal(seen.most, 3)
})

test('one broken worker does not stop the others, but the problem is reported', async () => {
  const { seen, takeNext, work } = setUp([1, 2, 3, 4])
  const sometimes = async job => {
    if (job === 2) throw new Error('broken')
    await work(job)
  }
  await assert.rejects(workThrough({ takeNext, work: sometimes, limit: 2 }), /broken/)
  assert.deepEqual(seen.done, [1, 3, 4])
})
