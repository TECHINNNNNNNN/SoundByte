import test from 'node:test'
import assert from 'node:assert/strict'
import { takeDueDigest } from './takeDueDigest.js'

const minutesAgo = n => new Date(Date.now() - n * 60 * 1000)

// Just enough of a database: finds the longest waiting digest, and only changes it if
// nobody else did first
function fakeDb(rows) {
  return {
    digest: {
      findFirst: async ({ where }) => {
        const due = rows.filter(row =>
          row.isActive && row.nextGenerationAt <= where.nextGenerationAt.lte && !where.userId.notIn.includes(row.userId) &&
          row.user.emailVerified === where.user.emailVerified && !where.id.notIn.includes(row.id))
        due.sort((a, b) => a.nextGenerationAt - b.nextGenerationAt)
        return due[0] ? { ...due[0] } : null
      },
      updateMany: async ({ where, data }) => {
        const row = rows.find(r => r.id === where.id && +r.nextGenerationAt === +where.nextGenerationAt)
        if (row) Object.assign(row, data)
        return { count: row ? 1 : 0 }
      }
    }
  }
}

const row = (id, userId, waited, emailVerified = true) =>
  ({ id, userId, isActive: true, nextGenerationAt: minutesAgo(waited), user: { emailVerified } })

test('takes whoever has waited longest', async () => {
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
  const db = fakeDb([row('a', 'ann', 9, false), row('b', 'bob', 1)])
  const busy = new Set()
  assert.equal((await takeDueDigest(db, busy)).digest.id, 'b')
  assert.equal(await takeDueDigest(db, busy), null)
})

test('leaves a digest alone while "Make one now" is making it', async () => {
  const db = fakeDb([row('a', 'ann', 9), row('b', 'bob', 1)])
  assert.equal((await takeDueDigest(db, new Set(), ['a'])).digest.id, 'b')
  assert.equal(await takeDueDigest(db, new Set(), ['a']), null)
  assert.equal((await takeDueDigest(db, new Set())).digest.id, 'a')
})

test('takes nothing before it is due', async () => {
  assert.equal(await takeDueDigest(fakeDb([row('a', 'ann', -5)]), new Set()), null)
})
