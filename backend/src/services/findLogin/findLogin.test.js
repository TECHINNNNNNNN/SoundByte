import test from 'node:test'
import assert from 'node:assert/strict'
import { findLogin } from './findLogin.js'
import { makeAccessToken } from '../../utils/accessToken/accessToken.js'

process.env.JWT_SECRET = 'test'

const SECOND = 1000

// Ann is logged in on her phone and her laptop
function fakeDb() {
  const db = {
    asked: 0,
    sessions: [
      { id: 'phone', userId: 'ann', expires: new Date(Date.now() + 60 * SECOND) },
      { id: 'laptop', userId: 'ann', expires: new Date(Date.now() + 60 * SECOND) }
    ]
  }
  db.user = {
    findFirst: async ({ where: { sessions: { some: { id, expires } } } }) => {
      db.asked++
      const session = db.sessions.find(one => one.id === id && one.expires > expires.gt)
      return session ? { id: session.userId } : null
    }
  }
  return db
}

test('finds who it is', async () => {
  assert.deepEqual(await findLogin(fakeDb(), makeAccessToken('phone')), { id: 'ann' })
})

test('logging out on one device counts right away, and only there', async () => {
  const db = fakeDb()
  db.sessions.shift()
  assert.equal(await findLogin(db, makeAccessToken('phone')), null)
  assert.deepEqual(await findLogin(db, makeAccessToken('laptop')), { id: 'ann' })
})

test('a login that ran out is over', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  const db = fakeDb()
  t.mock.timers.tick(60 * SECOND)
  assert.equal(await findLogin(db, makeAccessToken('phone')), null)
})

test("a token that isn't ours never reaches the database", async () => {
  const db = fakeDb()
  assert.equal(await findLogin(db, 'made up'), null)
  assert.equal(await findLogin(db, undefined), null)
  assert.equal(db.asked, 0)
})
