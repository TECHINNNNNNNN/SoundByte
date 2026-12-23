import test from 'node:test'
import assert from 'node:assert/strict'
import { claimAccount } from './claimAccount.js'

// Remembers what was deleted instead of touching a real database
function fakeDb() {
  const deleted = []
  const started = []
  const table = name => ({ deleteMany: async ({ where }) => { deleted.push([name, where.userId]) } })
  return {
    deleted,
    started,
    digest: { findMany: async ({ where }) => { started.push(where.userId); return [] } },
    session: table('session'),
    authCode: table('authCode'),
    account: table('account'),
    user: { update: async ({ where, data }) => ({ id: where.id, ...data }) },
    $transaction: steps => Promise.all(steps)
  }
}

test('removes the password and every other login the first time', async () => {
  const db = fakeDb()
  const user = await claimAccount(db, { id: 'u1', emailVerified: false, password: 'hash' })

  assert.deepEqual(user, { id: 'u1', emailVerified: true, password: null })
  assert.deepEqual(db.deleted, [['session', 'u1'], ['authCode', 'u1'], ['account', 'u1']])
  assert.deepEqual(db.started, ['u1'])
})

test('changes nothing once the email is confirmed', async () => {
  const db = fakeDb()
  const user = { id: 'u1', emailVerified: true, password: 'hash' }

  assert.equal(await claimAccount(db, user), user)
  assert.deepEqual(db.deleted, [])
  assert.deepEqual(db.started, [])
})
