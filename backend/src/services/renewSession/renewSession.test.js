import test from 'node:test'
import assert from 'node:assert/strict'
import { renewSession } from './renewSession.js'
import { openSession } from '../openSession/openSession.js'

process.env.JWT_SECRET = 'test'

const DAY = 24 * 60 * 60 * 1000

// The sessions table in memory. Like the real one, it deletes what came from a deleted login.
function fakeDb() {
  const db = { rows: [], $transaction: steps => Promise.all(steps) }
  const remove = gone => {
    db.rows = db.rows.filter(row => !gone.includes(row))
    const orphans = db.rows.filter(row => gone.some(({ id }) => id === row.replacesId))
    if (orphans.length) remove(orphans)
  }
  db.session = {
    create: async ({ data }) => { db.rows.push({ ...data }) },
    findUnique: async ({ where }) => db.rows.find(row => row.sessionToken === where.sessionToken) ?? null,
    update: async ({ where, data }) => {
      const row = db.rows.find(({ id }) => id === where.id)
      if (!row) throw new Error('Record not found')
      Object.assign(row, data)
    },
    deleteMany: async ({ where: { id, userId, expires, replacedBy } }) => {
      remove(db.rows.filter(row =>
        (!id || row.id === id) &&
        (!userId || row.userId === userId) &&
        (!expires || row.expires < expires.lt) &&
        (!replacedBy || !db.rows.some(({ replacesId }) => replacesId === row.id))
      ))
    }
  }
  return db
}

async function loggedIn(t) {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-30T09:00:00Z') })
  const db = fakeDb()
  const swap = async token => (await renewSession(db, token))?.refreshToken ?? null
  return { db, swap, first: (await openSession(db, 'ann')).refreshToken }
}

test('gives new tokens, and those can be swapped again', async t => {
  const { swap, first } = await loggedIn(t)
  const second = await swap(first)
  assert.ok(second && second !== first)
  assert.ok(await swap(second))
})

test('when the new token gets lost, the old one still works days later', async t => {
  const { swap, first } = await loggedIn(t)
  await swap(first) // Lost in a tunnel
  t.mock.timers.tick(3 * DAY)
  assert.ok(await swap(await swap(first)))
})

test('the old token ends as soon as the new one is used', async t => {
  const { db, swap, first } = await loggedIn(t)
  const second = await swap(first)
  await swap(second)
  assert.equal(await swap(first), null)
  assert.equal(db.rows.length, 2) // The one just used, and the one that has to arrive now
})

test('of two copies of a token, only the one that is used first goes on', async t => {
  const { swap, first } = await loggedIn(t)
  const [mine, stolen] = [await swap(first), await swap(first)]
  assert.ok(await swap(mine))
  assert.equal(await swap(stolen), null)
})

test('two tabs that ask at the same moment both get in', async t => {
  const { swap, first } = await loggedIn(t)
  assert.ok((await Promise.all([swap(first), swap(first)])).every(Boolean))
})

test('someone who stays away for 7 days has to log in again', async t => {
  const { swap, first } = await loggedIn(t)
  t.mock.timers.tick(7 * DAY)
  assert.equal(await swap(first), null)
})

test('an old token that ran out never takes the newer one along', async t => {
  const { db, swap, first } = await loggedIn(t)
  t.mock.timers.tick(6 * DAY)
  const second = await swap(first)
  t.mock.timers.tick(2 * DAY)
  await swap((await openSession(db, 'ann')).refreshToken) // Their laptop clears up
  assert.ok(await swap(second))
})

test('throws out their logins that are over, and leaves other people alone', async t => {
  const { db, swap } = await loggedIn(t)
  await openSession(db, 'bob')
  t.mock.timers.tick(8 * DAY)
  await swap((await openSession(db, 'ann')).refreshToken)

  assert.equal(db.rows.filter(row => row.userId === 'bob').length, 1)
  assert.ok(db.rows.every(row => row.userId === 'bob' || row.expires > Date.now()))
})

test('refuses a token that was cancelled, made up or not even text', async t => {
  const { db, swap, first } = await loggedIn(t)
  db.rows = []
  for (const wrong of [first, 'made up', undefined, { not: '' }]) {
    assert.equal(await swap(wrong), null)
  }
})

test("what's in the database can't be used as a token", async t => {
  const { db, swap } = await loggedIn(t)
  assert.equal(await swap(db.rows[0].sessionToken), null)
})
