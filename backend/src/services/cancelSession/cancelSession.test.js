import test from 'node:test'
import assert from 'node:assert/strict'
import { cancelSession } from './cancelSession.js'
import { hashToken } from '../../utils/hashToken/hashToken.js'

const inSeconds = seconds => new Date(Date.now() + seconds * 1000)

// Three logins of Ann and one of Bob. Her phone just swapped its token, so the old one has a few seconds left.
function fakeDb() {
  const db = {
    rows: [
      { id: 'phone, old', userId: 'ann', sessionToken: hashToken('old'), expires: inSeconds(20) },
      { id: 'phone', userId: 'ann', sessionToken: hashToken('phone'), expires: inSeconds(600) },
      { id: 'laptop', userId: 'ann', sessionToken: hashToken('laptop'), expires: inSeconds(600) },
      { id: 'bob', userId: 'bob', sessionToken: hashToken('bob'), expires: inSeconds(20) }
    ]
  }
  db.session = {
    findUnique: async ({ where }) => db.rows.find(row => row.sessionToken === where.sessionToken) ?? null,
    deleteMany: async ({ where: { userId, OR: [{ id }, { expires }] } }) => {
      db.rows = db.rows.filter(row => row.userId !== userId || (row.id !== id && row.expires > expires.lte))
    }
  }
  return db
}

const left = async token => {
  const db = fakeDb()
  await cancelSession(db, token)
  return db.rows.map(({ id }) => id)
}

test('logs out this device, also the token it just swapped, and nobody else', async () => {
  assert.deepEqual(await left('phone'), ['laptop', 'bob'])
})

test('does nothing without a token, with a strange one, or with a trick that would match everyone', async () => {
  for (const nothing of [undefined, null, 'made up', { not: '' }, ['phone']]) {
    assert.equal((await left(nothing)).length, 4)
  }
})
