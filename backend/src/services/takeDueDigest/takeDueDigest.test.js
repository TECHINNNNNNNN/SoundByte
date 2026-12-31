import test from 'node:test'
import assert from 'node:assert/strict'
import { takeDueDigest } from './takeDueDigest.js'

const inMinutes = n => new Date(Date.now() + n * 60 * 1000)
const mayStart = (row, { OR: [, { waitUntil }] }) => !row.waitUntil || row.waitUntil <= waitUntil.lte

// Just enough of a database: finds the longest waiting digest, and only changes it if
// nobody else did first
function fakeDb(rows) {
  return {
    digest: {
      findFirst: async ({ where }) => {
        const due = rows.filter(row =>
          row.isActive && row.nextGenerationAt <= where.nextGenerationAt.lte && mayStart(row, where) && !where.userId.notIn.includes(row.userId) &&
          row.user.emailVerified === where.user.emailVerified && !where.id.notIn.includes(row.id))
        due.sort((a, b) => a.nextGenerationAt - b.nextGenerationAt)
        return due[0] ? { ...due[0] } : null
      },
      updateMany: async ({ where, data }) => {
        const row = rows.find(r => r.id === where.id && +r.waitUntil === +where.waitUntil)
        if (row) Object.assign(row, data)
        return { count: row ? 1 : 0 }
      }
    }
  }
}

// `late` is in minutes, so -20 is due in 20 minutes
const row = (id, userId, late, { emailVerified = true, waitUntil = null } = {}) =>
  ({ id, userId, isActive: true, nextGenerationAt: inMinutes(-late), waitUntil, user: { emailVerified } })

test('takes whoever is due first', async () => {
  const db = fakeDb([row('a', 'ann', 1), row('b', 'bob', 5)])
  const busy = new Set()
  assert.equal((await takeDueDigest(db, busy)).digest.id, 'b')
  assert.deepEqual([...busy], ['bob'])
})

test('skips someone who already has one being made', async () => {
  const db = fakeDb([row('a1', 'ann', 9), row('a2', 'ann', 8), row('b', 'bob', 1)])
  const busy = new Set()
  assert.equal((await takeDueDigest(db, busy)).digest.id, 'a1')
  assert.equal((await takeDueDigest(db, busy)).digest.id, 'b')
  assert.equal(await takeDueDigest(db, busy), null)

  busy.delete('ann')
  assert.equal((await takeDueDigest(db, busy)).digest.id, 'a2')
})

test('workers asking at the same moment never get the same person', async () => {
  const db = fakeDb([row('a1', 'ann', 9), row('a2', 'ann', 8), row('b', 'bob', 7), row('c', 'cat', 6)])
  const busy = new Set()
  const taken = await Promise.all(Array.from({ length: 5 }, () => takeDueDigest(db, busy)))
  assert.deepEqual(taken.map(job => job?.digest.id ?? null).sort(), ['a1', 'b', 'c', null, null])
})

test("skips people who haven't confirmed their email", async () => {
  const db = fakeDb([row('a', 'ann', 9, { emailVerified: false }), row('b', 'bob', 1)])
  const busy = new Set()
  assert.equal((await takeDueDigest(db, busy)).digest.id, 'b')
  assert.equal(await takeDueDigest(db, busy), null)
})

test('leaves a digest alone while "Make one now" is making it', async () => {
  const db = fakeDb([row('a', 'ann', 9), row('b', 'bob', 1)])
  const isBeingMade = async id => id === 'a'
  const busy = new Set()
  assert.equal((await takeDueDigest(db, busy, isBeingMade)).digest.id, 'b')
  assert.equal(await takeDueDigest(db, busy, isBeingMade), null)
  assert.deepEqual([...busy], ['bob'])
  assert.equal((await takeDueDigest(db, busy)).digest.id, 'a')
})

test('starts half an hour early, and not before that', async () => {
  assert.equal((await takeDueDigest(fakeDb([row('a', 'ann', -29)]), new Set())).digest.id, 'a')
  assert.equal(await takeDueDigest(fakeDb([row('a', 'ann', -31)]), new Set()), null)
})

test('leaves a failed one alone until its next try', async () => {
  assert.equal(await takeDueDigest(fakeDb([row('a', 'ann', 5, { waitUntil: inMinutes(10) })]), new Set()), null)
  assert.equal((await takeDueDigest(fakeDb([row('a', 'ann', 5, { waitUntil: inMinutes(-1) })]), new Set())).digest.id, 'a')
})
