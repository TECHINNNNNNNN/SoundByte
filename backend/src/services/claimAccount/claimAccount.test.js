import test from 'node:test'
import assert from 'node:assert/strict'
import { claimAccount } from './claimAccount.js'

// Remembers what was changed instead of touching a real database
function fakeDb() {
  const deleted = []
  const paused = []
  const table = name => ({ deleteMany: async ({ where }) => { deleted.push([name, where.userId]) } })
  return {
    deleted,
    paused,
    session: table('session'),
    account: table('account'),
    digest: { updateMany: async ({ where, data }) => { if (data.isActive === false) paused.push(where.userId) } },
    user: { update: async ({ where, data }) => ({ id: where.id, ...data }) },
    $transaction: steps => Promise.all(steps)
  }
}

test('removes the password and every other login the first time, and pauses the shows', async () => {
  const db = fakeDb()
  const user = await claimAccount(db, { id: 'u1', emailVerified: false, password: 'hash' })

  assert.deepEqual(user, { id: 'u1', emailVerified: true, password: null })
  assert.deepEqual(db.deleted, [['session', 'u1'], ['account', 'u1']])
  assert.deepEqual(db.paused, ['u1'])
})

test('changes nothing once the email is confirmed', async () => {
  const db = fakeDb()
  const user = { id: 'u1', emailVerified: true, password: 'hash' }

  assert.equal(await claimAccount(db, user), user)
  assert.deepEqual([db.deleted, db.paused], [[], []])
})
