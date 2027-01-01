import test from 'node:test'
import assert from 'node:assert/strict'
import { cancelSession } from './cancelSession.js'
import { hashToken } from '../../utils/hashToken/hashToken.js'

// Three logins of Ann and one of Bob. Her phone just swapped its token, so the old one still works.
function fakeDb() {
  const db = {
    $transaction: steps => Promise.all(steps),
    rows: [
      { id: 'phone, old', replacesId: null },
      { id: 'phone', replacesId: 'phone, old' },
      { id: 'laptop', replacesId: null },
      { id: 'bob', replacesId: null }
    ].map(row => ({ ...row, sessionToken: hashToken(row.id) }))
  }
  db.session = {
    findUnique: async ({ where }) => db.rows.find(row => row.sessionToken === where.sessionToken) ?? null,
    // Like the real one, it also deletes what came from a deleted login
    deleteMany: async ({ where: { id } }) => {
      db.deleted = [...db.deleted ?? [], id]
      db.rows = db.rows.filter(row => row.id !== id && row.replacesId !== id)
    }
  }
  return db
}

const left = async token => {
  const db = fakeDb()
  await cancelSession(db, token)
  return db.rows.map(({ id }) => id)
}

test('logs out this device with either of its tokens, and nobody else', async () => {
  assert.deepEqual(await left('phone'), ['laptop', 'bob'])
  assert.deepEqual(await left('phone, old'), ['laptop', 'bob'])
})

test('starts with the newest token, so it never blocks a swap of the same one', async () => {
  const db = fakeDb()
  await cancelSession(db, 'phone')
  assert.deepEqual(db.deleted, ['phone', 'phone, old'])
})

test('does nothing without a token, with a strange one, or with a trick that would match everyone', async () => {
  for (const nothing of [undefined, null, 'made up', { not: '' }, ['phone']]) {
    assert.equal((await left(nothing)).length, 4)
  }
})
