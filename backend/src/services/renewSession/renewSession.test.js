import test from 'node:test'
import assert from 'node:assert/strict'
import { renewSession } from './renewSession.js'
import { openSession } from '../openSession/openSession.js'

process.env.JWT_SECRET = 'test'

const SECOND = 1000
const DAY = 24 * 60 * 60 * SECOND

// The sessions table in memory
function fakeDb() {
  const db = { rows: [], $transaction: steps => Promise.all(steps) }
  db.session = {
    create: async ({ data }) => { db.rows.push({ id: String(Math.random()), ...data }) },
    findUnique: async ({ where }) => db.rows.find(row => row.sessionToken === where.sessionToken) ?? null,
    update: async ({ where, data }) => {
      const row = db.rows.find(({ id }) => id === where.id)
      if (!row) throw new Error('Record not found')
      Object.assign(row, data)
    },
    deleteMany: async ({ where }) => {
      db.rows = db.rows.filter(row => row.userId !== where.userId || row.expires >= where.expires.lt)
    }
  }
  return db
}

async function loggedIn(t) {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-30T09:00:00Z') })
  const db = fakeDb()
  return { db, token: (await openSession(db, 'ann')).refreshToken }
}

test('gives new tokens, and those can be swapped again', async t => {
  const { db, token } = await loggedIn(t)
  const second = await renewSession(db, token)
  assert.notEqual(second.refreshToken, token)
  assert.ok(await renewSession(db, second.refreshToken))
})

test('the old token works for 30 more seconds, and using it again adds nothing', async t => {
  const { db, token } = await loggedIn(t)
  await renewSession(db, token)

  t.mock.timers.tick(20 * SECOND)
  assert.ok(await renewSession(db, token))

  t.mock.timers.tick(10 * SECOND)
  assert.equal(await renewSession(db, token), null)
})

test('someone who stays away for 7 days has to log in again', async t => {
  const { db, token } = await loggedIn(t)
  t.mock.timers.tick(7 * DAY)
  assert.equal(await renewSession(db, token), null)
})

test('throws out their logins that are over, and leaves other people alone', async t => {
  const { db, token } = await loggedIn(t)
  await openSession(db, 'bob')
  await renewSession(db, token)
  t.mock.timers.tick(DAY)
  const { refreshToken } = await openSession(db, 'ann')
  await renewSession(db, refreshToken)

  assert.equal(db.rows.filter(row => row.userId === 'bob').length, 1)
  assert.ok(db.rows.every(row => row.expires > Date.now()))
})

test('refuses a token that was cancelled, made up or not even text', async t => {
  const { db, token } = await loggedIn(t)
  db.rows = []
  for (const wrong of [token, 'made up', undefined, { not: '' }]) {
    assert.equal(await renewSession(db, wrong), null)
  }
})

test("what's in the database can't be used as a token", async t => {
  const { db } = await loggedIn(t)
  assert.equal(await renewSession(db, db.rows[0].sessionToken), null)
})
